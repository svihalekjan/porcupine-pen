/**
 * Synthesizes the game's sound effects into assets/sounds/ (16-bit mono WAV).
 * Run with `npx tsx scripts/generate-sounds.ts` after changing a sound.
 * Everything is computed here, so there are no samples or licences involved.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const RATE = 32_000;
const OUT = join(__dirname, '..', 'assets', 'sounds');

/** Value of a sound (about -1 to 1) at `t` seconds. */
type Sound = (t: number) => number;

const sine = (hz: number, t: number) => Math.sin(2 * Math.PI * hz * t);

/** A soft wooden bar (like a kalimba): a pure tone with a short bright start. */
const bar =
  (hz: number, start: number, decay: number, volume: number): Sound =>
  (t) => {
    const u = t - start;
    if (u < 0) return 0;
    const attack = Math.min(1, u / 0.004);
    return (
      volume * attack * (sine(hz, u) * Math.exp(-u / decay) + 0.22 * sine(hz * 3.93, u) * Math.exp(-u / (decay * 0.18)))
    );
  };

const mix =
  (...sounds: Sound[]): Sound =>
  (t) =>
    sounds.reduce((sum, sound) => sum + sound(t), 0);

const SOUNDS: Record<string, { seconds: number; sound: Sound }> = {
  // A × : a faint wooden tick; drags play many in a row.
  mark: { seconds: 0.06, sound: bar(1150, 0, 0.011, 0.2) },
  // A porcupine: a round "pop" that glides up.
  place: {
    seconds: 0.16,
    sound: (t) => 0.5 * Math.min(1, t / 0.004) * Math.exp(-t / 0.035) * Math.sin(2 * Math.PI * (330 * t + 900 * t * t)),
  },
  // A full pen: two rising notes (E5, B5).
  pen: { seconds: 0.55, sound: mix(bar(659.3, 0, 0.12, 0.34), bar(987.8, 0.085, 0.15, 0.34)) },
  // Solved: C5 E5 G5 C6, the last one ringing out.
  win: {
    seconds: 1.5,
    sound: mix(
      bar(523.3, 0, 0.2, 0.32),
      bar(659.3, 0.11, 0.2, 0.32),
      bar(784, 0.22, 0.24, 0.32),
      bar(1046.5, 0.35, 0.42, 0.36),
      bar(523.3, 0.35, 0.42, 0.18),
    ),
  },
};

function wav(seconds: number, sound: Sound): Buffer {
  const count = Math.round(seconds * RATE);
  const buffer = Buffer.alloc(44 + count * 2);
  buffer.write('RIFF', 0);
  buffer.writeUInt32LE(36 + count * 2, 4);
  buffer.write('WAVEfmt ', 8);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20); // PCM
  buffer.writeUInt16LE(1, 22); // mono
  buffer.writeUInt32LE(RATE, 24);
  buffer.writeUInt32LE(RATE * 2, 28);
  buffer.writeUInt16LE(2, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write('data', 36);
  buffer.writeUInt32LE(count * 2, 40);
  for (let i = 0; i < count; i++) {
    const t = i / RATE;
    const fadeOut = Math.min(1, (seconds - t) / 0.01); // no click at the end
    const value = Math.max(-1, Math.min(1, sound(t) * fadeOut));
    buffer.writeInt16LE(Math.round(value * 32_767), 44 + i * 2);
  }
  return buffer;
}

mkdirSync(OUT, { recursive: true });
for (const [name, { seconds, sound }] of Object.entries(SOUNDS)) {
  const data = wav(seconds, sound);
  writeFileSync(join(OUT, `${name}.wav`), data);
  console.log(`${name}.wav ${(data.length / 1024).toFixed(1)} kB`);
}
