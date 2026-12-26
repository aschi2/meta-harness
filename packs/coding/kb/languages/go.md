---
topic: languages/go
reviewed: 2026-12-26
---

# Go

Exploit fast builds, cached tests, compiler diagnostics and package-level navigation; these are loop advantages, not proof of model competence. One multilingual benchmark resolved 31% despite Go's simple tooling (https://lucumr.pocoo.org/2026/2/9/a-language-for-agents/, 2026-02-09; https://www.swebench.com/multilingual.html, 2025).

## Feedback

Keep the repo's formatter; use existing lint/type/test checks before custom rules. Prioritize ignored errors, invalid assertions, nil returns, error wrapping and response-body ownership. Do not let style/complexity rules fight legitimate table-driven tests; ensure diagnostics are not silently truncated [preference].

Document a verified single-test/subcase invocation. Cached test output is a pass, not a skip; force reruns only when investigating staleness. Race detection's documented 2–20× runtime makes it CI/pre-merge rather than an every-edit hook (https://go.dev/doc/articles/race_detector, cited 2026-08-24). Heavy concurrency can justify leak detection. Generated code needs an explicit regeneration command; module tidying follows dependency changes, and vendoring may solve network-sandbox constraints.

Respect workspace ownership; do not introduce a stray workspace file or commit one against the team's policy. Multi-module repos can justify nested instructions. Prefer existing library functions over hallucinated utilities/hand-rolled duplicates; design/auth/complexity flaws still need review (https://www.hived.space/blog/ai-coding-at-hived, 2026-05-12; https://crawshaw.io/blog/programming-with-agents, 2025-06-08).

## Fetch before generation

- https://pkg.go.dev/cmd/go and https://go.dev/ref/mod — current focused/cacheable test behavior, generator, module/workspace and vendoring commands?
- https://golangci-lint.run/docs/product/migration-guide/ and https://golangci-lint.run/docs/linters/ — installed config schema, formatter split and rules for the error/ownership failures above? Do not copy release migrations or option inventories.
- https://github.com/uber-go/goleak and https://go.dev/gopls/features/mcp — leak checker and native diagnostics/modernization support that solve a real need?

Project conventions can include context-first parameters, wrapped errors, small consumer-owned interfaces, temp/parallel test practices and golden updates, only when true of this repo (https://github.com/charmbracelet/crush/blob/main/AGENTS.md, observed 2026-08-24). Suppress redundant success chatter, never diagnostic evidence.
