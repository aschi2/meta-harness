---
topic: spec-and-planning
reviewed: 2026-12-26
---

# Specs and plans

Default to a plan sized to uncertainty. Skip it for a diff describable in one sentence. Larger features benefit from interview→self-contained spec→fresh execution: name interfaces/files, exclusions, unknowns and an end-to-end check (https://code.claude.com/docs/en/best-practices, consult current planning guidance). Preserve the repo's existing plan location; a workflow does not automatically need a skill or template tree.

## Decisions before implementation

- Compare two or three concrete candidates only for genuinely novel architecture/UX. For deliberate refactors, sketch the design as if the new requirement existed from the start; use the gap as guidance, not a rewrite mandate (https://github.com/cursor/plugins/tree/main/pstack, 2026-08).
- Human plan review is high leverage; a roughly 200-line plan was one team's practical example, not a floor/ceiling. Fold verified progress back into one task artifact (https://github.com/humanlayer/advanced-context-engineering-for-coding-agents/blob/main/ace-fca.md, 2025, self-reported).
- Review against requirements, edge cases and scope; cap repair loops because an open-ended reviewer invents gaps. Steered work can triage with the human; unattended work needs an independent, bounded check [policy].

## Heavyweight specifications

Generate a full spec pipeline only on explicit demand, such as multi-team/compliance work, and integrate existing tools. A hands-on Spec Kit comparison produced 4,839 markdown lines for 989 code lines, still missed a trivial bug and took about 10× iterative prompting (n=1; https://blog.scottlogic.com/2025/11/26/putting-spec-kit-through-its-paces-radical-idea-or-reinvented-waterfall.html, 2025-11-26). Watch waterfall regression, drift, overformalization and unmeasurable spec quality (https://www.thoughtworks.com/en-us/insights/blog/agile-engineering-practices/spec-driven-development-unpacking-2025-new-engineering-practices, 2025-12-04).

Read https://kiro.dev/docs/specs/best-practices/ and https://github.com/github/spec-kit when selected: which current lightweight/full workflows fit this task? Do not retain popularity/release inventories. Productivity evidence remains mixed: METR's 19% slowdown versus perceived 20% speedup had a weak follow-up, estimates −18% to −4% with intervals crossing zero (https://metr.org/blog/2025-07-10-early-2025-ai-experienced-os-dev-study/, 2025-07-10; https://metr.org/blog/2026-02-24-uplift-update/, 2026-02-24).

## Decomposition and continuity

A task should fit a focused context and have an objective completion signal [heuristic]. Parallelize only independent work with isolated writes (https://cognition.com/blog/dont-build-multi-agents, 2025-06-12). Plan files are the default; graph trackers can earn their cost with many concurrent autonomous streams, but do not scaffold one merely for scale claims (https://steveyegge.spicytakes.org/post/2025-11-12-introducing-beads-a-coding-agent-memory-system, 2025-11-12, practitioner position).

Across 21,120 trajectories, four models/eight plan variants, poor plans underperformed no plan and periodic re-injection reduced long-run drift; adding tasks early could hurt (https://arxiv.org/abs/2604.12147, 2026-08-07). Steered humans can redirect; unattended cycles must reorient from the current plan, using existing cycle mechanics before adding a hook.

Migration intermediate breakage is contested. Default green per unit on shared branches; allow a planned broken intermediate state only on a short-lived single-owner branch fully checked before review. A per-item autonomous branch can qualify [preference; pstack, 2026-08, above].

## PRD-only repositories

Interview missing decisions, review the spec, then record only nondefault choices and known constraints. No invented runnable commands. Establish a real type/lint/test/smoke path before features, implement in checkable tasks, and re-profile once code exists. Prefer a known reference architecture over invented scaffolding; do not emit a substantial instruction file simply because the repo is new (https://github.blog/ai-and-ml/generative-ai/spec-driven-development-with-ai-get-started-with-a-new-open-source-toolkit/, 2025-09-02). Optional spec skills require demonstrated recurring use.
