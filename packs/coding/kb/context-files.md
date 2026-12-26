---
topic: context-files
reviewed: 2026-12-26
---

# Context files

## Start small

A new coding harness contains only verified build/test/lint commands, conventions that differ from defaults, and known project-specific traps. No minimum length; ceiling 200 lines per instruction file [pack policy]. Preserve still-true existing content; explain removals. Add further rules after the same mistake happens a second time (https://code.claude.com/docs/en/memory#when-to-add-to-claudemd, checked 2026-12-26). Hooks, extra docs, skills and maintenance roles require a demonstrated need.

- Include exact single-test commands, non-obvious architecture decisions, environment quirks and repo etiquette when they affect work. Verify environment facts locally. Precomputed environment context saved exploratory turns and measured +1.7 points for Opus 4.6 and +3.9 for Haiku 4.5, but gains came from 7/89 tasks, with search and evaluation on the same tasks and no error bars: treat magnitude as an upper bound (https://arxiv.org/abs/2603.28052, 2026-03-30).
- Exclude directory inventories, generic advice, language defaults, linter-owned rules, copied API docs, volatile facts and task-specific hotfixes. Repository overviews did not improve discovery (https://arxiv.org/html/2602.11988v3, checked 2026-12-26). Prefer pointers to existing docs with a read-when condition (https://www.humanlayer.dev/blog/writing-a-good-claude-md, 2025-11-25).
- Name tools deliberately: mentions steer use, though the reported magnitude is unverified (https://www.philschmid.de/writing-good-agents, 2026-02-24). Avoid unconditional cleanup directives: one trace attributed deletion of necessary state to them (https://arxiv.org/abs/2603.28052, 2026-03-30; n=1).
- Use short concrete bullets and headings; remove contradictions and redundant emphasis. Ask whether removing each line would cause a project-specific mistake. Persistent violations call for pruning and choosing an enforcer, not more emphasis [heuristic].

## Placement and live loading checks

Use one root AGENTS.md for small repos. Split package-specific commands only when scope warrants it; root holds critical traps and pointers. Conditional procedures belong in skills, path-specific guidance in scoped rules, durable explanations in docs. Contested: a compressed docs index outperformed skills in Vercel's framework eval (100% versus 79%/53%); default to a short index for always-needed references, skills for discrete procedures (https://vercel.com/blog/agents-md-outperforms-skills-in-our-agent-evals, 2026-01-27).

AGENTS.md is canonical [pack convention]. Claude now reads it natively when no applicable CLAUDE.md or CLAUDE.local.md exists. Keep existing symlinks/imports; no migration is required. Tool-specific instructions remain labeled. Review instruction files as code because they can carry injected instructions.

Before generation, read these official pages and answer the questions; do not copy their limits or release details into this KB:

- Claude memory: https://code.claude.com/docs/en/memory — which ancestor files suppress native AGENTS.md, what loads at startup versus on demand, and which limits apply? On-demand files can be truncated below the startup cap; imports do not reduce loaded context. Existing shims remain valid (checked 2026-12-26).
- Codex instructions: https://learn.chatgpt.com/docs/agent-configuration/agents-md — which global/override/project files form the active chain, and what configured discovery budget applies?
- Cursor rules: https://cursor.com/docs/context/rules — what nested/path-scoped files load and what is authoring guidance versus a loading limit?
- pi loader: https://github.com/earendil-works/pi/tree/main/packages/coding-agent — what files and trust controls apply? Do not invent undocumented caps.
- Headless context: https://code.claude.com/docs/en/headless and https://developers.openai.com/codex/noninteractive — which instructions and trust decisions apply without prompts?

Enforced budgets remain in `packs/coding/pack.json`, including the Codex chain/global policy. Check the selected targets; distinguish authoring policy from vendor limits.

## Evidence and limits

Context files showed no significant success change versus none. Developer-written files improved success 2.4% versus none (p=21%, not significant), and beat generated files significantly (about 7%, p=3.8%). Generated files raised cost 20–23%; developer files at most 19% (https://arxiv.org/html/2602.11988v3, checked 2026-12-26). A separate unattended study measured median runtime −28.6% and output tokens −16.6% at comparable completion (https://arxiv.org/abs/2601.20404, 2026-03-30). Neither establishes an interactive success lift. Curate every generated line; no productivity promise. The practical instruction-count ceiling extrapolated from IFScale is a heuristic, not a vendor cap (https://arxiv.org/abs/2507.11538, 2025-07).
