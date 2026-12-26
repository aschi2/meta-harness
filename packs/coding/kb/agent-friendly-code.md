---
topic: agent-friendly-code
reviewed: 2026-12-26
---

# Agent-friendly code

This is advisory guidance, not authorization to restructure a repo. Agent-friendly properties are mostly ordinary engineering made observable: types, tests, docs and fast checks (https://simonwillison.net/2025/Oct/7/vibe-engineering/, 2025-10-07).

## Types and verification

Static typing gives deterministic feedback; constrained generation cut compile errors by more than half (https://arxiv.org/abs/2504.09246, 2025-04). For greenfield, TypeScript or Go are practitioner preferences, Python works with enforced typing; prefer stable well-documented frameworks (https://lucumr.pocoo.org/2025/6/12/agentic-coding/, 2025-06-12). Do not cite language rankings as universal: Multi-SWE-bench and SWE-bench Multilingual reverse ordering (https://arxiv.org/abs/2504.02605, 2025-04; https://www.swebench.com/multilingual.html, 2025).

Discover a runnable check and focused test command. Greenfield features need real type/lint/unit/smoke verification before implementation, not invented instructions. Test-first means prove red then implement; committing red is an optional safeguard requiring authorization (https://simonwillison.net/guides/agentic-engineering-patterns/red-green-tdd/, 2026-02-23). Longer unattended work needs stronger independent completion checks (automation-surface.md). One study measured AGENTS.md runtime −28.6%, output tokens −16.6% with comparable completion over 124 PRs/ten repos; no universal success claim follows (https://arxiv.org/abs/2601.20404, 2026-03-30).

## Locality and feedback

Success falls as file count/diff size grows; colocated change surfaces are a plausible response, not a tested topology prescription (https://arxiv.org/abs/2504.08703, 2025-04; Multi-SWE-bench above). Prefer explicit local code and visible security checks over clever indirection [practitioner preference]. Do not recommend monorepo/microservice migrations for agent convenience.

One autonomous-shop report described a million-line layered monolith with structural linters, a roughly 100-line instruction index, docs gardening and debt cleanup. It is first-party unaudited evidence, previously inaccessible directly and corroborated secondarily; it does not establish the same return for interactive work (https://openai.com/index/harness-engineering/, 2026-02-11; https://www.infoq.com/news/2026/02/openai-harness-engineering-codex/, 2026-02).

Focused scripts replaced 30–60-second builds in one case (https://www.aaron-gustafson.com/notebook/optimizing-your-codebase-for-ai-coding-agents/, 2025-10-21). Keep checks fast, successful output quiet and failures actionable. Installed LSP, readable log files, duplicate-start guards and safe synthetic auth flows can help; add machinery only for observed pain. Aggressive log compression cut input tokens 17% but raised total cost 67% in one unreplicated preprint; keep logs readable (https://arxiv.org/abs/2604.07502, 2026).

## Brownfield order

Start with characterization tests around touched behavior, capture invisible context in maintained docs, then use reversible phases with data integrity/security non-negotiable. Add types only alongside these protections, not as an unmeasured cure. One practitioner prepared lint/type checks and 120 E2E tests before a week-estimated migration completed in a day; anecdote, not forecast (https://thegeneralpartnership.substack.com/p/a-practical-guide-to-brownfield-ai, 2026-02-04; https://www.isaqb.org/blog/ai-agents-dont-modernize-legacy-code-on-their-own/, 2026-05-18).

Before recommending tool-specific verification machinery, fetch https://code.claude.com/docs/en/best-practices and the selected tool pages in automation-surface.md: what native checks already exist, what is missing, and which smallest addition closes that gap?
