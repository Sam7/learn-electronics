# adapters

Owns browser-specific storage and the ngspice worker adapter. `progress.ts` persists versioned lesson/stage progress; denied storage leaves the runtime usable, while unsupported or corrupt saved data is rejected without overwriting it. Solver redistribution remains a release gate; local development and real-solver tests use the pinned ngspice package. See the [architecture overview](../../docs/architecture/overview.md).
