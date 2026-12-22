import { Modal, Pressable, StyleSheet, Switch, Text, View } from 'react-native';

import { Palette, Spacing } from '@/constants/theme';
import type { Settings } from '@/services/storage';

interface SettingsModalProps {
  readonly visible: boolean;
  readonly settings: Settings;
  readonly onChange: (patch: Partial<Settings>) => void;
  readonly onClose: () => void;
}

export function SettingsModal({ visible, settings, onChange, onClose }: SettingsModalProps) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Close settings">
        {/* Inner Pressable swallows taps so they don't close the sheet. */}
        <Pressable style={styles.card} onPress={() => {}} accessibilityViewIsModal>
          <Text style={styles.title} accessibilityRole="header">
            Settings
          </Text>

          <SettingRow
            label="Auto-X"
            description="Softly mark cells a placed porcupine rules out."
            value={settings.autoX}
            onValueChange={(autoX) => onChange({ autoX })}
          />
          <SettingRow
            label="Haptics"
            description="Gentle vibration when placing and solving."
            value={settings.haptics}
            onValueChange={(haptics) => onChange({ haptics })}
          />

          <Text style={styles.sectionTitle}>How to play</Text>
          <Text style={styles.body}>
            Place one porcupine in every row, every column and every coloured pen. Porcupines can’t
            touch each other, not even diagonally.
            {'\n\n'}Tap a cell to cycle × → porcupine → empty. Drag across cells to mark many × at
            once.
          </Text>

          <Pressable
            onPress={onClose}
            accessibilityRole="button"
            style={({ pressed }) => [styles.done, pressed && styles.pressed]}>
            <Text style={styles.doneLabel}>Done</Text>
          </Pressable>
        </Pressable>
      </Pressable>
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
  return (
    <View style={styles.row}>
      <View style={styles.rowText}>
        <Text style={styles.rowLabel}>{label}</Text>
        <Text style={styles.rowDescription}>{description}</Text>
      </View>
      <Switch
        value={value}
        onValueChange={onValueChange}
        accessibilityLabel={label}
        trackColor={{ true: Palette.accent, false: '#D8CCBE' }}
        thumbColor="#FFFFFF"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(59, 47, 42, 0.45)',
    padding: Spacing.lg,
  },
  card: {
    width: '100%',
    maxWidth: 420,
    gap: Spacing.md,
    backgroundColor: Palette.background,
    borderRadius: 24,
    padding: Spacing.lg,
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    color: Palette.text,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  rowText: {
    flex: 1,
    gap: 2,
  },
  rowLabel: {
    fontSize: 17,
    fontWeight: '600',
    color: Palette.text,
  },
  rowDescription: {
    fontSize: 14,
    color: Palette.textMuted,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: Palette.text,
    marginTop: Spacing.sm,
  },
  body: {
    fontSize: 15,
    lineHeight: 22,
    color: Palette.textMuted,
  },
  done: {
    minHeight: 50,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
    backgroundColor: Palette.accent,
  },
  doneLabel: {
    fontSize: 17,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  pressed: {
    opacity: 0.7,
  },
});
