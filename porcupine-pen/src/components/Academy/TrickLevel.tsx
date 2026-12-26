import { View } from 'react-native';

import { makeStyles } from '@/constants/theme';
import { TOP_LEVEL } from '@/core/practice';

interface TrickLevelProps {
  readonly level: number;
  /** Height of the tallest bar. */
  readonly size?: number;
}

/** How well a trick is known: rising bars, one more filled with every level. The text beside it says it in words. */
export function TrickLevel({ level, size = 26 }: TrickLevelProps) {
  const styles = useStyles();
  return (
    <View aria-hidden style={[styles.bars, { width: size * 1.4, height: size }]}>
      {Array.from({ length: TOP_LEVEL + 1 }, (_, i) => (
        <View
          key={i}
          style={[styles.bar, { height: (size * (i + 1)) / (TOP_LEVEL + 1), borderRadius: size / 10 }, i <= level && styles.reached]}
        />
      ))}
    </View>
  );
}

const useStyles = makeStyles((theme) => ({
  bars: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
  },
  bar: {
    width: '19%',
    backgroundColor: theme.well,
  },
  reached: {
    backgroundColor: theme.accent,
  },
}));
