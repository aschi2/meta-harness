import { runAppliedPlanChecker } from "../../../src/check.ts";

await runAppliedPlanChecker("update", process.argv.slice(2));
