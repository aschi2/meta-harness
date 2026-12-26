---
topic: automation-surface
reviewed: 2026-12-26
---

# Automation surface

Start with verified commands and project-specific instructions. Add machinery only for demonstrated need. Enforcement order: existing project linter/typechecker/tests, then native Claude permissions or Codex rules/sandbox, then a contextual custom meta-harness command/code rule only when those cannot express the correction [policy]. If a custom hook itself fails, commands continue; it is not a security boundary.

## Skills

- Use skills for recurring conditional procedures; always-needed facts stay in AGENTS.md, references load on demand. Write descriptions that state both task and trigger. Deterministic operations belong in scripts only when scripts improve reliability (https://www.anthropic.com/engineering/equipping-agents-for-the-real-world-with-agent-skills, 2025-10-16).
- Keep portable skills cross-tool; isolate vendor fields. Side-effecting deploy/release/commit procedures require manual invocation, especially unattended. Fetch https://agentskills.io/specification, https://code.claude.com/docs/en/skills and https://learn.chatgpt.com/docs/build-skills before planning: what frontmatter, discovery, size guidance and implicit-invocation controls apply now?
- Few skills: launch recipes, release procedures and domain workflows with non-obvious steps can qualify; none is automatic. Trigger failure means always-needed references need an instruction pointer (context-files.md).
- Curated skills raised macro pass 33.9%→50.5% (+16.6pp; range +4.1 to +25.7pp), but hurt 13/87 tasks. Agent-authored skills fell below no-skill baselines by 8.1pp (Claude Code/Opus 4.7), 11.3pp (Codex/GPT-5.5) and 11.5pp (Gemini CLI/Gemini 3.1 Pro), versus curated gains 18.2/19.7/24.8pp on those pairs. This was 87 tasks, eight domains, 18 model-harness configurations, three trials; discovery/interference and added context confound authorship. Marketplace quality averaged 6.2/12 (SD 2.8), curated 10.1/12: inspect before adopting (https://arxiv.org/abs/2602.12670, 2026-06-14).
- Portable format does not ensure transfer: skills from a 4B model dropped a stronger model 50.5%→18.1% on one benchmark (https://arxiv.org/abs/2608.27454, 2026-08-27). Do not generate automatic skill-evolution loops: triggering was not evaluated, repository work was absent, and a validation gate selected 11 evolved skills across 14 settings but only nine improved test results (https://arxiv.org/abs/2608.02636, 2026-07-31).
- An explicitly requested notes layer needs consolidation: merge duplicates, verify current claims, mark superseded entries, propose human-approved promotions with provenance after a second occurrence. No notes layer means no consolidation skill (memory-and-docs.md).

## Hooks and verification

Use a hook only for a repeated failure that existing enforcement cannot handle. Formatting, context-dependent command checks and cheap completion gates are candidates; skip duplicate guards. Keep hooks small with narrow matchers and timeouts; complex logic belongs in a checked-in script [preference].

Before emitting hooks fetch https://code.claude.com/docs/en/hooks-guide and https://learn.chatgpt.com/docs/hooks: which events can block, which output channel reaches the agent, how do trust, timeouts and failure modes work? Codex events have expanded; do not reproduce an event inventory.

For the coding Stop template, verify jq and the shell as well as the project commands. Send check output to stderr before returning exit 2, respect `stop_hook_active`, and finish formatting synchronously before checking. Reserve async work for operations whose completion cannot race verification. A pass/fail gate must not become a repeated checklist prompt: one trace showed a completion-checklist infinite loop (https://arxiv.org/abs/2603.28052, 2026-03-30; n=1).

Verification priority: executable tests/type/lint, then visual evidence for UI, then judgment. State exact commands and results. Steered sessions may iterate with human supervision; unattended work needs a deterministic completion condition plus independent correctness review. Scope review to requirements and correctness; open-ended gap hunting over-flags. Read https://code.claude.com/docs/en/best-practices and https://code.claude.com/docs/en/goal to select current completion controls. Do not invent a test framework for a repo without tests; agree a minimal runnable check first.

## Permissions and isolation

Use exact verified commands or deliberate argument boundaries in allows, secrets/access restrictions in native policy, and CI for tool-independent checks. Never generate bypass/approve-everything profiles. Interactive users can handle prompts; unattended runs must explicitly choose a policy for calls that need approval. Headless Claude still starts in Manual by default; auto-mode availability has changed, so resolve it live rather than copying plan eligibility (https://code.claude.com/docs/en/permission-modes, checked 2026-12-26).

Fetch https://code.claude.com/docs/en/permissions, https://code.claude.com/docs/en/sandboxing and https://learn.chatgpt.com/docs/config-file/config-reference: what precedence, ordered deny exceptions, wrapper handling, sandbox and approval settings apply? Native deny rules and Codex rules can stop unattended commands; CI cannot undo an already executed action. Custom hooks add contextual checks but fail open (security.md).

## Portable paths

- Shared config uses repo-relative or documented portable paths, never a discovered machine home or package-manager prefix. Resolve toolchain/cache paths locally; never inherit them from another repo. For supported OSes verify candidate roots rather than guessing.
- Read official field-expansion and merge docs before emission: https://code.claude.com/docs/en/settings and https://learn.chatgpt.com/docs/config-file/config-reference. Which fields expand home/environment variables, which layers merge, and what is personal versus project policy? Do not assume shell expansion in config strings.
- A 2026-08-28 local experiment confirmed Codex merging user writable roots with project network policy; keep that as dated evidence, not a promise about every future field. Put machine paths in user config, shared policy in repo config.
- Show the user exact external configuration and placement options; shared user settings need their choice. A gitignored project file is a documented fallback only if no user layer exists, since clones/cleanups lose it [preference].

## Subagents and distribution

Define a project subagent only for codebase-coupled, repeated work; at most one reviewer by default, and only with real review conventions [heuristic]. Parallel read-only research benefits from isolated context (+90.2% in Anthropic's research system at about 15× tokens; https://www.anthropic.com/engineering/built-multi-agent-research-system, 2025-06). Shared writers create conflicting decisions (https://cognition.com/blog/dont-build-multi-agents, 2025-06-12); isolate writes and integrate deliberately.

Keep harness pieces with the code. Convert to a plugin only for cross-repo/team distribution (https://code.claude.com/docs/en/plugins, read current packaging when needed). Prefer existing CLI/skills over redundant MCP servers; live service access can justify MCP (mcp-and-tools.md).

## Ahead-of-time scope

Stay with a stable, ahead-of-time core [preference]. JIT-Agent's trained per-task harness beat fixed harnesses in 4/6 controlled cells at 14.9–54.1% lower cost, but had no repository benchmark, module/training ablation, seeds/variance or separately accounted synthesis cost. Its headline +20.2 was a same-backbone planning gain, not a margin over a stronger competing model (https://arxiv.org/abs/2608.25593, 2026-08-26). Keep this alternative in view; it does not justify extra generated infrastructure.
