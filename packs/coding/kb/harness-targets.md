---
topic: harness-targets
reviewed: 2026-12-26
---

# Harness targets

Select tools the team actually uses; Claude Code, Codex, Cursor and pi are the candidate set, not four configurations to emit by default [preference]. A target earns additional files only when it has real team adoption and needs more than AGENTS.md. Record verified discovery behavior before emission.

## Shared content

AGENTS.md is canonical (https://agents.md/, checked 2026-12-26). Claude Code can now read it directly when no applicable CLAUDE.md or CLAUDE.local.md exists. Existing symlinks and imports remain valid; preserve them. The current meta-harness init output checker still requires a CLAUDE.md symlink when Claude is selected; keep that compatibility shim until the core supports alternatives. Do not instruct users to migrate working shims.

Keep shared skills in a portable format and directory discovered by every selected tool; add per-tool shims only where needed. Use tool-specific frontmatter only for single-tool projects. Scope nested instruction files by package and verify actual loading rather than assuming every tool uses identical precedence [preference].

## Fetch before planning

For each selected tool read its official pages, answer these questions, and report unavailable pages before generating configuration:

- Claude instructions: https://code.claude.com/docs/en/memory — native AGENTS.md eligibility, ancestor precedence, imports, nested loading and truncation?
- Codex instructions: https://learn.chatgpt.com/docs/agent-configuration/agents-md — chain selection and configured budgets? Keep enforced pack budgets in pack.json.
- Cursor: https://cursor.com/docs/context/rules and https://cursor.com/docs/context/ignore-files — nested rules, scoped rules, access exclusions versus indexing exclusions?
- pi: https://github.com/earendil-works/pi/tree/main/packages/coding-agent — current instruction/skill discovery and trust-gated settings?
- Skills: https://agentskills.io/specification, https://code.claude.com/docs/en/skills and https://learn.chatgpt.com/docs/build-skills — shared-directory discovery, symlink support and portable fields? Codex project discovery was empirically confirmed on 2026-08-29; recheck installed behavior rather than copying that release's inventory.
- Claude settings/agents: https://code.claude.com/docs/en/settings and https://code.claude.com/docs/en/sub-agents; Cursor compatibility: https://cursor.com/docs/agent/subagents — shared versus personal configuration and collision precedence?
- Codex config/MCP: https://learn.chatgpt.com/docs/config-file/config-reference and https://learn.chatgpt.com/docs/extend/mcp?surface=cli — project trust, shared project servers versus personal servers, current syntax?
- Hooks: https://code.claude.com/docs/en/hooks and https://learn.chatgpt.com/docs/hooks — current events, schema, trust and failure behavior? Do not store event counts here.
- Other tools: https://agents.md/ — does this tool read AGENTS.md directly, or need configuration? Verify before promising compatibility.

## Non-portable surfaces

Hooks differ by tool. Generate them only for a demonstrated need on the primary tool; replicate must-pass checks in CI. Unattended pre-execution controls include native deny rules, Codex rules/sandbox and suitable hooks; hooks are not the only veto. Custom meta-harness hooks fail open and cannot supply a security boundary (see security.md).

Subagent definitions are optional and must be repeatedly useful; verify selected tools' compatibility. Native memory stays per-tool; cross-tool durable knowledge belongs in docs. MCP is justified by service/navigation needs, not tool count. Personal machine paths stay outside shared config (automation-surface.md).

Watch-list tools require team adoption before promotion. OpenCode and DeepSeek Harness remain candidates, not defaults [preference]; verify their official repositories when selected instead of keeping star counts or launch inventories here.
