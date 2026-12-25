/**
 * Optional pen textures, so pens can be told apart without colour. Each pattern
 * is plain SVG path data for one cell and lines up with the neighbouring cells,
 * so it runs through a whole pen. (Paths rather than SVG `<Pattern>` fills, and
 * no diagonal crosses: those would look like the player's × marks.)
 */
interface CellPattern {
  /** Path data to draw as lines. */
  readonly stroke?: string;
  /** Path data to fill. */
  readonly fill?: string;
}

/** Draws a pattern in the cell with top-left corner (x, y) and side s. */
type PatternFn = (x: number, y: number, s: number) => CellPattern;

/** Two rows/columns per cell: sparse, and clear of the centre where × marks sit. */
const HALVES = [1 / 4, 3 / 4];

const line = (x1: number, y1: number, x2: number, y2: number) => `M${x1} ${y1}L${x2} ${y2}`;

const circle = (cx: number, cy: number, r: number) =>
  `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;

const horizontals = (x: number, y: number, s: number) =>
  HALVES.map((t) => line(x, y + t * s, x + s, y + t * s)).join('');

const verticals = (x: number, y: number, s: number) =>
  HALVES.map((t) => line(x + t * s, y, x + t * s, y + s)).join('');

/** 45° lines, clipped to the cell. `flip` mirrors them left to right. */
const diagonals = (x: number, y: number, s: number, flip: boolean) =>
  [0.25, 0.75, 1.25, 1.75]
    .map((d) => {
      // The line u + v = d in cell units.
      const u1 = Math.max(0, d - 1);
      const u2 = Math.min(1, d);
      const px = (u: number) => x + (flip ? 1 - u : u) * s;
      return line(px(u1), y + (d - u1) * s, px(u2), y + (d - u2) * s);
    })
    .join('');

const PATTERNS: readonly PatternFn[] = [
  // Dots
  (x, y, s) => ({
    fill: HALVES.flatMap((v) => HALVES.map((u) => circle(x + u * s, y + v * s, s * 0.05))).join(''),
  }),
  // Rising stripes
  (x, y, s) => ({ stroke: diagonals(x, y, s, false) }),
  // Horizontal stripes
  (x, y, s) => ({ stroke: horizontals(x, y, s) }),
  // Rings
  (x, y, s) => ({
    stroke: HALVES.flatMap((v) => HALVES.map((u) => circle(x + u * s, y + v * s, s * 0.09))).join(''),
  }),
  // Vertical stripes
  (x, y, s) => ({ stroke: verticals(x, y, s) }),
  // Zigzag
  (x, y, s) => ({
    stroke: HALVES.map((t) => {
      const top = y + (t - 0.07) * s;
      const bottom = y + (t + 0.07) * s;
      return `M${x} ${bottom}L${x + s / 4} ${top}L${x + s / 2} ${bottom}L${x + (3 * s) / 4} ${top}L${x + s} ${bottom}`;
    }).join(''),
  }),
  // Falling stripes
  (x, y, s) => ({ stroke: diagonals(x, y, s, true) }),
  // Triangles
  (x, y, s) => ({
    fill: HALVES.flatMap((v) =>
      HALVES.map((u) => {
        const cx = x + u * s;
        const cy = y + v * s;
        const r = s * 0.07;
        return `M${cx} ${cy - r}L${cx + r} ${cy + r}L${cx - r} ${cy + r}Z`;
      }),
    ).join(''),
  }),
  // Square mesh
  (x, y, s) => ({ stroke: horizontals(x, y, s) + verticals(x, y, s) }),
  // Bricks
  (x, y, s) => ({
    stroke:
      line(x, y + s / 4, x + s, y + s / 4) +
      line(x, y + (3 * s) / 4, x + s, y + (3 * s) / 4) +
      line(x + s / 2, y + s / 4, x + s / 2, y + (3 * s) / 4) +
      line(x, y, x, y + s / 4) +
      line(x, y + (3 * s) / 4, x, y + s),
  }),
  // Rain: short upright dashes, every other one lower
  (x, y, s) => ({
    stroke: HALVES.map((t) => line(x + t * s, y + (t - 0.17) * s, x + t * s, y + (t + 0.17) * s)).join(''),
  }),
  // Hills: wide arcs, every other row shifted by half a cell
  (x, y, s) => {
    const upper = y + 0.33 * s;
    const lower = y + 0.83 * s;
    const top = 0.2 * s;
    return {
      stroke:
        `M${x} ${upper}Q${x + s / 2} ${upper - 2 * top} ${x + s} ${upper}` +
        // Two halves of the shifted arc, which meet at the top on the cell's edge.
        `M${x} ${lower - top}Q${x + s / 4} ${lower - top} ${x + s / 2} ${lower}` +
        `Q${x + (3 * s) / 4} ${lower - top} ${x + s} ${lower - top}`,
    };
  },
];

export const PATTERN_COUNT = PATTERNS.length;

/** Path data for every pen on the board, merged into one lines path and one filled path. */
export function boardPattern(regionOf: readonly number[], size: number, cellSize: number) {
  let stroke = '';
  let fill = '';
  regionOf.forEach((pen, cell) => {
    const x = (cell % size) * cellSize;
    const y = Math.floor(cell / size) * cellSize;
    const pattern = PATTERNS[pen % PATTERNS.length](x, y, cellSize);
    stroke += pattern.stroke ?? '';
    fill += pattern.fill ?? '';
  });
  return { stroke, fill };
}
