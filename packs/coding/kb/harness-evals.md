---
topic: harness-evals
reviewed: 2026-12-26
---

# Measuring harness effectiveness

Recommend evaluation machinery only when a team has observed harness pain or invests in skills/hooks [preference]. Never promise productivity; distinguish measurements from heuristics.

## Calibration

- Small instruction edits are hard to measure on correctness: roughly 120–200 tasks for 80% power on a ten-point effect; a 17-task/288-run design had 57% power even for 30 points. Prefer per-case failures and cost/behavior proxies to claims from tiny pass-rate differences (https://arxiv.org/html/2607.27250, 2026-07-28; https://arxiv.org/abs/2411.00640, 2024-11).
- Production A/Bs can use millions of sessions and measure retention, tokens and dissatisfied follow-ups (https://cursor.com/blog/continually-improving-agent-harness, 2026-04-30). Self-perception is weak: developers were 19% slower while believing 20% faster (https://metr.org/blog/2025-07-10-early-2025-ai-experienced-os-dev-study/, 2025-07-10; follow-up caveats in team-workflows.md).
- Mechanics matter: dropping reasoning traces cost 30% on one internal benchmark (https://cursor.com/blog/codex-model-harness, 2025-12-04). Verify actual hook firing and skill invocation before tuning prose.
- Harness-Bench's 106 tasks/5,194 trajectories show uneven transfer; report model-harness pairs, not base-model capability (https://arxiv.org/abs/2605.27922, 2026-05-27). No established separate evaluation method exists for interactive versus unattended work; test the actual operating mode.
- Context files showed no significant success change versus none; developer files +2.4% (p=21%), significantly ahead of generated ones (about 7%, p=3.8%); costs rose 20–23% generated, at most 19% developer (https://arxiv.org/html/2602.11988v3, checked 2026-12-26). Remove redundant overviews while preserving useful explicit instructions.

## Minimal credible loop

1. Analyze observed failures, then build outcome-graded cases for those classes; deterministic state checks beat model judges (https://hamel.dev/blog/posts/evals-faq/, 2025-05-28; https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents, 2026-01-09).
2. A 20–50-task starter suite diagnoses cases, not small aggregate effects. Balance should/should-not-trigger cases; compare with/without in fresh isolated sessions, at least three runs per case [heuristic]. Keep optimization feedback separate from held-out measurement.
3. Measure triggering separately from output quality. One practitioner saw 50–55% activation with five-point run swings; a forcing hook reached 100%. About $6 bought 250 sandboxed trials in that setup, not a current price guarantee (https://scottspence.com/posts/measuring-claude-code-skill-activation-with-sandboxed-evals, 2026-02-08).
4. Track opt-in task cost, tokens, turns, redundant calls and rework. Acceptance correlates with perceived productivity, not delivered value (https://dl.acm.org/doi/10.1145/3633453, 2024-03). Review privacy before logging.
5. Test removal as well as addition; rerun after pruning. Adoption does not prove efficacy: among 2,853 repositories, context files appeared in 61–100% per tool; skills/subagents/hooks each under 20%, hooks about 3% (https://arxiv.org/pdf/2602.14690, AIware 2026).

Read current official evaluation/telemetry docs when choosing tooling: https://code.claude.com/docs/en/plugins, https://agentskills.io/skill-creation/evaluating-skills and https://code.claude.com/docs/en/monitoring-usage — which graders, isolation, privacy and export controls are available? Do not retain feature inventories or pricing here.

## Learn from attempts

- Inspect authorized raw traces, not only summaries. One ablation scored scores-only 34.6 median/41.3 best; summaries 34.9/38.7; full traces 50.0/56.7. Bundled prompt/structural changes led to six regressions; change one variable at a time (https://arxiv.org/abs/2603.28052, 2026-03-30; trace-level evidence).
- Harness evolution did not beat simple test-time scaling on Terminal-Bench with or without test cases (without tests: 67.4% versus parallel sampling 72.3%); held-out transfer was only +0.6 points. Long-horizon games did benefit: roughly +80% on ARC-AGI-3 and +11% on EdgeBench under matched budgets. Separate task adaptation from generalization; compare equal-compute baselines (https://arxiv.org/html/2607.12227v4, checked 2026-12-26).
- Keep a history of problem, change, reason, predicted result and observed result, including failures. Self-Improvement Memory improved coding continuations +2.36 points over ten paired source runs (nine positive; p=0.003), beyond inheriting the same harness alone. Other domains had fewer independent repetitions; this is not proof of every memory design (https://arxiv.org/html/2611.18856v2, checked 2026-12-26).
- Unattended harness edits still need human review before adoption [policy]. Preserve diagnoses across rejected changes, test transfer on unseen inputs, and do not equate a rerun of the training cases with repeatability.
