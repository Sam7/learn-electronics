# ADR-003 — Declarative curriculum and behavioural gates

Status: accepted declarative curriculum direction, E-004 revised sequence and E-003 assessment contracts (2026-11-28); individual lessons still require implementation and validation.

Decision: common lesson runner driven by versioned data and circuit fixtures. Assess actual electrical results, measurement interactions, prediction and scenario constraints. Use topology only when it is the learning objective. Multiple valid constructions pass. Prediction answers stay hidden until submitted. New lessons normally require no page code.

Consequences: lesson tests need positive, negative and alternative examples; authoring ergonomics and accessibility matter; do not bulk author before runtime and first-stage quality are validated. No external AI grader for objective assessments.

E-004 proposes a seven-activity switched-loop first stage and a prediction, diagnosis and transfer gate. E-003 proposes explicit role binding, immutable scenario clones, revision-bound valid evidence, and signed or magnitude quantities with units. A role can name a fixture target or a validated learner selection; equivalent designated solutions pass. This avoids accidental decoy selection and stale-result passes while retaining alternate designs. See [curriculum review](../curriculum/review.md) and [domain proposal](../architecture/domain.md). Model-dependent thresholds and accessibility remain to be validated.
