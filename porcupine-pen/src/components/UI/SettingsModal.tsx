import { Modal, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';

import { makeStyles, Spacing, THEMES, useTheme } from '@/constants/theme';
import { THEME_IDS, type Settings } from '@/services/storage';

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
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Close settings" />
        <View style={styles.card} accessibilityViewIsModal>
          <Text style={styles.title} accessibilityRole="header">
            Settings
          </Text>
          <ScrollView style={styles.list} contentContainerStyle={styles.cardContent}>
            <Text style={styles.sectionTitle}>Theme</Text>
            <View style={styles.themes} accessibilityRole="radiogroup">
              {THEME_IDS.map((id) => (
                <ThemeOption
                  key={id}
                  id={id}
                  selected={settings.theme === id}
                  onSelect={() => onChange({ theme: id })}
                />
              ))}
            </View>

            <SettingRow
              label="Auto-X"
              description="Softly mark cells a placed porcupine rules out."
              value={settings.autoX}
              onValueChange={(autoX) => onChange({ autoX })}
            />
            <SettingRow
              label="Double-tap to place"
              description="Tap for ×, double-tap for a porcupine."
              value={settings.doubleTap}
              onValueChange={(doubleTap) => onChange({ doubleTap })}
            />
            <SettingRow
              label="Pen patterns"
              description="Add dots and stripes, so pens don’t rely on colour."
              value={settings.penPatterns}
              onValueChange={(penPatterns) => onChange({ penPatterns })}
            />
            <SettingRow
              label="Haptics"
              description="Gentle vibration when crossing out, placing and solving."
              value={settings.haptics}
              onValueChange={(haptics) => onChange({ haptics })}
            />

            <Text style={styles.sectionTitle}>How to play</Text>
            <Text style={styles.body}>
              {rule ??
                'Classic: one porcupine in every row, column and pen. Twins: a porcupine and its porcupette, two in each. Porcupines can’t touch, not even diagonally.'}
              {'\n\n'}
              {settings.doubleTap
                ? 'Tap a cell to add or remove ×. Double-tap to place a porcupine, tap it to pick it up.'
                : 'Tap a cell to cycle × → porcupine → empty.'}{' '}
              Drag across cells to mark many × at once.
            </Text>
          </ScrollView>
          <View style={styles.footer}>
            <Pressable
              onPress={onClose}
              accessibilityRole="button"
              style={({ pressed }) => [styles.done, pressed && styles.pressed]}>
              <Text style={styles.doneLabel}>Done</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

/** A theme swatch: its name under a strip of its pen colours. */
function ThemeOption({
  id,
  selected,
  onSelect,
}: {
  readonly id: keyof typeof THEMES;
  readonly selected: boolean;
  readonly onSelect: () => void;
}) {
  const styles = useStyles();
  const preview = THEMES[id];
  return (
    <Pressable
      onPress={onSelect}
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      accessibilityLabel={`${preview.name} theme`}
      style={[
        styles.themeOption,
        { backgroundColor: preview.background, borderColor: selected ? preview.accent : preview.well },
        selected && styles.themeOptionSelected,
      ]}>
      <View style={styles.swatches}>
        {preview.regions.slice(0, 5).map((color) => (
          <View key={color} style={[styles.swatch, { backgroundColor: color, borderColor: preview.penBorder }]} />
        ))}
      </View>
      <Text style={[styles.themeName, { color: preview.text }]}>{preview.name}</Text>
    </Pressable>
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
    <View style={styles.row}>
      <View style={styles.rowText}>
        <Text style={styles.rowLabel}>{label}</Text>
        <Text style={styles.rowDescription}>{description}</Text>
      </View>
      <Switch
        value={value}
        onValueChange={onValueChange}
        accessibilityLabel={label}
        trackColor={{ true: theme.accent, false: theme.well }}
        thumbColor="#FFFFFF"
      />
    </View>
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
  themes: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  themeOption: {
    flexGrow: 1,
    flexBasis: '40%',
    alignItems: 'center',
    gap: Spacing.xs,
    paddingVertical: Spacing.sm,
    borderRadius: 14,
    borderWidth: 2,
  },
  themeOptionSelected: {
    borderWidth: 3,
  },
  swatches: {
    flexDirection: 'row',
  },
  swatch: {
    width: 14,
    height: 14,
    borderWidth: 1,
    marginLeft: -1,
  },
  themeName: {
    fontSize: 14,
    fontWeight: '700',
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
