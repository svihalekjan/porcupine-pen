import { levelInfo, migrateLevelId } from '@/core/levelRegistry';
import { CELEBRATION_IDS, COAT_IDS, OUTFIT_IDS, REWARD_THEME_IDS, type CelebrationId, type CoatId, type OutfitId, type RewardThemeId } from '@/core/rewards';
import type { Board, CellState } from '@/core/types';

/**
 * Saved-progress model, validation and repository. Pure TypeScript (no React
 * Native imports) so it can be unit-tested in Node; the AsyncStorage-backed
 * instance lives in `deviceStorage.ts`.
 */

/**
 * Minimal key-value contract. AsyncStorage satisfies it today; IndexedDB or a
 * backend API can replace it without touching the rest of the app.
 */
export interface KeyValueStore {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
}

/** An in-progress (or finished) board for one level. */
export interface SavedGame {
  readonly board: Board;
  readonly elapsedMs: number;
  /** Hints explained so far. Missing in saves from before hints were counted. */
  readonly hintsUsed?: number;
}

export interface LevelRecord {
  readonly bestMs: number;
  readonly completedAt: number;
  /** Hints used in the best run. Missing for levels solved before hints were counted. */
  readonly hintsUsed?: number;
  /** Solved at least once without hints, even if the best run used some. */
  readonly noHints?: true;
  /** A daily first solved after its day, from the calendar: it doesn't count for the streak. */
  readonly late?: true;
}

export type ThemeId = 'meadow' | 'ocean' | 'night' | 'contrast' | RewardThemeId;
export const THEME_IDS: readonly ThemeId[] = ['meadow', 'ocean', 'night', 'contrast', ...REWARD_THEME_IDS];

export interface Settings {
  /** Show soft × on cells ruled out by placed porcupines. */
  readonly autoX: boolean;
  readonly haptics: boolean;
  readonly sounds: boolean;
  readonly theme: ThemeId;
  /** Tap toggles ×, a quick second tap places a porcupine (instead of the tap cycle). */
  readonly doubleTap: boolean;
  /** Draw a texture on every pen, so they don't rely on colour alone. */
  readonly penPatterns: boolean;
  /** What the porcupine wears; earned with achievements (see core/rewards.ts). */
  readonly outfit: OutfitId;
  /** The colour of its quills; earned the same way. */
  readonly coat: CoatId;
  /** What plays when a puzzle is solved; earned the same way. */
  readonly celebration: CelebrationId;
}

/** Endless mode stats for one board size. */
export interface EndlessRecord {
  /** The unfinished endless puzzle for this size, if any. */
  readonly currentId: string | null;
  readonly solved: number;
  readonly bestMs: number | null;
}

export interface Progress {
  /** Boards for starter, daily and the current endless puzzles, by level id. */
  readonly games: Readonly<Record<string, SavedGame>>;
  /** Solved starter and daily levels. Endless results go into `endless`. */
  readonly completed: Readonly<Record<string, LevelRecord>>;
  /** Keyed by mode, size and difficulty, e.g. "classic-8-hard" (see endlessKey). */
  readonly endless: Readonly<Record<string, EndlessRecord>>;
  /** Last played levels, newest first (see core/resume.ts). */
  readonly recent: readonly string[];
  /** Ids of finished Academy lessons. */
  readonly lessonsDone: readonly string[];
  /** All lessons were done before the player started them over, so that achievement stays. */
  readonly graduated: boolean;
  readonly settings: Settings;
}

export const DEFAULT_SETTINGS: Settings = {
  autoX: false,
  haptics: true,
  sounds: true,
  theme: 'meadow',
  doubleTap: false,
  penPatterns: false,
  outfit: 'none',
  coat: 'green',
  celebration: 'hop',
};

export const EMPTY_PROGRESS: Progress = {
  games: {},
  completed: {},
  endless: {},
  recent: [],
  lessonsDone: [],
  graduated: false,
  settings: DEFAULT_SETTINGS,
};

const STORAGE_KEY = 'porcupine-pen/progress/v1';

export interface ProgressRepository {
  load(): Promise<Progress>;
  save(progress: Progress): Promise<void>;
}

export function createProgressRepository(store: KeyValueStore): ProgressRepository {
  return {
    async load() {
      try {
        const raw = await store.getItem(STORAGE_KEY);
        return raw ? parseProgress(JSON.parse(raw)) : EMPTY_PROGRESS;
      } catch {
        // Unreadable or corrupt data must never stop the game from starting.
        return EMPTY_PROGRESS;
      }
    },
    async save(progress) {
      try {
        await store.setItem(STORAGE_KEY, JSON.stringify(progress));
      } catch {
        // Losing a save is better than crashing mid-game; the next save retries.
      }
    },
  };
}

// --- Parsing: stored JSON is untrusted, so validate its shape field by field. ---

const CELL_STATES: readonly unknown[] = ['empty', 'marked', 'porcupine'] satisfies CellState[];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

/** Optional count: left out when missing or invalid. */
function parseHints(value: unknown): { hintsUsed?: number } {
  return isFiniteNumber(value) && value >= 0 ? { hintsUsed: Math.floor(value) } : {};
}

function parseSavedGame(value: unknown): SavedGame | null {
  if (!isRecord(value) || !Array.isArray(value.board) || !isFiniteNumber(value.elapsedMs)) {
    return null;
  }
  const board = value.board;
  if (!board.every((cell) => CELL_STATES.includes(cell))) return null;
  return { board: board as CellState[], elapsedMs: Math.max(0, value.elapsedMs), ...parseHints(value.hintsUsed) };
}

function parseLevelRecord(value: unknown): LevelRecord | null {
  if (!isRecord(value) || !isFiniteNumber(value.bestMs) || !isFiniteNumber(value.completedAt)) {
    return null;
  }
  return {
    bestMs: value.bestMs,
    completedAt: value.completedAt,
    ...parseHints(value.hintsUsed),
    ...(value.noHints === true ? { noHints: true } : {}),
    ...(value.late === true ? { late: true } : {}),
  };
}

function parseEndlessRecord(value: unknown): EndlessRecord | null {
  if (!isRecord(value) || !isFiniteNumber(value.solved)) return null;
  return {
    currentId: typeof value.currentId === 'string' ? value.currentId : null,
    solved: Math.max(0, Math.floor(value.solved)),
    bestMs: isFiniteNumber(value.bestMs) ? value.bestMs : null,
  };
}

function parseMap<T>(
  value: unknown,
  parse: (item: unknown) => T | null,
  migrateKey: (key: string) => string = (key) => key,
): Record<string, T> {
  const result: Record<string, T> = {};
  if (!isRecord(value)) return result;
  for (const [key, item] of Object.entries(value)) {
    const parsed = parse(item);
    if (parsed) result[migrateKey(key)] = parsed;
  }
  return result;
}

/** Saves from before `recent` existed start with the level solved last. */
function parseRecent(value: unknown, completed: Progress['completed']): readonly string[] {
  if (Array.isArray(value)) return value.filter((id): id is string => typeof id === 'string');
  const solved = Object.keys(completed)
    .filter((id) => levelInfo(id)?.kind === 'pack')
    .sort((a, b) => completed[b].completedAt - completed[a].completedAt);
  return solved.slice(0, 1);
}

function parseProgress(value: unknown): Progress {
  if (!isRecord(value)) return EMPTY_PROGRESS;
  const settings = isRecord(value.settings) ? value.settings : {};
  const completed = parseMap(value.completed, parseLevelRecord, migrateLevelId);
  return {
    // Level ids from older versions (e.g. starter-5) are renamed on load.
    games: parseMap(value.games, parseSavedGame, migrateLevelId),
    completed,
    endless: parseMap(value.endless, parseEndlessRecord),
    recent: parseRecent(value.recent, completed),
    graduated: value.graduated === true,
    lessonsDone: Array.isArray(value.lessonsDone)
      ? value.lessonsDone.filter((id): id is string => typeof id === 'string')
      : [],
    settings: {
      autoX: typeof settings.autoX === 'boolean' ? settings.autoX : DEFAULT_SETTINGS.autoX,
      haptics: typeof settings.haptics === 'boolean' ? settings.haptics : DEFAULT_SETTINGS.haptics,
      sounds: typeof settings.sounds === 'boolean' ? settings.sounds : DEFAULT_SETTINGS.sounds,
      theme: THEME_IDS.includes(settings.theme as ThemeId)
        ? (settings.theme as ThemeId)
        : DEFAULT_SETTINGS.theme,
      doubleTap: typeof settings.doubleTap === 'boolean' ? settings.doubleTap : DEFAULT_SETTINGS.doubleTap,
      penPatterns:
        typeof settings.penPatterns === 'boolean' ? settings.penPatterns : DEFAULT_SETTINGS.penPatterns,
      outfit: OUTFIT_IDS.includes(settings.outfit as OutfitId)
        ? (settings.outfit as OutfitId)
        : DEFAULT_SETTINGS.outfit,
      coat: COAT_IDS.includes(settings.coat as CoatId) ? (settings.coat as CoatId) : DEFAULT_SETTINGS.coat,
      celebration: CELEBRATION_IDS.includes(settings.celebration as CelebrationId)
        ? (settings.celebration as CelebrationId)
        : DEFAULT_SETTINGS.celebration,
    },
  };
}
