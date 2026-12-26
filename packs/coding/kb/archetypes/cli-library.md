---
topic: archetypes/cli-library
reviewed: 2026-12-26
---

# CLI, libraries and SDKs

Protect public APIs and release authority. Keep instruction files small with strong existing gates; shipped libraries vary from hundreds of bytes to rule-dense files, so size is not evidence of quality [heuristic].

## Compatibility

Discover an API-diff gate and the actual version floor; never bump it unasked. Public API, exported feature and generated SDK changes need the project's approval policy. Respect existing fences around workflows, ownership, license and versions. Use a deterministic sync check when floors span files. Generated code remains the API source of truth; retain any custom-code budget rather than inventing another layer [patterns from cargo-semver-checks, openai-python, ruff and uv, observed 2026-08-24].

Keep dependency bumps precise; do not mass-update. Libraries with major dependents can justify downstream test runs, not small projects by default. Pre-release diff review found four blockers before sqlite-utils shipped a major version (https://simonwillison.net/2026/Jul/7/sqlite-utils-4/, 2026-07-07); scope such review to correctness/compatibility.

## Docs and platform checks

Run examples/docstrings and embedded help checks through the existing runner; executable docs prevent drift. Keep changelog/version intent reviewable using the team's release mechanism. Changes should carry tests/docs and an issue reference where the repo requires it (https://simonwillison.net/2022/Nov/26/productivity/, 2022-11-26).

Document what local checks cannot cover: target-specific compilation, watcher/sandbox limitations and the CI matrix. Name real local approximations and CI error-retrieval commands; do not assert cross-platform verification from one platform. Preserve snapshot/test-integrity rules when project-specific.

## Fetch before generation

- https://github.com/obi1kenobi/cargo-semver-checks, https://mkdocstrings.github.io/griffe/, https://api-extractor.com/ and https://pkg.go.dev/golang.org/x/exp/apidiff — selected stack's public-surface comparison and review artifacts?
- https://doc.rust-lang.org/rustdoc/write-documentation/documentation-tests.html and https://twoslash.netlify.app/ — current executable-doc support where needed?
- https://til.simonwillison.net/python/cog-to-update-help-in-readme — can the established help-check pattern fit existing docs?
- https://docs.pypi.org/trusted-publishers/ and the selected registry's publishing docs — current OIDC identity, least privileges and build/publish separation? Do not copy token lifetimes or eligibility lists.

## Release fence

Humans approve/merge release changes; agents do not publish without explicit authorization. Prefer advising on existing release config over rewriting it. Pin third-party Actions, keep publish authority separate from build, and do not introduce dangerous privileged PR triggers or suppress their checks. The Nx supply-chain incident began through such a workflow path (https://nx.dev/blog/s1ngularity-postmortem, 2025-09-05). Generated release files are regenerated through their owning tool, never hand-maintained silently.
