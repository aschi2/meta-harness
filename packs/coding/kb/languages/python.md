---
topic: languages/python
reviewed: 2026-12-26
---

# Python

Keep existing package/environment tooling. For greenfield prefer uv and Ruff [preference]; use the chosen manager for every command, retain its lockfile and locked CI installs. Keep config centralized. Never migrate Poetry/pip or swap Black/ESLint-style equivalents simply to match a template.

Choose one configured typechecker and name its verified command/strictness. Existing checker wins; for new repos start with pyright, considering alternatives only for demonstrated needs [preference]. Generic type/error rules belong in lint/type configuration, not a growing instruction file.

## Verification and traps

Discover bootstrap, single-test, type/lint/format commands. Run checks without watch mode, diagnose slow test collection/imports, and keep top-level test imports light. Do not edit lockfiles manually or install into system Python. Document regeneration through the real package tool; specific library preferences only when the repo has them.

Recurring practitioner failures include wrong environments, bypassing pytest, missing package markers, conflicting formatters, fixture-injection confusion and async loop bugs (https://thepromptshelf.dev/blog/claude-code-python-template-guide-2026/, 2026-07-09; https://lucumr.pocoo.org/2025/6/12/agentic-coding/, 2025-06-12). Prefer explicit test functions/cases where fixture magic causes trouble. Enforce with existing tooling, then native rules, custom hooks only if those cannot express the correction. Lockfile discipline also counters the 5–22% package-hallucination rates (https://arxiv.org/abs/2406.10279, revised 2025-03).

## Fetch before wiring

- https://docs.astral.sh/uv/ and https://docs.astral.sh/ruff/ — current manager commands, locked install, touched-file formatting and lint configuration?
- https://microsoft.github.io/pyright/, https://docs.basedpyright.com/, https://docs.astral.sh/ty/ and https://mypy.readthedocs.io/ — which selected checker fits the installed stack and strictness requirements? Do not retain maturity/installation-count inventories.
- https://docs.pytest.org/ and https://github.com/zupo/awesome-pytest-speedup — focused invocation, collection diagnostics and async compatibility?
- https://code.claude.com/docs/en/discover-plugins — native LSP availability/setup for the chosen checker?

Verify any optional hook's prerequisites and apply automation-surface.md's completion/output rules; no automatic Python hook set.
