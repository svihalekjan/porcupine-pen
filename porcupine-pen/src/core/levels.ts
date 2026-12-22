import { regionsFromRows } from './puzzle';
import type { LevelDefinition } from './types';

/**
 * The original hand-picked starter levels. They are now level 1 of the Classic
 * 5×5, 6×6 and 7×7 packs (see scripts/generate-packs.ts); old saves that use
 * their `starter-N` ids are migrated by `migrateLevelId`.
 *
 * Each letter is one pen (region).
 *
 * Generated with `generateLevel` (seeds 1005, 1006, 1007) and verified to have
 * exactly one solution and connected regions. If you edit a layout, re-run that
 * check: an ambiguous puzzle is a broken puzzle.
 */
function level(id: string, name: string, rows: readonly string[]): LevelDefinition {
  return { id, name, size: rows.length, regions: regionsFromRows(rows) };
}

export const LEVELS: readonly LevelDefinition[] = [
  level('starter-5', 'Easy · 5×5', ['BBAAA', 'BBBCC', 'BBBBC', 'EEDCC', 'EECCC']),
  level('starter-6', 'Medium · 6×6', [
    'ACDDDD',
    'ACCBDD',
    'CCCDDD',
    'CEEDDF',
    'EEEDDF',
    'EEEEFF',
  ]),
  level('starter-7', 'Hard · 7×7', [
    'CCFFAAA',
    'CCFFABB',
    'CCCFDDD',
    'CCFFDDD',
    'FFFEEDD',
    'FFGEEEE',
    'FFGGGGE',
  ]),
];
