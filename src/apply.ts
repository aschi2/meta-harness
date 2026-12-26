import {
  mergeHookSettings,
  hookRegistrationPaths,
} from "./hook-registration.ts";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { extname, join, resolve } from "node:path";
import { isDeepStrictEqual } from "node:util";
import {
  applyWrites,
  assertReady,
  BASELINE_DIRECTORY,
  diskFile,
  hash,
  hasConflictMarkers,
  MANIFEST_PATH,
  safePath,
  symlinkDestination,
  type DiskFile,
  type Write,
} from "./files.ts";
import {
  knowledgeEntry,
  loadPack,
  loadPlan,
  PACKAGE_ROOT,
  type LoadedPack,
} from "./packs.ts";
import {
  HARNESS_PARTS,
  parseHarnessManifest,
  type FileRecord,
  type FileMode,
  type HarnessManifest,
  type HarnessParts,
  type Plan,
} from "./schema.ts";

export interface ApplyOptions {
  planPath: string;
  target: string;
  packageRoot?: string;
  overlay?: string;
}
interface PreparedFile {
  path: string;
  content: string;
  adopted: boolean;
  mode: FileMode;
  parts: Plan["files"][number]["parts"];
}
interface PreparedLink {
  path: string;
  target: string;
  adopted: boolean;
  mode: FileMode;
  parts: Plan["symlinks"][number]["parts"];
}
export interface ApplyReport {
  messages: string[];
  conflicts: string[];
}

export async function readHarness(target: string, packageRoot = PACKAGE_ROOT) {
  await assertReady(target);
  const path = await safePath(target, MANIFEST_PATH);
  const state = await diskFile(path);
  if (state.kind === "missing")
    throw new Error(
      `${target}: not a harness yet; run harness-new or meta-harness init first`,
    );
  if (state.kind !== "file")
    throw new Error(`${MANIFEST_PATH}: expected a regular manifest file`);
  const manifest = parseHarnessManifest(JSON.parse(state.content));
  const sources = [
    ...(manifest.packs ?? [{ name: "coding", version: "legacy" }]),
  ];
  if (!sources.some((source) => source.name === "base"))
    sources.push({ name: "base", version: "implicit" });
  const packs = await Promise.all(
    sources.map((source) => loadPack(source.name, packageRoot)),
  );
  return { manifest, packs };
}

export function isOwnerPath(path: string, packs: LoadedPack[]): boolean {
  return packs.some((pack) =>
    (pack.manifest.ownerPaths ?? []).some(
      (owner) => owner.toLowerCase() === path.toLowerCase(),
    ),
  );
}

async function prepare(
  plan: Plan,
  pack: LoadedPack,
  target: string,
  packs = [pack],
) {
  const mode = (
    entry: Plan["files"][number] | Plan["symlinks"][number],
  ): FileMode =>
    isOwnerPath(entry.path, packs) ? "owner" : (entry.mode ?? "managed");
  const files: PreparedFile[] = [];
  for (const file of plan.files) {
    await safePath(target, file.path);
    if ("content" in file) {
      files.push({ ...file, adopted: file.adopted ?? false, mode: mode(file) });
      continue;
    }
    if (!pack.manifest.templates.includes(file.template))
      throw new Error(`${file.template}: template is not declared by pack`);
    const template = await Bun.file(join(pack.root, file.template)).text();
    const isJson = extname(file.path).toLowerCase() === ".json";
    const content = template.replace(
      /{{([^{}]*)}}/g,
      (_, placeholder: string) => {
        const name = placeholder.trim();
        if (!Object.hasOwn(file.variables, name))
          throw new Error(`${file.path}: missing template variable ${name}`);
        const value = file.variables[name] ?? "";
        return isJson ? JSON.stringify(value).slice(1, -1) : value;
      },
    );
    files.push({
      path: file.path,
      content,
      parts: file.parts,
      adopted: file.adopted ?? false,
      mode: mode(file),
    });
  }
  if (plan.hooks) {
    for (const path of hookRegistrationPaths(plan.profile)) {
      if (
        plan.symlinks.some(
          (link) => link.path.toLowerCase() === path.toLowerCase(),
        )
      )
        throw new Error(`${path}: hook settings cannot be a planned symlink`);
      const entry = files.find(
        (file) => file.path.toLowerCase() === path.toLowerCase(),
      );
      if (entry && entry.path !== path)
        throw new Error(
          `${entry.path}: hook settings path conflicts with ${path}`,
        );
      if (entry && entry.mode !== "managed")
        throw new Error(`${path}: hook settings must use managed mode`);
      const current = await diskFile(await safePath(target, path));
      if (current.kind === "symlink")
        throw new Error(`${path}: hook settings must be a regular file`);
      const harness = path.startsWith(".claude/") ? "claude" : "codex";
      const content = mergeHookSettings(
        entry?.content ??
          (current.kind === "file" ? current.content : undefined),
        harness,
      );
      if (entry) {
        entry.content = content;
        entry.parts = [
          ...new Set([...entry.parts, "checks" as const, "loop" as const]),
        ];
      } else {
        files.push({
          path,
          content,
          adopted: false,
          mode: "managed",
          parts: ["checks", "loop"],
        });
      }
    }
  }
  const symlinks: PreparedLink[] = [];
  for (const link of plan.symlinks) {
    await safePath(target, link.path);
    symlinkDestination(target, link.path, link.target);
    symlinks.push({
      ...link,
      adopted: link.adopted ?? false,
      mode: mode(link),
    });
  }
  const linkMap = new Map(symlinks.map((link) => [link.path, link]));
  const filePaths = new Set(files.map((file) => file.path));
  for (const link of symlinks) {
    const visited = new Set([link.path]);
    let destination = symlinkDestination(target, link.path, link.target);
    let next = linkMap.get(destination);
    while (next) {
      if (visited.has(destination))
        throw new Error(`${link.path}: symlink cycle`);
      visited.add(destination);
      destination = symlinkDestination(target, next.path, next.target);
      next = linkMap.get(destination);
    }
    if (filePaths.has(destination)) continue;
    const state = await diskFile(await safePath(target, destination));
    if (state.kind !== "file")
      throw new Error(
        `${link.path}: symlink target must be a planned or existing regular file`,
      );
  }
  return { files, symlinks };
}

export function matches(state: DiskFile, record: FileRecord): boolean {
  if ("sha256" in record)
    return state.kind === "file" && hash(state.content) === record.sha256;
  return state.kind === "symlink" && state.target === record.symlink;
}

async function newManifest(
  pack: LoadedPack,
  plan: Plan,
  packageRoot: string,
  old?: HarnessManifest,
): Promise<HarnessManifest> {
  const metadata: unknown = await Bun.file(
    join(packageRoot, "package.json"),
  ).json();
  if (
    typeof metadata !== "object" ||
    metadata === null ||
    !("version" in metadata) ||
    typeof metadata.version !== "string"
  )
    throw new Error("Invalid package version");
  const versions = new Map(
    (old?.packs ?? []).map((source) => [source.name, source]),
  );
  const base = await loadPack("base", packageRoot);
  versions.set("base", { name: "base", version: base.manifest.version });
  versions.set(pack.manifest.name, {
    name: pack.manifest.name,
    version: pack.manifest.version,
  });
  return {
    ...old,
    metaHarnessVersion: metadata.version,
    kbEntry: await knowledgeEntry(pack),
    generatedAt: new Date().toISOString(),
    profile: plan.profile,
    files: old?.files ?? {},
    parts: structuredClone(old?.parts) ?? {
      context: [],
      knowledge: [],
      actions: [],
      checks: [],
      loop: [],
    },
    packs: [...versions.values()],
  };
}

function setParts(
  mapping: HarnessParts,
  path: string,
  parts: Plan["files"][number]["parts"],
): void {
  for (const part of HARNESS_PARTS) {
    mapping[part] = mapping[part].filter((entry) => entry !== path);
    if (parts.some((value) => value === part)) mapping[part].push(path);
  }
}

export async function init(
  options: ApplyOptions & { packName: string },
): Promise<ApplyReport> {
  const result = await planInit(options);
  await applyWrites(resolve(options.target), result.writes);
  return result.report;
}

export async function planInit(options: ApplyOptions & { packName: string }) {
  const target = resolve(options.target);
  const packageRoot = options.packageRoot ?? PACKAGE_ROOT;
  await assertReady(target);
  if ((await diskFile(join(target, MANIFEST_PATH))).kind !== "missing")
    throw new Error("Harness already initialized; use update");
  const { plan, pack } = await loadPlan(
    options.planPath,
    packageRoot,
    options.packName,
    options.overlay,
  );
  const prepared = await prepare(plan, pack, target);
  for (const entry of [...prepared.files, ...prepared.symlinks]) {
    const current = await diskFile(join(target, entry.path));
    if (current.kind !== "missing" && !entry.adopted)
      throw new Error(
        `${entry.path}: refusing to overwrite an existing file without adopted: true`,
      );
  }
  const manifest = await newManifest(pack, plan, packageRoot);
  const records = new Map<string, FileRecord>();
  const parts = manifest.parts;
  if (!parts) throw new Error("Missing parts mapping");
  const writes: Write[] = [];
  const messages: string[] = [];
  const seeds: string[] = [];
  for (const entry of [...prepared.files, ...prepared.symlinks]) {
    const current = await diskFile(await safePath(target, entry.path));
    const preserve = entry.mode !== "managed" && current.kind !== "missing";
    const desired =
      "content" in entry
        ? { path: entry.path, content: entry.content }
        : { path: entry.path, symlink: entry.target };
    if (!preserve) writes.push(desired);
    if (entry.mode === "seed") {
      seeds.push(entry.path);
    } else {
      const generated =
        "content" in entry
          ? ({ kind: "file", content: entry.content } as const)
          : ({ kind: "symlink", target: entry.target } as const);
      const approved = preserve ? current : generated;
      const mode = entry.mode === "owner" ? { mode: "owner" as const } : {};
      if (approved.kind === "file") {
        records.set(entry.path, { sha256: hash(approved.content), ...mode });
        writes.push({
          path: `${BASELINE_DIRECTORY}/${entry.path}`,
          content: approved.content,
        });
      } else if (approved.kind === "symlink") {
        records.set(entry.path, { symlink: approved.target, ...mode });
      }
    }
    setParts(parts, entry.path, entry.parts);
    messages.push(`${preserve ? "Adopted" : "Wrote"} ${entry.path}`);
  }
  if (seeds.length) manifest.seedFiles = seeds;
  manifest.files = Object.fromEntries(records);
  parseHarnessManifest(manifest);
  writes.push({
    path: MANIFEST_PATH,
    content: `${JSON.stringify(manifest, null, 2)}\n`,
  });
  return {
    writes,
    report: { messages, conflicts: [] },
    paths: [...prepared.files, ...prepared.symlinks].map((entry) => entry.path),
  };
}

async function merge(base: string, current: string, next: string) {
  const directory = await mkdtemp(join(tmpdir(), "meta-harness-merge-"));
  try {
    const paths = ["current", "base", "new"].map((name) =>
      join(directory, name),
    );
    await Promise.all(
      [current, base, next].map((content, index) =>
        writeFile(paths[index] ?? "", content),
      ),
    );
    const result = Bun.spawnSync([
      "git",
      "merge-file",
      "-p",
      "-L",
      "current",
      "-L",
      "baseline",
      "-L",
      "new",
      ...paths,
    ]);
    const validExit =
      result.exitCode !== null &&
      Number.isInteger(result.exitCode) &&
      result.exitCode >= 0 &&
      result.exitCode <= 127 &&
      !result.signalCode;
    if (!validExit)
      throw new Error(
        `git merge-file failed (exit ${result.exitCode}, signal ${result.signalCode ?? "none"}): ${result.stderr.toString()}`,
      );
    return {
      content: result.stdout.toString(),
      conflict: result.exitCode !== 0,
    };
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
}

type EntryChange =
  | { kind: "applied"; writes: Write[]; record: FileRecord; message: string }
  | { kind: "conflict"; writes: Write[]; message: string };

function regularChange(
  entry: PreparedFile,
  content: string,
  message: string,
): EntryChange {
  return {
    kind: "applied",
    message,
    record: { sha256: hash(content) },
    writes: [
      { path: entry.path, content },
      { path: `${BASELINE_DIRECTORY}/${entry.path}`, content: entry.content },
    ],
  };
}

async function entryChange(
  entry: PreparedFile | PreparedLink,
  current: DiskFile,
  previous: FileRecord | undefined,
  target: string,
): Promise<EntryChange> {
  const typeConflict: EntryChange = {
    kind: "conflict",
    writes: [],
    message: `Conflict: ${entry.path} changed type or symlink target; left untouched`,
  };
  const unchanged = (record: FileRecord): EntryChange => ({
    kind: "applied",
    writes: [],
    record,
    message: `Unchanged ${entry.path}`,
  });
  if ("target" in entry) {
    if (previous && !matches(current, previous)) return typeConflict;
    if (
      previous &&
      current.kind === "symlink" &&
      current.target === entry.target
    )
      return unchanged(previous);
    return {
      kind: "applied",
      writes: [{ path: entry.path, symlink: entry.target }],
      record: { symlink: entry.target },
      message: `Linked ${entry.path} -> ${entry.target}`,
    };
  }
  if (!previous)
    return regularChange(entry, entry.content, `Wrote ${entry.path}`);
  if (!("sha256" in previous)) {
    if (!matches(current, previous)) return typeConflict;
    return regularChange(
      entry,
      entry.content,
      `Replaced unchanged ${entry.path}`,
    );
  }
  if (current.kind !== "file") return typeConflict;
  const baseline = await diskFile(
    await safePath(target, `${BASELINE_DIRECTORY}/${entry.path}`),
  );
  if (baseline.kind !== "file") {
    if (matches(current, previous))
      return regularChange(
        entry,
        entry.content,
        `Replaced unchanged ${entry.path} (baseline recreated)`,
      );
    return {
      kind: "conflict",
      writes: [],
      message: `Conflict: ${entry.path} has user edits and no regular baseline; left untouched`,
    };
  }
  if (baseline.content === entry.content && matches(current, previous))
    return unchanged(previous);
  if (current.content === baseline.content)
    return regularChange(
      entry,
      entry.content,
      `Replaced unchanged ${entry.path}`,
    );
  if (hasConflictMarkers(current.content)) {
    return {
      kind: "conflict",
      writes: [],
      message: `Conflict: ${entry.path} still has unresolved markers; left untouched`,
    };
  }
  const result = await merge(baseline.content, current.content, entry.content);
  if (result.conflict)
    return {
      kind: "conflict",
      writes: [
        { path: entry.path, content: result.content },
        { path: `${BASELINE_DIRECTORY}/${entry.path}`, content: entry.content },
      ],
      message: `Conflict: ${entry.path} (conflict markers written; generator baseline advanced)`,
    };
  return regularChange(entry, result.content, `Merged ${entry.path}`);
}

export async function update(options: ApplyOptions): Promise<ApplyReport> {
  const result = await planUpdate(options);
  if (result.writes.length)
    await applyWrites(resolve(options.target), result.writes);
  return result.report;
}

export async function planUpdate(options: ApplyOptions) {
  const target = resolve(options.target);
  const packageRoot = options.packageRoot ?? PACKAGE_ROOT;
  const { manifest: old, packs } = await readHarness(target, packageRoot);
  const { plan, pack } = await loadPlan(
    options.planPath,
    packageRoot,
    undefined,
    options.overlay,
  );
  const prepared = await prepare(plan, pack, target, [...packs, pack]);
  const manifest = await newManifest(pack, plan, packageRoot, old);
  const records = new Map(Object.entries(old.files));
  for (const [path, record] of records) {
    if (isOwnerPath(path, [...packs, pack]))
      records.set(path, { ...record, mode: "owner" });
  }
  const seeds = new Set(old.seedFiles ?? []);
  const parts = manifest.parts;
  if (!parts) throw new Error("Missing parts mapping");
  const deleted = new Set(old.deleted ?? []);
  const writes: Write[] = [];
  const messages: string[] = [];
  const conflicts: string[] = [];
  const plannedPaths = new Set(
    [...prepared.files, ...prepared.symlinks].map((entry) => entry.path),
  );
  for (const [path, record] of records) {
    if (plannedPaths.has(path) || record.mode === "owner") continue;
    const current = await diskFile(await safePath(target, path));
    if (current.kind !== "missing") continue;
    records.delete(path);
    deleted.add(path);
    setParts(parts, path, []);
    messages.push(`Deleted by user; kept absent: ${path}`);
  }
  for (const entry of [...prepared.files, ...prepared.symlinks]) {
    const previous = records.get(entry.path);
    const owner = entry.mode === "owner" || previous?.mode === "owner";
    if (!owner && (entry.mode === "seed" || seeds.has(entry.path))) {
      records.delete(entry.path);
      seeds.add(entry.path);
      deleted.delete(entry.path);
      setParts(parts, entry.path, entry.parts);
      messages.push(`Seed left untouched: ${entry.path}`);
      continue;
    }
    const current = await diskFile(await safePath(target, entry.path));
    if (owner && previous) {
      records.set(entry.path, { ...previous, mode: "owner" });
      setParts(parts, entry.path, entry.parts);
      messages.push(`Owner file left untouched: ${entry.path}`);
      continue;
    }
    if (owner && seeds.has(entry.path)) {
      throw new Error(
        `${entry.path}: seed cannot become owner without an approved baseline; initialize an owner file explicitly`,
      );
    }
    if (owner && current.kind !== "missing") {
      if (!entry.adopted)
        throw new Error(
          `${entry.path}: existing untracked file requires adopted: true`,
        );
      if (current.kind === "file") {
        records.set(entry.path, {
          sha256: hash(current.content),
          mode: "owner",
        });
        writes.push({
          path: `${BASELINE_DIRECTORY}/${entry.path}`,
          content: current.content,
        });
      } else {
        records.set(entry.path, { symlink: current.target, mode: "owner" });
      }
      setParts(parts, entry.path, entry.parts);
      messages.push(`Adopted owner file: ${entry.path}`);
      continue;
    }
    if ((previous || deleted.has(entry.path)) && current.kind === "missing") {
      deleted.add(entry.path);
      records.delete(entry.path);
      setParts(parts, entry.path, []);
      messages.push(`Deleted by user; kept absent: ${entry.path}`);
      continue;
    }
    if (!previous && current.kind !== "missing" && !entry.adopted)
      throw new Error(
        `${entry.path}: existing untracked file requires adopted: true`,
      );
    deleted.delete(entry.path);
    const change = await entryChange(entry, current, previous, target);
    writes.push(...change.writes);
    messages.push(change.message);
    if (change.kind === "conflict") {
      conflicts.push(entry.path);
      continue;
    }
    records.set(
      entry.path,
      owner ? { ...change.record, mode: "owner" } : change.record,
    );
    setParts(parts, entry.path, entry.parts);
  }
  manifest.files = Object.fromEntries(records);
  if (deleted.size || old.deleted) manifest.deleted = [...deleted].sort();
  if (seeds.size || old.seedFiles) manifest.seedFiles = [...seeds].sort();
  parseHarnessManifest(manifest);
  if (
    !isDeepStrictEqual(manifest, { ...old, generatedAt: manifest.generatedAt })
  )
    writes.push({
      path: MANIFEST_PATH,
      content: `${JSON.stringify(manifest, null, 2)}\n`,
    });
  const paths = [
    ...Object.keys(old.files),
    ...(old.seedFiles ?? []),
    ...deleted,
    ...plannedPaths,
  ];
  return { writes, report: { messages, conflicts }, paths };
}
