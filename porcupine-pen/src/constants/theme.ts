import { createContext, use } from 'react';
import { StyleSheet, type ImageStyle, type TextStyle, type ViewStyle } from 'react-native';

import type { DailyMode } from '@/core/packs';
import type { ThemeId } from '@/services/storage';

/** Colours of the characters: flat planes with light from the left, the same in every theme. */
export const CAST = {
  black: '#0B0A10',
  ink: '#1B1924',
  coal: '#2B2935',
  slate: '#4A4959',
  steel: '#A9AFC0',
  bone: '#E6DFCE',
  sand: '#A89C80',
  crimson: '#C4213A',
  wine: '#7A1026',
  magenta: '#DB1F62',
  plum: '#861446',
  tan: '#D29C78',
  umber: '#5E3A2B',
  brown: '#8F5F47',
  rust: '#B3481E',
  amber: '#F0A02C',
  gold: '#FFC53A',
  olive: '#5B6142',
  moss: '#3A3F2C',
  navy: '#33446E',
  teal: '#0F7F7C',
  cyan: '#22D3CF',
  indigo: '#2A2168',
  violet: '#6A4BE0',
  /** Eyes: a clash, idle and a win. */
  alert: '#FF2B3D',
  off: '#77748A',
  win: '#FFD84A',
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

/** What is drawn on the background: see `UI/Backdrop`. */
export type SceneArt = 'halftone' | 'city' | 'rain' | 'hazard' | 'sun' | 'waves' | 'dust' | 'none';
export interface Scene {
  /** Top and bottom colour of the background. */
  readonly from: string;
  readonly to: string;
  readonly art: SceneArt;
  /** Lines and shapes of the drawing, faint enough to read text on. */
  readonly ink: string;
  /** A second colour, where the drawing has one. */
  readonly glow?: string;
}

export interface Theme {
  readonly id: ThemeId;
  readonly name: string;
  readonly dark: boolean;
  /** Plain background, also under `scene`. */
  readonly background: string;
  readonly scene: Scene;
  /** The one outline around the characters, to stand out on every pen. */
  readonly castEdge: string;
  /** A soft light around the board. */
  readonly neon?: string;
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
  /** The dailies: their cards on Home, and their dots in the calendar. */
  readonly daily: Readonly<Record<DailyMode, { readonly card: string; readonly dot: string }>>;
  /** Text on the daily cards. */
  readonly onDaily: string;
  readonly party: typeof PARTY;
}

/** The normal look: black on a yellow wall, with halftone dots. The id is from the first theme, Meadow, and is in saved settings. */
const STREET: Theme = {
  id: 'meadow',
  name: 'Street',
  dark: false,
  background: '#F4B31C',
  scene: { from: '#FFCB2E', to: '#F0A51C', art: 'halftone', ink: 'rgba(23, 21, 27, 0.07)' },
  castEdge: '#0B0A10',
  surface: '#FFFFFF',
  well: '#FFE3A0',
  text: '#141210',
  textMuted: '#4A3500',
  accent: '#17151B',
  onAccent: '#FFC93A',
  penBorder: '#141210',
  penBorderWidth: 4,
  cellLine: 'rgba(20, 18, 16, 0.24)',
  cellLineBold: 'rgba(20, 18, 16, 0.42)',
  mark: '#1D1B18',
  markShade: 'rgba(20, 18, 16, 0.12)',
  conflict: 'rgba(255, 255, 255, 0.85)',
  conflictRing: '#D4122F',
  success: '#17592C',
  hint: '#1F3FD0',
  hintDim: 'rgba(250, 226, 170, 0.84)',
  hintText: '#1B2FA8',
  backdrop: 'rgba(20, 18, 16, 0.55)',
  regions: [
    '#E8798F', // rust pink
    '#6FB3DE', // sky
    '#EFE3BE', // paper
    '#93C47D', // weeds
    '#B79BE8', // violet
    '#E9925A', // brick
    '#58BDB0', // copper green
    '#BE9A68', // cardboard
    '#D977BE', // magenta
    '#A9A497', // concrete
    '#C2D04E', // acid
    '#7F92DE', // denim
  ],
  penGlow: '#FFFFFF',
  glowRest: 0.45,
  patternInk: 'rgba(20, 18, 16, 0.2)',
  daily: { classic: { card: '#B3123E', dot: '#E8325F' }, twins: { card: '#173CA8', dot: '#2E5FE8' } },
  onDaily: '#FFFFFF',
  party: PARTY,
};

const OCEAN: Theme = {
  id: 'ocean',
  name: 'Ocean',
  dark: false,
  background: '#EEF4F7',
  scene: { from: '#F2F8FA', to: '#BFD9E6', art: 'waves', ink: 'rgba(31, 51, 64, 0.06)' },
  castEdge: '#0B0A10',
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
  daily: { classic: { card: '#1B5470', dot: '#2C86AB' }, twins: { card: '#483C8A', dot: '#7567BE' } },
  onDaily: '#FFFFFF',
  party: PARTY,
};

const NIGHT: Theme = {
  id: 'night',
  name: 'Night',
  dark: true,
  background: '#16151B',
  scene: { from: '#24222E', to: '#0E0D12', art: 'dust', ink: 'rgba(241, 236, 230, 0.12)' },
  castEdge: '#F1ECE6',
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
  daily: { classic: { card: '#6E3514', dot: '#A85A28' }, twins: { card: '#254A36', dot: '#3F7657' } },
  onDaily: '#FFFFFF',
  party: PARTY,
};

/** High contrast: black on white, strong pen colours and thicker pen borders. */
const CONTRAST: Theme = {
  id: 'contrast',
  name: 'Contrast',
  dark: false,
  background: '#E6E6E6',
  scene: { from: '#E6E6E6', to: '#E6E6E6', art: 'none', ink: '#000000' },
  castEdge: '#0B0A10',
  surface: '#FFFFFF',
  well: '#CFCFCF',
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
  daily: { classic: { card: '#003C9E', dot: '#003C9E' }, twins: { card: '#5A0091', dot: '#5A0091' } },
  onDaily: '#FFFFFF',
  party: PARTY,
};

/** Soft pink and lilac; a reward for a 30-day streak. */
const BLOSSOM: Theme = {
  id: 'blossom',
  name: 'Blossom',
  dark: false,
  background: '#FDF3F6',
  scene: { from: '#FFF3F6', to: '#F0C3D5', art: 'halftone', ink: 'rgba(84, 48, 74, 0.06)' },
  castEdge: '#0B0A10',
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
  daily: { classic: { card: '#8A2C55', dot: '#C2487A' }, twins: { card: '#4C3585', dot: '#7A5AB8' } },
  onDaily: '#FFFFFF',
  party: PARTY,
};

/** Fallen leaves: rust, wheat and moss; a reward for 250 puzzles. */
const AUTUMN: Theme = {
  id: 'autumn',
  name: 'Autumn',
  dark: false,
  background: '#FAF0E1',
  scene: { from: '#FBF0DD', to: '#E8BE86', art: 'waves', ink: 'rgba(61, 36, 23, 0.06)' },
  castEdge: '#0B0A10',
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
  daily: { classic: { card: '#7A2A12', dot: '#B8471D' }, twins: { card: '#4C4E1C', dot: '#7C7A2C' } },
  onDaily: '#FFFFFF',
  party: PARTY,
};

/** Ice, frost and candlelight; a reward for 30 dailies. */
const WINTER: Theme = {
  id: 'winter',
  name: 'Winter',
  dark: false,
  background: '#F0F4FA',
  scene: { from: '#F4F8FD', to: '#B9C8E4', art: 'dust', ink: 'rgba(255, 255, 255, 0.6)' },
  castEdge: '#0B0A10',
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
  daily: { classic: { card: '#2C3F80', dot: '#4C6BB8' }, twins: { card: '#1F5359', dot: '#3B8388' } },
  onDaily: '#FFFFFF',
  party: PARTY,
};

/** Cyberpunk: a city at night, with glowing borders. */
const NEON: Theme = {
  id: 'neon',
  name: 'Neon',
  dark: true,
  background: '#0D0620',
  scene: { from: '#1D0B45', to: '#0A0318', art: 'city', ink: '#FF2D9A', glow: '#26E6FF' },
  castEdge: '#F2ECFF',
  neon: '#FF2D9A',
  surface: '#1B0F38',
  well: '#2C1A55',
  text: '#F2ECFF',
  textMuted: '#B9A8E0',
  accent: '#FF2D9A',
  onAccent: '#0D0620',
  penBorder: '#26E6FF',
  penBorderWidth: 3,
  cellLine: 'rgba(150, 200, 255, 0.2)',
  cellLineBold: 'rgba(150, 200, 255, 0.38)',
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
    '#4A1A80', // violet
    '#0F4478', // rain
    '#7A1848', // sign red
    '#0E5E56', // jade
    '#6B4E12', // sodium
    '#2B2F8C', // indigo
    '#7C3216', // rust
    '#2F641C', // toxic
    '#701876', // magenta
    '#43475E', // steel
    '#14708C', // cyan
    '#5A3530', // brick
  ],
  penGlow: '#FF4DB0',
  glowRest: 0.2,
  patternInk: 'rgba(255, 255, 255, 0.16)',
  daily: { classic: { card: '#5A0F5E', dot: '#D11F80' }, twins: { card: '#2A1A86', dot: '#1B7FC4' } },
  onDaily: '#FFFFFF',
  party: PARTY,
};

/** Rain, smoke and one red light. */
const NOIR: Theme = {
  id: 'noir',
  name: 'Noir',
  dark: true,
  background: '#121317',
  scene: { from: '#2B2E38', to: '#08090B', art: 'rain', ink: 'rgba(220, 228, 245, 0.08)' },
  castEdge: '#ECEDEF',
  surface: '#1D1F26',
  well: '#2D303A',
  text: '#ECEDEF',
  textMuted: '#A9ADB9',
  accent: '#E5364C',
  onAccent: '#FFFFFF',
  penBorder: '#060709',
  penBorderWidth: 4,
  cellLine: 'rgba(0, 0, 0, 0.35)',
  cellLineBold: 'rgba(0, 0, 0, 0.5)',
  mark: '#FFFFFF',
  markShade: 'rgba(0, 0, 0, 0.24)',
  conflict: 'rgba(255, 43, 61, 0.45)',
  conflictRing: '#FF5C6A',
  success: '#7FD6A4',
  hint: '#FFC94D',
  hintDim: 'rgba(12, 13, 16, 0.72)',
  hintText: '#FFC94D',
  backdrop: 'rgba(0, 0, 0, 0.65)',
  regions: [
    '#5B6270', // slate
    '#7A6A5E', // smoke
    '#4E6B6A', // verdigris
    '#7C5560', // dried rose
    '#6A6F4E', // moss
    '#5A5480', // ink
    '#8A8D96', // ash
    '#3F5468', // harbour
    '#7E7A45', // brass
    '#6B4A3E', // leather
    '#4D7158', // bottle
    '#8C6B85', // mauve
  ],
  penGlow: '#FFFFFF',
  glowRest: 0.2,
  patternInk: 'rgba(255, 255, 255, 0.16)',
  daily: { classic: { card: '#4A0D18', dot: '#B01E33' }, twins: { card: '#1E222B', dot: '#4A5162' } },
  onDaily: '#FFFFFF',
  party: PARTY,
};

/** Acid green and warning tape; a reward for the whole cyberpunk crew. */
const TOXIC: Theme = {
  id: 'toxic',
  name: 'Toxic',
  dark: true,
  background: '#0E1408',
  scene: { from: '#26350F', to: '#060902', art: 'hazard', ink: 'rgba(182, 255, 46, 0.06)' },
  castEdge: '#EEF7DD',
  surface: '#19220F',
  well: '#2A3818',
  text: '#EEF7DD',
  textMuted: '#AEBF92',
  accent: '#B6FF2E',
  onAccent: '#0E1408',
  penBorder: '#050802',
  penBorderWidth: 4,
  cellLine: 'rgba(0, 0, 0, 0.35)',
  cellLineBold: 'rgba(0, 0, 0, 0.5)',
  mark: '#FFFFFF',
  markShade: 'rgba(0, 0, 0, 0.24)',
  conflict: 'rgba(255, 43, 61, 0.45)',
  conflictRing: '#FF5C6A',
  success: '#8CF06A',
  hint: '#FFD84A',
  hintDim: 'rgba(10, 15, 6, 0.72)',
  hintText: '#FFD84A',
  backdrop: 'rgba(0, 0, 0, 0.65)',
  regions: [
    '#4A7A24', // slime
    '#7A7616', // sulphur
    '#1F6652', // pond
    '#85521A', // rust
    '#55498A', // cobalt
    '#852846', // warning red
    '#2F6A86', // coolant
    '#93983E', // lichen
    '#606C56', // lead
    '#94421F', // oxide
    '#329062', // algae
    '#7D4784', // iodine
  ],
  penGlow: '#FFFFFF',
  glowRest: 0.2,
  patternInk: 'rgba(255, 255, 255, 0.16)',
  daily: { classic: { card: '#2C4406', dot: '#6E9A12' }, twins: { card: '#46300A', dot: '#9A6A10' } },
  onDaily: '#FFFFFF',
  party: PARTY,
};

/** A striped sun over the coast; a reward for 15 dailies. */
const SUNSET: Theme = {
  id: 'sunset',
  name: 'Sunset',
  dark: true,
  background: '#351457',
  scene: { from: '#2A1250', to: '#A82A6E', art: 'sun', ink: 'rgba(255, 179, 71, 0.12)' },
  castEdge: '#FFF1E6',
  surface: '#3A1A62',
  well: '#56297F',
  text: '#FFF1E6',
  textMuted: '#E0C6EE',
  accent: '#FFB347',
  onAccent: '#2A1250',
  penBorder: '#1C0A38',
  penBorderWidth: 4,
  cellLine: 'rgba(0, 0, 0, 0.35)',
  cellLineBold: 'rgba(0, 0, 0, 0.5)',
  mark: '#FFFFFF',
  markShade: 'rgba(0, 0, 0, 0.24)',
  conflict: 'rgba(255, 43, 61, 0.45)',
  conflictRing: '#FF5C6A',
  success: '#8CF0B4',
  hint: '#FFE14A',
  hintDim: 'rgba(42, 18, 80, 0.72)',
  hintText: '#FFE14A',
  backdrop: 'rgba(0, 0, 0, 0.65)',
  regions: [
    '#C2477F', // pink
    '#6A4BC4', // violet
    '#D66E3E', // orange
    '#2F8FB0', // lagoon
    '#A03FA8', // orchid
    '#C08C2C', // gold
    '#3F5FC0', // blue
    '#B83848', // cherry
    '#3A9583', // palm
    '#8F78D6', // lilac
    '#A55A34', // clay
    '#73833A', // cactus
  ],
  penGlow: '#FFFFFF',
  glowRest: 0.2,
  patternInk: 'rgba(255, 255, 255, 0.16)',
  daily: { classic: { card: '#A32660', dot: '#E8683A' }, twins: { card: '#30207E', dot: '#5E48D0' } },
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
  noir: NOIR,
  toxic: TOXIC,
  sunset: SUNSET,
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
