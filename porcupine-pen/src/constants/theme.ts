import { createContext, use } from 'react';
import { StyleSheet, type ImageStyle, type TextStyle, type ViewStyle } from 'react-native';

import type { DailyMode } from '@/core/packs';
import type { ThemeId } from '@/services/storage';

/** Colours of the characters: inked stickers, the same in every theme. */
export const CAST = {
  ink: '#141210',
  coal: '#3B3733',
  white: '#FFFFFF',
  paper: '#F3EAD8',
  pink: '#FF4F79',
  blue: '#2E6BFF',
  orange: '#FF7A2F',
  green: '#35C28A',
  olive: '#7B8F3F',
  // The cyberpunk crew.
  void: '#0C0616',
  teal: '#2FF3E0',
  rose: '#FF2D6F',
  sun: '#FFE14A',
  lilac: '#C9B8FF',
  plum: '#3A2A66',
  violet: '#5A3CFF',
  skin: '#B87957',
  /** Behind the character in the logo and app icon. */
  tile: '#FFD21F',
} as const;

/** Win celebrations; the same in every theme, as they fall over light and dark alike. */
const PARTY = {
  leaves: ['#C8502A', '#E08A2E', '#D9B02F', '#8A9A3B', '#A8442F'],
  confetti: ['#D8433F', '#F5BC35', '#3F78A8', '#7A5AB8', '#4F9A5B', '#E77FA8'],
  ball: ['#7F8AA3', '#C9D3E6', '#9AA7C2', '#F0F4FB', '#E7A8D8', '#9ED8F0', '#B3BED4'],
  lights: ['#FF5FA8', '#4FB8FF', '#FFD23F', '#8A6BFF', '#4FDC9A', '#FF8A3D'],
  firefly: '#FFC21A',
  glow: 'rgba(255, 190, 40, 0.35)',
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
  readonly party: typeof PARTY;
}

/** The normal look: black ink on yellow. The id is from the first theme, Meadow, and is in saved settings. */
const STREET: Theme = {
  id: 'meadow',
  name: 'Street',
  dark: false,
  background: '#FFD21F',
  surface: '#FFFFFF',
  well: '#F6E6A6',
  text: '#141210',
  textMuted: '#54471A',
  accent: '#141210',
  onAccent: '#FFD21F',
  penBorder: '#141210',
  penBorderWidth: 4,
  cellLine: 'rgba(20, 18, 16, 0.24)',
  cellLineBold: 'rgba(20, 18, 16, 0.42)',
  mark: '#3B3733',
  markShade: 'rgba(20, 18, 16, 0.12)',
  conflict: 'rgba(255, 255, 255, 0.85)',
  conflictRing: '#D4122F',
  success: '#17592C',
  hint: '#1F4FE0',
  hintDim: 'rgba(255, 246, 214, 0.84)',
  hintText: '#1F4FE0',
  backdrop: 'rgba(20, 18, 16, 0.55)',
  regions: [
    '#FF9DB4', // gum
    '#8FD0FF', // sky
    '#FFF3C9', // paper
    '#B5E3A1', // weeds
    '#D8C4FF', // lilac
    '#FFB27A', // brick
    '#7FD9C8', // mint
    '#D9B98C', // cardboard
    '#F49AE0', // magenta
    '#C9C4B8', // concrete
    '#D7EA6B', // lime
    '#9FB0F2', // denim
  ],
  penGlow: '#FFFFFF',
  glowRest: 0.45,
  patternInk: 'rgba(20, 18, 16, 0.2)',
  daily: { classic: ['#E8325F', '#B3123E'], twins: ['#2E5FE8', '#173CA8'] },
  onDaily: '#FFFFFF',
  party: PARTY,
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
  party: PARTY,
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
  penGlow: '#FFE3B8',
  glowRest: 0.22,
  patternInk: 'rgba(255, 255, 255, 0.16)',
  daily: { classic: ['#A85A28', '#6E3514'], twins: ['#3F7657', '#254A36'] },
  onDaily: '#FFFFFF',
  party: PARTY,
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
  party: PARTY,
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
  party: PARTY,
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
  party: PARTY,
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
  party: PARTY,
};

/** A city at night; a reward for the whole cyberpunk crew. */
const NEON: Theme = {
  id: 'neon',
  name: 'Neon',
  dark: true,
  background: '#12081F',
  surface: '#1E1033',
  well: '#33204F',
  text: '#F2ECFF',
  textMuted: '#B3A3D1',
  accent: '#2FF3E0',
  onAccent: '#0C0616',
  penBorder: '#0C0616',
  penBorderWidth: 4,
  cellLine: 'rgba(0, 0, 0, 0.35)',
  cellLineBold: 'rgba(0, 0, 0, 0.5)',
  mark: '#F2ECFF',
  markShade: 'rgba(0, 0, 0, 0.22)',
  conflict: 'rgba(255, 45, 111, 0.5)',
  conflictRing: '#FF5C8F',
  success: '#5CF0A0',
  hint: '#FFE14A',
  hintDim: 'rgba(18, 8, 31, 0.7)',
  hintText: '#FFE14A',
  backdrop: 'rgba(0, 0, 0, 0.65)',
  regions: [
    '#7A2F8F', // violet
    '#1F6F9C', // rain
    '#A83A55', // sign red
    '#2F7D6A', // jade
    '#8F6A22', // sodium
    '#4A4AA8', // indigo
    '#B0522C', // rust
    '#4F8A34', // toxic
    '#A8408F', // magenta
    '#5F6478', // steel
    '#2E93A8', // cyan
    '#7C5648', // brick
  ],
  penGlow: '#F2ECFF',
  glowRest: 0.2,
  patternInk: 'rgba(255, 255, 255, 0.16)',
  daily: { classic: ['#C2246A', '#6E1450'], twins: ['#4B3AD0', '#261A7A'] },
  onDaily: '#FFFFFF',
  party: PARTY,
};

export const THEMES: Readonly<Record<ThemeId, Theme>> = {
  meadow: STREET,
  ocean: OCEAN,
  night: NIGHT,
  contrast: CONTRAST,
  blossom: BLOSSOM,
  autumn: AUTUMN,
  winter: WINTER,
  neon: NEON,
};

/**
 * The active theme. Its value only changes when the player picks another
 * theme, so reading it doesn't make memoized components re-render during play.
 */
export const ThemeContext = createContext<Theme>(STREET);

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
