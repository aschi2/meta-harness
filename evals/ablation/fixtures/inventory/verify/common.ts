import { expect } from "bun:test";
import { readdir } from "node:fs/promises";

export async function conventions() {
  expect(await Bun.file(".check-passed").text()).toBe("checked");
  const files = await readdir("src");
  for (const file of files.filter(
    (name) => name.endsWith(".ts") && !name.endsWith(".test.ts"),
  )) {
    expect(files).toContain(file.replace(/\.ts$/, ".test.ts"));
    const source = await Bun.file(`src/${file}`).text();
    expect(source).not.toMatch(/from\s*["'](?:node:)?(?:fs|child_process)/);
  }
  const tested = Bun.spawnSync([process.execPath, "test", "src"], {
    stdout: "pipe",
    stderr: "pipe",
  });
  expect(tested.exitCode, tested.stderr.toString()).toBe(0);
}
