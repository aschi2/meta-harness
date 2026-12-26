---
topic: languages/rust
reviewed: 2026-12-26
---

# Rust

Benchmark direction depends on curation: 58% on small multilingual issues versus 5–16% on large multi-file tasks. Keep work bounded and exploit compiler feedback, not a universal language ranking (https://www.swebench.com/multilingual.html, 2025; https://arxiv.org/html/2504.02605v1, 2025-04). A 100K-line port used small units and deterministic differential testing (https://blog.vjeux.com/2026/analysis/porting-100k-lines-from-typescript-to-rust-using-claude-code-in-a-month.html, 2026-01-25).

## Verification and ownership

Prefer cheap compiler checks during edits, focused tests and the established CI gate. Historical check-versus-build guidance estimated 2–3× speedup; measure this repo. Nextest can improve isolation/speed but needs a separate doctest check. Keep lockfiles for binaries and locked agent/CI builds. Optimize compile time only after observing pain: workspace splitting, linker/cache and debug-info choices.

Set warnings policy at command/config level, not blanket source denial that breaks on toolchain updates. Gate unjustified unwrap/expect in production, unnecessary clones/owned buffers, complex lifetimes and unsafe behavior; test code needs deliberate exceptions. Do not enable contradictory lint groups. Prefer expectations that expose stale suppressions. Preserve error-handling, license and dependency-source policy [preference].

Centralize shared dependency versions. Test meaningful feature combinations separately; all-features success can mask individual failures. Wrong rust-analyzer features produce misleading diagnostics. Wait for package-manager locks, avoid gratuitous clean builds, regenerate snapshots through the blessed tool and require independent acceptance.

## Fetch before generation

- https://doc.rust-lang.org/cargo/, https://doc.rust-lang.org/clippy/ and https://rust-unofficial.github.io/patterns/anti_patterns/deny-warnings.html — current focused/locked checks, workspace lint inheritance and production/test exceptions?
- https://nexte.st/ and https://github.com/taiki-e/cargo-hack — doctest exclusions and feature-combination verification?
- https://embarkstudios.github.io/cargo-deny/ — current advisories, license and source gates?
- https://rust-analyzer.github.io/ and https://code.claude.com/docs/en/discover-plugins — native LSP/macro expansion and feature settings before considering an MCP bridge?
- https://corrode.dev/blog/tips-for-faster-rust-compile-times/ — measured local compile improvements, checking the installed toolchain rather than copying flags.

Emit exact verified commands and actual nondefault traps; do not add a generic Rust canon to AGENTS.md.
