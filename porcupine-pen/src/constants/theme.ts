import { createContext, use } from 'react';
import { StyleSheet, type ImageStyle, type TextStyle, type ViewStyle } from 'react-native';

import type { DailyMode } from '@/core/packs';
import type { CoatId } from '@/core/rewards';
import type { ThemeId } from '@/services/storage';

/** The same in every theme: outlined in the hedgehog's eye colour, they stand out on all of them. */
const WEAR = {
  red: '#D8433F',
  gold: '#F5BC35',
  blue: '#3F78A8',
  purple: '#7A5AB8',
  straw: '#E9CC83',
  white: '#FFFFFF',
  black: '#35333F',
  steel: '#B4C0CC',
  horn: '#F6E7C6',
  glass: '#BFE6F7',
  tweed: '#B98A55',
  tweedDark: '#8A6038',
  pink: '#E77FA8',
};

/** Win celebrations; the same in every theme, as they fall over light and dark alike. */
const PARTY = {
  leaves: ['#C8502A', '#E08A2E', '#D9B02F', '#8A9A3B', '#A8442F'],
  confetti: ['#D8433F', '#F5BC35', '#3F78A8', '#7A5AB8', '#4F9A5B', '#E77FA8'],
  ball: ['#7F8AA3', '#C9D3E6', '#9AA7C2', '#F0F4FB', '#E7A8D8', '#9ED8F0', '#B3BED4'],
  lights: ['#FF5FA8', '#4FB8FF', '#FFD23F', '#8A6BFF', '#4FDC9A', '#FF8A3D'],
  firefly: '#FFC21A',
  glow: 'rgba(255, 190, 40, 0.35)',
};

/** A coat: quills, their outline, and the eye, nose and hat outlines. */
export interface Coat {
  readonly body: string;
  readonly edge: string;
  readonly ink: string;
  /**
   * Rings of colour around the face instead of one colour: where each starts,
   * from 0 (the middle of the face) to 1 (beyond the tips of the quills).
   */
  readonly rings?: readonly (readonly [at: number, color: string])[];
  /** Whether the rings blend into each other. */
  readonly blend?: true;
  /** Drawn on the quills. */
  readonly decor?: 'stars' | 'spines';
  /** Light around the quills. */
  readonly halo?: string;
}
type Coats = Readonly<Record<Exclude<CoatId, 'green'>, Coat>>;

/** The coats with more than one colour look the same in every theme, except for their outline. */
const RAINBOW = {
  body: '#4F9A5B',
  ink: '#2A2440',
  rings: [[0, '#7A5AB8'], [0.5, '#3F78C8'], [0.58, '#45A85A'], [0.66, '#F5C935'], [0.74, '#F08A2E'], [0.82, '#DB4141']],
} as const;
const ZEBRA = {
  body: '#F7F4EE',
  ink: '#24222B',
  rings: [[0, '#2B2932'], [0.5, '#F7F4EE'], [0.585, '#2B2932'], [0.67, '#F7F4EE'], [0.755, '#2B2932'], [0.84, '#F7F4EE']],
} as const;
const FLAME = {
  body: '#E2602A',
  ink: '#40140C',
  blend: true,
  rings: [[0.42, '#7E1F1A'], [0.58, '#D63A22'], [0.72, '#F5852A'], [0.88, '#FFD84A']],
} as const;
const GALAXY = {
  body: '#4A3590',
  ink: '#1E1740',
  blend: true,
  decor: 'stars',
  rings: [[0.42, '#C04FA8'], [0.6, '#6A3FB0'], [0.8, '#2F2C7A'], [0.95, '#1C1D52']],
} as const;

const CANDY = {
  body: '#A9DCCB',
  ink: '#4A2A45',
  blend: true,
  rings: [[0.42, '#F27FB2'], [0.62, '#F9BFD6'], [0.76, '#BDEBDC'], [0.92, '#5FCDB0']],
} as const;
const CACTUS = {
  body: '#5E9B4E',
  ink: '#203A1E',
  decor: 'spines',
  rings: [[0, '#4C8842'], [0.5, '#72B05C'], [0.6, '#4C8842'], [0.7, '#72B05C'], [0.8, '#4C8842'], [0.9, '#72B05C']],
} as const;

const COATS: Coats = {
  brown: { body: '#75492D', edge: '#75492D', ink: '#3A2519' },
  snow: { body: '#FFFFFF', edge: '#566B7A', ink: '#33434F' },
  midnight: { body: '#2C3C70', edge: '#2C3C70', ink: '#1D2850' },
  gold: { body: '#E3A523', edge: '#80560A', ink: '#4F3505' },
  clay: { body: '#A8432B', edge: '#A8432B', ink: '#4A1A10' },
  zebra: { ...ZEBRA, edge: '#2B2932' },
  rainbow: { ...RAINBOW, edge: '#4B3A6E' },
  flame: { ...FLAME, edge: '#A8341C' },
  galaxy: { ...GALAXY, edge: '#2A2560' },
  candy: { ...CANDY, edge: '#B4517F' },
  glow: { body: '#D3F07A', edge: '#6F9423', ink: '#31420F', halo: '#C4F04A' },
  cactus: { ...CACTUS, edge: '#2F5B2C' },
};

/** Lighter, to stand out on dark cells. */
const NIGHT_COATS: Coats = {
  brown: { body: '#C2916A', edge: '#C2916A', ink: '#2B1A10' },
  snow: { body: '#FFFFFF', edge: '#9DB2C2', ink: '#1F2B34' },
  midnight: { body: '#8DA4DC', edge: '#8DA4DC', ink: '#141C38' },
  gold: { body: '#F0BC3C', edge: '#F0BC3C', ink: '#33230A' },
  clay: { body: '#E2795C', edge: '#E2795C', ink: '#33120B' },
  zebra: { ...ZEBRA, edge: '#D9D5CC' },
  rainbow: { ...RAINBOW, edge: '#EDE6F7' },
  flame: { ...FLAME, edge: '#FFB45A' },
  galaxy: { ...GALAXY, edge: '#A99BEA' },
  candy: { ...CANDY, edge: '#FBD3E4' },
  glow: { body: '#DCFF72', edge: '#F4FFC9', ink: '#24330A', halo: '#B9FF3A' },
  cactus: { ...CACTUS, edge: '#A6D691' },
};

const CONTRAST_COATS: Coats = {
  brown: { body: '#75492D', edge: '#000000', ink: '#000000' },
  snow: { body: '#FFFFFF', edge: '#000000', ink: '#000000' },
  midnight: { body: '#1B2F8A', edge: '#000000', ink: '#000000' },
  gold: { body: '#F5BC35', edge: '#000000', ink: '#000000' },
  clay: { body: '#B3321A', edge: '#000000', ink: '#000000' },
  zebra: { ...ZEBRA, edge: '#000000', ink: '#000000' },
  rainbow: { ...RAINBOW, edge: '#000000', ink: '#000000' },
  flame: { ...FLAME, edge: '#000000', ink: '#000000' },
  galaxy: { ...GALAXY, edge: '#000000', ink: '#000000' },
  candy: { ...CANDY, edge: '#000000', ink: '#000000' },
  glow: { body: '#CCFF33', edge: '#000000', ink: '#000000' },
  cactus: { ...CACTUS, edge: '#000000', ink: '#000000' },
};

export interface Theme {
  readonly id: ThemeId;
  readonly name: string;
  readonly dark: boolean;
  readonly background: string;
  readonly surface: string;
  /** Soft background behind controls and borders of cards. */
  readonly well: string;
  readonly text: string;
  readonly textMuted: string;
  readonly accent: string;
  /** Text and icons on top of `accent`. */
  readonly onAccent: string;
  /** Thick borders between pens and around the board. */
  readonly penBorder: string;
  readonly penBorderWidth: number;
  /** The logo on Home: the icon's colours, then the name and its "&". */
  readonly logo: Readonly<Record<'tile' | 'grid' | 'quills' | 'cream' | 'name' | 'and', string>>;
  /** Hairlines between cells of the same pen. */
  readonly cellLine: string;
  /** The same lines with the "Bolder squares" setting. */
  readonly cellLineBold: string;
  readonly mark: string;
  /** Light darkening of every crossed-out cell: the player's × and Auto-X alike. */
  readonly markShade: string;
  readonly conflict: string;
  readonly conflictRing: string;
  readonly success: string;
  readonly hint: string;
  /** Washes out the pens around the ones a hint asks you to look at. */
  readonly hintDim: string;
  readonly hintText: string;
  readonly backdrop: string;
  /**
   * One fill per pen (up to 12). Neighbouring pens are also separated by thick
   * borders, so the puzzle stays readable without relying on colour alone.
   */
  readonly regions: readonly string[];
  /** Light laid over a pen that has all its porcupines. */
  readonly penGlow: string;
  /** Opacity of that light once the first flash has settled. */
  readonly glowRest: number;
  /** Lines and dots of the optional pen patterns. */
  readonly patternInk: string;
  /** Top and bottom colour of the daily cards on the home screen. */
  readonly daily: Readonly<Record<DailyMode, readonly [string, string]>>;
  /** Text on the daily cards. */
  readonly onDaily: string;
  readonly porcupine: {
    readonly body: string;
    readonly face: string;
    readonly eye: string;
    readonly eyeWhite: string;
    /** Two of the things it can wear; the others use `wear`. */
    readonly scarf: string;
    readonly crown: string;
  };
  /** Colours of hats and other things the hedgehog wears. */
  readonly wear: typeof WEAR;
  readonly party: typeof PARTY;
  /** Quill colours it can earn; the normal ones are in `porcupine`. */
  readonly coats: Coats;
}

/** The app icon's colours, the same in every theme. */
const LOGO_ICON = { tile: '#86A57C', grid: '#A3BC99', quills: '#3E5641', cream: '#FBF3DF' } as const;

const MEADOW: Theme = {
  id: 'meadow',
  name: 'Meadow',
  dark: false,
  background: '#FBF6EE',
  surface: '#FFFFFF',
  well: '#EFE6DA',
  text: '#3B2F2A',
  textMuted: '#7D6E66',
  accent: '#B5683A',
  onAccent: '#FFFFFF',
  penBorder: '#4A3B35',
  penBorderWidth: 3,
  logo: { ...LOGO_ICON, name: '#3E5641', and: '#86A57C' },
  cellLine: 'rgba(74, 59, 53, 0.18)',
  cellLineBold: 'rgba(74, 59, 53, 0.3)',
  mark: '#7D6E66',
  markShade: 'rgba(59, 47, 42, 0.11)',
  conflict: 'rgba(229, 72, 77, 0.38)',
  conflictRing: '#D9434A',
  success: '#4F8A4B',
  hint: '#E0A100',
  hintDim: 'rgba(251, 246, 238, 0.82)',
  hintText: '#8A6400',
  backdrop: 'rgba(59, 47, 42, 0.45)',
  regions: [
    '#F4B6B6', // rose
    '#F9D7A6', // apricot
    '#F3E89A', // butter
    '#BFE3B4', // mint
    '#A9DCD6', // teal
    '#B7D3F2', // sky
    '#D3C4F0', // lavender
    '#F2C6E0', // pink
    '#E6C3A8', // clay
    '#DDEB9F', // lime
    '#C4C2B4', // stone
    '#7BCFAA', // jade
  ],
  penGlow: '#FFFFFF',
  glowRest: 0.45,
  patternInk: 'rgba(74, 59, 53, 0.2)',
  daily: { classic: ['#CB6F35', '#94471F'], twins: ['#5C8F55', '#38663F'] },
  onDaily: '#FFFFFF',
  porcupine: { body: '#3E5641', face: '#FBF3DF', eye: '#3E5641', eyeWhite: '#FFFFFF', scarf: '#D8433F', crown: '#F5BC35' },
  wear: WEAR,
  party: PARTY,
  coats: COATS,
};

const OCEAN: Theme = {
  id: 'ocean',
  name: 'Ocean',
  dark: false,
  background: '#EEF4F7',
  surface: '#FFFFFF',
  well: '#DCE7EE',
  text: '#1F3340',
  textMuted: '#5B7383',
  accent: '#2F7A9A',
  onAccent: '#FFFFFF',
  penBorder: '#1F3340',
  penBorderWidth: 3,
  logo: { ...LOGO_ICON, name: '#3E5641', and: '#86A57C' },
  cellLine: 'rgba(31, 51, 64, 0.16)',
  cellLineBold: 'rgba(31, 51, 64, 0.28)',
  mark: '#4E6676',
  markShade: 'rgba(20, 40, 55, 0.11)',
  conflict: 'rgba(229, 72, 77, 0.35)',
  conflictRing: '#D9434A',
  success: '#2E8A62',
  hint: '#E0A100',
  hintDim: 'rgba(238, 244, 247, 0.82)',
  hintText: '#7A5800',
  backdrop: 'rgba(31, 51, 64, 0.45)',
  regions: [
    '#A8D8EA', // lagoon
    '#B9E3C6', // seafoam
    '#FFE0A3', // sand
    '#F7C1C1', // coral
    '#CDB8EB', // lilac
    '#9FD3C7', // aqua
    '#F5D0E8', // shell
    '#C5D3F0', // mist
    '#E9E2C0', // driftwood
    '#C3D9A0', // kelp
    '#E8B088', // clay pot
    '#BDB5AE', // pebble
  ],
  penGlow: '#FFFFFF',
  glowRest: 0.45,
  patternInk: 'rgba(31, 51, 64, 0.19)',
  daily: { classic: ['#2C86AB', '#1B5470'], twins: ['#7567BE', '#483C8A'] },
  onDaily: '#FFFFFF',
  porcupine: { body: '#3E5641', face: '#FBF3DF', eye: '#3E5641', eyeWhite: '#FFFFFF', scarf: '#D8433F', crown: '#F5BC35' },
  wear: WEAR,
  party: PARTY,
  coats: COATS,
};

const NIGHT: Theme = {
  id: 'night',
  name: 'Night',
  dark: true,
  background: '#16151B',
  surface: '#22212A',
  well: '#2E2C38',
  text: '#F1ECE6',
  textMuted: '#A9A2B3',
  accent: '#E0915C',
  onAccent: '#1A1410',
  penBorder: '#050407',
  penBorderWidth: 3,
  logo: { ...LOGO_ICON, name: '#FBF3DF', and: '#86A57C' },
  cellLine: 'rgba(0, 0, 0, 0.35)',
  cellLineBold: 'rgba(0, 0, 0, 0.48)',
  mark: '#ECE6DE',
  markShade: 'rgba(0, 0, 0, 0.2)',
  conflict: 'rgba(255, 107, 107, 0.4)',
  conflictRing: '#FF6B6B',
  success: '#7BC67E',
  hint: '#F5C542',
  hintDim: 'rgba(22, 21, 27, 0.68)',
  hintText: '#F5C542',
  backdrop: 'rgba(0, 0, 0, 0.6)',
  regions: [
    '#7E4E57', // wine
    '#8A6A45', // ochre
    '#7C7A3E', // olive
    '#4E7652', // pine
    '#3F7471', // teal
    '#455F86', // denim
    '#66548A', // violet
    '#86537A', // plum
    '#6B5E52', // taupe
    '#5E7A2E', // moss
    '#984A31', // rust
    '#74757F', // slate
  ],
  // Light porcupine so it stands out on dark cells and the dark background.
  penGlow: '#FFE3B8',
  glowRest: 0.22,
  patternInk: 'rgba(255, 255, 255, 0.16)',
  daily: { classic: ['#A85A28', '#6E3514'], twins: ['#3F7657', '#254A36'] },
  onDaily: '#FFFFFF',
  porcupine: { body: '#A3BC99', face: '#FBF3DF', eye: '#1E2B20', eyeWhite: '#FFFFFF', scarf: '#D8433F', crown: '#F5BC35' },
  wear: WEAR,
  party: PARTY,
  coats: NIGHT_COATS,
};

/** High contrast: black on white, strong pen colours and thicker pen borders. */
const CONTRAST: Theme = {
  id: 'contrast',
  name: 'Contrast',
  dark: false,
  background: '#FFFFFF',
  surface: '#FFFFFF',
  well: '#D9D9D9',
  text: '#000000',
  textMuted: '#333333',
  accent: '#003C9E',
  onAccent: '#FFFFFF',
  penBorder: '#000000',
  penBorderWidth: 5,
  logo: { ...LOGO_ICON, name: '#000000', and: '#000000' },
  cellLine: 'rgba(0, 0, 0, 0.55)',
  cellLineBold: 'rgba(0, 0, 0, 0.7)',
  mark: '#000000',
  markShade: 'rgba(0, 0, 0, 0.08)',
  conflict: '#FFFFFF',
  conflictRing: '#C00000',
  success: '#005C1F',
  hint: '#003C9E',
  hintDim: 'rgba(255, 255, 255, 0.8)',
  hintText: '#003C9E',
  backdrop: 'rgba(0, 0, 0, 0.7)',
  regions: [
    '#FF8A80', // red
    '#FFB300', // orange
    '#FFF04D', // yellow
    '#6FDC5A', // green
    '#3FE0D0', // turquoise
    '#6DB8FF', // blue
    '#B794FF', // violet
    '#FF8AD8', // pink
    '#D2A06A', // brown
    '#E3E3E3', // grey
    '#A8A838', // olive
    '#8FA08F', // sage
  ],
  penGlow: '#FFFFFF',
  glowRest: 0.45,
  patternInk: 'rgba(0, 0, 0, 0.3)',
  daily: { classic: ['#003C9E', '#003C9E'], twins: ['#5A0091', '#5A0091'] },
  onDaily: '#FFFFFF',
  porcupine: { body: '#000000', face: '#FFFFFF', eye: '#000000', eyeWhite: '#FFFFFF', scarf: '#D8433F', crown: '#F5BC35' },
  wear: WEAR,
  party: PARTY,
  coats: CONTRAST_COATS,
};

/** Soft pink and lilac; a reward for a 30-day streak. */
const BLOSSOM: Theme = {
  id: 'blossom',
  name: 'Blossom',
  dark: false,
  background: '#FDF3F6',
  surface: '#FFFFFF',
  well: '#F5DFE7',
  text: '#43253A',
  textMuted: '#836273',
  accent: '#B03A6B',
  onAccent: '#FFFFFF',
  penBorder: '#54304A',
  penBorderWidth: 3,
  logo: { ...LOGO_ICON, name: '#3E5641', and: '#86A57C' },
  cellLine: 'rgba(84, 48, 74, 0.18)',
  cellLineBold: 'rgba(84, 48, 74, 0.3)',
  mark: '#7D5A70',
  markShade: 'rgba(67, 37, 58, 0.11)',
  conflict: 'rgba(214, 40, 57, 0.38)',
  conflictRing: '#C9283C',
  success: '#3A7A4C',
  hint: '#7A3FC0',
  hintDim: 'rgba(253, 243, 246, 0.82)',
  hintText: '#6A35A8',
  backdrop: 'rgba(67, 37, 58, 0.5)',
  regions: [
    '#F7A8BE', // rose
    '#FCE3A6', // cream
    '#CDB5F0', // lilac
    '#B5E3C4', // mint
    '#AFD3F2', // sky
    '#FBC4A0', // peach
    '#C9B0BF', // mauve
    '#A0DEDB', // aqua
    '#EBA6E4', // orchid
    '#D3DB9A', // sage
    '#B6B6AC', // pebble
    '#62C3DC', // brook
  ],
  penGlow: '#FFFFFF',
  glowRest: 0.4,
  patternInk: 'rgba(67, 37, 58, 0.16)',
  daily: { classic: ['#C2487A', '#8A2C55'], twins: ['#7A5AB8', '#4C3585'] },
  onDaily: '#FFFFFF',
  porcupine: { body: '#3E5641', face: '#FBF3DF', eye: '#3E5641', eyeWhite: '#FFFFFF', scarf: '#2F8F8A', crown: '#F5BC35' },
  wear: WEAR,
  party: PARTY,
  coats: COATS,
};

/** Fallen leaves: rust, wheat and moss; a reward for 250 puzzles. */
const AUTUMN: Theme = {
  id: 'autumn',
  name: 'Autumn',
  dark: false,
  background: '#FAF0E1',
  surface: '#FFFFFF',
  well: '#EEDFC8',
  text: '#3D2417',
  textMuted: '#7A5D49',
  accent: '#A63F1B',
  onAccent: '#FFFFFF',
  penBorder: '#4E2E1D',
  penBorderWidth: 3,
  logo: { ...LOGO_ICON, name: '#3E5641', and: '#86A57C' },
  cellLine: 'rgba(61, 36, 23, 0.18)',
  cellLineBold: 'rgba(61, 36, 23, 0.3)',
  mark: '#74543F',
  markShade: 'rgba(61, 36, 23, 0.11)',
  conflict: 'rgba(214, 40, 57, 0.38)',
  conflictRing: '#C9283C',
  success: '#4B7A36',
  hint: '#6B3FA8',
  hintDim: 'rgba(250, 240, 225, 0.82)',
  hintText: '#5F3699',
  backdrop: 'rgba(61, 36, 23, 0.5)',
  regions: [
    '#F2A585', // maple
    '#FBE08E', // wheat
    '#BFD08A', // moss
    '#DDB7D2', // heather
    '#F9BE68', // pumpkin
    '#A9CBD8', // october sky
    '#CBA88A', // chestnut
    '#EFE0C4', // oat
    '#EB9AA2', // berry
    '#A9C7A9', // fir
    '#A3A3E3', // dusk
    '#5DB9B2', // lake
  ],
  penGlow: '#FFFFFF',
  glowRest: 0.45,
  patternInk: 'rgba(61, 36, 23, 0.18)',
  daily: { classic: ['#B8471D', '#7A2A12'], twins: ['#7C7A2C', '#4C4E1C'] },
  onDaily: '#FFFFFF',
  porcupine: { body: '#3E5641', face: '#FBF3DF', eye: '#3E5641', eyeWhite: '#FFFFFF', scarf: '#2F7F86', crown: '#F5BC35' },
  wear: WEAR,
  party: PARTY,
  coats: COATS,
};

/** Ice, frost and candlelight; a reward for 30 dailies. */
const WINTER: Theme = {
  id: 'winter',
  name: 'Winter',
  dark: false,
  background: '#F0F4FA',
  surface: '#FFFFFF',
  well: '#DDE4F0',
  text: '#232C45',
  textMuted: '#5D6884',
  accent: '#4259A6',
  onAccent: '#FFFFFF',
  penBorder: '#2A3454',
  penBorderWidth: 3,
  logo: { ...LOGO_ICON, name: '#3E5641', and: '#86A57C' },
  cellLine: 'rgba(35, 44, 69, 0.18)',
  cellLineBold: 'rgba(35, 44, 69, 0.3)',
  mark: '#55607C',
  markShade: 'rgba(35, 44, 69, 0.11)',
  conflict: 'rgba(214, 40, 57, 0.38)',
  conflictRing: '#C9283C',
  success: '#2B7D62',
  hint: '#D98A00',
  hintDim: 'rgba(240, 244, 250, 0.82)',
  hintText: '#805000',
  backdrop: 'rgba(35, 44, 69, 0.5)',
  regions: [
    '#BDE3F7', // ice
    '#D9D2F5', // frost
    '#9DBBEA', // dusk
    '#A5DDD0', // glacier
    '#F5C3D2', // rosy cheeks
    '#C3CCD3', // snow cloud
    '#A3CBA6', // spruce
    '#FAE8B4', // candle
    '#C3A4DF', // northern lights
    '#E9B9A4', // robin
    '#B3AA90', // bark
    '#5BB3CB', // fjord
  ],
  penGlow: '#FFFFFF',
  glowRest: 0.45,
  patternInk: 'rgba(35, 44, 69, 0.18)',
  daily: { classic: ['#4C6BB8', '#2C3F80'], twins: ['#3B8388', '#1F5359'] },
  onDaily: '#FFFFFF',
  porcupine: { body: '#3E5641', face: '#FBF3DF', eye: '#3E5641', eyeWhite: '#FFFFFF', scarf: '#D8433F', crown: '#F5BC35' },
  wear: WEAR,
  party: PARTY,
  coats: COATS,
};

export const THEMES: Readonly<Record<ThemeId, Theme>> = {
  meadow: MEADOW,
  ocean: OCEAN,
  night: NIGHT,
  contrast: CONTRAST,
  blossom: BLOSSOM,
  autumn: AUTUMN,
  winter: WINTER,
};

/**
 * The active theme. Its value only changes when the player picks another
 * theme, so reading it doesn't make memoized components re-render during play.
 */
export const ThemeContext = createContext<Theme>(MEADOW);

export function useTheme(): Theme {
  return use(ThemeContext);
}

export function regionColor(theme: Theme, regionId: number): string {
  return theme.regions[regionId % theme.regions.length];
}

/**
 * Creates a hook returning theme-aware styles. Styles are built once per theme
 * and cached, so components don't rebuild them on every render.
 */
type NamedStyles<T> = { [P in keyof T]: ViewStyle | TextStyle | ImageStyle };

export function makeStyles<T extends NamedStyles<T>>(factory: (theme: Theme) => T): () => T {
  const cache = new Map<ThemeId, T>();
  return function useStyles(): T {
    const theme = useTheme();
    let styles = cache.get(theme.id);
    if (!styles) {
      styles = StyleSheet.create(factory(theme));
      cache.set(theme.id, styles);
    }
    return styles;
  };
}

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
} as const;
