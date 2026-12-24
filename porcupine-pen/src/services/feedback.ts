import { haptics } from './haptics';
import { playSound, type SoundName } from './sounds';
import type { Settings } from './storage';

type FeedbackSettings = Pick<Settings, 'haptics' | 'sounds'>;

const give = (vibrate: (enabled: boolean) => void, sound: SoundName) => (settings: FeedbackSettings) => {
  vibrate(settings.haptics);
  if (settings.sounds) playSound(sound);
};

/** What the player feels and hears, each with its own switch in Settings. */
export const feedback = {
  mark: give(haptics.mark, 'mark'),
  place: give(haptics.place, 'place'),
  penComplete: give(haptics.penComplete, 'pen'),
  /** In Classic every porcupine fills its pen, so a chime each time would be too much. */
  singlePenComplete: give(haptics.penComplete, 'place'),
  success: give(haptics.success, 'win'),
};
