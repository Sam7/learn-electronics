# Codex subagent workflow

Codex is the lead orchestrator for repository tasks. Use its native subagents for bounded discovery, design, implementation and independent review; `.opencode/agents/` remains the separate OpenCode configuration and does not configure Codex.

## Role mapping

| Work | Codex delegation | Model guidance |
|---|---|---|
| Repository discovery, progress tracking and routine validation | Read-only scout or direct lead work | Luna-class |
| Substantial implementation, tests, refactoring and curriculum drafts | File-owned builder with explicit acceptance evidence | Terra 6.1-class |
| Architecture, domain design, solver correctness and difficult curriculum review | Architect or specialist, read-only unless implementation is explicitly assigned | Sol 6.2-class |
| Task closure | Fresh, independent reviewer of the actual final diff | Terra 6.1-class or stronger when risk requires |

Choose the cheapest capable model available in the current Codex environment. Model labels are guidance, not hard-coded provider IDs. Do not infer availability from OpenCode's `opencode models` output.

## Delegation contract

The lead retains product scope, task ordering, integration, final checks, progress updates and receipts. Each subagent receives a bounded objective, relevant paths, acceptance criteria, immutable constraints, file ownership, and an expected evidence format. Keep parallel work independent; serialize overlapping edits. Do not recursively delegate.

Reviewers must be fresh and independent of implementation. Give them the actual changed paths, a base ref, relevant architecture and acceptance criteria, and actual check output. Reviewers inspect the diff and may report PASS, PASS_WITH_NOTES or BLOCKED. They do not edit. A task with a missing diff or required evidence stays incomplete.

## Preserved engineering gates

Codex delegation does not relax the repository workflow: test first for behavior, preserve domain boundaries, run relevant checks and `npm run check`, update truthful progress, and record reviewer findings in `docs/delivery/receipts/`. Use the bounded repair loop in [workflow](workflow.md) and the [review rubric](review.md). OpenCode-specific profiles and runtime checks are documented in [OpenCode setup](opencode.md).
