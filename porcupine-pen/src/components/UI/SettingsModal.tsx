import { Modal, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';

import { makeStyles, Spacing, useTheme } from '@/constants/theme';
import type { Settings } from '@/services/storage';

import { Looks } from './Looks';
import { Shade } from './Shade';

interface SettingsModalProps {
  readonly visible: boolean;
  readonly settings: Settings;
  readonly onChange: (patch: Partial<Settings>) => void;
  readonly onClose: () => void;
  /** Rule text for the current mode (shown under "How to play"). */
  readonly rule?: string;
}

export function SettingsModal({ visible, settings, onChange, onClose, rule }: SettingsModalProps) {
  const styles = useStyles();
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        {/* Beside the card, not around it: a touchable parent would fight the list for scroll gestures. */}
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessible={false} />
        <View style={styles.card} accessibilityViewIsModal onAccessibilityEscape={onClose}>
          <Text style={styles.title} accessibilityRole="header">
            Settings
          </Text>
          <ScrollView style={styles.list} contentContainerStyle={styles.cardContent}>
            <Looks settings={settings} onChange={onChange} />

            <SettingRow
              label="Auto-X"
              description="Softly mark cells a placed loner rules out."
              value={settings.autoX}
              onValueChange={(autoX) => onChange({ autoX })}
            />
            <SettingRow
              label="Double-tap to place"
              description="Tap for ×, double-tap for a loner."
              value={settings.doubleTap}
              onValueChange={(doubleTap) => onChange({ doubleTap })}
            />
            <SettingRow
              label="Turf patterns"
              description="Add dots and stripes, so turfs don’t rely on colour."
              value={settings.penPatterns}
              onValueChange={(penPatterns) => onChange({ penPatterns })}
            />
            <SettingRow
              label="Bolder squares"
              description="Thicker lines between the squares. Turf borders stay the same."
              value={settings.boldLines}
              onValueChange={(boldLines) => onChange({ boldLines })}
            />
            <SettingRow
              label="Sounds"
              description="Soft sounds for your moves. Silent mode mutes them."
              value={settings.sounds}
              onValueChange={(sounds) => onChange({ sounds })}
            />
            <SettingRow
              label="Haptics"
              description="Gentle vibration when crossing out, placing and solving."
              value={settings.haptics}
              onValueChange={(haptics) => onChange({ haptics })}
            />

            <Text style={styles.sectionTitle} accessibilityRole="header">How to play</Text>
            <Text style={styles.body}>
              {rule ??
                'Classic: one loner in every row, column and turf. Plus One: two in each. Loners can’t touch, not even diagonally.'}
              {'\n\n'}
              {settings.doubleTap
                ? 'Tap a cell to add or remove ×. Double-tap to place a loner, tap it to pick it up.'
                : 'Tap a cell to cycle × → loner → empty.'}{' '}
              Drag across cells to mark many × at once. Pinch the board to zoom in, and drag with two fingers to move it.
            </Text>
          </ScrollView>
          <View style={styles.footer}>
            <Pressable
              onPress={onClose}
              accessibilityRole="button"
              style={({ pressed }) => [styles.done, pressed && styles.pressed]}>
              <Shade radius={14} lit />
              <Text style={styles.doneLabel}>Done</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

interface SettingRowProps {
  readonly label: string;
  readonly description: string;
  readonly value: boolean;
  readonly onValueChange: (value: boolean) => void;
}

function SettingRow({ label, description, value, onValueChange }: SettingRowProps) {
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
  backdrop: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.backdrop,
    padding: Spacing.lg,
  },
  card: {
    width: '100%',
    maxWidth: 420,
    maxHeight: '90%',
    backgroundColor: theme.background,
    borderRadius: 24,
    overflow: 'hidden',
  },
  list: {
    flexGrow: 0,
    flexShrink: 1,
  },
  cardContent: {
    gap: Spacing.md,
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.md,
  },
  footer: {
    padding: Spacing.md,
    borderTopWidth: 1,
    borderTopColor: theme.well,
  },
  title: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.md,
    fontSize: 24,
    fontWeight: '800',
    color: theme.text,
  },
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
  sectionTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: theme.text,
    marginTop: Spacing.xs,
  },
  body: {
    fontSize: 15,
    lineHeight: 22,
    color: theme.textMuted,
  },
  done: {
    minHeight: 50,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
    backgroundColor: theme.accent,
  },
  doneLabel: {
    fontSize: 17,
    fontWeight: '700',
    color: theme.onAccent,
  },
  pressed: {
    opacity: 0.7,
  },
}));
