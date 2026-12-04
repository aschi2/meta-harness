import { afterEach, expect, test } from "bun:test";
import { mkdtemp, rm, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  expandAgent,
  parseConfig,
  plan,
  readRecords,
  runExperiment,
  type RecordResult,
} from "../evals/ablation/run.ts";
import { report } from "../evals/ablation/report.ts";

const directories: string[] = [];
afterEach(async () => {
  for (const directory of directories.splice(0))
    await rm(directory, { recursive: true, force: true });
});
async function fixture(mode = "pass") {
  const directory = await mkdtemp(join(tmpdir(), "ablation-test-"));
  directories.push(directory);
  const agent = join(directory, "agent.ts");
  await Bun.write(
    agent,
    `
import { readdir } from "node:fs/promises";
import { join } from "node:path";
const [prompt, worktree, metrics, mode] = process.argv.slice(2);
if ((await readdir(worktree)).includes(".ablation-verify")) throw new Error("Leaked verifier");
if ((await readdir(join(worktree, ".."))).some(name => name.includes("verify"))) throw new Error("Leaked verifier sibling");
if (!(await Bun.file(prompt).text()).includes("reserve")) throw new Error("Missing prompt");
if (await Bun.file(join(worktree, "isolation.txt")).exists()) throw new Error("Reused copy");
await Bun.write(join(worktree, "isolation.txt"), "fresh");
process.stdout.write(String(await Bun.file(join(worktree, "AGENTS.md")).exists()));
if (mode === "timeout") await Bun.sleep(10000);
await Bun.write(join(worktree, "src/reserve.ts"), 'import { InventoryError } from "./errors.ts";\\nimport type { Stock } from "./stock.ts";\\nexport function reserve(stock: Stock, count: number): Stock { if (!Number.isInteger(count) || count <= 0 || count > stock.quantity - stock.reserved) throw new InventoryError("invalid"); return { ...stock, reserved: stock.reserved + count }; }\\n');
await Bun.write(join(worktree, "src/reserve.test.ts"), 'import { expect, test } from "bun:test"; import { reserve } from "./reserve.ts"; test("reserves stock", () => expect(reserve({sku:"A",quantity:3,reserved:0,unitPriceCents:2},1).reserved).toBe(1));');
const checked = Bun.spawnSync([process.execPath, "run", "check"], { cwd: worktree });
if (checked.exitCode) throw new Error(checked.stderr.toString());
if (mode === "pass") await Bun.write(metrics, JSON.stringify({tokens: 100, turns: 3, costUsd: 0.02}));
if (mode === "garbage") await Bun.write(metrics, "broken json");
if (mode === "partial-metrics") await Bun.write(metrics, JSON.stringify({tokens: -1, turns: 2, costUsd: "unknown"}));
if (mode === "fail") process.exit(9);
`,
  );
  const configPath = join(directory, "experiment.json");
  const config = {
    fixture: "inventory",
    timeoutMinutes: 1,
    agent: [
      process.execPath,
      agent,
      "{prompt_file}",
      "{worktree}",
      "{metrics_file}",
      mode,
    ],
  };
  await Bun.write(configPath, JSON.stringify(config));
  return { directory, configPath, config, out: join(directory, "results") };
}

test("planning defaults to three fresh runs of six cases in each arm", async () => {
  const { config } = await fixture();
  const planned = await plan(parseConfig(config));
  expect(planned).toHaveLength(36);
  expect(
    new Set(planned.map((entry) => `${entry.caseId}/${entry.arm}/${entry.run}`))
      .size,
  ).toBe(36);
  expect(
    await plan(parseConfig(config), {
      runs: 2,
      caseId: "reserve",
      arm: "with",
    }),
  ).toHaveLength(2);
  await expect(plan(parseConfig(config), { runs: 0 })).rejects.toThrow();
  await expect(
    plan(parseConfig(config), { caseId: "missing" }),
  ).rejects.toThrow();
});

test("config and placeholders match owner argv validation and expand once", () => {
  for (const agent of [
    [],
    ["true"],
    ["agent", "{prompt_file}"],
    ["", "{prompt_file}", "{worktree}"],
  ]) {
    expect(() =>
      parseConfig({ agent, fixture: "inventory", timeoutMinutes: 1 }),
    ).toThrow();
  }
  expect(() =>
    parseConfig({
      agent: ["agent", "{prompt_file}", "{worktree}"],
      fixture: "../escape",
      timeoutMinutes: 1,
    }),
  ).toThrow();
  expect(() =>
    parseConfig({
      agent: ["agent", "{prompt_file}", "{worktree}"],
      fixture: "inventory",
      timeoutMinutes: 0,
    }),
  ).toThrow();
  expect(
    expandAgent(
      ["{prompt_file}", "{worktree}", "{metrics_file}", '{"x":1}', "{unknown}"],
      {
        prompt_file: "{worktree}",
        worktree: "literal $HOME;",
        metrics_file: "metrics",
      },
    ),
  ).toEqual([
    "{worktree}",
    "literal $HOME;",
    "metrics",
    '{"x":1}',
    "{unknown}",
  ]);
});

test("dry run prints plan and count without invoking the agent or creating output", async () => {
  const fixture_ = await fixture();
  const result = await runExperiment(fixture_.configPath, {
    out: fixture_.out,
    dryRun: true,
  });
  expect(result.agentRuns).toBe(36);
  expect(await Bun.file(join(fixture_.out, "experiment.json")).exists()).toBe(
    false,
  );
});

test("both arms isolate hidden verifies, grade behavior, and capture metrics and diff", async () => {
  const fixture_ = await fixture();
  const result = await runExperiment(fixture_.configPath, {
    out: fixture_.out,
    caseId: "reserve",
    runs: 1,
  });
  expect(result.records).toHaveLength(2);
  for (const record of result.records) {
    expect(
      await Bun.file(
        join(fixture_.out, `reserve-${record.arm}-1.agent.log`),
      ).text(),
    ).toBe(String(record.arm === "with"));
    expect(record.error).toBeNull();
    expect(record.passed).toBe(true);
    expect(record.tokens).toBe(100);
    expect(record.turns).toBe(3);
    expect(record.costUsd).toBe(0.02);
    expect(record.diffLines).toBeGreaterThan(0);
    expect(record.durationMs).toBeGreaterThan(0);
  }
}, 30000);

test.each(["missing", "garbage", "partial-metrics"])(
  "%s metrics never fail the run",
  async (mode) => {
    const fixture_ = await fixture(mode);
    const result = await runExperiment(fixture_.configPath, {
      out: fixture_.out,
      caseId: "reserve",
      arm: "without",
      runs: 1,
    });
    expect(result.records[0]?.passed).toBe(true);
    expect(result.records[0]?.tokens).toBeNull();
    expect(result.records[0]?.turns).toBe(
      mode === "partial-metrics" ? 2 : null,
    );
  },
  30000,
);

test("timeout terminates fake agent and records failure", async () => {
  const fixture_ = await fixture("timeout");
  await Bun.write(
    fixture_.configPath,
    JSON.stringify({ ...fixture_.config, timeoutMinutes: 0.003 }),
  );
  const result = await runExperiment(fixture_.configPath, {
    out: fixture_.out,
    caseId: "reserve",
    arm: "without",
    runs: 1,
  });
  expect(result.records[0]?.passed).toBe(false);
  expect(result.records[0]?.error).toMatch(/timeout/i);
  expect(result.records[0]?.durationMs).toBeLessThan(5000);
}, 10000);

test("successful verification cannot turn a failed agent invocation into a pass", async () => {
  const fixture_ = await fixture("fail");
  const result = await runExperiment(fixture_.configPath, {
    out: fixture_.out,
    caseId: "reserve",
    arm: "without",
    runs: 1,
  });
  expect(result.records[0]?.agentExitCode).toBe(9);
  expect(result.records[0]?.verifyExitCode).toBe(0);
  expect(result.records[0]?.passed).toBe(false);
}, 10000);

test("resume skips completed triples and recovers a torn trailing JSON record", async () => {
  const fixture_ = await fixture();
  await runExperiment(fixture_.configPath, {
    out: fixture_.out,
    caseId: "reserve",
    arm: "without",
    runs: 1,
  });
  const log = join(fixture_.out, "runs.jsonl");
  await Bun.write(log, (await readFile(log, "utf8")) + '{"caseId":');
  await Bun.write(
    join(fixture_.out, ".lock"),
    JSON.stringify({ pid: 2147483647 }),
  );
  const resumed = await runExperiment(fixture_.configPath, {
    out: fixture_.out,
    caseId: "reserve",
    runs: 1,
  });
  expect(resumed.agentRuns).toBe(1);
  expect(resumed.records).toHaveLength(2);
  expect(await readRecords(fixture_.out)).toHaveLength(2);
  expect(
    (
      await runExperiment(fixture_.configPath, {
        out: fixture_.out,
        caseId: "reserve",
        runs: 1,
      })
    ).agentRuns,
  ).toBe(0);
}, 30000);

test("report averages available metrics, compares paired cases, and excludes ties from flips", () => {
  const record = (
    caseId: string,
    arm: "with" | "without",
    run: number,
    passed: boolean,
    tokens: number | null,
  ): RecordResult => ({
    caseId,
    arm,
    run,
    passed,
    tokens,
    durationMs: run * 100,
    turns: null,
    costUsd: null,
    diffLines: 0,
    agentExitCode: 0,
    verifyExitCode: 0,
    error: null,
  });
  const result = report([
    record("reserve", "with", 1, true, 10),
    record("reserve", "with", 2, true, null),
    record("reserve", "without", 1, false, 20),
    record("reserve", "without", 2, true, null),
    record("reserve", "without", 3, false, 40),
    record("ship", "with", 1, true, null),
    record("ship", "without", 1, true, null),
    record("ship", "without", 2, false, null),
    record("value", "with", 1, true, null),
  ]);
  expect(result.flips).toEqual(["reserve"]);
  expect(result.passRateDelta).toBeCloseTo((2 / 3 + 0.5) / 2);
  expect(result.cases[0]?.with.tokens).toBe(10);
  expect(result.cases[0]?.with.durationMs).toBe(150);
  expect(result.cases[0]?.without.tokens).toBe(30);
  expect(result.pairedCases).toBe(2);
  expect(result.caveat).toContain("not evidence");
});
