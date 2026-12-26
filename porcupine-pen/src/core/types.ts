/**
 * Core domain types for No Plus One. In code, loners are still called porcupines and
 * turfs pens (the game's first name was Porcupine Pen; saved games use those words).
 *
 * Everything in `src/core/` is pure TypeScript: no React, React Native or Expo
 * imports. That keeps the engine unit-testable and lets it move to a worker or
 * a server later without changes.
 */

/** What the player has put in a cell. */
export type CellState = 'empty' | 'marked' | 'porcupine';

/**
 * Cells are addressed by a flat index into the N×N grid:
 * `index = row * size + col`. Flat arrays are cheaper to copy than nested
 * ones, which matters for the undo history.
 */
export type CellIndex = number;

/** The player's board: one `CellState` per cell, in flat-index order. */
export type Board = readonly CellState[];

/**
 * Porcupines required in every row, column and pen.
 * 1 = Classic; 2 = Plus One (a porcupine and its porcupette share each pen).
 */
export type Quota = 1 | 2;

export type Difficulty = 'easy' | 'medium' | 'hard';

/** A level as authored or generated. */
export interface LevelDefinition {
  readonly id: string;
  readonly name: string;
  /** Grid side length N. The puzzle has N rows, N columns and N regions. */
  readonly size: number;
  /** Porcupines per row, column and pen. Defaults to 1. */
  readonly quota?: Quota;
  /** Difficulty label, when known (bundled or graded levels). */
  readonly difficulty?: Difficulty;
  /**
   * Region (pen) id for every cell, in flat-index order. Ids are 0..size-1.
   * Every region is one orthogonally connected area, except in Underpass levels,
   * where some have two parts (see core/burrows.ts).
   */
  readonly regions: readonly number[];
}

/** Precomputed lookup tables derived from a level, shared by rules and solver. */
export interface Puzzle {
  readonly level: LevelDefinition;
  readonly size: number;
  readonly quota: Quota;
  readonly cellCount: number;
  readonly rowOf: readonly number[];
  readonly colOf: readonly number[];
  readonly regionOf: readonly number[];
}

/** Identifies which rule produced a violation. Extend this union for new rules. */
export type RuleId = 'row' | 'column' | 'region' | 'adjacency';

/** One broken rule, with the porcupines involved. */
export interface Violation {
  readonly rule: RuleId;
  readonly cells: readonly CellIndex[];
}
