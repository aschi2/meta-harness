# Coding harness ablation

This offline runner compares a bare inventory library with the same library after the existing `init` core applies `fixtures/inventory/plan.json`. The plan generates a readable `AGENTS.md`; the core manifest timestamp is fixed so arm preparation is repeatable. No model or hosted service is built in.

Create an experiment config with your agent executable and arguments:

```json
{
  "fixture": "inventory",
  "timeoutMinutes": 10,
  "agent": [
    "agent-command",
    "--prompt-file",
    "{prompt_file}",
    "--cwd",
    "{worktree}",
    "--metrics-file",
    "{metrics_file}"
  ]
}
```

The executable must be on PATH or absolute. Relative argv paths resolve in the fresh worktree. Arguments are passed literally without a shell. `{prompt_file}` and `{worktree}` are required, matching maintenance owner-config validation; `{metrics_file}` is optional. Only these placeholders expand, once. The agent should read the prompt, work in the supplied directory, and exit when finished. It may write `{ "tokens": 100, "turns": 3, "costUsd": 0.02 }` to the metrics path. Missing, malformed, negative, or nonnumeric metrics become null independently.

```sh
bun evals/ablation/run.ts --config experiment.json --dry-run
bun evals/ablation/run.ts --config experiment.json --out results
bun evals/ablation/run.ts --config experiment.json --case reserve --arm with --runs 3 --out results
bun evals/ablation/report.ts results
```

Defaults: six cases, both arms, three runs per case (36 agent invocations), sequentially interleaved by arm. Each invocation gets a new temporary directory and initial Git commit. Git signing policy is respected; Git identity for the synthetic baseline is scoped to that command. No commit is made in the source repository. A nonzero agent exit or timeout fails the run even if verification passes. Duration covers the agent invocation alone. Diff lines count added and removed text lines against the initial commit, including agent-created files and agent commits, before hidden verification is copied in; binary changes contribute zero text lines.

Only `repo/` goes to the agent. Prompts, the harness plan, and hidden `verify/` files remain outside that copy; verifiers are copied in after exit. Hidden tests check outcomes, immutable inputs, named errors, sibling tests, forbidden infrastructure imports, and the receipt from `bun run check`. This is filesystem separation for experimental hygiene, not a security sandbox against an agent searching outside its directory. Use a separately sandboxed agent command when needed. Hidden verification also has a one-minute timeout.

`runs.jsonl` appends one completed record per `(caseId, arm, run)`. Resume skips completed triples, repairs a torn final line, and reclaims a dead runner's lock. Concurrent live runners cannot share an output directory. A partial run with no completed record is retried with a fresh copy. Config, fixture content, and package metadata identify the experiment; changes require a fresh output directory. Interrupted temporary directories may require cleanup after a hard process kill. Logs are retained per invocation; normal runs remove temporary copies.

The report includes per-case and overall pass rates and metric means. Null metrics are excluded from means. The overall delta gives equal weight to paired cases, including partial outputs; missing arms and tied majorities cannot produce flips. This small synthetic convention suite is useful for testing the experiment mechanics. It does not replace a production failure-derived golden suite, and small deltas at this sample size are not evidence.
