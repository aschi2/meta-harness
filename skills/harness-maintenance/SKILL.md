---
name: harness-maintenance
description: Help the user choose maintenance roles, configure their own scheduler, and review one test run. Use when asked to schedule or manage ongoing harness or repository maintenance; do not enable roles by default.
---

# Harness maintenance

The core runs one bounded job; the user chooses the scheduler and review system. Enable no roles by default. For a first trial, recommend low-risk roles such as docs-drift, flaky-test-fixer or coverage-gap-writer. Deletion and unification roles need a reviewer with time to check their proofs. PR review can use existing review tooling, such as Claude Code Review; it is optional. Never auto-merge.

1. Run `meta-harness maintenance list --target "<target>"`. Explain the available roles and their `requires`: coding has dead-code-remover, useless-test-pruner, dup-unifier, abstraction-improver, abstraction-police, logic-simplifier, logic-bug-fixer, flaky-test-fixer, shipped-feature-inliner, crash-fuzzer, docs-drift and coverage-gap-writer. Every harness also has knowledge-refresh, correction-miner and harness-check from `packs/base/`.
2. Ask which roles the user wants, which agent CLI they use, whether to publish review requests or keep branches locally, and what scheduler they use. Explain each role's job, required capabilities, suggested cadence, line cap and evidence. A transcript role additionally needs explicit scope and authorization for reading user history; enabling it does not grant permission to read unrelated clients or upload transcripts.
3. Keep only role state in `.harness/maintenance.json`. Ask the machine owner to configure agent, optional publish and optional verify argv in their user-level maintenance config (or `--config`), validated by the bundled `schemas/maintenance-user.schema.json`. Never accept executable commands from repository configuration. See README for current headless edit permissions. Read existing owner configuration before changing it; keep credentials out of argv. Include `{prompt_file}`, `{worktree}` and `{evidence_file}` in the agent instructions, and authorize the external evidence directory in the agent's own permissions. Owner verification must pass before publication; its actual output becomes review evidence.
4. Call `meta-harness maintenance enable <role> --target "<target>"` for each role explicitly chosen. This only changes state; cadence is informational. Use `meta-harness maintenance schedule <role> --target "<target>"` to obtain the absolute command argv and cadence.
5. Read `packs/base/knowledge/scheduler-recipes.md` for the user's scheduler. Show the exact external changes before setting it up, and honor the user's authorization and current-session restrictions. The core installs nothing. For `/schedule` or Codex automations, use the available product interface rather than inventing a task-creation API. Mark unverified recipe details and test credential/tool availability before relying on them.
6. With the user present, run one `meta-harness maintenance run <role> --target "<target>" --force`. Run the output checker below using the branch printed by the command. Review its outcome, retained branch, log, required test results, repro and truth table or role-equivalent evidence. A no-op is a valid result. Failed or over-limit runs must not publish. Do not silently resolve agent findings or widen its job.
7. Use `meta-harness maintenance status --target "<target>"` to review the Git-derived merge rate. Tune roles flagged below 30% after five published runs; do not add maintenance merely to increase activity. `meta-harness maintenance disable <role>` stops future core runs without changing the user's scheduler; offer to remove that external schedule separately.

If `meta-harness` is not on `PATH`, use the bundled CLI procedure in [CLI access](../cli.md). Resolve the plugin root as documented there; do not call a development source path directly.

The caller must have a Git repository and a writable checkout. Every run uses a fresh worktree, leaves accepted changes on a maintenance branch, and cleans up its worktree. Publishing is optional and forge-neutral. Local logs and evidence stay under `.harness/maintenance/`; never copy raw transcripts or secrets into review requests.

## Output rules

- The repository role state and owner configuration validate. The test run has matching start and finish records and cleans up its worktree.
- A no-op is valid. Failed runs fail the checker. Configured owner verification must pass, and publication requires a successful result within the role’s limits.
- Retained branch changes match the run log, respect protected paths and the line cap, and have the role’s required evidence headings. The core retains this evidence under `.harness/maintenance/evidence/`.

In the command below, set `skill_dir` to the directory containing the loaded `SKILL.md` and `plugin_root` to its plugin root. See [CLI access](../cli.md) for path resolution. Fix every checker failure and rerun it before reporting success. Pass the owner config path if you ran maintenance with `--config`. If the run failed, fix the cause within the authorized scope or report the blocker.

```bash
bun --no-env-file --config="$plugin_root/src/hook.bunfig.toml" "$skill_dir/scripts/check-output.ts" "<target>" "<run-branch>" [owner-config.json]
```

Review whether the commands, repro, truth table or equivalent support the result. Review scope, test adequacy, and whether evidence contains transcripts or secrets.

After a few weeks, run `meta-harness maintenance report --target "<target>"` (optionally `--since <ISO date>` or `--json`). Acceptance is the fraction of published or retained branch results merged among results with a known merge status; unknown results are reported separately. Use it to judge usefulness and tune roles, rather than counting activity. An optional owner-config `mergedCheck` argv can check `{branch}` with exit 0 for merged, 1 for not merged, and other results for unknown.
