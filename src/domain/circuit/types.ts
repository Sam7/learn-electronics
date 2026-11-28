export interface VersionRef { readonly id: string; readonly version: number }
export interface BoardLayout extends VersionRef {
  readonly holes: readonly string[];
  readonly conductiveGroups: readonly (readonly string[])[];
}
export interface PartDefinition extends VersionRef {
  readonly model: VersionRef;
  readonly terminals: readonly string[];
  readonly parameters: Readonly<Record<string, { readonly min: number; readonly max: number }>>;
  /** Optional legal terminal-to-hole placements for fixed footprints on this layout. */
  readonly allowedPlacements?: readonly Readonly<Record<string, string>>[];
}
export interface PartPlacement {
  readonly id: string;
  readonly definition: VersionRef;
  readonly terminals: Readonly<Record<string, string>>;
  readonly parameters: Readonly<Record<string, number>>;
}
export interface Jumper { readonly from: string; readonly to: string }
export interface BoardSnapshot {
  readonly layout: BoardLayout;
  readonly definitions: readonly PartDefinition[];
  readonly parts: readonly PartPlacement[];
  readonly jumpers: readonly Jumper[];
  readonly reference: string | null;
}
/** Versioned persistence data; authoritative layout and definitions come from a trusted catalog. */
export interface SavedBoard {
  readonly schemaVersion: 1;
  readonly layout: VersionRef;
  readonly parts: readonly (PartPlacement & { readonly model: VersionRef })[];
  readonly jumpers: readonly Jumper[];
  readonly reference: string | null;
}
export interface CircuitError { readonly code: string; readonly message: string }
export type Result<T> = { readonly ok: true; readonly value: T } | { readonly ok: false; readonly error: CircuitError };
