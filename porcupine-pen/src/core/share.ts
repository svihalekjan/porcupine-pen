import { formatDuration } from './format';
import { dailyIdForDay, dailySize, dayNumber, FIRST_DAILY, sundayIdForDay } from './levelRegistry';
import { DAILY_MODES, MODES } from './packs';
import { SUNDAY_SIZE } from './pool/sundays';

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
 * Relaxed players share no times.
 *
 * Pass 0 for `streakDays` to leave the streak out (e.g. for a past day).
 */
export function dailyShareText(
  day: string,
  completed: Readonly<Record<string, SolvedDaily>>,
  streakDays: number,
  relaxed = false,
): string | null {
  const puzzles: { id: string | null; name: string }[] = DAILY_MODES.map((mode) => {
    const size = dailySize(mode, day);
    return { id: dailyIdForDay(mode, day), name: `${MODES[mode].label} ${size}×${size}` };
  });
  puzzles.push({ id: sundayIdForDay(day), name: `Sunday Underpass ${SUNDAY_SIZE}×${SUNDAY_SIZE}` });
  const results = puzzles.flatMap(({ id, name }) => {
    const record = id && completed[id];
    if (!record) return [];
    return `${name}${relaxed ? '' : ` · ${formatDuration(record.bestMs)}`}${hintsLabel(record.hintsUsed)}`;
  });
  if (results.length === 0) return null;
  const lines = [`🚷 No Plus One #${dayNumber(day) - dayNumber(FIRST_DAILY) + 1}`, ...results];
  // A one-day streak isn't worth bragging about.
  if (streakDays > 1) lines.push(`🔥 ${streakDays} days`);
  return lines.join('\n');
}
