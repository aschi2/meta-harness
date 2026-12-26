---
topic: languages/cpp
reviewed: 2026-12-26
---

# C++

Invest in build feedback before agent autonomy. Multi-SWE-bench measured 3.1% resolved versus Python 44.6% on the same model; language ranking is benchmark-dependent. One uncorroborated case reported a 15-hour run, ten hours finding build/ASan setup, and a sanitizer-verified 2× database speedup; prewiring was estimated to save ~3× wall time. Retain as a case, not a promised gain (https://arxiv.org/html/2504.02605v1, 2025-04; https://www.deeplake.ai/blog/coding-agent-15h, 2026-01-28).

## Build and checks

Discover one reproducible build path, preferably shared presets with personal settings separate. Supply a generated compilation database for clangd, regenerate rather than hand-edit/commit it; non-CMake repos need their own supported generator. Cache builds and prefer efficient incremental execution. The case above reported 30-minute full builds versus under one-minute incrementals; prewarm only when needed.

Existing format/lint rules should target ownership, obsolete idioms and performance. Sanitizers need exercised tests and failing exit codes, not warnings the agent misses. Historical estimates: ASan around 2× runtime, TSan 5–10× and incompatible with simultaneous ASan. Keep heavier runs outside the focused edit loop; warnings-as-errors only for first-party targets [heuristic]. Document single-test and staged full-check commands.

## Project traps

Record the actual language standard/compiler support, ABI/public-header approval policy and generated/vendor boundaries. Respect RAII/ownership conventions and verify APIs through compile context. clangd resolves overloads/templates/macros; deep template diagnostics can still need concrete instantiations and focused excerpts. Keep success output concise, failures readable.

Independent write ownership follows build targets; exposed-header changes need integration. Encode the project's OSS AI policy, never override it. Supervise ABI changes and forbidden autonomous contributions (https://llvm.org/docs/AIToolPolicy.html, cited 2026-08). Text-based assets are more agent-accessible than binary pipelines [anecdotal]. No blanket “fullest harness” rule: additional machinery still needs evidence.

## Fetch before generation

- https://cmake.org/cmake/help/latest/manual/cmake-presets.7.html and https://clangd.llvm.org/design/compile-commands — installed preset/schema, compilation database and include-resolution setup?
- https://clang.llvm.org/extra/clang-tidy/ and https://clang.llvm.org/docs/UndefinedBehaviorSanitizer.html — supported checks, sanitizer failure/trace flags and build compatibility?
- https://google.github.io/googletest/ and https://catch2-temp.readthedocs.io/ — current single-test/fail-fast selection?

Verify commands locally; do not freeze changing version gates, compiler flags or feature inventories in the KB.
