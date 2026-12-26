---
topic: autonomous-operation
reviewed: 2026-12-26
---

# Autonomous operation

Opt in only for real unattended work. Require a machine-checkable end state, contained blast radius and independent verification proportionate to duration [policy].

## State and loops

A documented recipe uses a progress log, a protected feature list that agents may mark complete but not rewrite, and an existing startup/smoke command. Each cycle orients from history/state, selects one incomplete item, verifies behavior and records progress. Checkpoint commits require the owner's policy, never implicit publication (https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents, 2025-11-26).

Use session-start smoke checks, real-user E2E and feature-completion validation. Fresh context plus externalized state is useful, but reset frequency depends on model capability; reviewability is a separate reason to keep work bounded. A newer multi-hour app recipe negotiates testable sprint criteria before coding and separates planner/generator/evaluator with real browser checks (https://www.anthropic.com/engineering/harness-design-long-running-apps, 2026-03-24). These are alternatives, not mandatory extra agents.

Prefer native bounded completion tools over hand-rolled endless loops. Read https://code.claude.com/docs/en/goal, https://code.claude.com/docs/en/scheduled-tasks, https://code.claude.com/docs/en/hooks-guide and https://github.com/anthropics/claude-plugins-official/tree/main/plugins/ralph-loop before selection: current headless support, duration/iteration/cost caps, permissions and recursive-stop behavior? Do not copy flags, install counts or expiration limits. Goal/completion control does not grant tool permissions.

Known loop failures: stubs, hardcoded workarounds, source-of-truth edits, deferred hard work and noncompiling checkpoints (https://blog.vjeux.com/2026/analysis/porting-100k-lines-from-typescript-to-rust-using-claude-code-in-a-month.html, 2026-01-25; https://ghuntley.com/ralph/, 2025-07-14). Use deterministic outer oracles: that port tracked 2.4M seed comparisons. Reports still involved substantial supervision; do not sell a loop as unattended success. Loops fit transformations with checkable outcomes or short-lived work (https://lucumr.pocoo.org/2026/6/23/the-coming-loop/, 2026-06-23).

## Parallelism

Isolate independent writers in worktrees/branches and integrate deliberately; parallelize reads. A shared-workspace team requires explicit file ownership, not an assumption of automatic isolation. Verify current capabilities in https://code.claude.com/docs/en/agent-teams and https://code.claude.com/docs/en/worktrees: interactive/headless support, isolation and cost? Historical plan-mode teams were estimated around 7× tokens; use single sessions for routine work. Scope reviewers to correctness against requirements and cap repair loops (automation-surface.md).

Orchestration frameworks are not a default coding harness dependency. “Graph engineering” repackages older coordination mechanics without demonstrated repository gains; retain the useful subset of explicit ownership, dependencies and state flow (https://www.aibuilderclub.com/blog/graph-engineering-guide-2026, 2026-07-20, commercial secondary source).

## Containment and human gates

Permission bypass requires a container/VM/isolated runtime, filesystem restrictions and egress allowlisting; shell-only confinement misses hooks/MCP. Auto classifiers are per-action controls, not isolation (security.md). Native deny rules and Codex rules/sandbox also stop unattended commands; custom meta-harness hooks fail open.

Read https://code.claude.com/docs/en/permission-modes, https://code.claude.com/docs/en/sandbox-environments and https://developers.openai.com/codex/noninteractive for current unattended settings and isolation behavior. Headless Claude's built-in start remains Manual (checked 2026-12-26); do not infer it from interactive auto-mode availability. Do not mount private keys or production credentials. Remote/cloud execution can provide isolation, but verify actual secrets and network boundaries rather than assuming them from the product name.

Keep human approval for the plan and review for the output; evidence, not assertions. “Plan locally, execute remotely” can fit existing cloud workflows, with commit/push only when authorized (https://code.claude.com/docs/en/claude-code-on-the-web, consult current workflow before emission).
