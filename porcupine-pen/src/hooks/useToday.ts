import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

import { dateKey } from '@/core/levelRegistry';

/**
 * Today, kept up to date: screens change to the new day at midnight, or when
 * the app is opened again on a later day. Use this in components instead of
 * `new Date()`: the React Compiler remembers that value, so a screen that stays
 * open (Home always does) would be stuck on the day it was first shown.
 */
export function useToday(): Date {
  const [today, setToday] = useState(() => new Date());

  useEffect(() => {
    const refresh = () => setToday((shown) => (dateKey(shown) === dateKey(new Date()) ? shown : new Date()));
    const midnight = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1);
    const timer = setTimeout(refresh, midnight.getTime() - Date.now() + 1000);
    // Timers stand still while the app is in the background.
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') refresh();
    });
    return () => {
      clearTimeout(timer);
      subscription.remove();
    };
  }, [today]);

  return today;
}
