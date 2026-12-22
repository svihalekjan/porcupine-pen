import { memo } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { PorcupineIcon } from '@/components/UI/PorcupineIcon';
import type { CellState } from '@/core/types';
import { Palette } from '@/constants/theme';

interface CellProps {
  readonly index: number;
  readonly state: CellState;
  readonly conflict: boolean;
  /** Ruled out by a placed porcupine (Auto-X); drawn as a softer ×. */
  readonly autoMarked: boolean;
  /** Highlighted by the current hint. */
  readonly hinted: boolean;
  readonly size: number;
  readonly color: string;
  readonly accessibilityLabel: string;
  readonly onAccessibilityTap: (index: number) => void;
}

const STATE_LABEL: Record<CellState, string> = {
  empty: 'empty',
  marked: 'marked as no porcupine',
  porcupine: 'porcupine',
};

/**
 * One grid square. Borders are drawn by the grid's line layer; touches are
 * handled by the grid too (see `usePointerDrag`), so the cell ignores pointer
 * events and screen readers activate it through `onAccessibilityTap`.
 * Memoized so a drag only re-renders cells that changed.
 */
function CellView({
  index,
  state,
  conflict,
  autoMarked,
  hinted,
  size,
  color,
  accessibilityLabel,
  onAccessibilityTap,
}: CellProps) {
  const label = [
    accessibilityLabel,
    STATE_LABEL[state],
    state === 'empty' && autoMarked ? 'ruled out' : null,
    conflict ? 'conflict' : null,
    hinted ? 'hint' : null,
  ]
    .filter(Boolean)
    .join(', ');

  return (
    <View
      style={[styles.cell, { width: size, height: size, backgroundColor: color }]}
      accessible
      accessibilityRole="button"
      accessibilityLabel={label}
      onAccessibilityTap={() => onAccessibilityTap(index)}>
      {state === 'porcupine' && (
        <View
          style={[
            styles.token,
            { width: size * 0.82, height: size * 0.82, borderRadius: size },
            conflict && styles.tokenConflict,
          ]}>
          <PorcupineIcon size={size * 0.7} />
        </View>
      )}
      {state === 'marked' && (
        <Text style={[styles.mark, { fontSize: size * 0.54, lineHeight: size * 0.62 }]}>×</Text>
      )}
      {state === 'empty' && autoMarked && (
        <Text style={[styles.autoMark, { fontSize: size * 0.46, lineHeight: size * 0.54 }]}>×</Text>
      )}
      {hinted && <View style={styles.hintRing} />}
    </View>
  );
}

export const Cell = memo(CellView);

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
    fontWeight: '700',
  },
  autoMark: {
    color: Palette.mark,
    opacity: 0.6,
    fontWeight: '500',
  },
  hintRing: {
    position: 'absolute',
    top: 4,
    left: 4,
    right: 4,
    bottom: 4,
    borderWidth: 3,
    borderColor: Palette.hint,
    borderRadius: 6,
  },
});
