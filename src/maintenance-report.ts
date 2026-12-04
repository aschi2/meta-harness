import { resolve } from "node:path";
import { Type } from "typebox";
import { Value } from "typebox/value";
import { parseMaintenanceUser } from "./schema.ts";
import { safePath } from "./files.ts";
import { readRegularFile, execute } from "./maintenance-runtime.ts";
import {
  defaultBranch,
  expandMaintenanceArgv,
  maintenanceUserConfigPath,
  RUN_LOG,
  type MaintenanceOptions,
} from "./maintenance.ts";

const timestamp = Type.String({ format: "date-time" });
const recordSchema = Type.Union([
  Type.Object({
    event: Type.Literal("started"),
    role: Type.String(),
    startedAt: timestamp,
    branch: Type.String(),
  }),
  Type.Object({
    event: Type.Optional(Type.Literal("finished")),
    role: Type.String(),
    startedAt: timestamp,
    finishedAt: timestamp,
    branch: Type.String(),
    outcome: Type.String({ minLength: 1 }),
    changedLines: Type.Number({ minimum: 0 }),
  }),
]);
function summary() {
  return {
    finished: 0,
    unfinished: 0,
    outcomes: Object.fromEntries(
      ["no-changes", "branch-kept", "published", "failed"].map((outcome) => [
        outcome,
        0,
      ]),
    ),
    changedLines: 0,
    acceptance: {
      merged: 0,
      notMerged: 0,
      unknown: 0,
      rate: null as number | null,
    },
  };
}
type Summary = ReturnType<typeof summary>;
function finishRate(result: Summary) {
  const known = result.acceptance.merged + result.acceptance.notMerged;
  result.acceptance.rate = known ? result.acceptance.merged / known : null;
}
export async function maintenanceReport(
  targetPath: string,
  options: MaintenanceOptions & { since?: string } = {},
) {
  const since = options.since === undefined ? null : Date.parse(options.since);
  if (
    since !== null &&
    (!/^\d{4}-\d{2}-\d{2}(?:T.*)?$/.test(options.since ?? "") ||
      !Number.isFinite(since))
  )
    throw new Error("--since must be an ISO date");
  const target = resolve(targetPath);
  const content = await readRegularFile(await safePath(target, RUN_LOG));
  const ownerContent = await readRegularFile(
    maintenanceUserConfigPath(options.configPath),
  );
  const owner =
    ownerContent === undefined
      ? undefined
      : parseMaintenanceUser(JSON.parse(ownerContent));
  const run = options.execute ?? execute;
  let base: string | undefined;
  const acceptance = async (
    branch: string,
  ): Promise<"merged" | "notMerged" | "unknown"> => {
    try {
      if (owner?.mergedCheck) {
        const result = await run(
          expandMaintenanceArgv(owner.mergedCheck, { branch }),
          target,
        );
        if (result.exitCode === 0) return "merged";
        return result.exitCode === 1 ? "notMerged" : "unknown";
      }
      const reference = `refs/heads/${branch}`;
      if (
        (
          await run(
            ["git", "show-ref", "--verify", "--quiet", reference],
            target,
          )
        ).exitCode !== 0
      )
        return "unknown";
      base ??= await defaultBranch(target, run);
      const result = await run(
        ["git", "merge-base", "--is-ancestor", reference, base],
        target,
      );
      if (result.exitCode === 0) return "merged";
      return result.exitCode === 1 ? "notMerged" : "unknown";
    } catch {
      return "unknown";
    }
  };
  const records: Type.Static<typeof recordSchema>[] = [];
  let malformedLines = 0;
  for (const line of (content ?? "").split("\n")) {
    if (!line.trim()) continue;
    try {
      const record: unknown = JSON.parse(line);
      if (!Value.Check(recordSchema, record))
        throw new Error("Invalid run record");
      if (!Number.isFinite(Date.parse(record.startedAt)))
        throw new Error("Invalid start date");
      records.push(record);
    } catch {
      malformedLines++;
    }
  }
  const overall = summary();
  const roles: Record<string, Summary> = Object.create(null);
  const finished = new Set(
    records
      .filter((record) => record.event !== "started")
      .map((record) =>
        JSON.stringify([record.role, record.startedAt, record.branch]),
      ),
  );
  for (const record of records) {
    if (since !== null && Date.parse(record.startedAt) < since) continue;
    const role = (roles[record.role] ??= summary());
    const results = [role, overall];
    if (record.event === "started") {
      if (
        !finished.has(
          JSON.stringify([record.role, record.startedAt, record.branch]),
        )
      )
        for (const result of results) result.unfinished++;
      continue;
    }
    const eligible =
      record.outcome === "published" || record.outcome === "branch-kept";
    const merged = eligible ? await acceptance(record.branch) : null;
    for (const result of results) {
      result.finished++;
      Object.defineProperty(result.outcomes, record.outcome, {
        value:
          (Object.hasOwn(result.outcomes, record.outcome)
            ? result.outcomes[record.outcome]!
            : 0) + 1,
        writable: true,
        enumerable: true,
        configurable: true,
      });
      result.changedLines += record.changedLines;
      if (merged) result.acceptance[merged]++;
    }
  }
  for (const result of [overall, ...Object.values(roles)]) finishRate(result);
  return {
    version: 1,
    since: options.since ?? null,
    malformedLines,
    overall,
    roles: Object.fromEntries(
      Object.entries(roles).sort(([left], [right]) =>
        left.localeCompare(right),
      ),
    ),
  };
}
export function formatMaintenanceReport(
  report: Awaited<ReturnType<typeof maintenanceReport>>,
): string {
  const rate = (result: Summary) =>
    result.acceptance.rate === null
      ? "unknown"
      : `${(result.acceptance.rate * 100).toFixed(1)}%`;
  const outcomes = Object.keys(report.overall.outcomes).sort();
  const rows = [
    [
      "Role",
      "Finished",
      "Unfinished",
      "Changed lines",
      ...outcomes,
      "Merged",
      "Not merged",
      "Unknown",
      "Acceptance",
    ],
  ];
  for (const [name, result] of [
    ...Object.entries(report.roles),
    ["Overall", report.overall] as const,
  ])
    rows.push([
      name,
      String(result.finished),
      String(result.unfinished),
      String(result.changedLines),
      ...outcomes.map((outcome) => String(result.outcomes[outcome] ?? 0)),
      String(result.acceptance.merged),
      String(result.acceptance.notMerged),
      String(result.acceptance.unknown),
      rate(result),
    ]);
  return `Acceptance: ${rate(report.overall)} (merged / known published or branch-kept results)\n${rows.map((row) => row.join("\t")).join("\n")}\nMalformed lines: ${report.malformedLines}`;
}
