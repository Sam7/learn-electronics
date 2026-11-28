# Electronics Steps

A browser-based learning laboratory that takes a learner from zero electronics knowledge to independent circuit design and digital computation. **Simplify the learning experience, not the physics.**

Status: repository seed, 2026-11-28. The React shell is deliberately non-functional as a simulator. No production circuit domain, solver adapter or approved curriculum exists yet. The first milestone is discovery and risk retirement, not generating 105 screens.

## Start here

- [AGENTS.md](AGENTS.md) — concise operating contract for any coding agent.
- [Documentation map](docs/README.md) — navigate the repository by intent.
- [Architecture](docs/architecture/overview.md) — proposed boundaries and dependencies.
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

The code in `src/` is only an honest starter shell. The documents are specifications, proposals and research, not completed features. All examples are design samples unless explicitly marked as tested. No third-party component assets or device models are bundled.
# learn-electronics
