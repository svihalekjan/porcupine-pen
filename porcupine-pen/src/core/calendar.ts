import { dateKey } from './levelRegistry';

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

/** A calendar month; `month` is 1–12. */
export interface Month {
  readonly year: number;
  readonly month: number;
}

/** The month a date key (YYYY-MM-DD) falls in. */
export function monthOf(key: string): Month {
  const [year, month] = key.split('-').map(Number);
  return { year, month };
}

export function addMonths({ year, month }: Month, delta: number): Month {
  const index = year * 12 + (month - 1) + delta;
  return { year: Math.floor(index / 12), month: (((index % 12) + 12) % 12) + 1 };
}

/** Negative when `a` is before `b`, 0 when equal. */
export function compareMonths(a: Month, b: Month): number {
  return (a.year - b.year) * 12 + (a.month - b.month);
}

export function monthTitle({ year, month }: Month): string {
  return `${MONTH_NAMES[month - 1]} ${year}`;
}

/** Weeks of a month, Monday first: date keys, with null for days outside the month. */
export function monthWeeks({ year, month }: Month): (string | null)[][] {
  const lead = (new Date(year, month - 1, 1).getDay() + 6) % 7;
  const length = new Date(year, month, 0).getDate();
  const cells: (string | null)[] = [
    ...Array<null>(lead).fill(null),
    ...Array.from({ length }, (_, i) => dateKey(new Date(year, month - 1, i + 1))),
  ];
  while (cells.length % 7 !== 0) cells.push(null);
  return Array.from({ length: cells.length / 7 }, (_, w) => cells.slice(w * 7, w * 7 + 7));
}
