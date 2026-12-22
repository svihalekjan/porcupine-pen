import { generateLevel } from './generator';
import { PACK_DATA } from './packData';
import { MODES, packLevelId, type Mode } from './packs';
import { seedFromString } from './prng';
import type { Difficulty, LevelDefinition } from './types';

/**
 * Every level is addressed by a string id, and the layout is rebuilt from that
 * id on demand. Generated levels are therefore never stored: the id alone is
 * enough, and every device builds the same layout from it.
 *
 *   classic-6-12                          level 12 of the Classic 6×6 pack
 *   twins-9-3                             level 3 of the Twins 9×9 pack
 *   daily-2026-12-22                      Classic daily challenge for that local date
 *   daily-twins-2026-12-22                Twins daily challenge
 *   endless-classic-8-hard-123456789      endless puzzle: mode, size, difficulty, seed
 *
 * Older ids are still understood: starter-5/6/7 (now classic-N-1) and
 * endless-6-123 (Classic endless from before difficulties existed).
 */
export type LevelKind = 'pack' | 'daily' | 'endless';

export interface DailyConfig {
  readonly size: number;
  readonly difficulty: Difficulty;
}

export const DAILY: Readonly<Record<Mode, DailyConfig>> = {
  classic: { size: 7, difficulty: 'medium' },
  twins: { size: 8, difficulty: 'medium' },
};

const PACK_PATTERN = /^(classic|twins)-(\d{1,2})-(\d{1,2})$/;
const DAILY_PATTERN = /^daily-(?:(twins)-)?(\d{4})-(\d{2})-(\d{2})$/;
const ENDLESS_PATTERN = /^endless-(classic|twins)-(\d{1,2})-(easy|medium|hard)-(\d{1,10})$/;
const LEGACY_ENDLESS_PATTERN = /^endless-([5-7])-(\d{1,10})$/;
const LEGACY_STARTER_PATTERN = /^starter-([5-7])$/;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DIFFICULTY_CODE = { e: 'easy', m: 'medium', h: 'hard' } as const;

/** Local calendar date as YYYY-MM-DD. */
export function dateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function dailyLevelId(mode: Mode, date: Date): string {
  return mode === 'classic' ? `daily-${dateKey(date)}` : `daily-${mode}-${dateKey(date)}`;
}

/** The date key (YYYY-MM-DD) of a daily level id, or null if it isn't one. */
export function dailyDateOf(id: string): string | null {
  const match = DAILY_PATTERN.exec(id);
  return match ? `${match[2]}-${match[3]}-${match[4]}` : null;
}

export function endlessLevelId(mode: Mode, size: number, difficulty: Difficulty, seed: number): string {
  return `endless-${mode}-${size}-${difficulty}-${seed >>> 0}`;
}

/** Key for endless stats and the "continue" slot: one per mode, size and difficulty. */
export function endlessKey(mode: Mode, size: number, difficulty: Difficulty): string {
  return `${mode}-${size}-${difficulty}`;
}

/** Maps old ids to their current form (used when loading saved progress). */
export function migrateLevelId(id: string): string {
  const starter = LEGACY_STARTER_PATTERN.exec(id);
  return starter ? packLevelId('classic', Number(starter[1]), 1) : id;
}

export interface LevelInfo {
  readonly kind: LevelKind;
  readonly mode: Mode;
  readonly size: number;
  /** Pack level number (1-based), for pack levels. */
  readonly number?: number;
  /** Endless difficulty setting, for endless levels. */
  readonly endlessDifficulty?: Difficulty;
}

/** What an id refers to, without building the level. Null for invalid ids. */
export function levelInfo(rawId: string): LevelInfo | null {
  const id = migrateLevelId(rawId);
  const pack = PACK_PATTERN.exec(id);
  if (pack) {
    const mode = pack[1] as Mode;
    const size = Number(pack[2]);
    const n = Number(pack[3]);
    const levels = PACK_DATA[`${mode}-${size}`];
    return levels && n >= 1 && n <= levels.length ? { kind: 'pack', mode, size, number: n } : null;
  }
  const daily = DAILY_PATTERN.exec(id);
  if (daily) {
    const mode: Mode = daily[1] === 'twins' ? 'twins' : 'classic';
    return { kind: 'daily', mode, size: DAILY[mode].size };
  }
  const endless = ENDLESS_PATTERN.exec(id);
  if (endless) {
    const mode = endless[1] as Mode;
    const size = Number(endless[2]);
    if (!MODES[mode].endlessSizes.includes(size)) return null;
    return { kind: 'endless', mode, size, endlessDifficulty: endless[3] as Difficulty };
  }
  const legacy = LEGACY_ENDLESS_PATTERN.exec(id);
  if (legacy) return { kind: 'endless', mode: 'classic', size: Number(legacy[1]) };
  return null;
}

/** Display label for a date key, e.g. "Dec 22". */
export function formatDayLabel(key: string): string {
  const [, month, day] = key.split('-');
  return `${MONTHS[Number(month) - 1] ?? month} ${Number(day)}`;
}

const cache = new Map<string, LevelDefinition | null>();

/**
 * True when `resolveLevel` will return immediately: pack levels (pre-built
 * data), invalid ids and anything already built. Daily and endless levels are
 * generated on first use, which can take a moment on big boards.
 */
export function isInstant(rawId: string): boolean {
  const id = migrateLevelId(rawId);
  if (cache.has(id)) return true;
  const info = levelInfo(id);
  return !info || info.kind === 'pack';
}

/** Rebuilds a level from its id, or returns null if the id isn't valid. */
export function resolveLevel(rawId: string): LevelDefinition | null {
  const id = migrateLevelId(rawId);
  const cached = cache.get(id);
  if (cached !== undefined) return cached;
  const level = build(id);
  cache.set(id, level);
  return level;
}

function build(id: string): LevelDefinition | null {
  const info = levelInfo(id);
  if (!info) return null;
  const { mode, size } = info;
  const { quota, label } = MODES[mode];

  if (info.kind === 'pack' && info.number !== undefined) {
    const [regions, code] = PACK_DATA[`${mode}-${size}`][info.number - 1];
    return {
      id,
      name: `${label} ${size}×${size} · #${info.number}`,
      size,
      ...(quota === 1 ? {} : { quota }),
      difficulty: DIFFICULTY_CODE[code],
      regions: [...regions].map(Number),
    };
  }

  if (info.kind === 'daily') {
    const key = dailyDateOf(id) ?? '';
    return generateWithFallback({
      id,
      name: `${mode === 'classic' ? 'Daily' : 'Daily Twins'} · ${formatDayLabel(key)}`,
      size,
      quota,
      difficulty: DAILY[mode].difficulty,
      seed: seedFromString(`daily:${mode}:${key}`),
    });
  }

  const seed = Number(id.slice(id.lastIndexOf('-') + 1));
  return generateWithFallback({
    id,
    name: `Endless ${mode === 'twins' ? 'Twins ' : ''}${size}×${size}`,
    size,
    quota,
    difficulty: info.endlessDifficulty,
    seed,
  });
}

/**
 * Generates with the given seed. If that ever fails, tries the following
 * seeds. The fallback is deterministic too, so every device still agrees.
 */
function generateWithFallback(options: Parameters<typeof generateLevel>[0]): LevelDefinition | null {
  for (let offset = 0; offset < 10; offset++) {
    const level = generateLevel({ ...options, seed: (options.seed + offset) >>> 0 });
    if (level) return level;
  }
  return null;
}
