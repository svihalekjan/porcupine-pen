import { generateLevel } from './generator';
import { LEVELS } from './levels';
import { seedFromString } from './prng';
import type { LevelDefinition } from './types';

/**
 * Every level is addressed by a string id, and the layout is rebuilt from that
 * id on demand. Generated levels are therefore never stored: the id alone is
 * enough, and every device builds the same layout from it.
 *
 *   starter-5               bundled level from `levels.ts`
 *   daily-2026-12-22        the daily challenge for that (local) date
 *   endless-6-123456789     endless puzzle: size 6, seed 123456789
 */
export type LevelKind = 'starter' | 'daily' | 'endless';

export const ENDLESS_SIZES = [5, 6, 7] as const;
export type EndlessSize = (typeof ENDLESS_SIZES)[number];

export const DAILY_SIZE = 6;

const DAILY_PATTERN = /^daily-(\d{4})-(\d{2})-(\d{2})$/;
const ENDLESS_PATTERN = /^endless-([5-7])-(\d{1,10})$/;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** Local calendar date as YYYY-MM-DD. */
export function dateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function dailyLevelId(date: Date): string {
  return `daily-${dateKey(date)}`;
}

export function endlessLevelId(size: EndlessSize, seed: number): string {
  return `endless-${size}-${seed >>> 0}`;
}

export function levelKind(id: string): LevelKind | null {
  if (LEVELS.some((level) => level.id === id)) return 'starter';
  if (DAILY_PATTERN.test(id)) return 'daily';
  if (ENDLESS_PATTERN.test(id)) return 'endless';
  return null;
}

/** Display label for a daily date key, e.g. "Dec 22". */
export function formatDayLabel(key: string): string {
  const match = DAILY_PATTERN.exec(`daily-${key}`);
  if (!match) return key;
  return `${MONTHS[Number(match[2]) - 1] ?? match[2]} ${Number(match[3])}`;
}

/**
 * Generates with the given seed. In the extremely unlikely case that no unique
 * layout is found, it tries the following seeds. That fallback is
 * deterministic too, so every device still agrees on the result.
 */
function generateWithFallback(
  size: number,
  seed: number,
  id: string,
  name: string,
): LevelDefinition | null {
  for (let offset = 0; offset < 10; offset++) {
    const level = generateLevel({ size, seed: (seed + offset) >>> 0, id, name });
    if (level) return level;
  }
  return null;
}

const cache = new Map<string, LevelDefinition | null>();

/** Rebuilds a level from its id, or returns null if the id isn't valid. */
export function resolveLevel(id: string): LevelDefinition | null {
  const cached = cache.get(id);
  if (cached !== undefined) return cached;

  let level: LevelDefinition | null = LEVELS.find((l) => l.id === id) ?? null;
  if (!level) {
    const daily = DAILY_PATTERN.exec(id);
    const endless = ENDLESS_PATTERN.exec(id);
    if (daily) {
      const key = `${daily[1]}-${daily[2]}-${daily[3]}`;
      level = generateWithFallback(
        DAILY_SIZE,
        seedFromString(`daily:${key}`),
        id,
        `Daily · ${formatDayLabel(key)}`,
      );
    } else if (endless) {
      const size = Number(endless[1]);
      level = generateWithFallback(size, Number(endless[2]), id, `Endless · ${size}×${size}`);
    }
  }
  cache.set(id, level);
  return level;
}
