import { readRecords, type RecordResult, type Arm } from "./run.ts";

function mean(values: (number | null)[]) {
  const present = values.filter((value) => value !== null);
  return present.length
    ? present.reduce((sum, value) => sum + value, 0) / present.length
    : null;
}
function summarize(records: RecordResult[]) {
  return {
    runs: records.length,
    passRate: mean(records.map((record) => Number(record.passed))),
    durationMs: mean(records.map((record) => record.durationMs)),
    tokens: mean(records.map((record) => record.tokens)),
    turns: mean(records.map((record) => record.turns)),
    costUsd: mean(records.map((record) => record.costUsd)),
  };
}
export function report(records: RecordResult[]) {
  const arms: Arm[] = ["without", "with"];
  const cases = [...new Set(records.map((record) => record.caseId))]
    .sort()
    .map((caseId) => {
      const without = summarize(
        records.filter(
          (record) => record.caseId === caseId && record.arm === "without",
        ),
      );
      const withHarness = summarize(
        records.filter(
          (record) => record.caseId === caseId && record.arm === "with",
        ),
      );
      const majority = (rate: number | null) => {
        if (rate === null || rate === 0.5) return null;
        return rate > 0.5;
      };
      const before = majority(without.passRate);
      const after = majority(withHarness.passRate);
      return {
        caseId,
        without,
        with: withHarness,
        flip: before !== null && after !== null && before !== after,
      };
    });
  const overall = Object.fromEntries(
    arms.map((arm) => [
      arm,
      summarize(records.filter((record) => record.arm === arm)),
    ]),
  );
  const complete = cases.filter(
    (entry) => entry.with.passRate !== null && entry.without.passRate !== null,
  );
  const deltas = complete.map(
    (entry) => (entry.with.passRate ?? 0) - (entry.without.passRate ?? 0),
  );
  return {
    cases,
    overall,
    pairedCases: complete.length,
    passRateDelta: mean(deltas),
    flips: cases.filter((entry) => entry.flip).map((entry) => entry.caseId),
    caveat:
      "Small deltas at this sample size are not evidence. This synthetic suite tests mechanics and conventions; it is not a production failure-derived golden suite. Delta is the mean with-minus-without pass rate across cases with both arms; ties have no majority.",
  };
}
if (import.meta.main) {
  try {
    const out = process.argv[2];
    if (!out) throw new Error("Usage: bun evals/ablation/report.ts <out-dir>");
    process.stdout.write(
      JSON.stringify(report(await readRecords(out)), null, 2) + "\n",
    );
  } catch (error) {
    process.stderr.write(String(error) + "\n");
    process.exitCode = 1;
  }
}
