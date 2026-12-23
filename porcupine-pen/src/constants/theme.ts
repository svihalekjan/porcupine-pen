import { createContext, use } from 'react';
import { StyleSheet, type ImageStyle, type TextStyle, type ViewStyle } from 'react-native';

import type { ThemeId } from '@/services/storage';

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
  /** Hairlines between cells of the same pen. */
  readonly cellLine: string;
  readonly mark: string;
  /** Darkening laid over a cell the player marked with ×, so it looks shadowed. */
  readonly markShade: string;
  /** Lighter version for cells ruled out by Auto-X. */
  readonly autoShade: string;
  /** Inner shadow of a marked cell (CSS box-shadow syntax). */
  readonly markInset: string;
  readonly conflict: string;
  readonly conflictRing: string;
  readonly success: string;
  readonly hint: string;
  /** Soft wash over the cells a hint asks you to look at. */
  readonly hintDim: string;
  readonly hintText: string;
  readonly backdrop: string;
  /**
   * One fill per pen (up to 10). Neighbouring pens are also separated by thick
   * borders, so the puzzle stays readable without relying on colour alone.
   */
  readonly regions: readonly string[];
  readonly porcupine: { readonly body: string; readonly face: string; readonly eye: string };
}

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
  cellLine: 'rgba(74, 59, 53, 0.18)',
  mark: '#7D6E66',
  markShade: 'rgba(59, 47, 42, 0.24)',
  autoShade: 'rgba(59, 47, 42, 0.11)',
  markInset: 'inset 0px 2px 5px rgba(40, 28, 22, 0.35)',
  conflict: 'rgba(229, 72, 77, 0.38)',
  conflictRing: '#D9434A',
  success: '#4F8A4B',
  hint: '#E0A100',
  hintDim: 'rgba(251, 246, 238, 0.72)',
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
  ],
  porcupine: { body: '#6E4A33', face: '#EBC9A4', eye: '#2E2420' },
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
  cellLine: 'rgba(31, 51, 64, 0.16)',
  mark: '#4E6676',
  markShade: 'rgba(20, 40, 55, 0.24)',
  autoShade: 'rgba(20, 40, 55, 0.11)',
  markInset: 'inset 0px 2px 5px rgba(15, 30, 42, 0.35)',
  conflict: 'rgba(229, 72, 77, 0.35)',
  conflictRing: '#D9434A',
  success: '#2E8A62',
  hint: '#E0A100',
  hintDim: 'rgba(238, 244, 247, 0.72)',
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
  ],
  porcupine: { body: '#5B4636', face: '#EBC9A4', eye: '#1F1712' },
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
  cellLine: 'rgba(0, 0, 0, 0.35)',
  mark: '#ECE6DE',
  markShade: 'rgba(0, 0, 0, 0.42)',
  autoShade: 'rgba(0, 0, 0, 0.2)',
  markInset: 'inset 0px 2px 6px rgba(0, 0, 0, 0.6)',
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
  ],
  // Light porcupine so it stands out on dark cells and the dark background.
  porcupine: { body: '#E3CBAE', face: '#A87A55', eye: '#120D0A' },
};

export const THEMES: Readonly<Record<ThemeId, Theme>> = { meadow: MEADOW, ocean: OCEAN, night: NIGHT };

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
