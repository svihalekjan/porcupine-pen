import { formatDuration } from './format';
import { DAILY, dayNumber } from './levelRegistry';
import { MODE_LIST, MODES } from './packs';

/** The first day with daily puzzles; it counts as #1. */
const FIRST_DAILY = '2026-12-22';

interface SolvedDaily {
  readonly bestMs: number;
  /** Missing for levels solved before hints were counted. */
  readonly hintsUsed?: number;
}

function hintsLabel(hintsUsed: number | undefined): string {
  if (hintsUsed === undefined) return '';
  if (hintsUsed === 0) return ' · no hints';
  return ` · ${hintsUsed} ${hintsUsed === 1 ? 'hint' : 'hints'}`;
}

/**
 * Spoiler-free result of one day's puzzles (`day` is YYYY-MM-DD), or null if
 * neither is solved:
 *
 *   🦔 Porcupine Pen #142
 *   Classic 7×7 · 1:37 · no hints
 *   Twins 8×8 · 4:05 · 2 hints
 *   🔥 12 days
 */
export function dailyShareText(
  day: string,
  completed: Readonly<Record<string, SolvedDaily>>,
  streakDays: number,
): string | null {
  const results = MODE_LIST.flatMap((mode) => {
    const record = completed[mode === 'classic' ? `daily-${day}` : `daily-${mode}-${day}`];
    if (!record) return [];
    const { size } = DAILY[mode];
    return `${MODES[mode].label} ${size}×${size} · ${formatDuration(record.bestMs)}${hintsLabel(record.hintsUsed)}`;
  });
  if (results.length === 0) return null;
  const lines = [`🦔 Porcupine Pen #${dayNumber(day) - dayNumber(FIRST_DAILY) + 1}`, ...results];
  // A one-day streak isn't worth bragging about.
  if (streakDays > 1) lines.push(`🔥 ${streakDays} days`);
  return lines.join('\n');
}
