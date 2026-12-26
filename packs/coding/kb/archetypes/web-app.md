---
topic: archetypes/web-app
reviewed: 2026-12-26
---

# Web applications

Use runtime-feedback.md and the language playbook; this checklist adds only demonstrated web-specific needs.

## Verification and state

Prefer the existing E2E stack; Playwright is the greenfield choice [preference]. Protect auth state as credentials, use API setup where practical, share storage only when tests do not conflict, and isolate accounts when tests mutate server state. Document focused non-watch tests before whole suites. Use real-browser component tests for browser behavior, simulated DOM for logic [preference].

Discover named, runnable seed and reset commands; prove whether reset also seeds. Deterministic fixtures matter more than generator brand. Cloud runners need dependencies/database preprovisioned rather than repeated trial-and-error setup. Preserve framework-generated harness content after reviewing it.

## Fetch before wiring

- https://playwright.dev/docs/test-agents, https://playwright.dev/docs/auth and https://playwright.dev/docs/test-cli — current generated-agent upkeep, auth isolation and focused/failed-test commands?
- https://vitest.dev/guide/browser/ — current browser component setup?
- https://vercel.com/docs/deployment-protection/automated-agent-access and https://developers.cloudflare.com/workers/configuration/previews/ — preview authentication, secret handling, public exposure and unsupported services? Use approved automation access, never bypass secrets in query strings. Wire deployment-triggered verification only for existing preview workflows.
- https://neon.com/docs/guides/vercel-previews-integration, https://www.prisma.io/docs/orm/prisma-migrate/workflows/seeding and https://orm.drizzle.team/docs/seed-overview — branch cleanup, migration/seed/reset semantics and reproducibility for the selected stack?
- https://docs.github.com/en/copilot/customizing-copilot/customizing-the-development-environment-for-copilot-coding-agent — current cloud setup for private deps/services?
- https://storybook.js.org/docs/ai and https://developers.figma.com/docs/figma-mcp-server/ — component manifests, testing, access and installed-version compatibility? Check actual props before using them; add design integration only for teams using it.
- https://nextjs.org/docs/app/getting-started/server-and-client-components, https://nextjs.org/docs/messages/react-hydration-error and https://vercel.com/docs/functions/runtimes/edge-runtime — server/client enforcement, public env exposure, hydration traps and supported runtimes? Never emit an obsolete runtime recommendation.

Keep existing API-contract choices; generated cross-language clients need a named regeneration command. Use framework-supported server/client boundary checks rather than prose alone. Deployment observability integrates only platforms the team uses; scope credentials (security.md).

## Design and accessibility

Design Tokens has a 2025-10-28 Final Community Group Report, not a W3C Recommendation; token pipelines remain project-specific, not default scaffolding (https://www.designtokens.org/tr/2025.10/, checked 2026-12-26).

Research found generated UIs repeated small targets, poor contrast and missing semantics; accessibility prompts reduced violations but did not solve semantics (https://mintviz.usv.ro/publications/2025.W4A.3.pdf, W4A 2025; https://arxiv.org/abs/2510.13914, 2025-10). Prefer checkable target/contrast/label/landmark requirements and existing accessibility tests. Read https://www.w3.org/TR/WCAG22/ for current conformance criteria; do not substitute slogans or generic guideline packs for checks. User-visible quality outranks implementation convenience (https://github.com/cursor/plugins/tree/main/pstack, 2026-08).

Do not encode popular UX laws as facts: menu interpretations of Miller are wrong (working memory about 3–5 chunks), choice-overload meta-analysis averaged virtually zero, and the attributed Doherty threshold/Zeigarnik claims are unsupported here (https://pmc.ncbi.nlm.nih.gov/articles/PMC2864034/, 2010; https://academic.oup.com/jcr/article-lookup/doi/10.1086/651235, 2010). Guideline packs without outcome evals are rule sources to inspect, not evidence for long instruction lists.
