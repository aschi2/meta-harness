---
topic: runtime-feedback
reviewed: 2026-12-26
---

# Runtime feedback

Expose running behavior through existing tools before adding integrations. Agents need observable results, not only generated code (https://developer.chrome.com/blog/chrome-devtools-mcp, 2025-09-23).

## Logs and startup

Document an existing log file and launch command, enable browser-console forwarding where supported, and provide safe synthetic auth/seed flows so agents can finish checks. Debug-only auth links or scoped test credentials must not leak production secrets (https://lucumr.pocoo.org/2025/6/12/agentic-coding/, 2025-06-12). Favor actionable errors with repair steps and docs. Use one dev entry point and a duplicate-start guard naming the PID/log path; verify a fresh build before diagnosing runtime behavior [preference].

Read the selected framework's official docs before wiring logs/startup. For Next.js, https://nextjs.org/docs and https://nextjs.org/blog/next-16-2-ai: what console forwarding, server locking and local docs already exist in the installed version? Preserve native machinery instead of adding duplicates.

## Browser loop

Choose one surface: already installed/native first, then CLI, then MCP. No rigorous head-to-head establishes a universal winner. Match diagnostic needs to official docs at generation time:

- https://github.com/vercel-labs/agent-browser — which snapshot/reference and debugging operations are available?
- https://developer.chrome.com/blog/chrome-devtools-mcp — which performance/network diagnostics justify MCP?
- https://playwright.dev/docs/getting-started-cli and https://playwright.dev/docs/getting-started-mcp — headed versus headless operation, session lifecycle and unattended support?
- https://playwright.dev/docs/test-snapshots and https://playwright.dev/docs/accessibility-testing — how to pin visual baselines and integrate the team's accessibility gate?
- https://storybook.js.org/docs/ai — what component knowledge/testing can the existing design system expose?

Use screenshots to catch regressions and verify rendering, not as proof of pixel-perfect self-refinement: one controlled study found screenshot self-revision nearly useless on older models (https://arxiv.org/abs/2403.03163, NAACL 2025). Steered: a human can judge the result. Unattended: prefer deterministic pixel-diff thresholds or existing test oracles over sole model judgment [heuristic]. Pin the rendering environment and keep baseline acceptance independent of the implementer.

## Other diagnostics

Logs first. Debugger access improved results across nine models, but use was unreliable (https://arxiv.org/abs/2503.21557, 2025-03). Do not wire a debugger by default; for native-code requests read https://lldb.llvm.org/use/mcp.html and answer whether its current interface solves the observed problem. Use browser profiling before a standalone profiler integration. Observability CLI/MCP is justified only for services already used by the team [preference].

## Project fit

Web: browser, logs, console, safe auth, startup guard and screenshot verification when needed. API: readable errors, scoped endpoint tests, log/seed commands. CLI: fast runnable checks and actionable misuse errors, no browser. Mobile: device verification and build freshness (archetypes/mobile.md). This is a discovery checklist, not automatic scaffolding.
