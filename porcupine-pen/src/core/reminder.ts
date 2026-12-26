import { dateKey, isSunday } from './levelRegistry';

/** Suggested first: after dinner, with time left to play. */
export const DEFAULT_REMINDER = 19 * 60;
/** The time is picked in steps, in minutes. */
export const REMINDER_STEP = 30;
/** Reminders are planned this far ahead at every start, so they stop by themselves when nobody plays any more. */
export const REMINDER_DAYS = 14;
/** Dailies solved before the reminder is offered. */
const OFFER_AFTER = 2;

const DAY_MINUTES = 24 * 60;

/** True for minutes after midnight, as saved in the settings. */
export function isReminderTime(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 && value < DAY_MINUTES;
}

/** One step earlier (-1) or later (1), around midnight if need be. */
export function stepReminder(minutes: number, direction: -1 | 1): number {
  return (minutes + direction * REMINDER_STEP + DAY_MINUTES) % DAY_MINUTES;
}

/** The clock time of `minutes` on the day of `date` (right on days when the clocks change, too). */
export function reminderOn(date: Date, minutes: number, daysLater = 0): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + daysLater, 0, minutes);
}

export interface Reminder {
  readonly at: Date;
  readonly body: string;
}

/** The reminders to plan now: one a day, without today's when it's solved already or the time has passed. */
export function plannedReminders(now: Date, minutes: number | null, solvedToday: boolean): readonly Reminder[] {
  if (minutes === null) return [];
  return Array.from({ length: REMINDER_DAYS }, (_, i) => reminderOn(now, minutes, i))
    .filter((at, i) => at > now && !(i === 0 && solvedToday))
    .map((at) => ({
      at,
      body: isSunday(dateKey(at))
        ? 'Two dailies and the Sunday Underpass. No plus ones.'
        : 'Two new puzzles, and nobody wants company.',
    }));
}

/** Whether Home should offer the reminder: once, after a couple of dailies. */
export function shouldOfferReminder(dailiesSolved: number, reminder: number | null, offered: boolean): boolean {
  return dailiesSolved >= OFFER_AFTER && reminder === null && !offered;
}
