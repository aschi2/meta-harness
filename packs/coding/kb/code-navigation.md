---
topic: code-navigation
reviewed: 2026-12-26
---

# Code navigation

Start with glob/grep/read. Keyword-only agents achieved over 90% of RAG performance; ContextBench found marginal gains from elaborate retrieval (https://arxiv.org/abs/2602.23368, cited 2026-09-02; https://arxiv.org/abs/2602.05892, 2026). No primary evidence supports a different infrastructure split by interactive/unattended mode.

## Discovery tiers

These are heuristics, not vendor thresholds. Count source files excluding generated/vendor output even if tracked; structure overrides count. Record the highest triggered tier in the profile for update detection.

- S: fewer than about 1,000 files, single package. One root AGENTS.md, grep, existing ignore hygiene; no extra infrastructure.
- M: about 1,000–10,000 files or multi-package. Consider package-scoped instructions/commands, native LSP, existing navigation shortcuts and generated-directory access restrictions when they solve observed problems. Name when to use an installed navigation aid; tools may otherwise go unused.
- L: over about 10,000 files, monorepo or cross-repo. Add scoped context/exclusions and start from the package directory where useful. Semantic indexing requires demonstrated conceptual-lookup pain or slow search; prefer an existing org index or maintained tool, never a bespoke embedding pipeline.

Cursor measured retention gains concentrated over 1,000 files (+2.6% versus +0.3% overall; https://cursor.com/blog/semsearch, 2025-11-06). Grep plus semantic search improved read precision in a vendor benchmark (https://www.startuphub.ai/ai-news/ai-research/2026/claude-code-benchmarking-semantic-search-vs-grep, 2026-06-03). Contested: other vendors prefer no index or reject pure embeddings for staleness. Searches exceeding 15 seconds were one operational indexing trigger, not a general limit. Cross-repo lookup is a separate need (https://sourcegraph.com/blog/agentic-coding, 2026-05-21).

## Fetch before wiring

- https://code.claude.com/docs/en/large-codebases and https://code.claude.com/docs/en/memory — package scope, path-scoped guidance, exclusions and current loading behavior? Scope hints can use existing orientation; no automatic SessionStart hook.
- https://code.claude.com/docs/en/discover-plugins and https://github.com/oraios/serena — native LSP availability versus a bridge for the installed language/tool?
- https://sourcegraph.com/blog/agentic-coding — can a maintained index meet the identified need? For markdown corpora, verify the selected tool's official repository rather than inferring code-search fitness.
- https://code.claude.com/docs/en/monitoring-usage — what opt-in invocation telemetry can identify unused aids, with what privacy controls?

Sonar's structural-navigation report claimed up to 36% token reduction, vendor-only; consider, do not prefer without independent measurement (https://www.sonarsource.com/blog/cut-your-coding-agents-cost-with-sonar-semantic-code-navigation/, 2026-06).

## Maps and upkeep

A map study used 10× fewer tokens but answered worse; 23% of repositories' AI config artifacts had stale references (https://arxiv.org/abs/2603.27277, 2026; https://arxiv.org/abs/2606.09090, 2026-06-08). Stale documentation can mislead agents (https://arxiv.org/abs/2602.20478, 2026-02-24). Generate maps only for unconventional layouts, as pointers with PR review and an upkeep owner; otherwise omit them. Prefer maintained structural/LSP tools over generating a ctags/indexing layer [preference]. Every checked-in navigation aid must be owned or self-maintaining; remove unused aids, not just add more.
