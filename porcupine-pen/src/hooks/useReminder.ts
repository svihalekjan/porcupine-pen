import { useEffect, useRef, useState } from 'react';

import { plannedReminders } from '@/core/reminder';
import { computeStreak, onTimeIds } from '@/core/streak';
import { askToNotify, planReminders } from '@/services/reminder';
import type { Progress } from '@/services/storage';

/** Keeps the planned reminders up to date: at the start, on a new day, when today is solved or the setting changes. */
export function useReminderPlan({ completed, settings }: Progress, ready: boolean, today: Date): void {
  const { reminder } = settings;
  const solvedToday = computeStreak(onTimeIds(completed), today).solvedToday;
  const planned = useRef(false);
  useEffect(() => {
    // Nothing to cancel while it was never on.
    if (!ready || (reminder === null && !planned.current)) return;
    planned.current = true;
    planReminders(plannedReminders(new Date(), reminder, solvedToday));
  }, [ready, reminder, solvedToday, today]);
}

/** Turning the reminder on needs the player's permission. `denied` is true after a no. */
export function useReminderSwitch(onChange: (reminder: number | null) => void) {
  const [denied, setDenied] = useState(false);
  return {
    denied,
    turnOn: async (minutes: number) => {
      const allowed = await askToNotify();
      setDenied(!allowed);
      if (allowed) onChange(minutes);
      return allowed;
    },
    turnOff: () => onChange(null),
  };
}
