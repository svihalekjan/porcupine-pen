import type { SceneArt } from '@/constants/theme';

/** Path data of a background drawing, for a screen of this size. `glow` is drawn in the second colour. */
export interface SceneShapes {
  /** Filled shapes. */
  readonly fill?: string;
  readonly line?: string;
  readonly glow?: string;
}

/** Always the same "random" number from 0 to 1 for the same `n`, so a background never changes. */
function noise(n: number): number {
  const x = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return x - Math.floor(x);
}

const range = (count: number) => Array.from({ length: Math.max(0, Math.ceil(count)) }, (_, i) => i);
const round = (n: number) => Math.round(n * 10) / 10;
const dot = (x: number, y: number, r: number) =>
  `M${round(x - r)} ${round(y)}a${round(r)} ${round(r)} 0 1 0 ${round(2 * r)} 0a${round(r)} ${round(r)} 0 1 0 ${round(-2 * r)} 0Z`;

/** Printed dots that grow towards the bottom right corner. */
function halftone(width: number, height: number): SceneShapes {
  const step = Math.max(16, width / 28);
  const fill = range(height / step + 1).flatMap((row) =>
    range(width / step + 1).flatMap((col) => {
      const x = (col + (row % 2) / 2) * step;
      const y = row * step;
      const r = step * 0.62 * ((x / width) * 0.35 + (y / height) * 0.85 - 0.38);
      return r > 0.6 ? [dot(x, y, r)] : [];
    }),
  );
  return { fill: fill.join('') };
}

/** Towers with lit windows, over a grid that runs to the horizon. */
function city(width: number, height: number): SceneShapes {
  const horizon = height * 0.66;
  const tower = width / 11;
  const towers = range(12).map((i) => ({ x: i * tower - tower * 0.3, top: horizon - height * (0.06 + 0.24 * noise(i + 3)) }));
  const skyline = towers.map(({ x, top }) => `M${round(x)} ${round(horizon)}V${round(top)}H${round(x + tower * 0.86)}V${round(horizon)}`);
  const windows = towers.flatMap(({ x, top }, i) =>
    range((horizon - top) / 14 - 1).flatMap((row) =>
      range(3).flatMap((col) =>
        noise(i * 97 + row * 13 + col) > 0.62
          ? [`M${round(x + tower * (0.14 + col * 0.24))} ${round(top + 10 + row * 14)}h${round(tower * 0.13)}v4h${round(-tower * 0.13)}Z`]
          : [],
      ),
    ),
  );
  const floor = height - horizon;
  const across = range(9).map((i) => `M0 ${round(horizon + floor * (i / 8) ** 2)}H${width}`);
  const away = range(17).map((i) => `M${round(width / 2 + (i - 8) * width * 0.05)} ${round(horizon)}L${round(width / 2 + (i - 8) * width * 0.32)} ${height}`);
  return { line: [...across, ...away].join(''), fill: windows.join(''), glow: skyline.join('') };
}

function rain(width: number, height: number): SceneShapes {
  const line = range((width * height) / 3600).map((i) => {
    const length = 14 + 46 * noise(i * 3 + 1);
    return `M${round(noise(i * 3 + 2) * (width + 60) - 30)} ${round(noise(i * 3 + 3) * height)}l${round(-length * 0.22)} ${round(length)}`;
  });
  return { line: line.join('') };
}

/** Warning tape across two corners. */
function hazard(width: number, height: number): SceneShapes {
  const band = 46;
  const tape = (y: number) =>
    range(width / band + 2).map((i) => {
      const x = (i - 1) * band * 1.4;
      return `M${round(x)} ${y + band}L${round(x + band)} ${y}h${band * 0.7}L${round(x + band * 0.7)} ${y + band}Z`;
    });
  const mesh = range((width + height) / 38).map((i) => `M${i * 38} 0L0 ${i * 38}`);
  return { fill: [...tape(round(height * 0.1)), ...tape(round(height - band * 1.6))].join(''), line: mesh.join('') };
}

/** A big sun cut into stripes, half behind the sea. */
function sun(width: number, height: number): SceneShapes {
  const r = Math.min(width * 0.42, 260);
  const [cx, cy] = [width / 2, height * 0.68];
  const stripes = range(9).map((i) => {
    const top = -r + (2 * r * i) / 9;
    const bottom = top + ((2 * r) / 9) * (1 - i * 0.085);
    const half = (y: number) => Math.sqrt(Math.max(0, r * r - y * y));
    return `M${round(cx - half(top))} ${round(cy + top)}A${round(r)} ${round(r)} 0 0 0 ${round(cx - half(bottom))} ${round(cy + bottom)}H${round(cx + half(bottom))}A${round(r)} ${round(r)} 0 0 0 ${round(cx + half(top))} ${round(cy + top)}Z`;
  });
  return { fill: stripes.join('') };
}

function waves(width: number, height: number): SceneShapes {
  const step = width / 4;
  const line = range(height / 26 + 1).map((row) => {
    const y = row * 26;
    const swell = 5 + 9 * (y / height);
    return `M${round(-step * noise(row))} ${y}q${round(step / 2)} ${round(-swell * 2)} ${round(step)} 0${`t${round(step)} 0`.repeat(5)}`;
  });
  return { line: line.join('') };
}

function dust(width: number, height: number): SceneShapes {
  return { fill: range((width * height) / 4200).map((i) => dot(noise(i * 5) * width, noise(i * 5 + 1) * height, 0.6 + 1.7 * noise(i * 5 + 2) ** 3)).join('') };
}

const DRAW: Readonly<Record<SceneArt, (width: number, height: number) => SceneShapes>> = {
  halftone,
  city,
  rain,
  hazard,
  sun,
  waves,
  dust,
  none: () => ({}),
};

export function sceneShapes(art: SceneArt, width: number, height: number): SceneShapes {
  return DRAW[art](width, height);
}
