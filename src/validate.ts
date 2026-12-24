import { safePath } from "./files.ts";
import { frontmatter } from "./frontmatter.ts";
import { loadRole } from "./roles.ts";
import { lstat, realpath, stat } from "node:fs/promises";
import { basename, dirname, join, resolve } from "node:path";
import {
  compileProfileSchema,
  parsePackManifest,
  reviewedDate,
} from "./schema.ts";

export interface ValidationResult {
  manifests: string[];
  errors: string[];
}

export const noPacksError = (root: string) =>
  `${root}: no pack.json files found`;

export async function validate(path: string): Promise<ValidationResult> {
  const root = resolve(path);
  const manifests: string[] = [];
  const errors: string[] = [];
  try {
    if (await Bun.file(join(root, "pack.json")).exists()) {
      manifests.push(join(root, "pack.json"));
    } else {
      const packs = join(root, "packs");
      const searchRoot = await stat(packs).then(
        () => packs,
        () => root,
      );
      for await (const file of new Bun.Glob("**/pack.json").scan({
        cwd: searchRoot,
        absolute: true,
      })) {
        manifests.push(file);
      }
    }
    manifests.sort();
    if (manifests.length === 0) errors.push(noPacksError(root));
    for (const manifestPath of manifests) {
      try {
        const input: unknown = await Bun.file(manifestPath).json();
        const pack = parsePackManifest(input);
        const packRoot = await realpath(dirname(manifestPath));
        const references = new Set([
          ...pack.knowledge,
          ...pack.templates,
          ...pack.checkers,
          ...(pack.maintenance ?? []),
          ...(pack.commandRules ?? []),
          ...(pack.codeRules ?? []),
          ...(pack.ruleTests ?? []),
          pack.profileSchema,
          ...(pack.changelog ? [pack.changelog] : []),
          ...pack.researchTopics.map((topic) => topic.path),
        ]);
        for (const reference of references) {
          const checker = pack.checkers.includes(reference);
          const rule = [
            ...(pack.commandRules ?? []),
            ...(pack.codeRules ?? []),
            ...(pack.ruleTests ?? []),
          ].includes(reference);
          const executable = checker || rule;
          const filePath = executable
            ? await safePath(packRoot, reference)
            : join(packRoot, reference);
          const isFile = await (
            executable ? lstat(filePath) : stat(filePath)
          ).then(
            (info) => info.isFile(),
            () => false,
          );
          if (!isFile)
            errors.push(
              `${manifestPath}: ${checker ? "referenced checker is not a regular file" : rule ? "referenced rule is not a regular file" : "referenced file does not exist"}: ${reference}`,
            );
        }
        if (await Bun.file(join(packRoot, pack.profileSchema)).exists()) {
          compileProfileSchema(
            await Bun.file(join(packRoot, pack.profileSchema)).json(),
          );
        }
        for (const rolePath of pack.maintenance ?? []) {
          await loadRole(packRoot, rolePath);
        }
        for (const topic of pack.researchTopics) {
          const file = Bun.file(join(packRoot, topic.path));
          if (!(await file.exists())) continue;
          const content = await file.text();
          const { metadata } = frontmatter(content);
          const reviewed =
            typeof metadata === "object" &&
            metadata !== null &&
            "reviewed" in metadata
              ? metadata.reviewed
              : undefined;
          try {
            reviewedDate(reviewed, `${topic.path} reviewed`);
            if (reviewed !== topic.reviewed) {
              errors.push(
                `${manifestPath}: ${topic.path} reviewed date differs from researchTopics`,
              );
            }
          } catch (error) {
            errors.push(`${manifestPath}: ${errorMessage(error)}`);
          }
        }
      } catch (error) {
        errors.push(`${manifestPath}: ${errorMessage(error)}`);
      }
    }
  } catch (error) {
    errors.push(`${root}: ${errorMessage(error)}`);
  }
  return { manifests, errors };
}

function errorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  return String(error);
}

const CODING_PACK = "packs/coding";
const CODING_KB = `${CODING_PACK}/kb/`;
const CHANGELOG = `${CODING_KB}CHANGELOG.md`;
const PLUGIN_METADATA = ".claude-plugin/plugin.json";

export async function validateResearchOutput(
  path: string,
  baseline: string,
): Promise<string[]> {
  const root = await realpath(path);
  const { errors } = await validate(root);
  const git = (...args: string[]) => {
    const result = Bun.spawnSync(["git", "-C", root, ...args], {
      stderr: "pipe",
    });
    if (result.exitCode !== 0) throw new Error(result.stderr.toString().trim());
    return result.stdout.toString();
  };
  const tree = git(
    "rev-parse",
    "--verify",
    "--end-of-options",
    `${baseline}^{tree}`,
  ).trim();
  const before = (file: string) => git("show", `${tree}:${file}`);
  const changes = git(
    "diff",
    "--name-only",
    "--no-renames",
    "-z",
    tree,
    "--",
    CODING_KB,
  );
  const added = git(
    "ls-files",
    "--others",
    "--exclude-standard",
    "-z",
    "--",
    CODING_KB,
  );
  const topics = [
    ...new Set([...changes.split("\0"), ...added.split("\0")]),
  ].filter(
    (file) =>
      file.endsWith(".md") &&
      file !== CHANGELOG &&
      file !== `${CODING_KB}README.md`,
  );

  const changelog = await Bun.file(join(root, CHANGELOG)).text();
  const original = before(CHANGELOG);
  const sections = [...changelog.matchAll(/^## (.+)$/gm)];
  const previous = [...original.matchAll(/^## (.+)$/gm)];
  const heading = sections[0]?.[1]?.trim() ?? "";
  const refresh = /^(\d{4}-\d{2}-\d{2})\s+—\s+\S/.exec(heading);
  let refreshDate: string | undefined;
  if (!refresh)
    errors.push(`${CHANGELOG}: expected a date and slug in the top heading`);
  else {
    try {
      refreshDate = reviewedDate(refresh[1], CHANGELOG);
      if (refreshDate < (previous[0]?.[1]?.slice(0, 10) ?? ""))
        errors.push(`${CHANGELOG}: new entry predates the previous top entry`);
    } catch (error) {
      errors.push(errorMessage(error));
    }
  }
  const oldEntryStart = previous[0]?.index;
  const newSecondStart = sections[1]?.index;
  const priorEntriesPreserved =
    oldEntryStart === undefined
      ? sections.length === 1
      : newSecondStart !== undefined &&
        original.slice(oldEntryStart).trimEnd() ===
          changelog.slice(newSecondStart).trimEnd();
  if (
    !priorEntriesPreserved ||
    previous.some((entry) => entry[1]?.trim() === heading)
  )
    errors.push(
      `${CHANGELOG}: prepend exactly one uniquely titled entry and preserve previous entries`,
    );
  const firstMatch = sections[0];
  const entry = firstMatch
    ? changelog.slice(firstMatch.index + firstMatch[0].length, newSecondStart)
    : "";
  const bullets = entry.split("\n").filter((line) => /^[-*+]\s+\S/.test(line));
  if (!bullets.length)
    errors.push(
      `${CHANGELOG}: expected a bullet for substantive guidance changes`,
    );

  const pack = parsePackManifest(
    await Bun.file(join(root, CODING_PACK, "pack.json")).json(),
  );
  const previousPack = parsePackManifest(
    JSON.parse(before(`${CODING_PACK}/pack.json`)),
  );
  for (const file of topics) {
    const withinPack = file.slice(CODING_PACK.length + 1);
    const content = Bun.file(join(root, file));
    const registered = pack.researchTopics.find(
      (topic) => topic.path === withinPack,
    );
    const prior = previousPack.researchTopics.find(
      (topic) => topic.path === withinPack,
    );
    const exists = await content.exists();
    const slug = basename(file, ".md");
    if (
      !new RegExp(`(?:^|[^\\w-])${RegExp.escape(slug)}(?:$|[^\\w-])`).test(
        entry,
      )
    )
      errors.push(`${CHANGELOG}: new entry does not name ${slug}`);
    if (!exists) {
      if (registered || pack.knowledge.includes(withinPack))
        errors.push(`${file}: deleted topic is still registered`);
      continue;
    }
    if (!registered || !pack.knowledge.includes(withinPack)) {
      errors.push(`${file}: topic must be in knowledge and researchTopics`);
      continue;
    }
    if (
      (prior &&
        (registered.reviewed < prior.reviewed ||
          (registered.reviewed === prior.reviewed &&
            registered.reviewed !== refreshDate))) ||
      (refreshDate && registered.reviewed > refreshDate)
    )
      errors.push(`${file}: reviewed date does not reflect this refresh`);
    try {
      const { metadata, body } = frontmatter(await content.text());
      if (
        !metadata ||
        typeof metadata !== "object" ||
        !("topic" in metadata) ||
        typeof metadata.topic !== "string" ||
        !metadata.topic.trim()
      )
        errors.push(`${file}: missing topic frontmatter`);
      if (
        !/https?:\/\/[^\s,)]+,\s*(?:\d{4}|current)\b|\[(?:heuristic|preference)\]/i.test(
          body,
        )
      )
        errors.push(
          `${file}: expected a dated inline source or an explicit heuristic or preference`,
        );
    } catch (error) {
      errors.push(`${file}: ${errorMessage(error)}`);
    }
  }

  const version = (metadata: unknown): string => {
    if (
      !metadata ||
      typeof metadata !== "object" ||
      !("version" in metadata) ||
      typeof metadata.version !== "string"
    )
      throw new Error("expected a plugin version");
    return metadata.version;
  };
  try {
    const prior = version(JSON.parse(before(PLUGIN_METADATA)));
    const next = version(await Bun.file(join(root, PLUGIN_METADATA)).json());
    if (Bun.semver.order(next, prior) !== 1)
      errors.push(`${PLUGIN_METADATA}: version must increase`);
  } catch (error) {
    errors.push(`${PLUGIN_METADATA}: ${errorMessage(error)}`);
  }
  return errors;
}
