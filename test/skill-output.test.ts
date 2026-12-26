import { afterEach, expect, test } from "bun:test";
import { cp, mkdir, mkdtemp, rm, symlink } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { init, readHarness, update } from "../src/apply.ts";
import { maintenanceRun } from "../src/maintenance.ts";
import { INTEGRATION_TIMEOUT_MS } from "./constants.ts";

const root = join(import.meta.dir, "..");
const directories: string[] = [];
afterEach(async () => {
  for (const directory of directories.splice(0))
    await rm(directory, { recursive: true, force: true });
});
async function workspace() {
  const directory = await mkdtemp(join(tmpdir(), "skill-output-"));
  directories.push(directory);
  const target = join(directory, "target");
  const before = join(directory, "before");
  await mkdir(target);
  await mkdir(before);
  return { directory, target, before };
}
function git(target: string, ...args: string[]) {
  const result = Bun.spawnSync(["git", "-C", target, ...args]);
  expect(result.exitCode, result.stderr.toString()).toBe(0);
  return result.stdout.toString().trim();
}
function checker(skill: string, args: string[], error?: string) {
  const result = Bun.spawnSync(
    [
      process.execPath,
      "--no-env-file",
      `--config=${join(root, "src/hook.bunfig.toml")}`,
      join(root, "skills", skill, "scripts/check-output.ts"),
      ...args,
    ],
    {
      env: {
        ...process.env,
        META_HARNESS_OVERLAY: join(root, "test/absent-overlay"),
      },
    },
  );
  const output = result.stderr.toString();
  expect(result.exitCode, output).toBe(error ? 1 : 0);
  if (error) expect(output).toContain(error);
  else expect(output).toBe("");
}

test.each(["init", "update"] as const)(
  "%s checker accepts the applied plan and rejects corrupted output",
  async (operation) => {
    const { directory, target, before } = await workspace();
    const plan = await Bun.file(join(root, "test/fixtures/plan.json")).json();
    plan.profile.targets = ["claude-code"];
    const planPath = join(directory, "plan.json");
    await Bun.write(planPath, JSON.stringify(plan));
    const options = { target, planPath, packName: "coding" };
    if (operation === "update") {
      await init(options);
      await cp(target, before, { recursive: true, verbatimSymlinks: true });
      plan.files[0].content += "\nUpdated guidance.\n";
      await Bun.write(planPath, JSON.stringify(plan));
      await update(options);
    } else await init(options);
    const skill = operation === "init" ? "harness-new" : "harness-update";
    const args = [target, planPath, before];
    checker(skill, args);
    if (operation === "init") {
      await rm(join(target, "CLAUDE.md"));
      await Bun.write(join(target, "CLAUDE.md"), "Not a link\n");
      checker(
        skill,
        args,
        "CLAUDE.md: expected a symlink to canonical AGENTS.md",
      );
    } else {
      await Bun.write(join(target, "AGENTS.md"), "corrupt\n");
      checker(skill, args, "AGENTS.md: differs from applied plan");
    }
  },
  INTEGRATION_TIMEOUT_MS,
);

test.each([
  ["@AGENTS.md\n", true],
  ["@AGENTS.md\n---\nClaude rules", true],
  ["Claude rules\r\n@AGENTS.md\r\nMore rules\r\n", true],
  ["~~~md\n@AGENTS.md\n~~~\n", false],
  ["```\n@AGENTS.md\n```\n", false],
  ["See @AGENTS.md", false],
  [undefined, false],
] as const)(
  "Claude adoption checks the standalone import in %j",
  async (content, valid) => {
    const { directory, target, before } = await workspace();
    const plan = await Bun.file(join(root, "test/fixtures/plan.json")).json();
    plan.profile.targets = ["claude-code"];
    plan.symlinks = [];
    if (content) {
      for (const path of [target, before])
        await Bun.write(join(path, "CLAUDE.md"), content);
      plan.files.push({
        path: "CLAUDE.md",
        content,
        parts: ["context"],
        adopted: true,
      });
    }
    const planPath = join(directory, "plan.json");
    await Bun.write(planPath, JSON.stringify(plan));
    await init({ target, planPath, packName: "coding" });
    checker(
      "harness-new",
      [target, planPath, before, "CLAUDE.md"],
      valid ? undefined : "CLAUDE.md: expected",
    );
  },
  INTEGRATION_TIMEOUT_MS,
);

test("learn checker accepts prose and rejects changed protected settings", async () => {
  const { target, before } = await workspace();
  const settings = ".claude/settings.json";
  for (const directory of [target, before])
    await Bun.write(join(directory, settings), "{}\n");
  await Bun.write(join(target, "AGENTS.md"), "Preserve owner data.\n");
  const args = ["prose", target, before, "AGENTS.md", "-"];
  checker("harness-learn", args);
  await Bun.write(join(target, settings), '{"changed":true}\n');
  checker("harness-learn", args, `${settings}: expected unchanged file`);
});

test(
  "maintenance checker accepts a real no-op and rejects missing finish records",
  async () => {
    const { directory, target } = await workspace();
    git(target, "init", "-b", "main");
    git(target, "config", "user.name", "Fixture");
    git(target, "config", "user.email", "fixture@example.invalid");
    git(target, "config", "core.hooksPath", join(directory, "no-hooks"));
    await Bun.write(join(target, "sample.txt"), "original\n");
    git(target, "add", ".");
    git(target, "-c", "commit.gpgsign=false", "commit", "-m", "Fixture");
    await init({
      target,
      planPath: join(root, "test/fixtures/plan.json"),
      packName: "coding",
    });
    const configPath = join(directory, "owner.json");
    await Bun.write(
      configPath,
      JSON.stringify({
        agent: [
          process.execPath,
          join(root, "test/fixtures/maintenance-agent.ts"),
          "{prompt_file}",
          "{worktree}",
          "{evidence_file}",
          "no-change",
        ],
      }),
    );
    const result = await maintenanceRun(target, "dead-code-remover", true, {
      configPath,
    });
    expect(result.outcome, result.error).toBe("no-changes");
    const args = [target, result.branch, configPath];
    checker("harness-maintenance", args);
    await Bun.write(join(target, ".harness/maintenance/runs.jsonl"), "");
    checker(
      "harness-maintenance",
      args,
      `${result.branch}: missing matching start and finish records`,
    );
  },
  INTEGRATION_TIMEOUT_MS,
);

test("research checker accepts a refresh and rejects an unchanged plugin version", async () => {
  const { target } = await workspace();
  git(target, "init");
  const packRoot = join(target, "packs/coding");
  await Bun.write(
    join(packRoot, "pack.json"),
    JSON.stringify({
      name: "coding",
      version: "1.0.0",
      domain: "fixture",
      description: "Synthetic research",
      parts: ["knowledge"],
      knowledge: ["kb/topic.md"],
      templates: [],
      checkers: [],
      researchTopics: [{ path: "kb/topic.md", reviewed: "2026-01-01" }],
      profileSchema: "profile.schema.json",
    }),
  );
  await Bun.write(join(packRoot, "profile.schema.json"), '{"type":"object"}');
  const topic = join(packRoot, "kb/topic.md");
  await Bun.write(
    topic,
    "---\ntopic: topic\nreviewed: 2026-01-01\n---\n\n[heuristic] Original guidance.\n",
  );
  const changelog = join(packRoot, "kb/CHANGELOG.md");
  const original =
    "# Changes\n\n## 2026-01-01 — original\n\n- topic: original.\n";
  await Bun.write(changelog, original);
  const plugin = join(target, ".claude-plugin/plugin.json");
  await Bun.write(plugin, '{"version":"1.0.0"}');
  git(target, "add", ".");
  const baseline = git(target, "write-tree");
  await Bun.write(
    changelog,
    original.replace(
      "## 2026",
      "## 2026-01-02 — refresh\n\n- topic: refreshed guidance.\n\n## 2026",
    ),
  );
  await Bun.write(
    topic,
    "---\ntopic: topic\nreviewed: 2026-01-01\n---\n\n[heuristic] Refreshed guidance.\n",
  );
  const pack = await Bun.file(join(packRoot, "pack.json")).json();
  pack.researchTopics[0].reviewed = "2026-01-02";
  await Bun.write(
    topic,
    (await Bun.file(topic).text()).replace("2026-01-01", "2026-01-02"),
  );
  await Bun.write(join(packRoot, "pack.json"), JSON.stringify(pack));
  await Bun.write(plugin, '{"version":"1.0.1"}');
  checker("harness-research", [target, baseline]);
  await Bun.write(plugin, '{"version":"1.0.0"}');
  checker(
    "harness-research",
    [target, baseline],
    ".claude-plugin/plugin.json: version must increase",
  );
});

test("missing manifest directs the owner to initialize the target", async () => {
  const { target } = await workspace();
  await expect(readHarness(target)).rejects.toThrow(
    "not a harness yet; run harness-new or meta-harness init first",
  );
});

test("a non-regular manifest keeps its diagnostic", async () => {
  const { target } = await workspace();
  await mkdir(join(target, ".harness"));
  await Bun.write(join(target, "other.json"), "{}");
  await symlink("../other.json", join(target, ".harness/manifest.json"));
  await expect(readHarness(target)).rejects.toThrow(
    ".harness/manifest.json: expected a regular manifest file",
  );
});
