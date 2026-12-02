import { checkLearnOutput } from "../../../src/learn.ts";

try {
  const errors = await checkLearnOutput(process.argv.slice(2));
  for (const error of errors) console.error(error);
  process.exitCode = Number(errors.length > 0);
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
}
