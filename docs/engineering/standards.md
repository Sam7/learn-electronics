# Engineering standards — elegance and discoverability

Beautiful code has clear ownership, meaningful language, a small surface area and predictable behaviour. A developer should be able to guess the API and find it quickly. This is not measured by number of classes, files or abstraction layers.

## Design and domain

- Single responsibility means one coherent reason to change, not one method per class or one hook per line. Compose behaviour; prefer a domain concept to a utility grab-bag. A domain object protects its own invariants, not a caller performing repeated checks everywhere. Distinguish physical placement from electrical validity.
- Design from call sites: natural verbs (`placePart`, `connect`, `measureVoltage`), nouns (`CircuitBoard`, `Net`, `LessonAttempt`), explicit units and meaningful errors. Avoid manager/helper/service suffixes without specific responsibility. Don't let a single generic interface accumulate unrelated operations. No inheritance merely to share a few fields. Apply DDD selectively; no event sourcing/CQRS/DI framework unless an actual problem warrants one.
- Keep framework and vendor APIs out of domain. Data boundary parsing/validation is centralized; internal values can rely on established invariants. Public interfaces are minimal, stable and intentionally exported. Prefer types and exhaustiveness over stringly typed payloads. Use immutable snapshots and revision IDs where concurrency matters.
- No new abstraction for imagined future use. Reuse existing public APIs and compose view primitives; duplication of a *stable invariant* is dangerous, but avoid premature DRY when concepts only superficially match. No sprawling generic shared directory.

## UI

One lesson runtime, one workbench. Activity variation is data-driven; no `Lesson17Page` or near-identical components. Separate state/orchestration from presentation when responsibility differs; do not split a cohesive component just because it exceeds a line target. A component has a clear contract, accessible names, keyboard/touch support and predictable props. Do not duplicate state that can be derived. Physics, grading and persistence are never encoded in JSX. Reuse styling tokens. Prefer native semantics; accessible and tablet-friendly by design.

## TypeScript and errors

Strict mode, explicit domain boundaries, no `any` as escape hatch, no unexplained assertions or `@ts-ignore`. Handle undefined, cancellation, invalid user input and solver diagnostics explicitly. Avoid exceptions for ordinary learner mistakes; use typed result when caller can recover. Fail visibly for programmer/config errors. Validate raw external input once at trust boundary; don't repeatedly revalidate trusted internal data or blanket try/catch. SI base units in domain, presentation conversion at edges. Never suppress lint/tests to meet deadline; exception must be narrow, reasoned and reviewed.

## Discoverability

Keep architecture overview accurate; register new reusable public module/UI/API in catalog with one sentence, path, owner and example where useful. Public entrypoints via module index; no deep imports from other modules. Prefer self-explaining filenames and named exports. Co-locate tests with implementation or named scenario suites, no random directory sprawl. Comments explain why, assumptions, model limitations and non-obvious trade-offs, not syntax. ADRs for consequential choices only. A newcomer should locate a feature in two or three jumps from docs map. Never duplicate architecture narrative in task receipts.

## Good judgment

Complexity, nesting, file length, test coverage are diagnostic indicators. A cohesive algorithm can reasonably be longer than a scattered abstraction hierarchy. Refactor when it improves comprehension, correctness or reuse, not to chase a metric. Don't build a plugin system for 12 components. Prefer standard browser primitives and known libraries. Document and stop when the agreed task is done; do not over-harden unrequested cases. Reviewer blocks concrete correctness/boundary/security issues, not personal style.
