import { Pressable, Text } from 'react-native';

import { makeStyles } from '@/constants/theme';

import { Shade } from './Shade';

interface ArrowButtonProps {
  readonly direction: 'back' | 'forward';
  readonly label: string;
  readonly onPress: () => void;
  readonly disabled?: boolean;
  readonly size?: number;
}

/** A round ‹ or › button: back to the previous screen, or through the months. */
export function ArrowButton({ direction, label, onPress, disabled = false, size = 44 }: ArrowButtonProps) {
  const styles = useStyles();
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      hitSlop={8}
      style={({ pressed }) => [
        styles.button,
        { width: size, height: size },
        pressed && styles.pressed,
        disabled && styles.disabled,
      ]}>
      <Shade radius={24} />
      <Text style={styles.glyph}>{direction === 'back' ? '‹' : '›'}</Text>
    </Pressable>
  );
}

const useStyles = makeStyles((theme) => ({
  button: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 24,
  },
  glyph: {
    fontSize: 38,
    lineHeight: 42,
    marginTop: -4,
    color: theme.textMuted,
  },
  pressed: {
    backgroundColor: theme.well,
  },
  disabled: {
    opacity: 0.25,
  },
}));
