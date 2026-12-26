import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { makeStyles, useTheme } from '@/constants/theme';
import { STARTER } from '@/core/characters';

import { CharacterIcon } from './CharacterIcon';
import { NAME_BOX, NAME_PATH } from './logoArt';

const ICON_SIZE = 44;
const NAME_WIDTH = 196;

/** The game's logo: the first loner beside the name. */
export function Logo() {
  const { text } = useTheme();
  const styles = useStyles();
  return (
    <View style={styles.row} accessible accessibilityRole="header" accessibilityLabel="No Plus One">
      <CharacterIcon size={ICON_SIZE} character={STARTER} />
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
