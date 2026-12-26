import type { ReactNode } from 'react';
import { Circle, Path } from 'react-native-svg';

import { CAST } from '@/constants/theme';
import type { CharacterId } from '@/core/characters';

/** calm: normal. clash: it touches someone or there are too many (a conflict). asleep: idle. happy: solved. */
export type Mood = 'calm' | 'clash' | 'asleep' | 'happy';

/** The mood is in the eyes, or what glows in their place: red for a clash, out when idle, gold for a win. */
function glow(mood: Mood, calm: string): string {
  return { calm, clash: CAST.alert, asleep: CAST.off, happy: CAST.win }[mood];
}

interface EyesProps {
  /** The middles of both eyes. */
  readonly at: readonly [number, number];
  readonly y: number;
  readonly mood: Mood;
  readonly color: string;
}

/** Narrow shards of light, slanted down to the nose. */
function eyePath(mood: Mood, x: number, y: number, side: 1 | -1): string {
  const p = (dx: number, dy: number) => `${x + dx * side} ${y + dy}`;
  switch (mood) {
    case 'asleep':
      return `M${p(-8, 1)}L${p(7, 3)}L${p(7, 5)}L${p(-8, 3)}Z`;
    case 'happy':
      return `M${p(-8, 4)}Q${p(-1, -7)} ${p(8, 4)}Q${p(0, -1)} ${p(-8, 4)}Z`;
    case 'clash':
      return `M${p(-10, -7)}L${p(8, 2)}L${p(6, 7)}L${p(-6, 4)}Z`;
    case 'calm':
      return `M${p(-9, -4)}L${p(8, 1)}L${p(6, 5)}L${p(-6, 3)}Z`;
  }
}

function Eyes({ at: [left, right], y, mood, color }: EyesProps) {
  return <Path d={eyePath(mood, left, y, 1) + eyePath(mood, right, y, -1)} fill={glow(mood, color)} />;
}

/** Flat planes of one colour each; light comes from the left. */
type Plane = readonly [fill: string, d: string];
const planes = (list: readonly Plane[]) => list.map(([fill, d]) => <Path key={d} d={d} fill={fill} />);

interface Art {
  /** Outer shapes: `CharacterIcon` draws the one outline around them. */
  readonly outline: readonly string[];
  readonly draw: (mood: Mood) => ReactNode;
}

const C = CAST;
const COAT = 'M4 100L10 84L34 74H66L90 84L96 100Z';
const COAT_SHADE = 'M50 74H66L90 84L96 100H50Z';
const CLOAK = 'M50 3C73 6 84 27 86 52L98 100H2L14 52C16 27 27 6 50 3Z';
const CLOAK_LIGHT = 'M50 3C27 6 16 27 14 52L2 100H27L30 54C31 32 38 14 50 3Z';
const VOID = 'M50 18C66 24 72 40 69 57L50 82L31 57C28 40 34 24 50 18Z';
const FACE = 'M27 34H73V56L63 75L50 83L37 75L27 56Z';
const FACE_SHADE = 'M52 34H73V56L63 75L50 83L55 58Z';
const MOHAWK = 'M35 36L27 13L41 21L46 1L54 16L66 1L65 19L79 12L66 36Z';
const CROW = 'M14 100C16 62 18 20 50 14C70 11 80 25 82 36C94 40 100 50 101 66L76 59C71 72 80 84 88 100Z';
const TV = 'M16 20L84 17L88 72L13 76Z';
const ANTENNAS = 'M47 20L30 1L33 0L50 17L66 1L69 3L53 20Z';
const MASK_HOOD = 'M50 4C77 6 87 29 88 56L97 100H3L12 56C13 29 23 6 50 4Z';
const SKULL = 'M50 6C78 6 88 27 85 46L78 61L69 65L67 87L50 94L33 87L31 65L22 61L15 46C12 27 22 6 50 6Z';
const HELMET = 'M50 4C78 5 89 26 88 50L81 81L64 97H36L19 81L12 50C11 26 22 5 50 4Z';
const HAIR = 'M22 50C14 15 40 -1 65 6C86 13 84 36 78 50L71 30L45 25L29 34Z';
const ROTORS = 'M2 20H38V25H25L29 42H22L18 25H2ZM98 20H62V25H75L71 42H78L82 25H98Z';
const HULL = 'M50 24L90 41L77 79L50 95L23 79L10 41Z';
const ANDROID = 'M50 4C76 4 85 25 83 48L74 76L50 97L26 76L17 48C15 25 24 4 50 4Z';
const HORNS = 'M27 33C10 29 3 15 6 0C16 12 29 14 42 20ZM73 33C90 29 97 15 94 0C84 12 71 14 58 20Z';
const ONI = 'M50 14C76 14 85 33 83 52L71 82L50 98L29 82L17 52C15 33 24 14 50 14Z';

export const CHARACTER_ART: Readonly<Record<CharacterId, Art>> = {
  hood: {
    outline: [CLOAK],
    draw: (mood) => (
      <>
        {planes([
          [C.coal, CLOAK],
          [C.slate, CLOAK_LIGHT],
          [C.black, VOID],
          [C.crimson, 'M33 60L50 65L67 60L62 75L50 86L38 75Z'],
          [C.wine, 'M50 65L67 60L62 75L50 86Z'],
        ])}
        <Eyes at={[41, 59]} y={48} mood={mood} color={C.bone} />
      </>
    ),
  },
  riot: {
    outline: [COAT, FACE, MOHAWK],
    draw: (mood) => (
      <>
        {planes([
          [C.coal, COAT],
          [C.black, COAT_SHADE],
          [C.tan, FACE],
          [C.umber, FACE_SHADE],
          [C.magenta, MOHAWK],
          [C.plum, 'M52 36L54 16L66 1L65 19L79 12L66 36Z'],
          [C.umber, 'M27 34H36V46L27 52Z'],
          [C.black, 'M24 43H76L72 56H57L50 49L43 56H28Z'],
          [C.wine, 'M43 67L58 65L57 68L44 70Z'],
          [C.steel, 'M28 84L31 78L34 84ZM17 90L20 84L23 90ZM66 84L69 78L72 84Z'],
        ])}
        <Eyes at={[37, 63]} y={49} mood={mood} color={C.steel} />
      </>
    ),
  },
  magpie: {
    outline: [CROW],
    draw: (mood) => (
      <>
        {planes([
          [C.black, CROW],
          [C.navy, 'M14 100C16 62 18 20 50 14C35 28 33 64 40 100Z'],
          [C.steel, 'M76 33C92 37 100 49 101 66L70 49Z'],
          [C.slate, 'M70 49L101 66L76 59L68 58Z'],
          [C.coal, 'M44 100L50 74L58 88L66 72L88 100Z'],
          [C.navy, 'M34 24L58 20L66 25L40 32ZM36 60L48 70L38 82Z'],
        ])}
        <Path d={eyePath(mood, 57, 41, 1)} fill={glow(mood, C.amber)} />
      </>
    ),
  },
  static: {
    outline: [COAT, TV, ANTENNAS],
    draw: (mood) => (
      <>
        {planes([
          [C.coal, COAT],
          [C.black, COAT_SHADE],
          [C.bone, 'M40 74H60L50 100Z'],
          [C.crimson, 'M46 76H54L56 93L50 100L44 93Z'],
          [C.steel, ANTENNAS],
          [C.slate, TV],
          [C.coal, 'M72 17.5L84 17L88 72L74 73Z'],
          [C.black, 'M22 27L69 25V66L20 69Z'],
          [C.ink, 'M22 34L69 32V35L22 37ZM21 61L69 58V61L21 64Z'],
          [C.steel, 'M76 27L81 27L82 33L76 33ZM77 38L82 38L83 44L77 44Z'],
        ])}
        <Eyes at={[35, 57]} y={47} mood={mood} color={C.cyan} />
      </>
    ),
  },
  filter: {
    outline: [MASK_HOOD],
    draw: (mood) => (
      <>
        {planes([
          [C.moss, MASK_HOOD],
          [C.olive, 'M50 4C23 6 13 29 12 56L3 100H25L26 54C27 32 36 14 50 4Z'],
          [C.ink, 'M50 18C71 18 78 37 76 55L65 80L50 88L35 80L24 55C22 37 29 18 50 18Z'],
          [C.coal, 'M50 18C29 18 22 37 24 55L35 80L50 88L42 60L44 34Z'],
          [glow(mood, C.amber), 'M27 38L47 44L44 58L31 55Z'],
          [glow(mood, C.rust), 'M73 38L53 44L56 58L69 55Z'],
          [C.bone, 'M30 41L36 43L33 53L31 52Z'],
        ])}
        <Circle cx={50} cy={76} r={14} fill={C.moss} />
        <Circle cx={50} cy={76} r={9} fill={C.black} />
        <Path d="M43 72H57V74.5H43ZM43 78H57V80.5H43Z" fill={C.moss} />
      </>
    ),
  },
  bones: {
    outline: [SKULL],
    draw: (mood) => (
      <>
        {planes([
          [C.bone, SKULL],
          [C.sand, 'M50 6C78 6 88 27 85 46L78 61L69 65L67 87L50 94L54 62L62 38Z'],
          [C.black, 'M23 42L46 47L43 60L31 62L24 54ZM77 42L54 47L57 60L69 62L76 54Z'],
          [C.black, 'M50 58L56 69L50 67L44 69Z'],
          [C.ink, 'M35 74H65V76.5H35ZM40 72H42.5V84H40ZM48.7 72H51.3V86H48.7ZM57.5 72H60V84H57.5Z'],
          [C.umber, 'M61 7L56 20L64 28L59 38L60 28L52 20L57 6Z'],
        ])}
        <Eyes at={[36, 64]} y={51} mood={mood} color={C.steel} />
      </>
    ),
  },
  visor: {
    outline: [HELMET],
    draw: (mood) => (
      <>
        {planes([
          [C.steel, HELMET],
          [C.slate, 'M50 4C78 5 89 26 88 50L81 81L64 97H50L56 66V34Z'],
          [C.magenta, 'M43 4.5H51V34H43Z'],
          [C.black, 'M12 36L88 36L82 64L50 71L18 64Z'],
          [glow(mood, C.cyan), 'M19 46L50 50L81 46L80 53L50 57L20 53Z'],
          [C.coal, 'M40 78H60L57 88H43Z'],
          [C.black, 'M43 80H57V82H43ZM44 84H56V86H44Z'],
        ])}
      </>
    ),
  },
  patch: {
    outline: [COAT, FACE, HAIR],
    draw: (mood) => (
      <>
        {planes([
          [C.rust, 'M4 100L10 84L32 72L50 90L68 72L90 84L96 100Z'],
          [C.wine, 'M50 90L68 72L90 84L96 100H50Z'],
          [C.brown, FACE],
          [C.umber, FACE_SHADE],
          [C.cyan, HAIR],
          [C.teal, 'M56 4.5C86 5 84 36 78 50L71 30L52 26.5Z'],
          [C.black, 'M25 40L75 34V37L46 42L44 57H30L28 43L25 43Z'],
          [C.ink, 'M44 68L59 66L58 69L45 71Z'],
        ])}
        <Path d={eyePath(mood, 62, 49, -1)} fill={glow(mood, C.gold)} />
      </>
    ),
  },
  drone: {
    outline: [ROTORS, HULL],
    draw: (mood) => (
      <>
        {planes([
          [C.steel, ROTORS],
          [C.coal, HULL],
          [C.slate, 'M50 24L10 41L23 79L34 58Z'],
          [C.black, 'M50 95L77 79L90 41L66 58Z'],
          [C.gold, 'M20 74L23 79L30 83L27 70ZM80 74L77 79L70 83L73 70Z'],
        ])}
        <Circle cx={50} cy={58} r={19} fill={C.ink} />
        <Circle cx={50} cy={58} r={12} fill={glow(mood, C.gold)} />
        <Circle cx={50} cy={58} r={5} fill={C.black} />
        <Circle cx={45} cy={53} r={2.5} fill={C.bone} />
      </>
    ),
  },
  unit9: {
    outline: [ANDROID],
    draw: (mood) => (
      <>
        {planes([
          [C.steel, ANDROID],
          [C.ink, 'M50 4C76 4 85 25 83 48L74 76L50 97L56 74L47 58L55 42L46 24Z'],
          [C.slate, 'M58 12L70 20L72 32L68 32L66 23L56 17ZM60 64L74 60L72 65L62 69ZM58 74L70 71L67 76L57 80Z'],
          [C.ink, 'M32 70L51 72L51 74L33 73Z'],
          [C.slate, 'M17 48L26 76L34 83L28 56Z'],
        ])}
        <Path d={eyePath(mood, 33, 47, 1)} fill={mood === 'calm' ? C.black : glow(mood, C.black)} />
        <Circle cx={66} cy={47} r={9} fill={glow(mood, C.violet)} />
        <Circle cx={66} cy={47} r={5} fill={C.black} />
        <Circle cx={66} cy={47} r={2} fill={C.bone} />
      </>
    ),
  },
  oni: {
    outline: [HORNS, ONI],
    draw: (mood) => (
      <>
        {planes([
          [C.bone, HORNS],
          [C.sand, 'M73 33C90 29 97 15 94 0C84 12 71 14 58 20Z'],
          [C.crimson, ONI],
          [C.wine, 'M50 14C76 14 85 33 83 52L71 82L50 98L56 66L50 40Z'],
          [C.black, 'M20 36L47 47L50 41L53 47L80 36L78 58L54 57L50 62L46 57L22 58Z'],
          [C.black, 'M31 70L50 66L69 70L62 87L50 92L38 87Z'],
          [C.bone, 'M34 82L36 63L44 74L41 85ZM66 82L64 63L56 74L59 85Z'],
        ])}
        <Eyes at={[35, 65]} y={49} mood={mood} color={C.gold} />
      </>
    ),
  },
  glitch: {
    outline: [CLOAK],
    draw: (mood) => (
      <>
        {planes([
          [C.indigo, CLOAK],
          [C.violet, CLOAK_LIGHT],
          [C.black, VOID],
          [C.cyan, 'M8 34H44V38H8ZM52 66H94V70H52Z'],
          [C.magenta, 'M56 30H88V34H56ZM6 72H40V76H6ZM60 84H90V87H60Z'],
        ])}
        <Eyes at={[41, 59]} y={51} mood={mood} color={C.cyan} />
      </>
    ),
  },
};
