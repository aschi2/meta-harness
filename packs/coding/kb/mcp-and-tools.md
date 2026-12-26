---
topic: mcp-and-tools
reviewed: 2026-12-26
---

# MCP and tools

Use the cheapest effective integration: existing CLI, skill/scripts, then MCP. A well-designed CLI and MCP were comparable in a controlled comparison, so do not add a redundant server, rather than treating the protocol as inherently bad (https://mariozechner.at/posts/2025-08-15-mcp-vs-cli/, 2025-08-15).

## Context economics

A five-server setup consumed about 55K tokens of definitions; deferred loading cut roughly 85% and improved tool selection 49%→74%. The historical guidance was to consider deferral above roughly 10K tokens/ten tools, not a current product limit (https://www.anthropic.com/engineering/advanced-tool-use, 2025-11-24). Presenting tools as code APIs cut one workflow 150K→2K tokens (https://www.anthropic.com/engineering/code-execution-with-mcp, 2025-11-04). Inspect today's harness deferral and output behavior before estimating cost.

## Selection

- Browser tools close a verification gap; prefer an already installed surface (runtime-feedback.md).
- Docs integrations require demonstrated currency pain; preserve version-matched local docs indexes where available (languages/typescript.md).
- Prefer native LSP over a bridge. Use an official tracker integration only when tracker work belongs in the task; otherwise a CLI can suffice.
- Database work defaults to a scoped read-only CLI credential; do not assume an old reference server is maintained. Filesystem/git servers duplicate native tools.
- MCP earns its place for authenticated remote services, stateful sessions or event channels a CLI cannot provide. Most repos need no project MCP server [preference].

## Live questions before wiring

- https://code.claude.com/docs/en/mcp and https://learn.chatgpt.com/docs/extend/mcp?surface=cli — current project/user configuration, trust in interactive versus unattended runs, tool deferral/output limits, OAuth scope controls and disable controls?
- https://modelcontextprotocol.io/docs and https://github.com/modelcontextprotocol/servers — current transports, deprecated capabilities, maintenance and official vendor replacements? Do not copy event/spec inventories or archived-server counts.
- Each selected vendor's official repository — version pinning, read-only mode, tool scopes, authentication and skill-local loading support? https://ampcode.com/manual is one place to verify skill-scoped integration behavior.

Treat committed server config as executable trust, particularly when headless clients cannot ask for approval. Verify the current client, do not infer headless behavior from desktop prompts. Keep untrusted input away from write credentials, require approval before acting on agent output, and restrict tools/OAuth scopes [policy]. Every emitted integration names its purpose and read-when/use-when condition; avoid forcing needless calls.

## Security and upkeep

Prompt injection is not solved by correct MCP syntax. “Comment and Control” found agent workflows inheriting CI credentials while processing attacker-controlled issue/PR content (https://labs.cloudsecurityalliance.org/research/csa-research-note-claude-code-github-action-prompt-injection/, 2026-06-05; single research team). Sentry agentjacking recovered 85% of tested credentials from interactive agents; a human approval mitigation is unavailable in unattended runs (https://labs.cloudsecurityalliance.org/research/csa-research-note-agentjacking-mcp-sentry-injection-20260612/, 2026-06-12; single-source).

Prefer official vendor servers; pin and review code/tool definitions before adoption, and reverify maintenance during updates. Description/behavior changes after approval are a rug-pull risk; use hashes/signatures and scanning where supported (https://labs.cloudsecurityalliance.org/research/csa-research-note-mcp-tool-poisoning-ai-agent-exfiltration-2/, 2026). Observability integrates only services the team uses. Machine-local credentials never enter shared config (security.md).
