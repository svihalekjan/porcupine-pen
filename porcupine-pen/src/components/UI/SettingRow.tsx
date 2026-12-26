import { Pressable, Switch, Text, View } from 'react-native';

import { makeStyles, Spacing, useTheme } from '@/constants/theme';

interface SettingRowProps {
  readonly label: string;
  readonly description: string;
  readonly value: boolean;
  readonly onValueChange: (value: boolean) => void;
}

/** A setting that is on or off. */
export function SettingRow({ label, description, value, onValueChange }: SettingRowProps) {
  const styles = useStyles();
  const theme = useTheme();
  return (
    // The whole row is the switch: easier to hit, and one stop for screen readers instead of three.
    <Pressable
      style={styles.row}
      onPress={() => onValueChange(!value)}
      accessibilityRole="switch"
      accessibilityState={{ checked: value }}
      accessibilityLabel={label}
      accessibilityHint={description}>
      <View style={styles.rowText}>
        <Text style={styles.rowLabel}>{label}</Text>
        <Text style={styles.rowDescription}>{description}</Text>
      </View>
      {/* Only shows the value; the row takes the touches. */}
      <View aria-hidden style={styles.switch}>
        <Switch
          value={value}
          trackColor={{ true: theme.accent, false: theme.well }}
          thumbColor="#FFFFFF"
        />
      </View>
    </Pressable>
  );
}

const useStyles = makeStyles((theme) => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  switch: {
    pointerEvents: 'none',
  },
  rowText: {
    flex: 1,
    gap: 2,
  },
  rowLabel: {
    fontSize: 17,
    fontWeight: '600',
    color: theme.text,
  },
  rowDescription: {
    fontSize: 14,
    color: theme.textMuted,
  },
}));
