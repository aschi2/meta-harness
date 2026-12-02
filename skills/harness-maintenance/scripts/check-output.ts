import { checkMaintenanceOutput } from "../../../src/maintenance.ts";

try {
  const [target, branch, config, ...extra] = process.argv.slice(2);
  if (!target || !branch || extra.length)
    throw new Error("Expected <target> <run-branch> [owner-config.json]");
  const errors = await checkMaintenanceOutput(target, branch, config);
  for (const error of errors) console.error(error);
  process.exitCode = Number(errors.length > 0);
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
}
