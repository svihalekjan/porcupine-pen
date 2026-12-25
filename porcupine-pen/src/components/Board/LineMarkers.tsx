import { View } from 'react-native';

import type { GroupRef } from '@/core/explain';
import { makeStyles } from '@/constants/theme';

const WIDTH = 6;
const GAP = 4;
/** Space between the bars of neighbouring lines, so they can be counted. */
const SPLIT = 3;

interface LineMarkersProps {
  readonly groups: readonly GroupRef[];
  readonly cellSize: number;
}

/**
 * Bars just outside the board, at both ends of the rows and columns to look at. Fading the rest
 * or outlining a line on the board would cut pens in two; this leaves the board as it is.
 */
export function LineMarkers({ groups, cellSize }: LineMarkersProps) {
  const styles = useStyles();
  return groups.flatMap(({ kind, index }) => {
    if (kind === 'pen') return [];
    const start = index * cellSize + SPLIT / 2;
    const length = cellSize - SPLIT;
    const bar = kind === 'row' ? { top: start, height: length, width: WIDTH } : { left: start, width: length, height: WIDTH };
    const [before, after] = kind === 'row' ? (['left', 'right'] as const) : (['top', 'bottom'] as const);
    return [before, after].map((side) => (
      <View
        key={`${kind}${index}${side}`}
        style={[styles.bar, bar, { [side]: -GAP - WIDTH }]}
        accessible={side === before}
        accessibilityLabel={side === before ? `Look at ${kind} ${index + 1}` : undefined}
      />
    ));
  });
}

const useStyles = makeStyles((theme) => ({
  bar: {
    position: 'absolute',
    borderRadius: WIDTH / 2,
    backgroundColor: theme.accent,
    pointerEvents: 'none',
  },
}));
