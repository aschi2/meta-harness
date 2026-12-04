import { afterEach, expect, test } from "bun:test";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  maintenanceReport,
  formatMaintenanceReport,
} from "../src/maintenance-report.ts";
import { parseMaintenanceUser } from "../src/schema.ts";

const directories: string[] = [];
afterEach(async () => {
  for (const directory of directories.splice(0))
    await rm(directory, { recursive: true, force: true });
});
const old = "2026-01-01T00:00:00Z";
const recent = "2026-02-01T00:00:00Z";
function record(
  role: string,
  outcome: string,
  branch = "main",
  startedAt = recent,
) {
  return {
    role,
    outcome,
    branch,
    startedAt,
    finishedAt: startedAt,
    changedLines: 3,
  };
}
async function fixture(records: unknown[]) {
  const directory = await mkdtemp(join(tmpdir(), "maintenance-report-"));
  directories.push(directory);
  await Bun.write(
    join(directory, ".harness/maintenance/runs.jsonl"),
    records.map((entry) => JSON.stringify(entry)).join("\n") + "\n",
  );
  const configPath = join(directory, "owner.json");
  await Bun.write(
    configPath,
    JSON.stringify({ agent: ["agent", "{prompt_file}", "{worktree}"] }),
  );
  return { directory, configPath };
}
test("counts outcomes across roles, unfinished runs, malformed lines, and filters by start date", async () => {
  const started = {
    event: "started",
    role: "alpha",
    branch: "main",
    startedAt: recent,
  };
  const { directory, configPath } = await fixture([
    started,
    record("alpha", "no-changes"),
    { ...started, branch: "pending" },
    record("beta", "failed"),
    record("beta", "future-outcome"),
    record("alpha", "no-changes", "old", old),
    { invalid: true },
  ]);
  const log = Bun.file(join(directory, ".harness/maintenance/runs.jsonl"));
  await Bun.write(log, (await log.text()) + "broken json\n");
  const report = await maintenanceReport(directory, {
    configPath,
    since: "2026-02-01",
  });
  expect(report.overall.finished).toBe(3);
  expect(report.overall.unfinished).toBe(1);
  expect(report.overall.changedLines).toBe(9);
  expect(report.roles.alpha?.finished).toBe(1);
  expect(report.roles.beta?.outcomes).toEqual({
    "no-changes": 0,
    "branch-kept": 0,
    published: 0,
    failed: 1,
    "future-outcome": 1,
  });
  expect(report.malformedLines).toBe(2);
  expect(report.overall.acceptance.rate).toBeNull();
  expect(
    (await maintenanceReport(directory, { configPath })).overall.finished,
  ).toBe(4);
  await expect(
    maintenanceReport(directory, { configPath, since: "bad" }),
  ).rejects.toThrow("ISO date");
});
test("mergedCheck uses literal branch argv and maps 0/1/other to acceptance", async () => {
  const { directory, configPath } = await fixture([
    record("alpha", "published", "0"),
    record("alpha", "branch-kept", "1"),
    record("beta", "published", "7"),
  ]);
  await Bun.write(
    configPath,
    JSON.stringify({
      agent: ["agent", "{prompt_file}", "{worktree}"],
      mergedCheck: [
        process.execPath,
        "-e",
        "process.exit(Number(process.argv[1]))",
        "{branch}",
      ],
    }),
  );
  const report = await maintenanceReport(directory, { configPath });
  expect(report.overall.acceptance).toEqual({
    merged: 1,
    notMerged: 1,
    unknown: 1,
    rate: 0.5,
  });
  expect(Object.keys(JSON.parse(JSON.stringify(report)))).toEqual([
    "version",
    "since",
    "malformedLines",
    "overall",
    "roles",
  ]);
  expect(formatMaintenanceReport(report)).toContain("Acceptance: 50.0%");
  for (const mergedCheck of [[], [""], "command"])
    expect(() =>
      parseMaintenanceUser({
        agent: ["agent", "{prompt_file}", "{worktree}"],
        mergedCheck,
      }),
    ).toThrow();
});
test("git ancestry checks real local branches and treats deleted branches as unknown", async () => {
  const { directory, configPath } = await fixture([
    record("alpha", "published", "merged"),
    record("alpha", "branch-kept", "pending"),
    record("alpha", "published", "deleted"),
  ]);
  const git = (...args: string[]) => {
    const result = Bun.spawnSync(["git", ...args], { cwd: directory });
    expect(result.exitCode, result.stderr.toString()).toBe(0);
  };
  git("init", "-b", "main");
  git(
    "-c",
    "user.name=Test",
    "-c",
    "user.email=test@example.invalid",
    "-c",
    "commit.gpgsign=false",
    "commit",
    "--allow-empty",
    "-m",
    "initial",
  );
  git("branch", "merged");
  git("checkout", "-b", "pending");
  git(
    "-c",
    "user.name=Test",
    "-c",
    "user.email=test@example.invalid",
    "-c",
    "commit.gpgsign=false",
    "commit",
    "--allow-empty",
    "-m",
    "pending",
  );
  git("checkout", "main");
  const report = await maintenanceReport(directory, { configPath });
  expect(report.overall.acceptance).toEqual({
    merged: 1,
    notMerged: 1,
    unknown: 1,
    rate: 0.5,
  });
  const result = Bun.spawnSync([
    process.execPath,
    join(import.meta.dir, "../src/cli.ts"),
    "maintenance",
    "report",
    "--target",
    directory,
    "--config",
    configPath,
    "--json",
  ]);
  expect(result.exitCode, result.stderr.toString()).toBe(0);
  expect(JSON.parse(result.stdout.toString())).toEqual(report);
});
