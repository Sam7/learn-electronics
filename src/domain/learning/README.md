# domain/learning

Owns versioned lesson, stage and learner-progress contracts plus gates for instruction, prediction, observation, diagnosis and repair. `evaluateGate` keeps later lesson content locked until required evidence is present; `evaluateStage` requires distinct, increasing fault, repair and transfer revisions, with transfer evidence tied to the current board revision. The E-009 rehearsal reuses the repair assertion thresholds for transfer. Broader stage sequencing and curricula remain future work. See the [architecture overview](../../../docs/architecture/overview.md).
