# Electronics Steps

A browser-based learning laboratory that takes a learner from zero electronics knowledge to independent circuit design and digital computation. **Simplify the learning experience, not the physics.**

Status: E-009 complete, 2026-11-29. A pinned ngspice worker powers a reusable breadboard workbench with signed voltage/current measurement and conditional power-rating feedback. The learning runtime now supports ordered instructions, prediction/reveal, scenario-based assessment, versioned stage gates and local progress; it includes one repair rehearsal and one observation lesson. The full first stage and wider curriculum remain future work. Redistribution of the tested engine package and embedded model cards remains a release gate; it does not block local development.

## Start here

- [AGENTS.md](AGENTS.md) — concise operating contract for any coding agent.
- [Documentation map](docs/README.md) — navigate the repository by intent.
- [Architecture](docs/architecture/overview.md) — accepted boundaries and current implementation.
- [Backlog](docs/delivery/backlog.md) — ordered tasks, dependencies and acceptance criteria.
- [Progress](docs/delivery/progress.md) — actual state, not aspirational checkmarks.
- [First OpenCode prompt](START-HERE.md) — launch the first milestone.

## Local development

Use Node 22 LTS (22.12+), npm and Git. From this directory:

```sh
npm install
npm run dev
npm run check
```

`npm run check` runs documentation validation, type checking, ESLint, architecture checks, unit tests and production build. `npm run metrics` prints maintainability warnings; they are signals, not arbitrary fail conditions. `npm run check:seed` requires only Node (no installation). Lockfile creation and verification on a real machine is task E-001. Commit the lockfile, then CI uses `npm ci`.

OpenCode: run `opencode` from the root, select a model available to you, then paste the prompt from START-HERE.md. Agent definitions target the documented OpenCode V2 format. Model assignments are deliberately provider-neutral; configure actual IDs locally as described in [agent setup](docs/engineering/opencode.md).

The code in `src/` is an early product foundation, not a complete learning laboratory. Read [progress](docs/delivery/progress.md) and task receipts for implemented and independently reviewed behavior. Examples remain design samples unless explicitly marked as tested. No third-party component assets are bundled.
# learn-electronics
