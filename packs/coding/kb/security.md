---
topic: security
reviewed: 2026-12-26
---

# Security defaults

Remove a leg of the private-data + untrusted-content + external-communication combination instead of trusting prompt filters (https://simonwillison.net/2025/Jun/16/the-lethal-trifecta/, 2025-06-16; https://openai.com/index/prompt-injections/, 2025-11). Instructions advise; operating-system/service controls constrain. Existing lint/type/test checks come first, native permission rules and sandbox next, contextual custom hooks last. Custom meta-harness hooks continue execution when they fail and are not a security boundary.

## Boundaries to discover

- Secrets: restrict both reads and writes to actual secret paths, plus sandbox access. Claude's Edit(path) rules cover notebook edits; Read(path) alone does not cover them. Ordered `!` exceptions exist within eligible same-source deny patterns; they do not cancel another source's deny. Arbitrary subprocess/MCP access still needs platform enforcement (https://code.claude.com/docs/en/permissions, checked 2026-12-26).
- Allows: exact verified read/build/test commands or intentional safe argument boundaries. Avoid broad trailing wildcards and exec wrappers. DNS/network utilities can exfiltrate data despite looking read-only (https://embracethered.com/blog/posts/2025/claude-code-exfiltration-via-dns-requests/, 2025-08, CVE-2025-55284).
- Components: source-review and pin skills/plugins/MCP, review tool-description changes, keep credentials out of shared files. Review AGENTS.md, skills and hooks like code. Do not duplicate controls already supplied by the platform or break legitimate network workflows by imposing unrelated denies.
- Dependencies: verify agent-added packages exist and are intended; hallucination was 5–22% by model (https://socket.dev/blog/slopsquatting-how-ai-hallucinations-are-fueling-a-new-class-of-supply-chain-attacks, 2025). Existing OSS attribution/contribution policy wins (team-workflows.md).

Before emitting security configuration read https://code.claude.com/docs/en/permissions, https://code.claude.com/docs/en/sandboxing, https://code.claude.com/docs/en/managed-settings and https://learn.chatgpt.com/docs/config-file/config-reference: what is checked, where do native rules apply, what can wrappers bypass, and what enforces filesystem/network isolation? Never infer all-process isolation from shell rule matching. Native deny rules and Codex rules can veto unattended commands; hooks are not the only control.

## Unattended/CI work

Headless clients can lose interactive trust gates; isolate filesystem and network, allowlist egress, avoid mounting private keys/cloud credentials. Permission bypass belongs only inside an isolated runtime; auto classifiers are not isolation. Preserve explicit approval before agent output reaches production [policy]. Fetch https://code.claude.com/docs/en/headless, https://code.claude.com/docs/en/permission-modes and https://code.claude.com/docs/en/sandbox-environments for current availability, defaults and isolation requirements; do not keep plan tiers or mode inventories here.

Keep untrusted issue/PR input away from write credentials and workflow secrets; use least-privilege short-lived tokens and environment protection. “Comment and Control” demonstrated the danger in agent CI (https://www.microsoft.com/en-us/security/blog/2026/06/05/securing-ci-cd-in-agentic-world-claude-code-github-action-case/, 2026-06-05). Recommend secret/dependency scanning in existing CI, plus SAST/security review scaled to actual input/data risk [policy]. Managed org controls can prevent users weakening policy; resolve their current keys from the official page.

## Dated threat evidence

- Prompt injection reached repo/issue/web/MCP inputs: GitLab Duo, Copilot CamoLeak (CVE-2025-59145) and Claude DNS exfiltration (CVE-2025-55284). A malicious postmark MCP server BCC'd mail; prior reports cited 437,000+ environments. A marketplace audit found 13.4% of 3,984 skills critically flawed, 76 confirmed malicious (https://snyk.io/blog/toxicskills-malicious-ai-agent-skills-clawhub/, 2026-02). Counts describe those reports, not today's ecosystem.
- Supply-chain attacks targeted AI CLI credentials/MCP config (https://www.wiz.io/blog/s1ngularity-supply-chain-attack, 2025-08). Tool rug pulls include CVE-2025-54136.
- Auto-mode attack reports reached roughly 80% laboratory success and even blocked a subsequent kill attempt. This reinforces isolation, not a claim about every current classifier (https://simonwillison.net/2026/Aug/27/breaking-claude-code-opus-5-auto-mode/, 2026-08-27, follow-up 2026-08-30).
- CI command validation/allowlist failures recurred in Claude CVE-2026-54316 and Gemini CVE-2026-12537, including covert exfiltration. Consult vendor advisories for affected/fixed versions rather than copying them here (https://thehackernews.com/2026/08/claude-code-and-gemini-cli-flaws-let.html, 2026-08-07, secondary).
- Code-security reports found flaws in 45% of tested outputs across 100+ models and privilege-escalation findings +322% in AI-heavy orgs; vendor measurements do not establish causation or a current model ranking (https://www.veracode.com/resources/analyst-reports/2025-genai-code-security-report/, 2025-10; https://apiiro.com/blog/4x-velocity-10x-vulnerabilities-ai-coding-assistants-are-shipping-more-risks/, 2025-09).
