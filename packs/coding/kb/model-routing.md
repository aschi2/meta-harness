---
topic: model-routing
reviewed: 2026-12-26
---

# Model routing

Model choice is usually personal/org configuration; the repo surface is small. Keep the main session model unpinned without explicit team agreement [preference].

## Evidence

- Architect/editor pairing improved an aider benchmark 77.4%→80.5%; a cheap executor with a stronger advisor gained 2.7pp on SWE-bench Multilingual at 11.9% lower cost, and doubled a small model's BrowseComp score at 85% lower cost than mid-tier solo (https://aider.chat/2024/09/26/architect.html, 2024-09; https://claude.com/blog/the-advisor-strategy, 2026-04-09).
- Cloudflare's tiered fleet reported median $0.98 per review across 131K monthly reviews, using stronger coordination/judgment and cheaper specialists (https://blog.cloudflare.com/ai-code-review/, 2026-04-20). This is historical operating evidence, not current pricing.
- Some practitioners prefer the strongest model throughout because mixing feels unpredictable (https://lucumr.pocoo.org/2025/7/30/things-that-didnt-work/, 2025-07-30). Tiering is optional; auto-router quality needs measurement rather than marketing assumptions.
- Effort names are model-relative. Choose the lowest level that reliably completes the task; higher settings can overthink [heuristic]. A 90-run study found high→xhigh nearly eliminated first-attempt environment setup failures (17–18/18 passed; https://arxiv.org/abs/2607.02436, 2026-07, single-source). Bias unattended work one rung higher than comparable interactive work when first-attempt failure is expensive, then measure.

## Generation rules

Use cheaper routing only on isolated mechanical subagents or forked skills, inherit elsewhere. Do not place a model override on an inline skill: a turn-wide override can reroute an entire headless run. Routing prose for another harness does not become a portable vendor field. Pin CI models for reproducibility. Centralized org routing versus repo-local specialist pins is contested; default to repo pins only for isolated specialists/CI (https://blog.cloudflare.com/internal-ai-engineering-stack/, 2026-04-20) [preference].

Before emitting fields, fetch:

- https://code.claude.com/docs/en/model-config, https://code.claude.com/docs/en/sub-agents and https://code.claude.com/docs/en/skills — current supported models/effort, inline versus fork scope, per-spawn/definition/environment precedence and org overrides?
- https://code.claude.com/docs/en/advisor and https://code.claude.com/docs/en/workflows — does an advisor/workflow solve the observed need, and what controls it? Do not keep default modes, tiers or flags here.
- https://learn.chatgpt.com/docs/config-file/config-reference and https://developers.openai.com/cookbook/examples/gpt-5/codex_prompting_guide — current effort and autonomous-task guidance for the selected Codex model?
- https://code.claude.com/docs/en/monitoring-usage and https://code.claude.com/docs/en/costs — current attribution, privacy and spend controls?

Report subscription versus API tradeoffs without deciding for the user; self-reported historical subscription savings of 5–10× and $12K/month for three API users are not general price comparisons [self-reported, prior KB evidence]. Multi-agent runs cost more: the historical Claude plan-mode team estimate was about 7× tokens, not every team's multiplier. Say when a single session suffices.
