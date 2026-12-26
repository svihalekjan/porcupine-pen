import { CHARACTER_IDS, type CharacterId } from '@/core/characters';
import { levelInfo, migrateLevelId } from '@/core/levelRegistry';
import { parseTricks, type TrickLog } from '@/core/practice';
import { isReminderTime } from '@/core/reminder';
import {
  CELEBRATION_IDS,
  REWARD_THEME_IDS,
  type CelebrationId,
  type RewardThemeId,
} from '@/core/rewards';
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

export type ThemeId = 'meadow' | 'neon' | 'noir' | 'ocean' | 'night' | 'contrast' | RewardThemeId;
export const THEME_IDS: readonly ThemeId[] = ['meadow', 'neon', 'noir', 'ocean', 'night', 'contrast', ...REWARD_THEME_IDS];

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
  /** Thicker lines between the squares (not the pen borders). */
  readonly boldLines: boolean;
  /** No timer and no best times anywhere. They are still kept, so nothing is lost when it's turned off. */
  readonly relaxed: boolean;
  /** When to remind the player of the dailies, in minutes after midnight. Null when off. */
  readonly reminder: number | null;
  /** Unlocked characters the player doesn't want on the board (see core/characters.ts). */
  readonly benched: readonly CharacterId[];
  /** What plays when a puzzle is solved; earned with achievements (see core/rewards.ts). */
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
  /** Enough lessons were done to graduate before the player started them over, so that achievement stays. */
  readonly graduated: boolean;
  /** The reminder was offered on Home once, or found in the settings first. */
  readonly reminderOffered: boolean;
  /** Hints and practice per trick (see core/practice.ts). */
  readonly tricks: TrickLog;
  readonly settings: Settings;
}

export const DEFAULT_SETTINGS: Settings = {
  autoX: false,
  haptics: true,
  sounds: true,
  theme: 'meadow',
  doubleTap: false,
  penPatterns: false,
  boldLines: false,
  relaxed: false,
  reminder: null,
  benched: [],
  celebration: 'hop',
};

export const EMPTY_PROGRESS: Progress = {
  games: {},
  completed: {},
  endless: {},
  recent: [],
  lessonsDone: [],
  graduated: false,
  reminderOffered: false,
  tricks: {},
  settings: DEFAULT_SETTINGS,
};

const STORAGE_KEY = 'porcupine-pen/progress/v1';
/** Where data that can't be understood is put aside before new progress takes its place. */
const BACKUP_KEY = `${STORAGE_KEY}/unreadable`;
const READ_ATTEMPTS = 3;

export interface ProgressRepository {
  load(): Promise<Progress>;
  save(progress: Progress): Promise<void>;
}

export function createProgressRepository(store: KeyValueStore): ProgressRepository {
  // After a failed read, saving would replace the stored progress with an empty one.
  let canSave = true;

  const read = async (): Promise<string | null> => {
    for (let attempt = 1; ; attempt++) {
      try {
        return await store.getItem(STORAGE_KEY);
      } catch (error) {
        if (attempt === READ_ATTEMPTS) throw error;
      }
    }
  };

  // Whatever goes wrong here must never stop the game from starting.
  return {
    async load() {
      let raw: string | null;
      try {
        raw = await read();
      } catch {
        canSave = false;
        // The progress is probably still there: play without saving, and find it at the next start.
        return EMPTY_PROGRESS;
      }
      if (!raw) return EMPTY_PROGRESS;
      try {
        return parseProgress(JSON.parse(raw));
      } catch {
        await store.setItem(BACKUP_KEY, raw).catch(() => {});
        return EMPTY_PROGRESS;
      }
    },
    async save(progress) {
      if (!canSave) return;
      try {
        await store.setItem(STORAGE_KEY, serialize(progress));
      } catch {
        // Losing a save is better than crashing mid-game; the next save retries.
      }
    },
  };
}

// --- Writing: boards are most of the data, so each cell is stored as one character. ---

/**
 * Android can't read a stored entry of more than about 2 MB, and all progress is
 * one entry. Never change these characters: they are in everyone's saved progress.
 */
const CELL_CODE: Readonly<Record<CellState, string>> = { empty: '.', marked: 'x', porcupine: 'p' };

function serialize(progress: Progress): string {
  const games = Object.fromEntries(
    Object.entries(progress.games).map(([id, game]) => [
      id,
      { ...game, board: game.board.map((cell) => CELL_CODE[cell]).join('') },
    ]),
  );
  return JSON.stringify({ ...progress, games });
}

// --- Parsing: stored JSON is untrusted, so validate its shape field by field. ---

const CELL_STATES: readonly CellState[] = ['empty', 'marked', 'porcupine'];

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

/** One character per cell, or a list of cell names in saves from before that. */
function parseBoard(value: unknown): Board | null {
  const cells: unknown[] = typeof value === 'string' ? [...value] : Array.isArray(value) ? value : [];
  const board = cells.flatMap((cell) => CELL_STATES.find((state) => cell === state || cell === CELL_CODE[state]) ?? []);
  return board.length > 0 && board.length === cells.length ? board : null;
}

function parseSavedGame(value: unknown): SavedGame | null {
  if (!isRecord(value) || !isFiniteNumber(value.elapsedMs)) return null;
  const board = parseBoard(value.board);
  if (!board) return null;
  return { board, elapsedMs: Math.max(0, value.elapsedMs), ...parseHints(value.hintsUsed) };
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
  if (Array.isArray(value)) return value.filter((id): id is string => typeof id === 'string').map(migrateLevelId);
  const solved = Object.keys(completed)
    .filter((id) => levelInfo(id)?.kind === 'pack')
    .sort((a, b) => completed[b].completedAt - completed[a].completedAt);
  return solved.slice(0, 1);
}

function parseSettings(value: unknown): Settings {
  const saved = isRecord(value) ? value : {};
  const toggle = (key: 'autoX' | 'haptics' | 'sounds' | 'doubleTap' | 'penPatterns' | 'boldLines' | 'relaxed'): boolean => {
    const on = saved[key];
    return typeof on === 'boolean' ? on : DEFAULT_SETTINGS[key];
  };
  const benched: readonly unknown[] = Array.isArray(saved.benched) ? saved.benched : [];
  const choice = <T extends string>(options: readonly T[], chosen: unknown, fallback: T): T =>
    options.find((option) => option === chosen) ?? fallback;
  return {
    autoX: toggle('autoX'),
    haptics: toggle('haptics'),
    sounds: toggle('sounds'),
    doubleTap: toggle('doubleTap'),
    penPatterns: toggle('penPatterns'),
    boldLines: toggle('boldLines'),
    relaxed: toggle('relaxed'),
    reminder: isReminderTime(saved.reminder) ? saved.reminder : DEFAULT_SETTINGS.reminder,
    theme: choice(THEME_IDS, saved.theme, DEFAULT_SETTINGS.theme),
    benched: benched.length > 0 ? CHARACTER_IDS.filter((id) => benched.includes(id)) : DEFAULT_SETTINGS.benched,
    celebration: choice(CELEBRATION_IDS, saved.celebration, DEFAULT_SETTINGS.celebration),
  };
}

function parseProgress(value: unknown): Progress {
  if (!isRecord(value)) return EMPTY_PROGRESS;
  const completed = parseMap(value.completed, parseLevelRecord, migrateLevelId);
  return {
    // Level ids from older versions (e.g. starter-5) are renamed on load.
    games: parseMap(value.games, parseSavedGame, migrateLevelId),
    completed,
    endless: parseMap(value.endless, parseEndlessRecord),
    recent: parseRecent(value.recent, completed),
    graduated: value.graduated === true,
    reminderOffered: value.reminderOffered === true,
    tricks: parseTricks(value.tricks),
    lessonsDone: Array.isArray(value.lessonsDone)
      ? value.lessonsDone.filter((id): id is string => typeof id === 'string')
      : [],
    settings: parseSettings(value.settings),
  };
}
