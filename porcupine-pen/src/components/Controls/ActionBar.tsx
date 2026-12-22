import { Pressable, Text, View } from 'react-native';

import { Spacing, makeStyles } from '@/constants/theme';

interface ActionBarProps {
  readonly canUndo: boolean;
  readonly canRedo: boolean;
  readonly canClear: boolean;
  readonly canHint: boolean;
  readonly autoX: boolean;
  readonly onUndo: () => void;
  readonly onRedo: () => void;
  readonly onClear: () => void;
  readonly onHint: () => void;
  readonly onToggleAutoX: () => void;
}

export function ActionBar(props: ActionBarProps) {
  const styles = useStyles();
  return (
    <View style={styles.bar}>
      <ActionButton glyph="↶" label="Undo" disabled={!props.canUndo} onPress={props.onUndo} />
      <ActionButton glyph="↷" label="Redo" disabled={!props.canRedo} onPress={props.onRedo} />
      <ActionButton glyph="⌫" label="Clear" disabled={!props.canClear} onPress={props.onClear} />
      <ActionButton glyph="💡" label="Hint" disabled={!props.canHint} onPress={props.onHint} />
      <ActionButton
        glyph="×"
        label={props.autoX ? 'Auto-X on' : 'Auto-X'}
        active={props.autoX}
        onPress={props.onToggleAutoX}
        accessibilityRole="switch"
      />
    </View>
  );
}

interface ActionButtonProps {
  readonly glyph: string;
  readonly label: string;
  readonly onPress: () => void;
  readonly disabled?: boolean;
  readonly active?: boolean;
  readonly accessibilityRole?: 'button' | 'switch';
}

function ActionButton({
  glyph,
  label,
  onPress,
  disabled = false,
  active,
  accessibilityRole = 'button',
}: ActionButtonProps) {
  const styles = useStyles();
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole={accessibilityRole}
      accessibilityLabel={label}
      accessibilityState={accessibilityRole === 'switch' ? { checked: !!active, disabled } : { disabled }}
      hitSlop={4}
      style={({ pressed }) => [
        styles.button,
        active && styles.buttonActive,
        pressed && styles.buttonPressed,
        disabled && styles.buttonDisabled,
      ]}>
      <Text style={[styles.glyph, active && styles.textActive]}>{glyph}</Text>
      <Text style={[styles.label, active && styles.textActive]} numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );
}

const useStyles = makeStyles((theme) => ({
  bar: {
    flexDirection: 'row',
    alignSelf: 'stretch',
    gap: Spacing.xs,
  },
  button: {
    flex: 1,
    minHeight: 56,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: theme.well,
    paddingHorizontal: 2,
  },
  buttonActive: {
    backgroundColor: theme.accent,
  },
  buttonPressed: {
    opacity: 0.7,
  },
  buttonDisabled: {
    opacity: 0.35,
  },
  glyph: {
    fontSize: 20,
    lineHeight: 24,
    color: theme.text,
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
    color: theme.textMuted,
  },
  textActive: {
    color: theme.onAccent,
  },
}));
