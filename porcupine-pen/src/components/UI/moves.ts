import type { CharacterId } from '@/core/characters';

/** Where a character is during its celebration move, in parts of its own size. */
export interface Pose {
  readonly x: number;
  readonly y: number;
  /** Degrees. */
  readonly turn: number;
  readonly scaleX: number;
  readonly scaleY: number;
  readonly opacity: number;
}

/** No move goes higher than this above the character, so the win card leaves that much room. */
export const MOVE_ROOM = 0.26;

/**
 * Everyone celebrates in their own way. `t` runs from 0 to 1; both ends are the normal pose,
 * so a move can be repeated and nothing jumps when it is skipped (Reduce Motion).
 */
export function celebrationPose(id: CharacterId, t: number): Pose {
  'worklet';
  const still: Pose = { x: 0, y: 0, turn: 0, scaleX: 1, scaleY: 1, opacity: 1 };
  if (t <= 0 || t >= 1) return still;
  /** Up and back down once. */
  const arc = Math.sin(Math.PI * t);
  /** Swings `n` times to both sides, softer at the ends. */
  const swing = (n: number) => Math.sin(2 * Math.PI * n * t) * Math.min(1, 4 * t, 4 * (1 - t));
  /** Scaled in height with the feet on the ground. */
  const squash = (scaleY: number, scaleX: number) => ({ scaleX, scaleY, y: (1 - scaleY) / 2 });
  switch (id) {
    case 'hood': {
      // Slips into the shadows on one side and steps out on the other.
      const out = t < 0.5;
      const away = out ? 2 * t : 2 * (1 - t);
      return { ...still, x: (out ? -0.22 : 0.22) * away, opacity: 1 - away };
    }
    case 'riot':
      // Headbangs.
      return { ...still, y: 0.05 * Math.abs(swing(1.5)), turn: 22 * swing(1.5) };
    case 'magpie':
      // Two flaps, the second one higher.
      return { ...still, y: (t < 0.4 ? -0.1 : -0.18) * Math.abs(Math.sin(t < 0.4 ? (Math.PI * t) / 0.4 : (Math.PI * (t - 0.4)) / 0.6)), turn: -10 * arc };
    case 'static': {
      // Switched off to a bright line, and on again.
      const off = Math.min(1, 1.8 * arc);
      return { ...still, scaleX: 1 + 0.15 * off, scaleY: 1 - 0.94 * off };
    }
    case 'filter': {
      // One deep breath in, and out.
      const breath = Math.sin(2 * Math.PI * t) * (t < 0.5 ? 0.16 : 0.09);
      return { ...still, ...squash(1 + breath, 1 + 0.9 * breath) };
    }
    case 'bones':
      // Rattles.
      return { ...still, x: 0.06 * swing(6), y: -0.05 * arc, turn: 7 * swing(5) };
    case 'visor':
      // Pulls a wheelie.
      return { ...still, x: 0.14 * swing(1), y: -0.08 * arc, turn: -24 * arc };
    case 'patch':
      // Leans one way and the other, unimpressed.
      return { ...still, x: 0.12 * swing(1), turn: 14 * swing(1) };
    case 'drone':
      // Takes off, hovers and lands.
      return { ...still, x: 0.05 * swing(2), y: -0.18 * Math.min(1, 1.6 * arc), turn: 8 * swing(2) };
    case 'unit9':
      // Turns all the way round, one click at a time.
      return { ...still, turn: 45 * Math.floor(8 * t) };
    case 'oni':
      // Jumps and lands hard.
      return t < 0.55
        ? { ...still, y: -0.2 * Math.sin((Math.PI * t) / 0.55) }
        : { ...still, ...squash(1 - 0.28 * Math.sin((Math.PI * (t - 0.55)) / 0.45), 1 + 0.22 * Math.sin((Math.PI * (t - 0.55)) / 0.45)) };
    case 'glitch': {
      // Flickers from place to place.
      const step = Math.floor(8 * t);
      return {
        ...still,
        x: [0, 0.16, -0.12, 0, -0.18, 0.1, 0.04, 0][step],
        y: [0, -0.06, 0.05, -0.12, 0, 0.06, -0.04, 0][step],
        scaleX: step === 3 ? 1.25 : 1,
        opacity: step % 3 === 1 ? 0.45 : 1,
      };
    }
  }
}

/** The style that shows a pose on a character of this size. */
export function poseStyle(pose: Pose, size: number, swell = 0) {
  'worklet';
  return {
    opacity: pose.opacity,
    transform: [
      { translateX: pose.x * size },
      { translateY: pose.y * size },
      { rotate: `${pose.turn}deg` },
      { scaleX: pose.scaleX * (1 + swell) },
      { scaleY: pose.scaleY * (1 + swell) },
    ],
  };
}
