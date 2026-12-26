import { generateBurrowLevel } from './burrowGenerator';
import { codecOf, decodeRegions, encodedLength } from './codec';
import { generateLevel, type GenerateOptions } from './generator';
import { DIFFICULTIES, listId, MODES, packId, packLevelId, type DailyMode, type Mode } from './packs';
import { POOL } from './pool';
import { DAILY_BLOCKS, type DailyBlock } from './pool/dailies';
import { SUNDAY_LEVELS, SUNDAY_SIZE } from './pool/sundays';
import type { Difficulty, LevelDefinition } from './types';

/**
 * Every level is addressed by a string id, and the layout is rebuilt from that
 * id on demand. Generated levels are therefore never stored: the id alone is
 * enough, and every device builds the same layout from it. Bundled levels and
 * dailies are looked up in src/core/pool/, endless ones are generated.
 *
 *   classic-6-easy-12                     level 12 of the Classic 6×6 easy list
 *   twins-9-hard-3                        level 3 of the Plus One 9×9 hard list
 *   daily-2026-12-22                      Classic daily challenge for that local date
 *   daily-twins-2026-12-22                Plus One daily challenge
 *   sunday-2026-12-27                     Sunday Underpass, on top of the dailies
 *   endless-classic-8-hard-123456789      endless puzzle: mode, size, difficulty, seed
 *
 * Older ids are still understood and migrated (see `migrateLevelId`):
 * starter-5/6/7, the 30-level packs (classic-6-12), endless-6-123 and the ten
 * levels of the Underpass trial (burrows-3).
 */
export type LevelKind = 'pack' | 'daily' | 'sunday' | 'endless';

export const DAILY_DIFFICULTY: Difficulty = 'medium';

const PACK_PATTERN = /^(classic|twins|burrows)-(\d{1,2})-(easy|medium|hard)-(\d{1,4})$/;
/** The earlier 30-level packs: levels 1–10 easy, 11–20 medium, 21–30 hard. */
const LEGACY_PACK_PATTERN = /^(classic|twins)-(\d{1,2})-(\d{1,2})$/;
const DAILY_PATTERN = /^daily-(?:(twins)-)?(\d{4})-(\d{2})-(\d{2})$/;
const SUNDAY_PATTERN = /^sunday-(\d{4}-\d{2}-\d{2})$/;
const ENDLESS_PATTERN = /^endless-(classic|twins|burrows)-(\d{1,2})-(easy|medium|hard)-(\d{1,10})$/;
const LEGACY_ENDLESS_PATTERN = /^endless-([5-7])-(\d{1,10})$/;
const LEGACY_STARTER_PATTERN = /^starter-([5-7])$/;
/** The Underpass trial, burrows-1 to burrows-10: now the first levels of these lists. */
const LEGACY_BURROWS: readonly string[] = [
  'burrows-6-easy-1',
  'burrows-6-easy-2',
  'burrows-6-medium-1',
  'burrows-6-medium-2',
  'burrows-6-hard-1',
  'burrows-7-easy-1',
  'burrows-7-medium-1',
  'burrows-7-medium-2',
  'burrows-7-hard-1',
  'burrows-7-hard-2',
];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** Local calendar date as YYYY-MM-DD. */
export function dateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Calendar days since 1970 for a date key, so days can be compared and subtracted. */
export function dayNumber(key: string): number {
  const [y, m, d] = key.split('-').map(Number);
  return Math.round(Date.UTC(y, m - 1, d) / 86_400_000);
}

/** The first day with daily puzzles: #1 when sharing, and where the calendar starts. */
export const FIRST_DAILY = '2026-12-22';

/** Level id of the daily for a date key (YYYY-MM-DD). */
export function dailyIdForDay(mode: DailyMode, key: string): string {
  return mode === 'classic' ? `daily-${key}` : `daily-${mode}-${key}`;
}

/** The bundled dailies a day belongs to; the first ones for days before `FIRST_DAILY`. */
function dailyBlock(mode: DailyMode, key: string): DailyBlock {
  const blocks = DAILY_BLOCKS[mode];
  // Date keys sort like dates.
  return blocks.filter((block) => block.from <= key).pop() ?? blocks[0];
}

/** Board size of the daily for a date key. */
export function dailySize(mode: DailyMode, key: string): number {
  return dailyBlock(mode, key).size;
}

/**
 * The bundled daily layout for a date key. After the last bundled day, the
 * puzzles repeat from the start of their block.
 */
function dailyRegions(mode: DailyMode, key: string): number[] | null {
  const { from, size, levels } = dailyBlock(mode, key);
  const width = encodedLength(size);
  const count = levels.length / width;
  const day = dayNumber(key) - dayNumber(from);
  const n = ((day % count) + count) % count;
  return decodeRegions(levels.slice(n * width, (n + 1) * width), size);
}

export function dailyLevelId(mode: DailyMode, date: Date): string {
  return dailyIdForDay(mode, dateKey(date));
}

function dailyModeOf(id: string): DailyMode {
  return DAILY_PATTERN.exec(id)?.[1] === 'twins' ? 'twins' : 'classic';
}

/** The date key (YYYY-MM-DD) of a daily level id, or null if it isn't one. */
export function dailyDateOf(id: string): string | null {
  const match = DAILY_PATTERN.exec(id);
  return match ? `${match[2]}-${match[3]}-${match[4]}` : null;
}

/** The first Sunday with an Underpass of its own. */
export const FIRST_SUNDAY = '2026-12-27';

export function isSunday(key: string): boolean {
  // Day 0 (1970-01-01) was a Thursday.
  return dayNumber(key) % 7 === 3;
}

/**
 * Id of the Sunday Underpass of a day, or null if that day has none. It comes on
 * top of the dailies and is not one of them: it neither counts for the streak nor breaks it.
 */
export function sundayIdForDay(key: string): string | null {
  return key >= FIRST_SUNDAY && isSunday(key) ? `sunday-${key}` : null;
}

/** The date key of a Sunday Underpass id, or null if it isn't one. */
export function sundayDateOf(id: string): string | null {
  const key = SUNDAY_PATTERN.exec(id)?.[1];
  return key && sundayIdForDay(key) ? key : null;
}

/** The bundled layout of a Sunday. After the last one they repeat from the start. */
function sundayRegions(key: string): number[] | null {
  const codec = codecOf('burrows');
  const width = codec.length(SUNDAY_SIZE);
  const n = ((dayNumber(key) - dayNumber(FIRST_SUNDAY)) / 7) % (SUNDAY_LEVELS.length / width);
  return codec.decode(SUNDAY_LEVELS.slice(n * width, (n + 1) * width), SUNDAY_SIZE);
}

export function endlessLevelId(mode: Mode, size: number, difficulty: Difficulty, seed: number): string {
  return `endless-${mode}-${size}-${difficulty}-${seed >>> 0}`;
}

/** Key for endless stats and the "continue" slot: one per mode, size and difficulty. */
export function endlessKey(mode: Mode, size: number, difficulty: Difficulty): string {
  return listId(mode, size, difficulty);
}

/**
 * Maps old ids to their current form (used when loading saved progress).
 * Levels 1–10 of every list are exactly the earlier packs' levels, so the
 * migrated id points at the same puzzle.
 */
export function migrateLevelId(id: string): string {
  const starter = LEGACY_STARTER_PATTERN.exec(id);
  if (starter) return packLevelId('classic', Number(starter[1]), 'easy', 1);
  const legacy = LEGACY_PACK_PATTERN.exec(id);
  if (legacy) {
    const n = Number(legacy[3]);
    if (n >= 1 && n <= 30) {
      const band = DIFFICULTIES[Math.floor((n - 1) / 10)];
      return packLevelId(legacy[1] as Mode, Number(legacy[2]), band, ((n - 1) % 10) + 1);
    }
  }
  return LEGACY_BURROWS.find((_, i) => id === `burrows-${i + 1}`) ?? id;
}

export interface LevelInfo {
  readonly kind: LevelKind;
  readonly mode: Mode;
  readonly size: number;
  readonly difficulty: Difficulty;
  /** Pack levels: level number (1-based). */
  readonly number?: number;
}

/** How many bundled levels one list has (0 for sizes without levels). At most LEVELS_PER_LIST. */
export function levelCount(mode: Mode, size: number, difficulty: Difficulty): number {
  const list = POOL[packId(mode, size)]?.[difficulty];
  return list ? list.length / codecOf(mode).length(size) : 0;
}

/** What an id refers to, without building the level. Null for invalid ids. */
export function levelInfo(rawId: string): LevelInfo | null {
  const id = migrateLevelId(rawId);
  const pack = PACK_PATTERN.exec(id);
  if (pack) {
    const mode = pack[1] as Mode;
    const size = Number(pack[2]);
    const difficulty = pack[3] as Difficulty;
    const n = Number(pack[4]);
    const valid = n >= 1 && n <= levelCount(mode, size, difficulty);
    return valid ? { kind: 'pack', mode, size, difficulty, number: n } : null;
  }
  const daily = DAILY_PATTERN.exec(id);
  if (daily) {
    const mode = dailyModeOf(id);
    return { kind: 'daily', mode, size: dailySize(mode, dailyDateOf(id) ?? ''), difficulty: DAILY_DIFFICULTY };
  }
  if (sundayDateOf(id)) return { kind: 'sunday', mode: 'burrows', size: SUNDAY_SIZE, difficulty: DAILY_DIFFICULTY };
  const endless = ENDLESS_PATTERN.exec(id);
  if (endless) {
    const mode = endless[1] as Mode;
    const size = Number(endless[2]);
    const { endlessSizes, retiredSizes } = MODES[mode];
    if (!endlessSizes.includes(size) && !retiredSizes.includes(size)) return null;
    return { kind: 'endless', mode, size, difficulty: endless[3] as Difficulty };
  }
  const legacy = LEGACY_ENDLESS_PATTERN.exec(id);
  if (legacy) return { kind: 'endless', mode: 'classic', size: Number(legacy[1]), difficulty: 'medium' };
  return null;
}

/** Display label for a date key, e.g. "Dec 22". */
export function formatDayLabel(key: string): string {
  const [, month, day] = key.split('-');
  return `${MONTHS[Number(month) - 1] ?? month} ${Number(day)}`;
}

const cache = new Map<string, LevelDefinition | null>();

/**
 * True when `resolveLevel` will return immediately: pack and daily levels
 * (pre-built data), invalid ids and anything already built. Endless levels are
 * generated on first use, which can take a moment on big boards.
 */
export function isInstant(rawId: string): boolean {
  const id = migrateLevelId(rawId);
  if (cache.has(id)) return true;
  const info = levelInfo(id);
  return !info || info.kind !== 'endless';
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
    const codec = codecOf(mode);
    const width = codec.length(size);
    const list = POOL[packId(mode, size)][info.difficulty];
    const regions = codec.decode(list.slice((info.number - 1) * width, info.number * width), size);
    if (!regions) return null;
    return {
      id,
      name: `${label} ${size}×${size} · #${info.number}`,
      size,
      ...(quota === 1 ? {} : { quota }),
      difficulty: info.difficulty,
      regions,
    };
  }

  if (info.kind === 'sunday') {
    const key = sundayDateOf(id) ?? '';
    const regions = sundayRegions(key);
    if (!regions) return null;
    return { id, name: `Sunday · ${formatDayLabel(key)}`, size, difficulty: info.difficulty, regions };
  }

  if (info.kind === 'daily') {
    const key = dailyDateOf(id) ?? '';
    const regions = dailyRegions(dailyModeOf(id), key);
    if (!regions) return null;
    return {
      id,
      name: `${mode === 'classic' ? 'Daily' : 'Daily Plus One'} · ${formatDayLabel(key)}`,
      size,
      ...(quota === 1 ? {} : { quota }),
      difficulty: DAILY_DIFFICULTY,
      regions,
    };
  }

  const seed = Number(id.slice(id.lastIndexOf('-') + 1));
  const generate = mode === 'burrows' ? generateBurrowLevel : generateLevel;
  return generateWithFallback(generate, {
    id,
    name: `Endless ${mode === 'classic' ? '' : `${label} `}${size}×${size}`,
    size,
    quota,
    // The oldest endless puzzles were generated without a target: asking for one would change them.
    difficulty: LEGACY_ENDLESS_PATTERN.test(id) ? undefined : info.difficulty,
    seed,
  });
}

/**
 * Generates with the given seed. If that ever fails, tries the following
 * seeds. The fallback is deterministic too, so every device still agrees.
 */
function generateWithFallback(generate: typeof generateLevel, options: GenerateOptions): LevelDefinition | null {
  for (let offset = 0; offset < 10; offset++) {
    const level = generate({ ...options, seed: (options.seed + offset) >>> 0 });
    if (level) return level;
  }
  return null;
}
