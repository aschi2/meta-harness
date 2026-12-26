---
topic: languages/typescript
reviewed: 2026-12-26
---

# TypeScript

Keep the repo's package manager and lint/format stack. For new teams/monorepos prefer a manager that rejects undeclared imports; single-package projects can choose speed/simplicity [preference]. Prefer fast formatting/linting, retaining plugin-dependent rules rather than migrating working ESLint/Prettier setups. Never select tooling from copied compiler-release claims.

Vendor release benchmarks reported about 10× faster compiler checks (https://devblogs.microsoft.com/typescript/announcing-typescript-7-0/, 2026-07-08) and 35× faster formatting (https://biomejs.dev/blog/biome-v2/, 2025-06-17). These are dated comparisons, not current compatibility or latency guarantees.

## Verification and types

Discover a strict typecheck, non-watch single-test command and cheap package-scoped verification. Add format/type/test hooks only for demonstrated need; apply automation-surface.md's stderr, recursion and ordering rules. Focus monorepo checks on affected packages, enforce boundaries and import shared packages by name.

Use discriminated unions, meaningful primitive types, exhaustive handling and schema-derived types; do not cast errors away. Gate unsafe-any/assertion patterns with existing lint rules. Keep lockfiles and frozen CI installs; verify new dependencies (https://github.com/cursor/plugins/tree/main/pstack, 2026-08).

## Framework currency

A framework eval measured 53% baseline, 53% with untriggered skills and 100% with a compressed local-docs index (~8KB). It supports retrieval pointers, not a universal score promise (https://vercel.com/blog/agents-md-outperforms-skills-in-our-agent-evals, 2026-01-27). Preserve existing framework-generated docs pointers; prefer version-matched local docs, docs integrations only as fallback. Guard duplicate server launches where the framework does not already do so.

## Fetch before generation

- https://pnpm.io/motivation, https://www.typescriptlang.org/docs/ and https://biomejs.dev/ — installed compiler/checker compatibility, strict options for runtime/bundler choice, and lint plugin needs? Do not copy releases or speed comparisons without dated measurements.
- https://vitest.dev/guide/filtering and https://turborepo.dev/docs/reference/boundaries — current non-watch focused commands, affected checks and boundary enforcement?
- https://nx.dev/features/enhance-AI — does this workspace need graph tooling?
- https://nextjs.org/blog/next-16-2-ai and https://nextjs.org/docs — does the installed framework already provide local docs, console forwarding or startup locking?
- https://code.claude.com/docs/en/discover-plugins — current native LSP and workspace setup? False unresolved-import diagnostics require configuration repair, not casts.

Instructions carry verified commands and nondefault choices, not generic ESM/style rules already enforced by configuration.
