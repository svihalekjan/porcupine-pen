/** Cozy pastel palette for Porcupine Pen. */
export const Palette = {
  background: '#FBF6EE',
  surface: '#FFFFFF',
  text: '#3B2F2A',
  textMuted: '#7D6E66',
  accent: '#B5683A',
  /** Thick borders between pens and around the board. */
  penBorder: '#4A3B35',
  /** Hairlines between cells of the same pen. */
  cellLine: 'rgba(74, 59, 53, 0.18)',
  mark: '#8A7A70',
  conflict: 'rgba(229, 72, 77, 0.38)',
  conflictRing: '#D9434A',
  success: '#4F8A4B',
  hint: '#E0A100',
  /** Soft background behind controls. */
  well: '#EFE6DA',
} as const;

/**
 * One fill colour per pen (region id). Neighbouring pens are also separated by
 * thick borders, so the puzzle stays readable without relying on colour alone.
 */
export const RegionColors = [
  '#F4B6B6', // rose
  '#F9D7A6', // apricot
  '#F3E89A', // butter
  '#BFE3B4', // mint
  '#A9DCD6', // teal
  '#B7D3F2', // sky
  '#D3C4F0', // lavender
  '#F2C6E0', // pink (for future 8×8+)
] as const;

export function regionColor(regionId: number): string {
  return RegionColors[regionId % RegionColors.length];
}

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
} as const;
