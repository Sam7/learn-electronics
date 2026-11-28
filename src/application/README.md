# application

`index.ts` defines the typed `Simulator` port, operating-point request/outcome and `SimulationSession` stale-result guard. The current slice carries request, board revision and scenario identity and supports DC operating points only. The app shell does not yet wire it into learner-facing interactions. See the [architecture overview](../../docs/architecture/overview.md) and [simulation contract](../../docs/architecture/simulation.md).
