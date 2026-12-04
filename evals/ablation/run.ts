import { cp, mkdir, mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { createHash } from "node:crypto";
import Type from "typebox";
import Schema from "typebox/schema";
import { init } from "../../src/apply.ts";
import {
  MaintenanceUserSchema,
  parseMaintenanceUser,
  parseHarnessManifest,
} from "../../src/schema.ts";
import {
  execute,
  readRegularFile,
  acquireRoleLock,
  appendRecord,
} from "../../src/maintenance-runtime.ts";

const DEFAULT_RUNS = 3;
const MINUTE_MS = 60_000;
const VERIFY_TIMEOUT_MS = MINUTE_MS;
const FIXTURES = join(import.meta.dir, "fixtures");
const slug = Type.String({ pattern: "^[a-z0-9]+(?:-[a-z0-9]+)*$" });
const configValidator = Schema.Compile(
  Type.Object(
    {
      agent: MaintenanceUserSchema.properties.agent,
      timeoutMinutes: Type.Number({ exclusiveMinimum: 0, maximum: 1440 }),
      fixture: slug,
    },
    { additionalProperties: false },
  ),
);
const casesValidator = Schema.Compile(
  Type.Array(
    Type.Object(
      {
        id: slug,
        prompt: Type.String({ minLength: 1 }),
      },
      { additionalProperties: false },
    ),
    { minItems: 1 },
  ),
);
export type Config = ReturnType<typeof configValidator.Parse>;
export type Arm = "with" | "without";
export interface PlannedRun {
  caseId: string;
  arm: Arm;
  run: number;
  prompt: string;
}
export interface Options {
  runs?: number;
  caseId?: string;
  arm?: Arm;
  out?: string;
  dryRun?: boolean;
}
export interface RecordResult {
  caseId: string;
  arm: Arm;
  run: number;
  passed: boolean;
  durationMs: number;
  diffLines: number;
  tokens: number | null;
  turns: number | null;
  costUsd: number | null;
  agentExitCode: number | null;
  verifyExitCode: number | null;
  error: string | null;
}
const recordValidator = Schema.Compile(
  Type.Object(
    {
      caseId: slug,
      arm: Type.Union([Type.Literal("with"), Type.Literal("without")]),
      run: Type.Integer({ minimum: 1 }),
      passed: Type.Boolean(),
      durationMs: Type.Number({ minimum: 0 }),
      diffLines: Type.Integer({ minimum: 0 }),
      tokens: Type.Union([Type.Number({ minimum: 0 }), Type.Null()]),
      turns: Type.Union([Type.Number({ minimum: 0 }), Type.Null()]),
      costUsd: Type.Union([Type.Number({ minimum: 0 }), Type.Null()]),
      agentExitCode: Type.Union([Type.Integer(), Type.Null()]),
      verifyExitCode: Type.Union([Type.Integer(), Type.Null()]),
      error: Type.Union([Type.String(), Type.Null()]),
    },
    { additionalProperties: false },
  ),
);

export function parseConfig(value: unknown): Config {
  if (!configValidator.Check(value))
    throw new Error("Invalid experiment config");
  const config = configValidator.Parse(value);
  parseMaintenanceUser({ agent: config.agent });
  return config;
}

export async function plan(
  config: Config,
  options: Options = {},
): Promise<PlannedRun[]> {
  const runs = options.runs ?? DEFAULT_RUNS;
  if (!Number.isSafeInteger(runs) || runs < 1)
    throw new Error("runs must be a positive integer");
  const input: unknown = JSON.parse(
    await readFile(join(FIXTURES, config.fixture, "cases.json"), "utf8"),
  );
  if (!casesValidator.Check(input)) throw new Error("Invalid fixture cases");
  const cases = casesValidator.Parse(input);
  if (new Set(cases.map((entry) => entry.id)).size !== cases.length)
    throw new Error("Duplicate case id");
  if (options.caseId && !cases.some((entry) => entry.id === options.caseId))
    throw new Error("Unknown case id");
  const arms: Arm[] = options.arm ? [options.arm] : ["without", "with"];
  return cases
    .filter((entry) => !options.caseId || entry.id === options.caseId)
    .flatMap((entry) =>
      Array.from({ length: runs }, (_, index) =>
        arms.map((arm) => ({
          caseId: entry.id,
          prompt: entry.prompt,
          arm,
          run: index + 1,
        })),
      ).flat(),
    );
}

function key(entry: Pick<PlannedRun, "caseId" | "arm" | "run">) {
  return `${entry.caseId}/${entry.arm}/${entry.run}`;
}

export async function readRecords(out: string): Promise<RecordResult[]> {
  const content = await readRegularFile(join(out, "runs.jsonl"));
  if (!content) return [];
  const records = new Map<string, RecordResult>();
  const lines = content.split("\n");
  for (const [index, line] of lines.entries()) {
    if (!line.trim()) continue;
    try {
      const value: unknown = JSON.parse(line);
      if (!recordValidator.Check(value)) throw new Error("Invalid run record");
      const record = recordValidator.Parse(value);
      records.set(key(record), record);
    } catch (error) {
      if (index === lines.length - 1) break;
      throw error;
    }
  }
  return [...records.values()];
}

export function expandAgent(
  argv: string[],
  values: { prompt_file: string; worktree: string; metrics_file: string },
) {
  return argv.map((argument) =>
    argument.replace(
      /\{(prompt_file|worktree|metrics_file)\}/g,
      (placeholder, name: string) => {
        if (name === "prompt_file") return values.prompt_file;
        if (name === "worktree") return values.worktree;
        if (name === "metrics_file") return values.metrics_file;
        return placeholder;
      },
    ),
  );
}

async function metrics(path: string) {
  const empty = { tokens: null, turns: null, costUsd: null };
  try {
    const content = await readRegularFile(path);
    const value: unknown = JSON.parse(content ?? "null");
    if (!value || typeof value !== "object") return empty;
    const number = (input: unknown) =>
      typeof input === "number" && Number.isFinite(input) && input >= 0
        ? input
        : null;
    return {
      tokens: number("tokens" in value ? value.tokens : null),
      turns: number("turns" in value ? value.turns : null),
      costUsd: number("costUsd" in value ? value.costUsd : null),
    };
  } catch {
    return empty;
  }
}

async function git(cwd: string, ...args: string[]) {
  const result = await execute(["git", ...args], cwd);
  if (result.exitCode !== 0) throw new Error(result.stderr);
  return result.stdout;
}

async function runOne(
  config: Config,
  entry: PlannedRun,
  source: string,
  fixture: string,
  out: string,
): Promise<RecordResult> {
  const directory = await mkdtemp(join(tmpdir(), "harness-ablation-run-"));
  const worktree = join(directory, "repo");
  const prompt_file = join(directory, "prompt.txt");
  const metrics_file = join(directory, "metrics.json");
  const result: RecordResult = {
    caseId: entry.caseId,
    arm: entry.arm,
    run: entry.run,
    passed: false,
    durationMs: 0,
    diffLines: 0,
    tokens: null,
    turns: null,
    costUsd: null,
    agentExitCode: null,
    verifyExitCode: null,
    error: null,
  };
  try {
    await cp(source, worktree, { recursive: true });
    await git(worktree, "init", "--quiet");
    await git(worktree, "add", "--all");
    await git(
      worktree,
      "-c",
      "user.name=Fixture",
      "-c",
      "user.email=fixture@example.invalid",
      "commit",
      "--quiet",
      "-m",
      "Fixture baseline",
    );
    const baseline = (await git(worktree, "rev-parse", "HEAD")).trim();
    await Bun.write(prompt_file, entry.prompt);
    const started = performance.now();
    try {
      const agent = await execute(
        expandAgent(config.agent, { prompt_file, worktree, metrics_file }),
        worktree,
        { signal: AbortSignal.timeout(config.timeoutMinutes * MINUTE_MS) },
      );
      result.agentExitCode = agent.exitCode;
      await Bun.write(
        join(out, `${entry.caseId}-${entry.arm}-${entry.run}.agent.log`),
        agent.stdout + agent.stderr,
      );
    } catch (error) {
      result.error = String(error);
    }
    result.durationMs = performance.now() - started;
    Object.assign(result, await metrics(metrics_file));
    await git(worktree, "add", "--all");
    const diff = await git(worktree, "diff", "--cached", "--numstat", baseline);
    result.diffLines = diff
      .trim()
      .split("\n")
      .reduce((sum, line) => {
        const [added, removed] = line.split("\t");
        return sum + (Number(added) || 0) + (Number(removed) || 0);
      }, 0);
    const verify = join(worktree, ".ablation-verify");
    await rm(verify, { recursive: true, force: true });
    await cp(join(fixture, "verify"), verify, { recursive: true });
    await Bun.write(
      join(verify, `${entry.caseId}.test.ts`),
      await readFile(join(verify, `${entry.caseId}.test.ts.txt`)),
    );
    const checked = await execute(
      [process.execPath, "test", join(verify, `${entry.caseId}.test.ts`)],
      worktree,
      { signal: AbortSignal.timeout(VERIFY_TIMEOUT_MS) },
    );
    result.verifyExitCode = checked.exitCode;
    result.passed =
      result.agentExitCode === 0 &&
      checked.exitCode === 0 &&
      result.error === null;
    await Bun.write(
      join(out, `${entry.caseId}-${entry.arm}-${entry.run}.verify.log`),
      checked.stdout + checked.stderr,
    );
  } catch (error) {
    result.error = String(error);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
  return result;
}

export async function runExperiment(configPath: string, options: Options = {}) {
  const config = parseConfig(JSON.parse(await readFile(configPath, "utf8")));
  const planned = await plan(config, options);
  const out = resolve(options.out ?? "ablation-results");
  let completed = await readRecords(out);
  let pending = planned.filter(
    (entry) => !completed.some((record) => key(record) === key(entry)),
  );
  if (options.dryRun) {
    return { planned: pending, agentRuns: pending.length, records: completed };
  }
  await mkdir(out, { recursive: true });
  const release = await acquireRoleLock(join(out, ".lock"));
  const directory = await mkdtemp(join(tmpdir(), "harness-ablation-arms-"));
  try {
    completed = await readRecords(out);
    pending = planned.filter(
      (entry) => !completed.some((record) => key(record) === key(entry)),
    );
    const fixture = join(FIXTURES, config.fixture);
    const fingerprint = createHash("sha256").update(JSON.stringify(config));
    const fixtureFiles = await Array.fromAsync(
      new Bun.Glob("**/*").scan({ cwd: fixture, onlyFiles: true, dot: true }),
    );
    for (const path of fixtureFiles.sort()) {
      fingerprint.update(path).update(await readFile(join(fixture, path)));
    }
    fingerprint.update(
      await readFile(join(import.meta.dir, "../../package.json")),
    );
    const identity = fingerprint.digest("hex");
    const metadata = join(out, "experiment.json");
    const existing = await readRegularFile(metadata);
    if (existing && JSON.parse(existing).identity !== identity)
      throw new Error("Output belongs to a different experiment");
    if (!existing)
      await Bun.write(metadata, JSON.stringify({ identity, config }, null, 2));
    const without = join(directory, "without");
    const withHarness = join(directory, "with");
    await cp(join(fixture, "repo"), without, { recursive: true });
    await cp(without, withHarness, { recursive: true });
    await init({
      target: withHarness,
      planPath: join(fixture, "plan.json"),
      packName: "coding",
    });
    const manifestPath = join(withHarness, ".harness/manifest.json");
    const manifest = parseHarnessManifest(
      JSON.parse(await readFile(manifestPath, "utf8")),
    );
    manifest.generatedAt = "2000-01-01T00:00:00.000Z";
    await Bun.write(manifestPath, JSON.stringify(manifest, null, 2) + "\n");
    const instructions = await readRegularFile(join(withHarness, "AGENTS.md"));
    if (!instructions?.trim())
      throw new Error(
        "Generated harness adds no readable AGENTS.md; experiment is meaningless",
      );
    const log = join(out, "runs.jsonl");
    const original = await readRegularFile(log);
    if (original && !original.endsWith("\n")) {
      const lastNewline = original.lastIndexOf("\n");
      const tail = original.slice(lastNewline + 1);
      let valid = false;
      try {
        valid = recordValidator.Check(JSON.parse(tail));
      } catch {}
      await Bun.write(
        log,
        valid ? original + "\n" : original.slice(0, lastNewline + 1),
      );
    }
    const records = [...completed];
    for (const entry of pending) {
      const record = await runOne(
        config,
        entry,
        entry.arm === "with" ? withHarness : without,
        fixture,
        out,
      );
      await appendRecord(log, record);
      records.push(record);
    }
    return { planned: pending, agentRuns: pending.length, records };
  } finally {
    await rm(directory, { recursive: true, force: true });
    await release();
  }
}

if (import.meta.main) {
  try {
    const args = process.argv.slice(2);
    const options: Options = {};
    let configPath: string | undefined;
    while (args.length) {
      const flag = args.shift();
      if (flag === "--dry-run") {
        options.dryRun = true;
        continue;
      }
      const value = args.shift();
      if (!value) throw new Error(`Missing value for ${flag}`);
      if (flag === "--config") configPath = value;
      else if (flag === "--runs") options.runs = Number(value);
      else if (flag === "--case") options.caseId = value;
      else if (flag === "--out") options.out = value;
      else if (flag === "--arm" && (value === "with" || value === "without"))
        options.arm = value;
      else throw new Error(`Unknown option: ${flag} ${value}`);
    }
    if (!configPath) throw new Error("Required: --config <experiment.json>");
    const result = await runExperiment(resolve(configPath), options);
    process.stdout.write(JSON.stringify(result, null, 2) + "\n");
  } catch (error) {
    process.stderr.write(String(error) + "\n");
    process.exitCode = 1;
  }
}
