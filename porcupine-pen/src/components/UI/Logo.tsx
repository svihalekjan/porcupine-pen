import { View } from 'react-native';
import Svg, { G, Path, Rect } from 'react-native-svg';

import { CAST, makeStyles, useTheme } from '@/constants/theme';
import { STARTER } from '@/core/characters';

import { CHARACTER_ART } from './CharacterArt';
import { NAME_BOX, NAME_PATH } from './logoArt';

const ICON_SIZE = 44;
const NAME_WIDTH = 196;
const { outline, draw } = CHARACTER_ART[STARTER];

/** The game's logo: the app icon (the first loner, alone on a yellow tile) beside the name. */
export function Logo() {
  const { text } = useTheme();
  const styles = useStyles();
  return (
    <View style={styles.row} accessible accessibilityRole="header" accessibilityLabel="No Plus One">
      <Svg width={ICON_SIZE} height={ICON_SIZE} viewBox="0 0 100 100">
        <Rect x={1.5} y={1.5} width={97} height={97} rx={22} fill={CAST.tile} stroke={CAST.ink} strokeWidth={3} />
        <G transform="translate(15 15) scale(0.7)">
          {outline.map((d) => (
            <Path key={d} d={d} fill={CAST.white} stroke={CAST.white} strokeWidth={13} strokeLinejoin="round" />
          ))}
          {draw('calm')}
        </G>
      </Svg>
      <Svg
        width={NAME_WIDTH}
        height={(NAME_WIDTH * NAME_BOX.height) / NAME_BOX.width}
        viewBox={`${NAME_BOX.x} ${NAME_BOX.y} ${NAME_BOX.width} ${NAME_BOX.height}`}>
        <Path d={NAME_PATH} fill={text} />
      </Svg>
    </View>
  );
}

const useStyles = makeStyles(() => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
}));
