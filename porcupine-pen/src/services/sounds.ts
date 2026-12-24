import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';

/**
 * Thin wrapper so the rest of the app never talks to expo-audio directly.
 * Like haptics, sounds are a nicety: failures are ignored. They respect the
 * phone's silent switch and mix with music that is already playing.
 */
const SOURCES = {
  mark: require('../../assets/sounds/mark.wav'),
  place: require('../../assets/sounds/place.wav'),
  pen: require('../../assets/sounds/pen.wav'),
  win: require('../../assets/sounds/win.wav'),
} as const;

export type SoundName = keyof typeof SOURCES;

/** Players per sound, so quick repeats (dragging ×) don't cut each other off. */
const COPIES: Record<SoundName, number> = { mark: 4, place: 2, pen: 1, win: 1 };

interface Pool {
  readonly players: readonly AudioPlayer[];
  next: number;
}

// Kept for as long as the app runs: a few tiny clips, ready to play at once.
let pools: Record<SoundName, Pool> | null = null;

function load(): Record<SoundName, Pool> {
  setAudioModeAsync({ playsInSilentMode: false, interruptionMode: 'mixWithOthers' }).catch(() => {});
  const pool = (name: SoundName): Pool => ({
    players: Array.from({ length: COPIES[name] }, () =>
      createAudioPlayer(SOURCES[name], { keepAudioSessionActive: true }),
    ),
    next: 0,
  });
  return { mark: pool('mark'), place: pool('place'), pen: pool('pen'), win: pool('win') };
}

/** Loads the clips ahead of time, so the first one isn't late. */
export function prepareSounds(): void {
  try {
    pools ??= load();
  } catch {
    // No sound is better than a crash.
  }
}

export function playSound(name: SoundName): void {
  prepareSounds();
  const pool = pools?.[name];
  if (!pool) return;
  const player = pool.players[pool.next];
  pool.next = (pool.next + 1) % pool.players.length;
  try {
    // A finished clip stays at its end, so rewind first.
    player.seekTo(0).catch(() => {});
    player.play();
  } catch {
    // See above.
  }
}
