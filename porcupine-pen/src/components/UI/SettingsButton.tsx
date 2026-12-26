import { Pressable } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import { makeStyles, useTheme } from '@/constants/theme';

import { Shade } from './Shade';

/** Eight teeth around the middle of a 24×24 box. */
const TEETH = Array.from({ length: 8 }, (_, i) => {
  const angle = (i * Math.PI) / 4;
  const at = (r: number) => `${(12 + r * Math.cos(angle)).toFixed(2)} ${(12 + r * Math.sin(angle)).toFixed(2)}`;
  return `M${at(7)}L${at(10.4)}`;
}).join('');

interface SettingsButtonProps {
  readonly onPress: () => void;
  readonly disabled?: boolean;
}

/** The gear that opens the settings. */
export function SettingsButton({ onPress, disabled = false }: SettingsButtonProps) {
  const theme = useTheme();
  const styles = useStyles();
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel="Settings"
      accessibilityState={{ disabled }}
      hitSlop={8}
      style={({ pressed }) => [styles.button, pressed && styles.pressed, disabled && styles.disabled]}>
      <Shade radius={24} />
      <Svg width={30} height={30} viewBox="0 0 24 24">
        <Path d={TEETH} stroke={theme.text} strokeWidth={3.8} />
        <Circle cx={12} cy={12} r={5.6} stroke={theme.text} strokeWidth={4} fill="none" />
      </Svg>
    </Pressable>
  );
}

const useStyles = makeStyles((theme) => ({
  button: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 24,
    backgroundColor: theme.well,
  },
  pressed: {
    opacity: 0.6,
  },
  disabled: {
    opacity: 0.4,
  },
}));
