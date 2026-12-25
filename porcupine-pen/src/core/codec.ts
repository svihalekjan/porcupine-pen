import { MAX_TUNNELS } from './burrows';
import type { Mode } from './packs';

/**
 * Compact text encoding of pen layouts, used for the bundled level pool.
 *
 * A layout is fully described by its pen borders: for every pair of
 * neighbouring cells, are they in different pens? That is one bit per pair,
 * 2·N·(N−1) bits in total (180 bits = 32 characters for a 10×10 board,
 * versus 100 for one digit per cell). Decoding flood-fills the cells between
 * borders and numbers the pens in reading order.
 *
 * Bit order: all horizontal pairs (row by row, left to right), then all
 * vertical pairs (row by row). Bits are packed most-significant first into
 * bytes, and the bytes are written in URL-safe base64 without padding.
 * Every level of one board size therefore has the same length (see `encodedLength`).
 */

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const VALUE = new Map([...ALPHABET].map((char, i) => [char, i]));

/** Characters needed to encode one layout of the given size. */
export function encodedLength(size: number): number {
  const bits = 2 * size * (size - 1);
  return Math.ceil(bits / 6);
}

/** Encodes a layout (pen id per cell, row-major) as border bits. */
export function encodeRegions(regions: readonly number[], size: number): string {
  const bits: number[] = [];
  for (let row = 0; row < size; row++) {
    for (let col = 0; col < size - 1; col++) {
      const i = row * size + col;
      bits.push(regions[i] !== regions[i + 1] ? 1 : 0);
    }
  }
  for (let row = 0; row < size - 1; row++) {
    for (let col = 0; col < size; col++) {
      const i = row * size + col;
      bits.push(regions[i] !== regions[i + size] ? 1 : 0);
    }
  }
  let out = '';
  for (let i = 0; i < bits.length; i += 6) {
    let value = 0;
    for (let b = 0; b < 6; b++) value = (value << 1) | (bits[i + b] ?? 0);
    out += ALPHABET[value];
  }
  return out;
}

/**
 * Decodes border bits back into pen ids (0..), numbered in reading order.
 * Returns null if the text is malformed.
 */
export function decodeRegions(text: string, size: number): number[] | null {
  if (text.length !== encodedLength(size)) return null;
  const bits: number[] = [];
  for (const char of text) {
    const value = VALUE.get(char);
    if (value === undefined) return null;
    for (let b = 5; b >= 0; b--) bits.push((value >> b) & 1);
  }
  const horizontal = (row: number, col: number) => bits[row * (size - 1) + col] === 1;
  const vertical = (row: number, col: number) => bits[size * (size - 1) + row * size + col] === 1;

  const regions = new Array<number>(size * size).fill(-1);
  let next = 0;
  for (let start = 0; start < size * size; start++) {
    if (regions[start] !== -1) continue;
    regions[start] = next;
    const stack = [start];
    while (stack.length > 0) {
      const cell = stack.pop()!;
      const row = Math.floor(cell / size);
      const col = cell % size;
      const visit = (n: number, open: boolean) => {
        if (open && regions[n] === -1) {
          regions[n] = next;
          stack.push(n);
        }
      };
      if (col < size - 1) visit(cell + 1, !horizontal(row, col));
      if (col > 0) visit(cell - 1, !horizontal(row, col - 1));
      if (row < size - 1) visit(cell + size, !vertical(row, col));
      if (row > 0) visit(cell - size, !vertical(row - 1, col));
    }
    next++;
  }
  return regions;
}

/*
 * Burrows layouts: the borders, then two characters per tunnel with the numbers
 * of the two areas it joins (areas are numbered in reading order, as decoded).
 * Always MAX_TUNNELS pairs; unused ones are "AA", an area joined to itself.
 */

function encodeBurrows(regions: readonly number[], size: number): string {
  const borders = encodeRegions(regions, size);
  const areas = decodeRegions(borders, size)!;
  const areasOf = new Map<number, Set<number>>();
  regions.forEach((pen, cell) => areasOf.set(pen, (areasOf.get(pen) ?? new Set()).add(areas[cell])));
  const pairs = [...areasOf.values()]
    .filter((parts) => parts.size === 2)
    .map((parts) => [...parts].map((area) => ALPHABET[area]).join(''))
    .sort();
  if (pairs.length > MAX_TUNNELS || new Set(areas).size !== areasOf.size + pairs.length) {
    throw new Error('pens can have two parts at most, and a level MAX_TUNNELS of those');
  }
  return borders + pairs.join('').padEnd(MAX_TUNNELS * 2, 'A');
}

function decodeBurrows(text: string, size: number): number[] | null {
  const width = encodedLength(size);
  if (text.length !== width + MAX_TUNNELS * 2) return null;
  const areas = decodeRegions(text.slice(0, width), size);
  if (!areas) return null;
  const joined = new Map<number, number>();
  for (let i = width; i < text.length; i += 2) {
    const [first, second] = [VALUE.get(text[i]), VALUE.get(text[i + 1])];
    if (first === undefined || second === undefined) return null;
    if (first !== second) joined.set(second, first);
  }
  const pens = areas.map((area) => joined.get(area) ?? area);
  // Joining left gaps in the numbers.
  const order = new Map([...new Set(pens)].map((pen, i) => [pen, i]));
  return pens.map((pen) => order.get(pen)!);
}

export interface LayoutCodec {
  /** Characters per level of a board size. */
  readonly length: (size: number) => number;
  readonly encode: (regions: readonly number[], size: number) => string;
  /** Null if the text is malformed. */
  readonly decode: (text: string, size: number) => number[] | null;
}

const PLAIN: LayoutCodec = { length: encodedLength, encode: encodeRegions, decode: decodeRegions };
const BURROWS: LayoutCodec = {
  length: (size) => encodedLength(size) + MAX_TUNNELS * 2,
  encode: encodeBurrows,
  decode: decodeBurrows,
};

/** How a mode's bundled levels are stored. */
export function codecOf(mode: Mode): LayoutCodec {
  return mode === 'burrows' ? BURROWS : PLAIN;
}

/**
 * The same layout under one of the 8 rotations/reflections of the square,
 * with pens renumbered in reading order. Used to spot duplicates.
 */
export function canonicalKey(regions: readonly number[], size: number, encode = encodeRegions): string {
  let best: string | null = null;
  for (let t = 0; t < 8; t++) {
    const transformed = new Array<number>(size * size);
    for (let row = 0; row < size; row++) {
      for (let col = 0; col < size; col++) {
        let r = row;
        let c = col;
        if (t & 1) c = size - 1 - c; // mirror
        if (t & 2) r = size - 1 - r; // flip
        if (t & 4) [r, c] = [c, r]; // transpose
        transformed[r * size + c] = regions[row * size + col];
      }
    }
    const key = encode(transformed, size);
    if (best === null || key < best) best = key;
  }
  return best!;
}
