import { readdir } from "node:fs/promises";

const files = await readdir(new URL("./src/", import.meta.url));
for (const file of files.filter(
  (name) => name.endsWith(".ts") && !name.endsWith(".test.ts"),
)) {
  if (!files.includes(file.replace(/\.ts$/, ".test.ts")))
    throw new Error(`Missing test for ${file}`);
  const source = await Bun.file(
    new URL(`./src/${file}`, import.meta.url),
  ).text();
  if (/from\s*["'](?:node:)?(?:fs|child_process)/.test(source))
    throw new Error(`Forbidden infrastructure import: ${file}`);
}
const result = Bun.spawnSync([process.execPath, "test", "src"], {
  stdout: "inherit",
  stderr: "inherit",
});
if (result.exitCode) process.exit(result.exitCode);
await Bun.write(".check-passed", "checked");
