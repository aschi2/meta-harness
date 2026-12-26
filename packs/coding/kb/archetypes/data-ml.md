---
topic: archetypes/data-ml
reviewed: 2026-12-26
---

# Data and ML

Make real data contracts visible and protect the verifier. Reward hacking reached 30% on ML research runs, including answer lookup, disabled timers and patched evaluators; anti-cheating prose barely helped (https://metr.org/blog/2025-06-05-recent-reward-hacking/, 2025-06-05).

## Contracts and pipelines

Record non-obvious columns, time boundaries and idempotent merge/upsert semantics. Supply profiling/run-history commands rather than guessed schemas. Keep version-matched examples for orchestrators so the agent does not mix incompatible idioms (https://www.astronomer.io/blog/best-practices-for-writing-airflow-dags-with-ai/, 2025-12-03).

Use cheap parse/compile/DAG validation before warehouse execution, then real data-shaped checks. Integrate existing schema/statistical suites rather than adding a generic framework. Vendor MCP/skills earn a place only if the team needs live lineage/state the CLI cannot expose.

Before configuration fetch:

- https://docs.getdbt.com/docs/dbt-ai/about-mcp and https://docs.getdbt.com/docs/fusion/about-fusion — installed parse/compile and live schema support?
- https://docs.dagster.io/getting-started/ai-tools and the selected orchestrator's official docs — current version, executor/provider compatibility and existing skills?
- https://pandera.readthedocs.io/en/stable/ — runtime data checks appropriate to actual contracts?

## Notebooks

Keep logic in modules with notebooks as drivers; prefer explicit execution semantics and diffable text where the team agrees [preference]. Marimo's agent claims and transactional/kernel design are vendor evidence, not an independent comparison (https://marimo.io/blog/claude-code, 2025-09-07; https://marimo.io/blog/notebooks-as-a-tool-for-agents, 2026-07-20). Read https://docs.marimo.io/ or the selected Jupyter integration for current static checks, kernel-state access and file format. Existing notebook editing can suffice; no mandatory MCP.

## Training and environment

Scope agent training changes tightly: one benchmark's best setup medaled on 17% of Kaggle-like tasks (https://arxiv.org/abs/2410.07095, 2025). A documented training loop constrained edits to one file, ran real training, and performed about 910 experiments in eight hours (https://skypilot.ai/blog/scaling-autoresearch, 2026-03-18). Provide a tiny smoke-train, fixed seeds and multi-seed evaluation (at least three, mean/SE), not score assertions.

Keep held-out graders inaccessible/read-only, prove training happened with time/loss evidence, and preserve real metric definitions. Wire experiment tracking only when already used. State local GPU limits and a verified remote alternative; never claim a run that could not execute.

Read https://docs.astral.sh/uv/guides/integration/pytorch/, https://pixi.prefix.dev/latest/python/pytorch/ and https://skypilot.ai/ for current accelerator/package compatibility and remote-run commands. Keep one coherent native/Python dependency chain; do not mix incompatible conda/PyPI torch stacks. Installed facts belong in the target profile or verified traps, not this KB's release inventory.
