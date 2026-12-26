---
topic: memory-and-docs
reviewed: 2026-12-26
---

# Memory and docs

Prefer native memory and existing docs; extra files require an actual sharing or continuity need. GitHub's production memory A/B measured PR merge +7 points (p<0.00001; https://github.blog/ai-and-ml/github-copilot/building-an-agentic-memory-system-for-github-copilot/, 2026-01-15). Anthropic measured agentic search +39% with memory plus context editing, not memory alone (https://claude.com/blog/context-management, 2025-09-29).

## Choose the surface

- Standing verified commands, nondefault conventions and known traps: AGENTS.md. Conditional procedures: skills/scoped rules. Agent learnings: memory. Durable explanations: docs/ADRs. Plans, feature lists and progress: task state, not standing instructions (https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents, 2025-09-29).
- Plain files and retrieval are the baseline; do not generate vector/graph stores or memory banks loaded every session. Letta measured filesystem+grep 74.0% versus graph memory 68.5% on conversational LoCoMo, not coding (https://www.letta.com/blog/benchmarking-ai-agent-memory/, 2025-08-12). Prefer existing docs for cross-tool sharing.
- Entries use types, absolute dates and code citations checked against current behavior, not just surviving paths. Do not duplicate code-derived facts or AGENTS.md. Delete contradicted ordinary memories; promote a standing rule after a second mistake. Citation-verified memories self-healed even with seeded falsehoods (GitHub, 2026-01-15, above).

## Fetch current memory behavior

Read https://code.claude.com/docs/en/memory and https://learn.chatgpt.com/docs/customization/memories before planning: is memory available/enabled, where does it persist, what loads, and how is it controlled? Codex local memories have shipped and are off by default (checked 2026-12-26). Keep changing defaults, paths and limits on those official pages. Machine-local memory does not provide cross-machine continuity by itself. Ephemeral runners require explicit persistence or checked-in task state; do not silently enable memory or provision storage [preference].

## Optional notes layer

Generate `docs/agent-notes.md` only on explicit request or when adopting an existing file, together with a real consolidation procedure. Do not infer need from repo size. Use a conditional read pointer, not startup loading. Without this layer, an existing memory/docs surface can capture a demonstrated lesson; no generic capture rule is mandatory.

- Keep raw evidence, maintained notes and standing instructions separate. A single file is this pack's simplification of Karpathy's wiki and WikiSkill's indexed pages (https://gist.github.com/karpathy/442a6bf555914893e9891c11519de94f, 2026-04-04; https://arxiv.org/abs/2608.27454, 2026-08-27).
- Consolidate duplicates, verify claims, mark superseded entries and propose promotions with provenance after recurrence. Preserve rejected attempts and notes across code reverts; correct entries rather than erasing the failure trail [heuristic]. Promotion remains a human decision, not a numerical auto-apply loop.
- WikiSkill improved most settings across five models/five non-repository benchmarks. Rollout-agent wiki access reduced resulting skill quality (63.7%→60.9%); its maintainer/wiki ablation did not isolate either. A separate gate selected 11/14 evolved skills, nine improving tests (https://arxiv.org/abs/2608.02636, 2026-07-31). These support caution, not repository productivity claims. Context-file cost evidence is in context-files.md.

## Docs and continuity

Use focused docs with read-when pointers, never copied overviews. Add ADR templates only for actual decisions, recording rejected alternatives; never fabricate history. Generate llms.txt only for a published docs site, not as a general web standard [heuristic]. Update docs with behavior changes; add drift automation only after a demonstrated problem.

Long unattended work can justify a progress log and protected feature list; checkpoints require the owner's commit policy. Research→reviewed plan→fresh execution is a useful recipe, not a fixed plan-length rule. Keep one continuity artifact per concern (https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents, 2025-11-26; https://github.com/humanlayer/advanced-context-engineering-for-coding-agents/blob/main/ace-fca.md, 2025, self-reported). Do not scaffold empty docs or stale architecture maps.
