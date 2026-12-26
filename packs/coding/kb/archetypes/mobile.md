---
topic: archetypes/mobile
reviewed: 2026-12-26
---

# Mobile

Device feedback, fresh binaries and signing boundaries define this harness. Prefer installed first-party tooling over extra integrations; no feature inventory belongs here.

## Fetch platform facts before planning

- Flutter: https://docs.flutter.dev/ai/mcp-server and https://docs.flutter.dev/ai/ai-rules — current runtime control, generated rules and agent-driver impact on keyboard input? Gate automation-only drivers outside normal app use.
- iOS: https://github.com/getsentry/XcodeBuildMCP — supported build/test/simulator workflow and signing requirements? Verify any optional interaction server's security advisories before pinning it. Keep everyday checks on simulators rather than signed devices.
- Android: https://developer.android.com/tools/agents/android-cli and https://developer.android.com/studio/preview/gemini/journeys — current device/docs tooling and build-cache compatibility? Do not retain version flags or workaround claims without checking installed behavior.
- Expo/RN: https://docs.expo.dev/agents.md — what generated config already exists? Preserve reviewed native scaffolding; do not assume bare RN has the same tooling.
- Screenshots: https://github.com/takahirom/roborazzi, https://developer.android.com/studio/preview/compose-screenshot-testing and https://github.com/pointfreeco/swift-snapshot-testing — headless versus device checks, hardware constraints, exact baseline environment and refresh protocol?
- Signing: https://docs.fastlane.tools/actions/match/ — current read-only credential use and supervision requirements?

## Verification ladder

Choose the cheapest check that answers the question: focused unit/widget tests, supported device-free screenshots, simulator/emulator interaction, then human UI review. Verify single-test syntax and the blessed build command locally. Accessibility/tree-based actions are usually more deterministic than vision; use screenshots where semantics are missing [heuristic].

Pin snapshot environments to their recording devices, use the existing large-asset strategy, and require an independent baseline acceptor. A stale binary can mislead every runtime conclusion; wait for fresh build completion before launching. Build once/test many where supported. Do not scaffold screenshot tests or LFS merely because the repo is mobile [preference].

## Project traps

Look up SDK/API behavior rather than trusting training data; use official searchable docs first. Apple-doc rendering can require an alternate reader; a third-party proxy such as https://sosumi.ai is an explicit trust dependency, not a mandatory emitted pointer. Read current platform docs for target-size/accessibility requirements: https://developer.apple.com/design/human-interface-guidelines/ and https://m3.material.io/ (generation-time questions: units, minimums and exceptions?). Generated UIs repeat undersized targets (https://mintviz.usv.ro/publications/2025.W4A.3.pdf, W4A 2025).

User-visible quality wins over implementation convenience (https://github.com/cursor/plugins/tree/main/pstack, 2026-08). Signing certificates, provisioning, keystores, store submission and privacy-manifest changes require human supervision. Protect key material with native access controls. A new protected-resource API needs its required usage-description entry; build/unit checks alone may miss the runtime crash [known platform trap; verify in current Apple API docs].
