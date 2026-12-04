# Skill-trigger evals

Checks whether each meta-harness skill fires for a realistic request, and stays quiet for near-miss requests that should not start it.

This suite runs only through the Claude Code CLI (`claude plugin eval`). It measures Claude's skill selection and says nothing about other harnesses.

## Run

From the repo root:

```sh
bun run eval:skills
```

Requirements: Claude Code 2.1.269 or later, git 2.31 or later, and the same Claude login your normal sessions use. Runs count against your plan or API bill. The first run in a terminal asks you to trust the plugin directory. Answer yes; the script itself does not pass `--trust-plugin`.

Extra flags go after the script name, for example `bun run eval:skills --runs 3` for three runs per case.

## What it measures

The suite has 25 cases, one directory each:

- 15 should-trigger cases, three per skill (`harness-new`, `harness-update`, `harness-learn`, `harness-maintenance`, `harness-research`). Prompts are written the way a user would type them, not copied from the skill descriptions.
- 10 near-miss cases that no harness skill should answer, such as a plain test fix, a one-line README edit, or a generic cron question.

Every case has the same five `tool_used: Skill` graders, one per skill:

- `invokes-<skill>` (`min: 1`) on the expected skill, if the case has one.
- `avoids-<skill>` (`min: 0`, `max: 0`) on every other skill.

A case passes only when all five graders pass. Because each grader names one skill, the per-run results show which skill fired:

- Recall for a skill is its should-trigger cases where `invokes-<skill>` passed, divided by its should-trigger cases.
- Precision for a skill is those passes, divided by all runs where `avoids-<skill>` failed plus those passes.

## Settings

Each choice keeps cost low or keeps the measurement honest:

- `--model claude-sonnet-5-5`: closer to the models people run day to day. Haiku is about 13 times cheaper but under-triggered badly in testing (recall 6/15 against Sonnet's 12/15, with no false fires on either), so use it only as a smoke test.
- `--ablation none`: one arm, no plugin baseline. Skill graders are excluded from the score in the with/without comparison, so this flag is required for them to count.
- `runs: 1` per case in each `case.yaml`.
- `allowed_tools: [Skill]` and `--disallow-tools Agent TaskStop`: the skill can load, but cannot write, run shell commands, or spawn subagents.
- `max_turns: 8`: a cap on the run.
- `--max-cost-usd 5`: a hard ceiling for the run.
- `--no-publish`: the HTML report stays in `results/`.

The format has no way to stop a run at the trigger decision, so a triggered run continues until the model finishes or hits `max_turns`. The run's cost includes that continuation.

## Results and cost

Each run writes `results/<timestamp>/aggregate-result.json` and `report.html`. The `results/` directory is git-ignored.

Rough cost for the full 25-case run at list price: about $0.94 on Sonnet, $0.07 on Haiku. Wall time was about one minute with `-j 4`.

## Known limits

- Each run starts in an empty working directory. Prompts that assume existing files (an `AGENTS.md`, a reference notes folder) can look like there is nothing to act on, so the model may stop before it considers a skill. Those misses reflect the empty workspace as much as the skill description.
- One run per case is noisy. On a three-case skill, one flipped run moves recall by a third. Use `--runs 3` for a steadier signal.
- The suite checks which skill fired, not whether the skill's work was right.
