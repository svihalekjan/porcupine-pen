import { StyleSheet } from 'react-native';
import Svg, { Ellipse, G, Path } from 'react-native-svg';

import type { Tunnel } from '@/core/burrows';
import type { CellIndex } from '@/core/types';
import { regionColor, useTheme } from '@/constants/theme';

interface TunnelLayerProps {
  readonly tunnels: readonly Tunnel[];
  readonly size: number;
  readonly cellSize: number;
}

/**
 * Burrows: a tunnel in the pen's colour from one part to the other, with a
 * burrow entrance at both ends. Drawn under the cells, so porcupines and × stay on top.
 */
export function TunnelLayer({ tunnels, size, cellSize }: TunnelLayerProps) {
  const theme = useTheme();
  const side = size * cellSize;
  // Entrances sit low in their cell, so they peek out under a porcupine.
  const point = (cell: CellIndex) => ({
    x: ((cell % size) + 0.5) * cellSize,
    y: (Math.floor(cell / size) + 0.72) * cellSize,
  });

  return (
    <Svg width={side} height={side} style={styles.layer}>
      {tunnels.map(({ pen, from, to }) => {
        const a = point(from);
        const b = point(to);
        // Bend sideways, towards the middle of the board, so it doesn't look like a border.
        const length = Math.hypot(b.x - a.x, b.y - a.y);
        const bend = cellSize * 0.45;
        const normal = { x: -(b.y - a.y) / length, y: (b.x - a.x) / length };
        const middle = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
        const inward = normal.x * (side / 2 - middle.x) + normal.y * (side / 2 - middle.y) >= 0 ? 1 : -1;
        const path = `M${a.x} ${a.y}Q${middle.x + normal.x * bend * 2 * inward} ${middle.y + normal.y * bend * 2 * inward} ${b.x} ${b.y}`;
        return (
          <G key={pen}>
            <Path d={path} stroke={theme.penBorder} strokeWidth={cellSize * 0.2} strokeLinecap="round" fill="none" />
            <Path d={path} stroke={regionColor(theme, pen)} strokeWidth={cellSize * 0.11} strokeLinecap="round" fill="none" />
            {[a, b].map(({ x, y }, i) => (
              <Ellipse key={i} cx={x} cy={y} rx={cellSize * 0.29} ry={cellSize * 0.17} fill={theme.penBorder} />
            ))}
          </G>
        );
      })}
    </Svg>
  );
}

const styles = StyleSheet.create({
  layer: {
    ...StyleSheet.absoluteFill,
    pointerEvents: 'none',
  },
});
