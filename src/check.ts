import { isDeepStrictEqual } from "node:util";
import { lstat, readFile, realpath, stat } from "node:fs/promises";
import { homedir } from "node:os";
import {
  dirname,
  extname,
  isAbsolute,
  join,
  relative,
  resolve,
} from "node:path";
import {
  isOwnerPath,
  matches,
  planInit,
  planUpdate,
  readHarness,
} from "./apply.ts";
import {
  diskFile,
  hasConflictMarkers,
  MANIFEST_PATH,
  safePath,
} from "./files.ts";
import { PACKAGE_ROOT, loadPack } from "./packs.ts";
import { harnessRoot, type RuleOptions } from "./rule-sources.ts";
import { overlayPreferences } from "./overlay.ts";
import {
  changedFiles,
  scanCodeRules,
  subprocessTimeout,
} from "./code-rules.ts";
import {
  parseHarnessManifest,
  parseMaintenance,
  parsePlan,
  relativeFile,
  RESERVED_PATH_PATTERN,
  type InstructionBudget,
} from "./schema.ts";

const CHECKER_TIMEOUT_MS = 30_000;
export interface CheckReport {
  messages: string[];
  errors: string[];
}

async function existingInstructions(
  directory: string,
  paths: string[],
  firstOnly: boolean,
): Promise<string[]> {
  const exists = await stat(directory).then(
    () => true,
    () => false,
  );
  if (!exists) return [];
  const found: string[] = [];
  for (const pattern of paths) {
    for await (const path of new Bun.Glob(pattern).scan({
      cwd: directory,
      absolute: true,
    })) {
      if ((await Bun.file(path).size) === 0) continue;
      found.push(path);
      if (firstOnly) return found;
    }
  }
  return [...new Set(found)].sort();
}

async function instructionChains(
  target: string,
  budget: InstructionBudget,
  tracked: string[] | undefined,
  deadline?: number,
): Promise<Map<string, string[]>> {
  const result = Bun.spawnSync(
    ["git", "-C", target, "rev-parse", "--show-toplevel"],
    { timeout: subprocessTimeout(deadline), killSignal: "SIGKILL" },
  );
  const root =
    result.exitCode === 0
      ? await realpath(result.stdout.toString().trim())
      : target;
  const directories = [target];
  while (directories[0] !== root) {
    const first = directories[0];
    if (!first || dirname(first) === first) break;
    directories.unshift(dirname(first));
  }
  const paths: string[] = [];
  if (budget.globalDirectory) {
    const directory =
      process.env[budget.globalEnvironment ?? ""] ??
      join(homedir(), budget.globalDirectory);
    paths.push(
      ...(await existingInstructions(
        directory,
        budget.globalPaths ?? budget.paths,
        true,
      )),
    );
  }
  for (const directory of directories)
    paths.push(...(await existingInstructions(directory, budget.paths, true)));
  const chains = new Map([[target, paths]]);
  if (!tracked) return chains;

  const candidates = new Set(tracked);
  if (result.exitCode === 0) {
    const listing = Bun.spawnSync(
      [
        "git",
        "-C",
        target,
        "ls-files",
        "-z",
        "--",
        ...budget.paths.map((path) => `*/${path}`),
      ],
      { timeout: subprocessTimeout(deadline), killSignal: "SIGKILL" },
    );
    if (listing.exitCode !== 0)
      throw new Error("Could not list tracked instructions");
    for (const file of listing.stdout.toString().split("\0"))
      candidates.add(file);
  }

  const reserved = new RegExp(RESERVED_PATH_PATTERN);
  const patterns = budget.paths.map((path) => new Bun.Glob(`**/${path}`));
  for (const file of [...candidates].sort()) {
    if (reserved.test(file) || !patterns.some((pattern) => pattern.match(file)))
      continue;
    const directory = dirname(join(target, file));
    if (chains.has(directory)) continue;
    await safePath(target, file);
    const nested = await existingInstructions(directory, budget.paths, true);
    if (!nested.length) continue;
    let parent = dirname(directory);
    while (!chains.has(parent)) {
      nested.unshift(
        ...(await existingInstructions(parent, budget.paths, true)),
      );
      parent = dirname(parent);
    }
    chains.set(directory, [...(chains.get(parent) ?? paths), ...nested]);
  }
  return chains;
}

async function measure(
  path: string,
  unit: InstructionBudget["unit"],
): Promise<number> {
  const file = Bun.file(path);
  if (unit === "bytes") return file.size;
  const content = await file.text();
  if (!content) return 0;
  return content.split("\n").length - Number(content.endsWith("\n"));
}

async function measureBudgets(
  target: string,
  budgets: InstructionBudget[],
  files: string[],
  changed?: Set<string>,
  deadline?: number,
): Promise<CheckReport> {
  const messages: string[] = [];
  const errors: string[] = [];
  for (const budget of budgets) {
    if (budget.scope === "chain") {
      const chains = await instructionChains(
        target,
        budget,
        changed ? undefined : files,
        deadline,
      );
      for (const [directory, paths] of chains) {
        if (changed && !paths.some((path) => changed.has(resolve(path))))
          continue;
        const sizes = await Promise.all(
          paths.map((path) => measure(path, budget.unit)),
        );
        const size = sizes.reduce((sum, size) => sum + size, 0);
        const summary = `${budget.target}: ${size}/${budget.maximum} ${budget.unit} (global + instruction chain)`;
        if (directory === target) messages.push(summary);
        if (size > budget.maximum) {
          const details = paths.map(
            (path, index) => `${path} (${sizes[index]} ${budget.unit})`,
          );
          errors.push(
            `Over budget: ${summary} in ${relative(target, directory) || "."}; ${details.join(", ")}`,
          );
        }
      }
      continue;
    }
    const directories = new Set([
      target,
      ...files.map((path) => join(target, dirname(path))),
    ]);
    for (const directory of directories) {
      for (const path of await existingInstructions(
        directory,
        budget.paths,
        false,
      )) {
        if (changed && !changed.has(resolve(path))) continue;
        const size = await measure(path, budget.unit);
        if (size > budget.maximum)
          errors.push(
            `Over budget: ${budget.target} ${relative(target, path)} ${size}/${budget.maximum} ${budget.unit}; ${budget.description}`,
          );
      }
    }
  }
  return { messages, errors };
}

export async function instructionBudgetReport(
  cwd: string,
  packageRoot = PACKAGE_ROOT,
  options: {
    changedOnly?: boolean;
    harness?: "claude" | "codex";
    overlay?: string;
    deadline?: number;
  } = {},
): Promise<CheckReport> {
  const target = await realpath(cwd);
  const root = await harnessRoot(target);
  if (options.changedOnly) {
    let codexTarget = false;
    if (root) {
      const { manifest, packs } = await readHarness(root, packageRoot);
      codexTarget = packs.some((pack) => {
        const targets = manifest.profile[pack.manifest.targetsField ?? ""];
        return Array.isArray(targets) && targets.includes("codex");
      });
    }
    try {
      const preferences = await overlayPreferences(options.overlay);
      codexTarget ||= preferences.instructionBudget === true;
    } catch {
      // Overlay diagnostics are reported separately; a broken overlay cannot disable a harness budget.
    }
    if (!codexTarget) return { messages: [], errors: [] };
    const git = Bun.spawnSync(
      ["git", "-C", target, "rev-parse", "--show-toplevel"],
      {
        timeout: subprocessTimeout(options.deadline),
        killSignal: "SIGKILL",
      },
    );
    if (git.exitCode !== 0) return { messages: [], errors: [] };
    const gitRoot = await realpath(git.stdout.toString().trim());
    const changed = new Set(
      (await changedFiles(gitRoot, options.deadline)).map((path) =>
        resolve(gitRoot, path),
      ),
    );
    const coding = await loadPack("coding", packageRoot);
    const budget = coding.manifest.instructionBudgets?.find(
      (budget) => budget.target === "codex" && budget.scope === "chain",
    );
    if (!budget) return { messages: [], errors: [] };
    return measureBudgets(target, [budget], [], changed, options.deadline);
  }
  if (!root) return { messages: [], errors: [] };
  const { manifest, packs } = await readHarness(root, packageRoot);
  const messages: string[] = [];
  const budgets: InstructionBudget[] = [];
  for (const pack of packs) {
    const selected = manifest.profile[pack.manifest.targetsField ?? ""];
    const targets: unknown[] = Array.isArray(selected) ? selected : [];
    for (const target of targets) {
      if (
        !(pack.manifest.instructionBudgets ?? []).some(
          (budget) => budget.target === target,
        )
      )
        messages.push(`${target}: no numeric instruction budget declared`);
    }
    budgets.push(
      ...(pack.manifest.instructionBudgets ?? []).filter((budget) =>
        targets.includes(budget.target),
      ),
    );
  }
  const report = await measureBudgets(
    target,
    budgets,
    Object.keys(manifest.files),
  );
  return { messages: [...messages, ...report.messages], errors: report.errors };
}

export async function check(
  targetPath: string,
  packageRoot = PACKAGE_ROOT,
  options: RuleOptions = {},
): Promise<CheckReport> {
  const target = resolve(targetPath);
  const messages: string[] = [];
  const errors: string[] = [];
  try {
    const { manifest, packs } = await readHarness(target, packageRoot);
    messages.push("Manifest valid");
    for (const [path, record] of Object.entries(manifest.files)) {
      const current = await diskFile(await safePath(target, path));
      if (!matches(current, record)) {
        const owner = record.mode === "owner" || isOwnerPath(path, packs);
        const report = owner ? errors : messages;
        report.push(
          `Drift: ${path} (${current.kind === "missing" ? "deleted" : "changed"})${owner ? "; owner approval required" : "; managed file"}`,
        );
      }
      if (current.kind !== "file") continue;
      if (hasConflictMarkers(current.content))
        errors.push(`Unresolved conflict markers: ${path}`);
      if (extname(path).toLowerCase() !== ".json") continue;
      try {
        const input: unknown = JSON.parse(current.content);
        if (path === ".harness/maintenance.json") parseMaintenance(input);
      } catch (error) {
        errors.push(
          `Invalid JSON: ${path}: ${error instanceof Error ? error.message : String(error)}`,
        );
      }
    }
    for (const pack of packs) {
      if (!pack.profileValidator.Check(manifest.profile))
        errors.push(
          `Profile behind pack ${pack.manifest.version} (${pack.manifest.name}): run update`,
        );
      for (const checker of pack.manifest.checkers) {
        try {
          const command = await safePath(await realpath(pack.root), checker);
          if (!(await lstat(command)).isFile())
            throw new Error("checker must be a regular file, not a symlink");
          const argv = [".ts", ".js", ".mjs", ".cjs", ".mts", ".tsx"].includes(
            extname(command).toLowerCase(),
          )
            ? [process.execPath, command]
            : [command];
          const result = Bun.spawnSync(argv, {
            cwd: target,
            timeout: CHECKER_TIMEOUT_MS,
          });
          const summary = `Checker ${pack.manifest.name}/${checker}: exit ${result.exitCode}`;
          messages.push(summary);
          const output = result.stdout.toString() + result.stderr.toString();
          if (output.trim()) messages.push(output.trim());
          if (result.exitCode !== 0) errors.push(summary);
        } catch (error) {
          errors.push(
            `Checker ${pack.manifest.name}/${checker}: ${error instanceof Error ? error.message : String(error)}`,
          );
        }
      }
    }
    const budget = await instructionBudgetReport(target, packageRoot);
    messages.push(...budget.messages);
    errors.push(...budget.errors);
    const scan = await scanCodeRules(target, { ...options, packageRoot });
    messages.push(...scan.messages);
    errors.push(...scan.errors, ...scan.failures);
    if (errors.length === 0) messages.push("Check passed");
  } catch (error) {
    errors.push(error instanceof Error ? error.message : String(error));
  }
  return { messages, errors };
}

async function importsAgents(content: string): Promise<boolean> {
  const { Parser } = await import("commonmark");
  const lines = content.split(/\r\n?|\n/);
  const walker = new Parser().parse(content).walker();
  let event;
  while ((event = walker.next())) {
    const { node, entering } = event;
    if (!entering || (node.type !== "paragraph" && node.type !== "heading"))
      continue;
    const [[start], [end]] = node.sourcepos;
    if (lines.slice(start - 1, end).includes("@AGENTS.md")) return true;
  }
  return false;
}

export async function checkAppliedPlan(
  operation: "init" | "update",
  targetPath: string,
  planPath: string,
  beforePath: string,
  preservedPaths: string[],
): Promise<string[]> {
  const target = await realpath(targetPath);
  const before = await realpath(beforePath);
  if (before === target) throw new Error("Use a separate pre-apply snapshot");
  const { manifest, packs } = await readHarness(target);
  const packName = parsePlan(await Bun.file(planPath).json()).pack;
  const options = { target: before, planPath, packName };
  const expected = await (operation === "init"
    ? planInit(options)
    : planUpdate(options));
  const errors = [...(await check(target)).errors];
  for (const path of expected.report.conflicts)
    errors.push(`${path}: expected a merge conflict`);

  const writes = new Map(expected.writes.map((entry) => [entry.path, entry]));
  for (const path of new Set([
    MANIFEST_PATH,
    ...expected.paths,
    ...writes.keys(),
    ...preservedPaths,
  ])) {
    try {
      const actual = await diskFile(await safePath(target, path));
      const write = writes.get(path);
      if (write) {
        const expectedManifest =
          path === MANIFEST_PATH && "content" in write
            ? parseHarnessManifest(JSON.parse(write.content))
            : undefined;
        const sameFile =
          "content" in write &&
          actual.kind === "file" &&
          actual.content === write.content;
        const sameLink =
          "symlink" in write &&
          actual.kind === "symlink" &&
          actual.target === write.symlink;
        const matchesWrite = expectedManifest
          ? isDeepStrictEqual(manifest, {
              ...expectedManifest,
              generatedAt: manifest.generatedAt,
            })
          : sameFile || sameLink;
        if (!matchesWrite) errors.push(`${path}: differs from applied plan`);
        if (!preservedPaths.includes(path)) continue;
      }
      const previous = await diskFile(await safePath(before, path));
      const sameBytes =
        actual.kind !== "file" ||
        previous.kind !== "file" ||
        (await readFile(join(target, path))).equals(
          await readFile(join(before, path)),
        );
      if (!isDeepStrictEqual(actual, previous) || !sameBytes)
        errors.push(`${path}: expected pre-apply state to be preserved`);
    } catch (error) {
      errors.push(error instanceof Error ? error.message : String(error));
    }
  }

  if (operation === "init") {
    const claudeSelected = packs.some(({ manifest: pack }) => {
      const targets = manifest.profile[pack.targetsField ?? ""];
      return (
        Array.isArray(targets) &&
        targets.some(
          (target) => target === "claude" || target === "claude-code",
        )
      );
    });
    if (claudeSelected) {
      const instructions = await diskFile(await safePath(target, "AGENTS.md"));
      const link = await diskFile(await safePath(target, "CLAUDE.md"));
      const symlink =
        link.kind === "symlink" &&
        !isAbsolute(link.target) &&
        resolve(target, link.target) === join(target, "AGENTS.md");
      const imported =
        link.kind === "file" && (await importsAgents(link.content));
      if (instructions.kind !== "file" || !(symlink || imported))
        errors.push(
          "CLAUDE.md: expected a symlink to canonical AGENTS.md or a standalone @AGENTS.md import",
        );
    }
  }
  return errors;
}

export async function runAppliedPlanChecker(
  operation: "init" | "update",
  args: string[],
) {
  try {
    const [target, plan, before, ...preserved] = args;
    if (!target || !plan || !before)
      throw new Error(
        "Expected <target> <plan.json> <before-dir> [preserved-relative-path ...]",
      );
    const errors = await checkAppliedPlan(
      operation,
      target,
      plan,
      before,
      preserved.map((path) => relativeFile(path, "preserved path")),
    );
    for (const error of errors) console.error(error);
    process.exitCode = Number(errors.length > 0);
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  }
}
