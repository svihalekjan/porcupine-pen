import { View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

import { makeStyles, useTheme } from '@/constants/theme';

import { ICON_PATHS, NAME_BOX, NAME_PATHS } from './logoArt';

const ICON_SIZE = 44;
const NAME_WIDTH = 178;

/** The game's logo: the app icon (a hedgehog in its fenced grid pen) beside the name. */
export function Logo() {
  const { logo } = useTheme();
  const styles = useStyles();
  return (
    <View style={styles.row} accessible accessibilityRole="header" accessibilityLabel="Hedge & Hog">
      <Svg width={ICON_SIZE} height={ICON_SIZE} viewBox="0 0 512 512">
        <Rect width={512} height={512} rx={116} fill={logo.tile} />
        <Rect x={80} y={80} width={352} height={352} rx={44} fill="none" stroke={logo.grid} strokeWidth={8} />
        <Path d="M196 80V432M316 80V432M80 196H432M80 316H432" stroke={logo.grid} strokeWidth={8} />
        <Path d={ICON_PATHS.quills} fill={logo.quills} />
        <Path d={ICON_PATHS.face} fill={logo.cream} />
        <Circle cx={414} cy={320} r={21} fill={logo.quills} />
        <Circle cx={322} cy={290} r={17} fill={logo.quills} />
        <Path d={ICON_PATHS.fenceRim} fill={logo.tile} />
        <Path d={ICON_PATHS.fence} fill={logo.cream} />
        <Rect x={64} y={395} width={384} height={20} fill={logo.cream} />
      </Svg>
      <Svg
        width={NAME_WIDTH}
        height={(NAME_WIDTH * NAME_BOX.height) / NAME_BOX.width}
        viewBox={`${NAME_BOX.x} ${NAME_BOX.y} ${NAME_BOX.width} ${NAME_BOX.height}`}>
        <Path d={NAME_PATHS.words} fill={logo.name} />
        <Path d={NAME_PATHS.and} fill={logo.and} />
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
