import * as Haptics from 'expo-haptics';

/**
 * Thin wrapper so the rest of the app never talks to expo-haptics directly.
 * Haptics are a nicety: unsupported devices and failures are ignored.
 */
export const haptics = {
  place(enabled: boolean): void {
    if (enabled) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
  },
  /** A pen got its last porcupine: a little firmer than a normal placement. */
  penComplete(enabled: boolean): void {
    if (enabled) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
  },
  success(enabled: boolean): void {
    if (enabled) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    }
  },
};
