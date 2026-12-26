import { Platform } from 'react-native';

import type { Reminder } from '@/core/reminder';

/**
 * The daily reminder, as local notifications: planned on the phone, without a
 * server or push. Browsers have none, so there it can't be turned on.
 */
export const canRemind = Platform.OS === 'ios' || Platform.OS === 'android';

const CHANNEL = 'daily-reminder';

/** Loaded only when a reminder is used. */
const load = () => import('expo-notifications');

/** Asks for permission if need be. False when the player (or the phone) says no. */
export async function askToNotify(): Promise<boolean> {
  if (!canRemind) return false;
  try {
    const Notifications = await load();
    // Android only asks once there is a channel.
    await Notifications.setNotificationChannelAsync(CHANNEL, {
      name: 'Daily reminder',
      importance: Notifications.AndroidImportance.DEFAULT,
    });
    return (await Notifications.requestPermissionsAsync()).granted;
  } catch {
    return false;
  }
}

async function replacePlanned(reminders: readonly Reminder[]): Promise<void> {
  const Notifications = await load();
  await Notifications.cancelAllScheduledNotificationsAsync();
  for (const { at, body } of reminders) {
    await Notifications.scheduleNotificationAsync({
      content: { title: 'Today’s puzzles are waiting', body },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: at, channelId: CHANNEL },
    });
  }
}

/** One change at a time, so two quick ones can't leave reminders of both. */
let queue: Promise<void> = Promise.resolve();

/** Plans these reminders in place of all earlier ones. */
export function planReminders(reminders: readonly Reminder[]): void {
  if (!canRemind) return;
  // Without its reminder the game still works.
  queue = queue.then(() => replacePlanned(reminders)).catch(() => {});
}
