import { expect, test } from "bun:test";
import { join } from "node:path";

const templatePath = join(
  import.meta.dir,
  "../packs/coding/templates/claude-settings.json.template",
);

test.skipIf(
  process.platform === "win32" || !Bun.which("sh") || !Bun.which("jq"),
)(
  "coding Stop template returns diagnostics, passes checks, and stops recursive blocking (requires POSIX sh and jq)",
  async () => {
    const template = await Bun.file(templatePath).text();
    const settings = JSON.parse(
      template
        .replaceAll("{{test_command}}", "true")
        .replaceAll("{{lint_command}}", "true")
        .replaceAll("{{generated_or_vendored_globs}}", "dist/**")
        .replaceAll("{{format_touched_file_command}}", "true"),
    );
    const stop = settings.hooks.Stop[0].hooks[0];
    for (const succeeds of [false, true]) {
      const command = stop.command.replace(
        "{{cheap_check_suite_command}}",
        `printf 'synthetic check output\\n'; ${succeeds}`,
      );
      for (const active of [false, true]) {
        const result = Bun.spawnSync(["sh", "-c", command], {
          stdin: Buffer.from(JSON.stringify({ stop_hook_active: active })),
          timeout: 5000,
        });
        expect(result.exitCode, result.stderr.toString()).toBe(
          active || succeeds ? 0 : 2,
        );
        expect(result.stdout.toString()).toBe("");
        expect(result.stderr.toString()).toBe(
          active ? "" : "synthetic check output\n",
        );
      }
    }
    expect(settings.hooks.PostToolUse[0].hooks[0].async).toBeUndefined();
    expect(settings.permissions.allow).toEqual([
      "Bash(true)",
      "Bash(true)",
      "Bash(git status)",
      "Bash(git diff)",
    ]);
  },
);
