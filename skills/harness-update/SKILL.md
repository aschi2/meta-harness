---
name: harness-update
description: Interview and re-profile an existing harness, write a tailored update plan, and apply it through the meta-harness core while preserving user edits. Use to update, refresh, or modernize agent setup.
---

# harness-update

The agent decides what should change and writes the plan; the core owns classification, merging, file writes, hashes and baselines.

## 1. Understand the change

Read the target's `.harness/manifest.json`, current harness files and the bundled `packs/coding/kb/CHANGELOG.md`. Find entries above `kbEntry` (or newer than legacy `kbDate`). No manifest: use `/harness-new` to adopt existing material explicitly.

Re-profile as in `/harness-new`: stack, size, commands, target tools, existing conventions and PRD constraints. Interview only for missing decisions. If knowledge and profile are unchanged and the user requested no change, report that without applying a plan. If the target has no `.secure-code/` and the `secure-code` skill is installed, offer `secure-code bootstrap` as in `/harness-new`.

Read current `packs/coding/kb/` topics and matching `packs/coding/kb/languages/*.md` and `packs/coding/kb/archetypes/*.md`. Judge which changes apply; explain contested choices and preserve tailored user intent.

Before planning, fetch the official pages linked by the matching KB topics for every selected tool, as in `/harness-new`. Answer current loading, syntax, permission, hook and compatibility questions there. If fetching fails, name the page and unresolved question; preserve working configuration rather than guessing.

## 2. Write the new plan

Use the bundled `schemas/plan.schema.json` and the coding pack's `packs/coding/profile.schema.json`. Include the source `pack`, current `profile`, tailored `files` and `symlinks`, with each entry's five-part membership. Supply full desired generator content rather than editing target files yourself. Templates and variables follow `/harness-new`. Preserve a working `CLAUDE.md` symlink or standalone `@AGENTS.md` import and any Claude-only rules.

Look for lines to remove as well as add: stale facts, duplicated enforcement, generic advice and rules with no demonstrated value. Explain removals and preserve still-true user content. New coding instructions contain only verified commands, nondefault conventions and known project-specific traps; no size floor, a 200-line ceiling. Add further rules after the same mistake happens a second time (https://code.claude.com/docs/en/memory#when-to-add-to-claudemd). Add hooks, extra docs, skills or maintenance roles only for a demonstrated need.

Review the proposed changes with the user when requirements are ambiguous. Do not copy machine-specific paths from old manifests. Preserve the external ownership of overlays and machine setup; these are not target files to regenerate.

Omitted managed paths remain untouched and tracked. User-deleted paths remain absent across later updates. New paths that collide with untracked files require deliberate `adopted: true` after reading them.

## 3. Apply and review

Before applying, copy the target’s `.harness/manifest.json`, `.harness/baseline/`, and existing tracked, seed, and planned files to a temporary directory outside the target. Keep their target-relative paths, symlinks, and permissions. Include any additional paths the user asked you to preserve. Include any existing hook settings and symlink destinations used by the plan. Leave absent paths absent in the snapshot.

```bash
meta-harness update --plan "<new-plan.json>" --target "<target-dir>"
meta-harness check --target "<target-dir>"
```

If `meta-harness` is not on `PATH`, use the bundled CLI procedure in [CLI access](../cli.md). Resolve the plugin root as documented there; do not call a development source path directly.

The core classifies files and uses `git merge-file` for three-way text merges. Review its report and resulting artifacts. A conflict returns non-zero and writes markers for text conflicts; stop and present the conflict for a user decision. Do not silently resolve it or manually alter manifests/baselines. Feed the user's resolution into a revised plan; symlink/type conflicts are left untouched.

### Output rules

- The plan satisfies the selected pack’s schema and template requirements. Output files, symlinks, and manifest part membership match the applied plan.
- Omitted paths, seed files, owner files, and identified preserved files retain their prior state. Deleted user files stay absent, and merged files match the core’s three-way merge. Conflicts block completion.
- The target passes the core check, including any configured instruction budgets.

In the command below, set `skill_dir` to the directory containing the loaded `SKILL.md` and `plugin_root` to its plugin root. See [CLI access](../cli.md) for path resolution. Fix every checker failure and rerun it before reporting success. Use the same core version and overlay as the apply command. If you passed `--overlay`, set `META_HARNESS_OVERLAY` to that path for the checker. Pass any additional protected target files as relative paths after the snapshot argument.

```bash
bun --no-env-file --config="$plugin_root/src/hook.bunfig.toml" "$skill_dir/scripts/check-output.ts" "<target-dir>" "<plan.json>" "<before-dir>" [protected-relative-path ...]
```

Review the fit and accuracy of the tailored prose, report completeness, and boundaries around private overlays and machine configuration.

Report changed files, KB entries behind them, preserved deletions, conflicts, profile changes and check results. Do not re-run private overlays or modify shared machine configuration.
