# Independent review rubric

Each task ends with a fresh review agent or an actual human reviewer. Reviewer is read-only and must inspect diff against base, new files, public callers, relevant docs and tests. The reviewer may run agreed non-mutating checks, but cannot change code or approve its own implementation. Test commands may write build/cache artifacts; permissions should permit only explicit known scripts, not arbitrary shell. Use actual evidence, not claims. If checks were not run, say so.

Review questions (apply only relevant ones):

1. **Intent & scope:** solves agreed acceptance and not unrelated problems; no unnecessary libraries/abstractions, no speculative features. Did it implement the whole capability, not one page in isolation?
2. **System integrity:** dependency directions, single owner for each invariant, public API and consumers consistent, no duplicated components/behaviour, no raw vendor data or physics in UI; discoverability map and ADR current when affected.
3. **Domain quality:** names intuitive at call sites; clear identity and value semantics; model assumptions, units, sign, references and error states truthful. No hidden global state or silently fabricated values.
4. **Tests & evidence:** actual red/green if applicable, independent expectations, negative/alternate cases, no weakened tests; actual solver or browser integration where required. No new misleading skip or fake assertion. Check build and guard outputs.
5. **Maintainability & UX:** cohesive code, reasonable complexity, reusable UI, accessible interactions, no needless ceremony; user-facing feedback meaningful; metrics interpreted not blindly enforced.
6. **Safety & operational concerns:** restricted low-voltage scope, validated external inputs, no secret/publish/destructive actions; no unsupported license or accuracy claims.

## Output format

```
Verdict: PASS | PASS_WITH_NOTES | BLOCKED
Reviewed: task ID; base; changed paths (including new files)
Acceptance: criteria and evidence
Findings: severity — file:line — problem — concrete impact — smallest fix
Checks: run / author evidence / not run (distinguish)
Remaining risks: brief
```

Blocker: correctness, violated invariant, broken build/test, unsupported claim, serious security/safety, missing required evidence. Major: material maintainability or acceptance problem with concrete consequence. Minor: localized improvement; suggestion: optional. Do not block on arbitrary line counts, hypothetical concerns or personal stylistic preferences. Review can be short for a tiny change. At most two repair rounds after initial review; if unresolved, report BLOCKED to lead. Every revision of a blocking fix gets independent re-review of changed scope. A different model can help but is not a guarantee of independence or correctness. The lead decides reversible implementation and architecture choices autonomously after review. Escalate material product scope, irreversible release/publishing choices, or unresolved safety/accuracy trade-offs.
