import { memo } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import type { CellState } from '@/core/types';
import { Palette } from '@/constants/theme';

const THICK = 3;
const THIN = StyleSheet.hairlineWidth;

export interface CellBorders {
  /** Thick line on this side because it borders another pen or the board edge. */
  readonly top: boolean;
  readonly left: boolean;
  /** Only the last column / row draw their right / bottom edge (always thick). */
  readonly right: boolean;
  readonly bottom: boolean;
}

interface CellProps {
  readonly index: number;
  readonly state: CellState;
  readonly conflict: boolean;
  readonly size: number;
  readonly color: string;
  readonly borders: CellBorders;
  readonly accessibilityLabel: string;
  readonly onAccessibilityTap: (index: number) => void;
}

const STATE_LABEL: Record<CellState, string> = {
  empty: 'empty',
  marked: 'marked as no porcupine',
  porcupine: 'porcupine',
};

/**
 * One grid square. Touches are handled by the parent grid (see `usePointerDrag`),
 * so the cell ignores pointer events; screen readers activate it through
 * `onAccessibilityTap`. Memoized so a drag only re-renders cells that changed.
 */
function CellView({
  index,
  state,
  conflict,
  size,
  color,
  borders,
  accessibilityLabel,
  onAccessibilityTap,
}: CellProps) {
  return (
    <View
      style={[
        styles.cell,
        {
          width: size,
          height: size,
          backgroundColor: color,
          borderTopWidth: borders.top ? THICK : THIN,
          borderLeftWidth: borders.left ? THICK : THIN,
          borderRightWidth: borders.right ? THICK : 0,
          borderBottomWidth: borders.bottom ? THICK : 0,
          borderTopColor: borders.top ? Palette.penBorder : Palette.cellLine,
          borderLeftColor: borders.left ? Palette.penBorder : Palette.cellLine,
        },
      ]}
      accessible
      accessibilityRole="button"
      accessibilityLabel={`${accessibilityLabel}, ${STATE_LABEL[state]}${conflict ? ', conflict' : ''}`}
      onAccessibilityTap={() => onAccessibilityTap(index)}>
      {state === 'porcupine' && (
        <View
          style={[
            styles.token,
            { width: size * 0.78, height: size * 0.78, borderRadius: size },
            conflict && styles.tokenConflict,
          ]}>
          <Text style={{ fontSize: size * 0.5 }}>🦔</Text>
        </View>
      )}
      {state === 'marked' && (
        <Text style={[styles.mark, { fontSize: size * 0.42, lineHeight: size * 0.5 }]}>×</Text>
      )}
    </View>
  );
}

export const Cell = memo(CellView, (prev, next) => {
  const a = prev.borders;
  const b = next.borders;
  return (
    prev.state === next.state &&
    prev.conflict === next.conflict &&
    prev.size === next.size &&
    prev.color === next.color &&
    prev.accessibilityLabel === next.accessibilityLabel &&
    prev.onAccessibilityTap === next.onAccessibilityTap &&
    a.top === b.top &&
    a.left === b.left &&
    a.right === b.right &&
    a.bottom === b.bottom
  );
});

const styles = StyleSheet.create({
  cell: {
    alignItems: 'center',
    justifyContent: 'center',
    pointerEvents: 'none',
  },
  token: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  tokenConflict: {
    backgroundColor: Palette.conflict,
    borderWidth: 2,
    borderColor: Palette.conflictRing,
  },
  mark: {
    color: Palette.mark,
    fontWeight: '600',
  },
});
