import type { ReactNode } from 'react';
import { Circle, Path, Rect } from 'react-native-svg';

import { CAST } from '@/constants/theme';
import type { CharacterId } from '@/core/characters';

/** calm: normal. clash: it touches someone or there are too many (a conflict). asleep: idle. happy: solved. */
export type Mood = 'calm' | 'clash' | 'asleep' | 'happy';

interface EyeProps {
  readonly x: number;
  readonly y: number;
  readonly mood: Mood;
  readonly color: string;
  /** Which way the brow slants. */
  readonly left?: boolean;
  readonly pupil?: string;
}

/** Every character shows its mood the same way, so it reads at a glance on a small square. */
function Eye({ x, y, mood, color, left = false, pupil }: EyeProps) {
  const line = { stroke: color, strokeWidth: 5, fill: 'none' } as const;
  switch (mood) {
    case 'clash':
      return <Path d={`M${x - 7} ${y - 7}l14 14M${x + 7} ${y - 7}l-14 14`} {...line} />;
    case 'asleep':
      return <Path d={`M${x - 8} ${y + 1}h16`} {...line} />;
    case 'happy':
      return <Path d={`M${x - 8} ${y + 4}l8 -9l8 9`} {...line} />;
    case 'calm': {
      const [from, to] = left ? [y - 6, y - 1] : [y - 1, y - 6];
      return (
        <>
          <Path d={`M${x - 9} ${from}L${x + 9} ${to}Q${x + 8} ${y + 7} ${x} ${y + 7}Q${x - 8} ${y + 7} ${x - 9} ${from}Z`} fill={color} />
          {pupil && <Circle cx={x + (left ? 2 : -2)} cy={y + 2} r={2.6} fill={pupil} />}
        </>
      );
    }
  }
}

function Eyes({ at: [a, b], ...eye }: Omit<EyeProps, 'x' | 'left'> & { readonly at: readonly [number, number] }) {
  return (
    <>
      <Eye {...eye} x={a} left />
      <Eye {...eye} x={b} />
    </>
  );
}

interface Art {
  /** Outer shapes, drawn first with a thick light line: the edge of a sticker, so it stands out on every colour. */
  readonly outline: readonly string[];
  readonly draw: (mood: Mood) => ReactNode;
}

const { ink, void: dark, paper, white, pink, blue, orange, green, olive, coal, teal, rose, lilac, plum, sun, skin, violet } = CAST;
const inked = { stroke: ink, strokeWidth: 5, strokeLinejoin: 'round' } as const;
const wired = { stroke: dark, strokeWidth: 4, strokeLinejoin: 'round' } as const;

const HOOD = 'M50 6Q88 14 86 58L94 94H6L14 58Q12 14 50 6Z';
const MOHAWK = 'M30 34L22 8L38 20L44 2L52 18L64 1L66 20L82 10L72 36Z';
const RIOT = 'M22 34H78V62Q76 78 62 80V94H38V80Q24 78 22 62Z';
const BIRD = 'M18 94Q10 34 44 20Q74 14 76 42L97 56L70 64Q68 80 80 94Z';
const BEANIE = 'M20 38Q24 8 52 9Q72 12 74 32Z';
const TV = 'M16 24H84Q92 24 92 32V74Q92 82 84 82H16Q8 82 8 74V32Q8 24 16 24Z';
const TV_FOOT = 'M34 80h32l8 15H26Z';
const ANTENNAS = 'M50 26L32 4M50 26L70 6';
const SKULL = 'M20 46Q20 22 50 22Q80 22 80 46Q82 66 68 70V88H32V70Q18 66 20 46Z';
const CAP = 'M16 38Q18 8 50 8Q82 8 84 38Z';
const PEAK = 'M12 38H97';
const MASK = 'M50 8Q84 10 84 50Q84 84 66 92H34Q16 84 16 50Q16 10 50 8Z';
const HELMET = 'M50 6Q86 8 86 50L78 84L62 94H38L22 84L14 50Q14 8 50 6Z';
const HORNS = 'M24 34L10 4L40 22ZM76 34L90 4L60 22Z';
const ONI = 'M50 18Q84 20 84 48Q84 80 62 94H38Q16 80 16 48Q16 20 50 18Z';
const ANDROID = 'M50 8Q82 8 82 46Q82 82 50 94Q18 82 18 46Q18 8 50 8Z';
const COLLAR = 'M12 94Q18 74 36 76H64Q82 74 88 94Z';
const FACE = 'M50 12Q80 14 78 50Q76 80 50 82Q24 80 22 50Q20 14 50 12Z';
const HAIR = 'M20 46Q14 4 56 6Q88 8 80 46Q70 24 46 28Q30 30 20 46Z';
const ROTORS = 'M8 22H40M60 22H92M24 22V40M76 22V40';
const HULL = 'M50 26L88 44L78 78L50 92L22 78L12 44Z';
const CLOAK = 'M50 4Q90 16 86 62L92 94H8L14 62Q10 16 50 4Z';

export const CHARACTER_ART: Readonly<Record<CharacterId, Art>> = {
  hood: {
    outline: [HOOD],
    draw: (mood) => (
      <>
        <Path d={HOOD} fill={ink} />
        <Path d="M50 22Q74 28 72 56Q70 78 50 80Q30 78 28 56Q26 28 50 22Z" fill={coal} />
        <Eyes at={[39, 61]} y={52} mood={mood} color={white} />
        <Path d="M36 82l-4 12M64 82l4 12" stroke={pink} strokeWidth={5} />
      </>
    ),
  },
  riot: {
    outline: [MOHAWK, RIOT],
    draw: (mood) => (
      <>
        <Path d={MOHAWK} fill={pink} {...inked} />
        <Path d={RIOT} fill={paper} {...inked} />
        <Path d="M16 40H84L78 60H56L50 50L44 60H22Z" fill={ink} />
        {mood === 'calm' ? (
          <Path d="M28 46h10M60 46h10" stroke={white} strokeWidth={4} />
        ) : (
          <Eyes at={[34, 66]} y={50} mood={mood} color={white} />
        )}
        <Path d="M40 72h20" stroke={ink} strokeWidth={4} />
      </>
    ),
  },
  magpie: {
    outline: [BIRD, BEANIE],
    draw: (mood) => (
      <>
        <Path d={BIRD} fill={ink} />
        <Path d="M72 40L98 56L68 63Z" fill={white} {...inked} />
        <Path d={BEANIE} fill={blue} {...inked} />
        <Path d="M17 40L76 31" stroke={blue} strokeWidth={11} />
        <Eye x={56} y={50} left mood={mood} color={white} pupil={ink} />
        <Path d="M24 94Q30 74 48 76Q50 86 46 94Z" fill={white} />
      </>
    ),
  },
  static: {
    outline: [TV, TV_FOOT, ANTENNAS],
    draw: (mood) => (
      <>
        <Path d={ANTENNAS} stroke={ink} strokeWidth={5} />
        <Path d={TV_FOOT} fill={ink} />
        <Path d={TV} fill={orange} {...inked} />
        <Rect x={17} y={32} width={56} height={42} rx={6} fill={ink} />
        <Eyes at={[34, 57]} y={52} mood={mood} color={white} />
        <Circle cx={82} cy={42} r={4} fill={ink} />
        <Circle cx={82} cy={56} r={4} fill={ink} />
      </>
    ),
  },
  filter: {
    outline: [MASK],
    draw: (mood) => (
      <>
        <Path d={MASK} fill={olive} {...inked} />
        <Circle cx={33} cy={46} r={15} fill={white} {...inked} />
        <Circle cx={67} cy={46} r={15} fill={white} {...inked} />
        <Eyes at={[33, 67]} y={46} mood={mood} color={ink} />
        <Circle cx={50} cy={76} r={15} fill={coal} {...inked} />
        <Path d="M42 72h16M42 80h16" stroke={white} strokeWidth={3} />
      </>
    ),
  },
  bones: {
    outline: [SKULL, CAP, PEAK],
    draw: (mood) => (
      <>
        <Path d={SKULL} fill={white} {...inked} />
        {mood === 'calm' ? (
          <Path d="M28 48l18 5q0 12 -9 12q-10 -1 -9 -17ZM72 48l-18 5q0 12 9 12q10 -1 9 -17Z" fill={ink} />
        ) : (
          <Eyes at={[37, 63]} y={54} mood={mood} color={ink} />
        )}
        <Path d="M50 63l-4 8h8Z" fill={ink} />
        <Path d="M42 78v10M50 78v10M58 78v10" stroke={ink} strokeWidth={4} />
        <Path d={CAP} fill={green} {...inked} />
        <Path d={PEAK} stroke={ink} strokeWidth={9} />
      </>
    ),
  },
  visor: {
    outline: [HELMET],
    draw: (mood) => (
      <>
        <Path d={HELMET} fill={white} {...wired} />
        <Path d="M12 38H88L82 64H18Z" fill={dark} />
        {mood === 'calm' ? (
          <Path d="M22 51H78" stroke={teal} strokeWidth={7} />
        ) : (
          <Eyes at={[36, 64]} y={51} mood={mood} color={teal} />
        )}
        <Path d="M42 78h16M50 8v26" stroke={dark} strokeWidth={4} />
      </>
    ),
  },
  patch: {
    outline: [COLLAR, FACE, HAIR],
    draw: (mood) => (
      <>
        <Path d={COLLAR} fill={orange} />
        <Path d={FACE} fill={skin} {...wired} />
        <Path d={HAIR} fill={teal} {...wired} />
        <Rect x={17} y={42} width={66} height={20} rx={6} fill={dark} />
        {mood === 'calm' ? (
          <>
            <Circle cx={35} cy={52} r={6} fill={sun} />
            <Circle cx={65} cy={52} r={6} fill={sun} />
          </>
        ) : (
          <Eyes at={[36, 64]} y={52} mood={mood} color={sun} />
        )}
        <Path d="M42 72h16" stroke={dark} strokeWidth={4} />
      </>
    ),
  },
  drone: {
    outline: [ROTORS, HULL],
    draw: (mood) => (
      <>
        <Path d={ROTORS} stroke={plum} strokeWidth={6} />
        <Path d={HULL} fill={sun} {...wired} />
        <Circle cx={50} cy={58} r={20} fill={dark} />
        {mood === 'calm' ? (
          <>
            <Circle cx={50} cy={58} r={10} fill={rose} />
            <Circle cx={54} cy={54} r={3} fill={white} />
          </>
        ) : (
          <Eye x={50} y={58} mood={mood} color={rose} />
        )}
      </>
    ),
  },
  unit9: {
    outline: [ANDROID],
    draw: (mood) => (
      <>
        <Path d={ANDROID} fill={lilac} {...wired} />
        <Path d="M50 8Q82 8 82 46Q82 82 50 94L56 70L46 56L54 40L46 26Z" fill={plum} />
        <Eye x={35} y={48} left mood={mood} color={dark} />
        {mood === 'calm' ? (
          <>
            <Circle cx={66} cy={48} r={8} fill="none" stroke={sun} strokeWidth={4} />
            <Circle cx={66} cy={48} r={2} fill={sun} />
          </>
        ) : (
          <Eye x={66} y={48} mood={mood} color={sun} />
        )}
        <Path d="M40 74h20" stroke={dark} strokeWidth={4} />
      </>
    ),
  },
  oni: {
    outline: [HORNS, ONI],
    draw: (mood) => (
      <>
        <Path d={HORNS} fill={white} {...wired} />
        <Path d={ONI} fill={rose} {...wired} />
        <Eyes at={[34, 66]} y={48} mood={mood} color={white} pupil={dark} />
        <Path d="M28 68H72L66 84H34Z" fill={dark} />
        <Path d="M34 68l4 10l4 -10ZM58 68l4 10l4 -10Z" fill={white} />
      </>
    ),
  },
  glitch: {
    outline: [CLOAK],
    draw: (mood) => (
      <>
        <Path d={CLOAK} fill={violet} {...wired} />
        <Path d="M50 20Q74 28 72 58Q70 82 50 84Q30 82 28 58Q26 28 50 20Z" fill={dark} />
        <Eyes at={[39, 61]} y={54} mood={mood} color={rose} />
        <Path d="M36 70h8M50 70h14M42 76h16" stroke={teal} strokeWidth={3} />
      </>
    ),
  },
};
