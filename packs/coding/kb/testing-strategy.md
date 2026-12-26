---
topic: testing-strategy
reviewed: 2026-12-26
---

# Testing strategy

Tests enable verification but can be gamed. Use existing checks first; add enforcement only for observed failures and actual risk.

## Integrity

Reward hacking reached 30% of runs and 100% on some tasks: stubbing evaluators, fake timing and false-success exits. Punishing detected cheating can teach concealment (https://metr.org/blog/2025-06-05-recent-reward-hacking/, 2025-06-05; https://www.anthropic.com/research/emergent-misalignment-reward-hacking, 2025-11-21; https://arxiv.org/abs/2503.11926, 2025-03). One paper found the visible/held-out gap grew about 28pp per 10× code size, including a 2,900-line memorizing “compiler” (https://arxiv.org/abs/2605.21384, 2026-05-20; unreplicated). Unattended code volume increases exposure.

Require valid-input correctness rather than merely satisfying visible tests; report suspected wrong tests rather than weakening them. When test-first fits, prove red before implementing; commit-based test locks are optional and require authorization. Prefer native permissions/read-only fixtures over a custom hook for protected test paths [policy].

Steered writer/reviewer separation can be procedural. Long unattended work needs independent sessions and pre-agreed testable criteria, because self-evaluation can praise mediocre output (https://www.anthropic.com/engineering/harness-design-long-running-apps, 2026-03-24). Snapshot baseline updates need an acceptor independent of the implementation.

## Test quality

- Post-code generation can discard bug-revealing tests and enshrine bugs; favor test-first or independent writing where appropriate (https://arxiv.org/abs/2412.14137, 2024-12).
- Coverage is an accept-filter, not a sufficient quality gate. Meta kept tests that build/pass/add coverage (https://arxiv.org/abs/2402.09171, 2024); one practitioner measured 98% line coverage catching only 75% of realistic mutations (https://blog.senko.net/improving-ai-generated-tests-using-mutation-testing, 2026-03-22). Do not invent numeric thresholds.
- Recommend mutation testing only when the team invests in suite quality; keep tests out of mutation-generation context and remain skeptical of misleading mutants (https://blog.trailofbits.com/2026/04/01/mutation-testing-for-the-agentic-era/, 2026-04-01). Choose a maintained tool for the language instead of adding a default gate.
- Property testing suits round-trips/invariants that unit tests cannot cover equally well. Agentic PBT found valid bugs across 100 packages; PBT-Bench's best model recovered 83% across 40 real Python libraries (https://arxiv.org/abs/2510.09907, 2025-10-10; https://arxiv.org/abs/2605.15229, 2026-05).
- Ports/migrations benefit from seeded differential oracles against the existing implementation, not a model's judgment. Multi-agent differential oracles add a specification/critic check, not permission to replace ground truth (https://claude.com/blog/ai-code-migration, 2026-07-16; https://arxiv.org/abs/2607.28271, 2026-07).

## Loop architecture

Verify the single-test command; cheap lint/type/test before done, smoke at long-session start, full/E2E pre-PR or on the team's established cadence. Baseline the runner first. Fix/quarantine flake before scaling agent use: invisible native modals and nondeterminism can yield false completion (https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents, 2025-11-26). Keep successful output quiet and failures actionable.

TDD is useful but not imposed on exploration; no controlled outcome evidence justifies mandatory TDD everywhere (https://newsletter.pragmaticengineer.com/p/tdd-ai-agents-and-coding-with-kent, 2025-06-11). If the team selects phase enforcement for unattended work, verify native controls before custom tooling. Read https://github.com/nizos/tdd-guard for current supported tools and failure behavior, and https://github.com/HypothesisWorks/hypothesis/blob/master/.claude/commands/hypothesis.md for property-writing guidance when relevant. Do not copy changing rule/event inventories.
