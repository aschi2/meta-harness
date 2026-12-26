---
topic: team-workflows
reviewed: 2026-12-26
---

# Team workflows

Verification is the load-bearing layer. Faros telemetry across 22K developers reported review time +441% and incidents/PR +243%; it is vendor, correlational evidence (https://pages.faros.ai/hubfs/AI_Engineering_Report_2026_The_Acceleration_Whiplash_Faros.pdf, 2026-04). DORA frames AI as amplifying existing practices: fast feedback, testing and small batches (https://cloud.google.com/blog/products/ai-machine-learning/announcing-the-2025-dora-report, 2025-09).

## Team decisions

- Small changes: reported human defect detection falls beyond roughly 200–400 lines per sitting; production auto-approval rejects broad changes. Treat the range as review guidance, not a universal limit (https://blog.codacy.com/code-review-is-dead-why-ai-generated-code-needs-verification-not-human-approval, 2026; https://www.intercom.com/blog/ai-is-approving-our-pull-requests-heres-how-we-made-it-safe/, 2026-04-21).
- Ask about attribution; never impose trailers. Among repos with AI policies, 51% required disclosure and 74% a human in the loop (https://arxiv.org/abs/2605.16706, 2026-05). Check cloud-specific attribution limits before promising the same behavior as interactive clients (https://cursor.com/docs, read current controls).
- Agent PRs remain drafts pending human review; the tasking person should not be the only approver where team controls permit. Encode existing risk tiers, do not invent them for small teams. Automatic approval availability is not authorization to publish/merge or weaken human review [policy].

## Review

Review plans/specs before large implementation; sequence migrations into independently verifiable units (https://github.com/humanlayer/advanced-context-engineering-for-coding-agents/blob/main/ace-fca.md, 2025; https://github.com/cursor/plugins/tree/main/pstack, 2026-08).

AI review needs severity floors, skip rules for generated/lockfile noise, deduplication, explicit non-findings and nit caps. Cloudflare reported 131K reviews/month at $0.98 median (https://blog.cloudflare.com/ai-code-review/, 2026-04-20). Reviewers approved more and commented less on agent PRs over time (https://arxiv.org/abs/2606.22721, 2026-06); noisy bots train neglect. Keep prompts/config maintained to avoid prompt rot (https://getdx.com/blog/how-faire-platform-team-built-an-ai-code-review-agent/, 2025-08).

For the team's selected review tool, fetch official docs before planning:

- https://code.claude.com/docs/en/code-review and https://claude.com/resources/articles/introducing-claude-ship — current review, repair and approval authority, tuning files, eligibility and observe-only options?
- https://developers.openai.com/codex/integrations/github — review-rule discovery, scopes and supported behavior?
- https://docs.github.com/en/copilot/concepts/agents/cloud-agent/risks-and-mitigations — approval/merge protections and current administrator controls?

Emit a tuning file only when that review system is actually used. Preserve publishing/merge authorization and human review irrespective of product features.

## CI and distribution

Deterministic lint/type/test/security checks are tool-independent; no agent or review bot can reinterpret a failing build. Emit agent workflows only for teams already using that CI service. Prevent bot-to-bot loops, inspect actor authorization separately for mentions and schedules, and ensure the chosen push identity triggers checks. Bound turns/time/concurrency and scale review cost to risk [policy].

Fetch https://code.claude.com/docs/en/github-actions for current trigger authorization, token handling, bot allowlists, publishing identity and cost controls. A schedule has no initiating human to authorize: never assume interactive mention controls protect it. Fetch https://code.claude.com/docs/en/settings and https://code.claude.com/docs/en/plugin-marketplaces to resolve shared, local and managed precedence and plugin distribution. Keep reviewed team policy committed, personal values local and org mandates in managed policy.

Respect an OSS project's contribution restrictions; state verification/disclosure/review expectations where needed, not generic policy by default. Low-quality submissions burden maintainers (https://www.theregister.com/2026/01/21/curl_ends_bug_bounty/, 2026-01-21).

## Impact calibration

METR's RCT found experienced developers 19% slower while feeling 20% faster with early-2025 tools; its follow-up called replication very weak because of selection, with estimates −18% to −4% and intervals crossing zero (https://metr.org/blog/2025-07-10-early-2025-ai-experienced-os-dev-study/, 2025-07-10; https://metr.org/blog/2026-02-24-uplift-update/, 2026-02-24). A Microsoft rollout reported about 24% more merged PRs across tens of thousands of engineers, sustained four months: observational internal data, output proxy rather than delivered value (https://arxiv.org/abs/2607.01418, 2026-07-01). Gated auto-approval selects easy changes; low revert rates and population quality declines need not contradict. Promise no productivity outcome.
