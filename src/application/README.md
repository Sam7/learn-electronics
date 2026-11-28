# application

`index.ts` defines the typed `Simulator` port, operating-point request/outcome and `SimulationSession` stale-result guard. The current slice carries request, board revision and scenario identity and supports DC operating points only. `src/app/index.tsx` wires it into the shared workbench; there are no meters, prediction flow or assessment runtime yet. See the [architecture overview](../../docs/architecture/overview.md) and [simulation contract](../../docs/architecture/simulation.md).
