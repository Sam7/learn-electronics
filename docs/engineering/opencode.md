# OpenCode agent setup

The repository ships `.opencode/agents/*.md` in the V2 format documented at https://opencode.ai/docs/agents/ (retrieved 28 Nov 2026). The V2 frontmatter uses `mode`, `description`, `steps`, `permissions` (ordered action/resource/effect rules), and optional `model`. Do not mix legacy `permission`/`tools` fields into V2. Confirm installed version and loaded profiles in E-001; if running an older release, translate syntax using that version's docs or update. No OpenCode executable was available during seed generation; configuration is documented but not runtime-tested.

| Agent | Job | Model policy |
|---|---|---|
| built-in Build (lead) | owner, integration, decisions, task closure | strong model |
| architect | read-only design/counterexamples, cross-context integrity | strong model |
| reviewer | independent task review, read-only | capable model, preferably not same session |
| scout | bounded evidence and repository search | cheaper model |
| fixture-author | propose tests/lesson fixtures without modifying files | cheaper model |
| builder | bounded implementation lane under lead, own files only | inexpensive if straightforward; strong for complex |

Model IDs deliberately omitted: subagents inherit parent by default. To realize token savings, list available models in your installation (`opencode models` where supported), then set `model: provider/model` in the appropriate profile or local override. For example, choose your available Sonnet-class model for scout, fixture-author and bounded builder, and Opus-class/frontier reasoning for architect/reviewer if warranted. Do not guess provider IDs, variants or prices. Track actual cost if exposed, not invented estimates. If parent inheritance is expensive, avoid dispatching redundant scouts. Step caps limit each child session, not total task cost; they are tunable and do not replace the two-round review cap.

Lead passes objective, acceptance, relevant paths, immutable constraints, allowed files, context and expected output. Reviewer gets actual diff paths/base, including untracked changes. Reviewer cannot edit files; shell permissions deny by default except explicit diagnostic commands; npm test may create caches and is only permitted for known scripts. Inspect effective permissions during E-001; tool permissions are not a sandbox for arbitrary shell, and prompt boundaries alone do not protect files. Builder is allowed to edit but has written task ownership and no nested subagents. Avoid concurrent overlapping edits; use isolated worktrees for parallel write tasks and have lead integrate. OpenCode profiles do not grant push, publishing or destructive-command authority. This restriction is specific to OpenCode; it does not override the user's standing authorization for the Codex lead to commit and push reviewed tasks to `origin`.

No automatic external orchestration/plugin is needed. AGENTS.md defines required workflow; task receipts and CI provide evidence. An actual reviewer invocation is still an agent/human process requirement, not something a Markdown file or CI can prove. If OpenCode cannot launch a reviewer, task stays awaiting review.
