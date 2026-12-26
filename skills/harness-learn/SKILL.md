---
name: harness-learn
description: Turn a recurring correction into a tested command rule, code rule, or a prose instruction.
---

Use this when the user asks to make a correction enforceable. If an installed skill already captures lessons from a session (for example pstack’s reflect), defer lesson capture to it; use this skill for rule scaffolding and testing once the correction is identified.

1. First use the existing project linter, typechecker or tests. Next prefer native Claude permission rules or Codex rules/sandbox for command and access restrictions. Use a custom meta-harness command or code rule only when the correction needs context those controls cannot express. Custom hook rules let the command continue if the hook itself fails; they are not a security boundary. If existing/native enforcement suffices, use its normal project configuration and verification, preserve unrelated settings, report failing/passing evidence, and stop. Do not change user-level settings. The custom/prose procedure and output checker below apply only when those are needed.
2. Decide whether the correction is deterministic from a pending shell command, from source syntax, or requires judgment. Keep judgment calls in the relevant prose. Explain when no rule is appropriate.
3. Choose `command` when the shell command and harness context are enough to decide. Choose `code` when an AST pattern is enough to decide. For command rules, cover the original blocked operation and its nearest allowed neighbor in both Claude and Codex hook input shapes. For code rules, cover one matching and one nonmatching source example.
4. Scaffold the rule and fixture with `meta-harness learn new command|code <id> [--scope overlay|harness|pack:<name>]`. The default scope is the current harness when one exists, otherwise the personal overlay. Never put machine-specific rules in a shared pack.
5. Edit the generated starter rule to encode the original correction. Keep the scope narrow and preserve safe neighboring operations. Path globs in code rules are relative to the harness root.
6. Check the output using the procedure below. Never install hooks or change user settings as part of learning a rule.
7. Name the exact memory or instruction file made redundant. Do not delete it unless the user asks; retain any history the rule does not replace.

Use current ast-grep documentation through Context7 for rule syntax. Do not claim a shell hook covers direct GUI actions.

See [references/rules.md](references/rules.md) for rule module and fixture formats.

If `meta-harness` is not on `PATH`, use the bundled CLI procedure in [CLI access](../cli.md).

## Output rules

- The selected rule is registered, replaces the starter logic, and passes the scope’s fixtures. Command fixtures cover a block and an allow in both hook formats. Code rules declare a language, message, and error or warning severity. Their fixtures cover matching and nonmatching source.
- A prose correction changes a nonempty instruction file.
- Project hook settings and any additional protected files retain their prior state.

Before editing, copy the existing project settings (`.claude/settings.json`, `.claude/settings.local.json`, `.codex/hooks.json`, and `.codex/config.toml`), the prose file if editing one, and any protected files to a temporary directory outside the target. Preserve target-relative paths, symlinks, and permissions. Leave absent paths absent. Include redundant instruction files that must be kept as protected paths unless they are the prose file being updated.

In the command below, set `skill_dir` to the directory containing the loaded `SKILL.md` and `plugin_root` to its plugin root. See [CLI access](../cli.md) for path resolution. Fix every checker failure and rerun it before reporting success. Run from the target directory so fixture-relative paths resolve correctly. Use the same overlay as `learn new`. If you passed `--overlay`, set `META_HARNESS_OVERLAY` to that path for the checker.

```bash
bun --no-env-file --config="$plugin_root/src/hook.bunfig.toml" "$skill_dir/scripts/check-output.ts" rule . "<before-dir>" "<rule-id>" "<scope>" [protected-relative-path ...]
bun --no-env-file --config="$plugin_root/src/hook.bunfig.toml" "$skill_dir/scripts/check-output.ts" prose . "<before-dir>" "<instruction-path>" - [protected-relative-path ...]
```

Use `-` for the default scope. Review whether cases represent the original correction and its nearest allowed neighbor, prose preserves still-relevant history, and user-level settings and hook installation remain outside the change.
