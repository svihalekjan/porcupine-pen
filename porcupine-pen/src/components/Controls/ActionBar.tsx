import { Pressable, Text, View } from 'react-native';

import { Icon, type IconName } from '@/components/UI/Icon';
import { Shade } from '@/components/UI/Shade';
import { Spacing, makeStyles, useTheme } from '@/constants/theme';

interface ActionBarProps {
  /** No button works for a moment (while a win is celebrated). */
  readonly locked: boolean;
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
  const { locked } = props;
  return (
    <View style={styles.bar}>
      <ActionButton icon="undo" label="Undo" disabled={locked || !props.canUndo} onPress={props.onUndo} />
      <ActionButton icon="redo" label="Redo" disabled={locked || !props.canRedo} onPress={props.onRedo} />
      <ActionButton icon="clear" label="Clear" disabled={locked || !props.canClear} onPress={props.onClear} />
      <ActionButton icon="hint" label="Hint" disabled={locked || !props.canHint} onPress={props.onHint} />
      <ActionButton
        icon="cross"
        label={props.autoX ? 'Auto-X on' : 'Auto-X'}
        active={props.autoX}
        disabled={locked}
        onPress={props.onToggleAutoX}
        accessibilityRole="switch"
        // The switch says itself whether it is on.
        accessibilityLabel="Auto-X"
      />
    </View>
  );
}

interface ActionButtonProps {
  readonly icon: IconName;
  readonly label: string;
  readonly onPress: () => void;
  readonly disabled?: boolean;
  readonly active?: boolean;
  readonly accessibilityRole?: 'button' | 'switch';
  readonly accessibilityLabel?: string;
}

function ActionButton({
  icon,
  label,
  onPress,
  disabled = false,
  active,
  accessibilityRole = 'button',
  accessibilityLabel = label,
}: ActionButtonProps) {
  const theme = useTheme();
  const styles = useStyles();
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole={accessibilityRole}
      accessibilityLabel={accessibilityLabel}
      accessibilityState={accessibilityRole === 'switch' ? { checked: !!active, disabled } : { disabled }}
      hitSlop={4}
      style={({ pressed }) => [
        styles.button,
        active && styles.buttonActive,
        pressed && styles.buttonPressed,
        disabled && styles.buttonDisabled,
      ]}>
      <Shade radius={12} />
      <Icon name={icon} color={active ? theme.onAccent : theme.text} />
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
  label: {
    fontSize: 12,
    fontWeight: '600',
    color: theme.textMuted,
  },
  textActive: {
    color: theme.onAccent,
  },
}));
