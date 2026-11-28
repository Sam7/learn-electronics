# domain/circuit

`CircuitBoard` validates immutable physical edits and produces detached runtime snapshots. Use `serialize()` and `restore()` with trusted layout and part definitions for saves. `inspectConnectivity` derives inherent and jumper nets. `compileCircuit` maps ordered element terminals, model references and the explicit reference to those nets. `equivalentCircuits` compares corresponding element IDs and net partitions independently of physical hole and net names.

Use `prepareOperatingPoint(compileCircuit(board), operatingPointCatalog)` before a DC solve. It validates versioned educational models, projects ideal closed contacts, preserves switch terminal mappings, and rejects floating active parts and direct ideal source conflicts. The resulting model describes connectivity and parameters for ngspice. See the [domain contract](../../../docs/architecture/domain.md).
