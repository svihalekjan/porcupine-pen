import { formatDuration } from './format';
import { dailyIdForDay, dailySize, dayNumber, FIRST_DAILY } from './levelRegistry';
import { DAILY_MODES, MODES } from './packs';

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
 *   🚷 No Plus One #142
 *   Classic 7×7 · 1:37 · no hints
 *   Plus One 9×9 · 4:05 · 2 hints
 *   🔥 12 days
 *
 * Pass 0 for `streakDays` to leave the streak out (e.g. for a past day).
 */
export function dailyShareText(
  day: string,
  completed: Readonly<Record<string, SolvedDaily>>,
  streakDays: number,
): string | null {
  const results = DAILY_MODES.flatMap((mode) => {
    const record = completed[dailyIdForDay(mode, day)];
    if (!record) return [];
    const size = dailySize(mode, day);
    return `${MODES[mode].label} ${size}×${size} · ${formatDuration(record.bestMs)}${hintsLabel(record.hintsUsed)}`;
  });
  if (results.length === 0) return null;
  const lines = [`🚷 No Plus One #${dayNumber(day) - dayNumber(FIRST_DAILY) + 1}`, ...results];
  // A one-day streak isn't worth bragging about.
  if (streakDays > 1) lines.push(`🔥 ${streakDays} days`);
  return lines.join('\n');
}
