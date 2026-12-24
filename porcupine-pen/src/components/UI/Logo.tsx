import { Text, View } from 'react-native';
import Svg, { Circle, Rect } from 'react-native-svg';

import { makeStyles, useTheme } from '@/constants/theme';

import { PorcupineIcon } from './PorcupineIcon';

/** The game's name, with the hedgehog peeking over a hedge that carries the "&". */
export function Logo() {
  const { hedge } = useTheme();
  const styles = useStyles();
  return (
    <View style={styles.row} accessible accessibilityRole="header" accessibilityLabel="Hedge & Hog">
      <Text style={styles.word}>Hedge</Text>
      <View style={styles.middle}>
        <View style={styles.hog}>
          <PorcupineIcon size={38} />
        </View>
        <Svg width={48} height={26} viewBox="0 0 48 26" style={styles.hedge}>
          <Rect x={2} y={8} width={44} height={18} rx={5} fill={hedge.line} />
          {[6, 13, 20, 27, 34, 41].map((x, i) => (
            <Circle key={x} cx={x + 0.5} cy={i % 2 === 0 ? 9 : 7} r={5.5} fill={hedge.line} />
          ))}
          {hedge.leaf
            ? [[7, 8], [21, 7], [35, 8], [42, 14], [5, 17], [41, 21]].map(([x, y]) => (
                <Circle key={`${x}-${y}`} cx={x} cy={y} r={1.7} fill={hedge.leaf ?? hedge.line} />
              ))
            : null}
        </Svg>
        <Text style={styles.and}>&</Text>
      </View>
      <Text style={styles.word}>Hog</Text>
    </View>
  );
}

const useStyles = makeStyles((theme) => ({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 6,
  },
  word: {
    fontSize: 30,
    lineHeight: 34,
    fontWeight: '900',
    color: theme.text,
  },
  middle: {
    width: 48,
    height: 53,
  },
  hog: {
    position: 'absolute',
    left: 5,
    top: 0,
  },
  hedge: {
    position: 'absolute',
    left: 0,
    bottom: 2,
  },
  and: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 1,
    fontSize: 19,
    lineHeight: 22,
    fontWeight: '900',
    textAlign: 'center',
    color: theme.onHedge,
  },
}));
