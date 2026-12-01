export type Color = 'red' | 'blue';
export type EdgeColor = Color | null;
export type ShapeKey = 'same' | 'minority' | 'adjacent' | 'opposite';
export type ChangeCount = 0 | 2 | 4;
export type CellStatus = 'open' | 'valid' | 'conflict';
export interface Cell {
  readonly label: string;
  readonly edges: readonly [number, number, number, number];
}
export interface CellInspection extends Cell {
  readonly red: number;
  readonly blue: number;
  readonly empty: number;
  readonly status: CellStatus;
}
export const EDGE_LABELS: readonly string[];
export const CELLS: readonly Cell[];
export const SHAPE_LABELS: Readonly<Record<ShapeKey, string>>;
export const SCHEMES: readonly (readonly Color[])[];
export function classifyShape(colors: readonly EdgeColor[]): ShapeKey | null;
export function countChanges(colors: readonly EdgeColor[]): ChangeCount | null;
export function inspectCells(colors: readonly EdgeColor[]): CellInspection[];
export function matchesPartial(scheme: readonly Color[], colors: readonly EdgeColor[]): boolean;
