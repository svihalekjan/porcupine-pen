import { Ellipse, G, Path } from 'react-native-svg';

import type { Tunnel } from '@/core/burrows';
import { regionColor, useTheme } from '@/constants/theme';

import { BoardSvg } from './BoardSvg';

interface TunnelLayerProps {
  readonly tunnels: readonly Tunnel[];
  readonly size: number;
  readonly cellSize: number;
  readonly detail: number;
}

/**
 * Underpass: an underpass in the pen's colour from one part to the other, with a
 * burrow entrance at both ends. Drawn under the cells, so porcupines and × stay on top.
 */
export function TunnelLayer({ tunnels, size, cellSize, detail }: TunnelLayerProps) {
  const theme = useTheme();
  const side = size * cellSize;
  return (
    <BoardSvg side={side} detail={detail}>
      {tunnels.map(({ pen, curve }) => {
        const [a, control, b] = curve.map(({ x, y }) => ({ x: x * cellSize, y: y * cellSize }));
        const path = `M${a.x} ${a.y}Q${control.x} ${control.y} ${b.x} ${b.y}`;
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
    </BoardSvg>
  );
}
