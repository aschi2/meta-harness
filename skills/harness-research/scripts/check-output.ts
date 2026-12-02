import { validateResearchOutput } from "../../../src/validate.ts";

try {
  const [checkout, baseline, ...extra] = process.argv.slice(2);
  if (!checkout || !baseline || extra.length)
    throw new Error(
      "Expected <source-checkout> <pre-refresh-git-tree-or-commit>",
    );
  const errors = await validateResearchOutput(checkout, baseline);
  for (const error of errors) console.error(error);
  process.exitCode = Number(errors.length > 0);
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
}
