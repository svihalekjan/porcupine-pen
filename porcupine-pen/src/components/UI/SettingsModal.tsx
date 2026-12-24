import { Modal, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';

import { OUTFIT_IDS, OUTFIT_LABEL, rewardLock, type OutfitId } from '@/core/rewards';
import { computeStreak, onTimeIds } from '@/core/streak';
import { makeStyles, Spacing, THEMES, useTheme } from '@/constants/theme';
import { THEME_IDS, type Settings } from '@/services/storage';
import { useProgress } from '@/store/ProgressContext';

import { PorcupineIcon } from './PorcupineIcon';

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
            <Looks settings={settings} onChange={onChange} />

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

/** Theme and outfit. Some are locked until a daily streak earns them. */
function Looks({ settings, onChange }: Pick<SettingsModalProps, 'settings' | 'onChange'>) {
  const styles = useStyles();
  const { completed } = useProgress().progress;
  const streak = computeStreak(onTimeIds(completed), new Date());
  return (
    <>
      <Text style={styles.sectionTitle}>Theme</Text>
      <View style={styles.themes} accessibilityRole="radiogroup">
        {THEME_IDS.map((id) => (
          <ThemeOption
            key={id}
            id={id}
            lock={rewardLock(id, streak)}
            selected={settings.theme === id}
            onSelect={() => onChange({ theme: id })}
          />
        ))}
      </View>

      <Text style={styles.sectionTitle}>Your porcupine wears</Text>
      <Text style={styles.rowDescription}>Earn rewards with a daily streak.</Text>
      <View style={styles.outfits} accessibilityRole="radiogroup">
        {OUTFIT_IDS.map((id) => (
          <OutfitOption
            key={id}
            id={id}
            lock={rewardLock(id, streak)}
            selected={settings.outfit === id}
            onSelect={() => onChange({ outfit: id })}
          />
        ))}
      </View>
    </>
  );
}

type Lock = ReturnType<typeof rewardLock>;

const daysLeft = ({ left }: NonNullable<Lock>) => `${left} ${left === 1 ? 'day' : 'days'} to go`;

function OutfitOption({
  id,
  lock,
  selected,
  onSelect,
}: {
  readonly id: OutfitId;
  readonly lock: Lock;
  readonly selected: boolean;
  readonly onSelect: () => void;
}) {
  const styles = useStyles();
  return (
    <Pressable
      onPress={onSelect}
      disabled={lock !== null}
      accessibilityRole="radio"
      accessibilityState={{ selected, disabled: lock !== null }}
      accessibilityLabel={`${OUTFIT_LABEL[id]}${lock ? `, locked: ${lock.days}-day streak, ${daysLeft(lock)}` : ''}`}
      style={[styles.outfit, selected && styles.outfitSelected]}>
      <View style={lock && styles.faded}>
        <PorcupineIcon size={44} outfit={id} />
      </View>
      <Text style={styles.outfitName}>{OUTFIT_LABEL[id]}</Text>
      {lock ? (
        <Text style={styles.outfitLock}>
          🔒 {lock.days} days{'\n'}
          {lock.left} to go
        </Text>
      ) : null}
    </Pressable>
  );
}

/** A theme swatch: its name under a strip of its pen colours. */
function ThemeOption({
  id,
  lock,
  selected,
  onSelect,
}: {
  readonly id: keyof typeof THEMES;
  readonly lock: Lock;
  readonly selected: boolean;
  readonly onSelect: () => void;
}) {
  const styles = useStyles();
  const preview = THEMES[id];
  return (
    <Pressable
      onPress={onSelect}
      disabled={lock !== null}
      accessibilityRole="radio"
      accessibilityState={{ selected, disabled: lock !== null }}
      accessibilityLabel={`${preview.name} theme${lock ? `, locked: ${lock.days}-day streak, ${daysLeft(lock)}` : ''}`}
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
      {lock ? (
        <Text style={[styles.themeLock, { color: preview.textMuted }]}>
          🔒 {lock.days}-day streak · {daysLeft(lock)}
        </Text>
      ) : null}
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
  themeLock: {
    fontSize: 12,
  },
  outfits: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  outfit: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
    paddingVertical: Spacing.sm,
    paddingHorizontal: 2,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: theme.well,
    backgroundColor: theme.surface,
  },
  outfitSelected: {
    borderColor: theme.accent,
  },
  outfitName: {
    fontSize: 13,
    fontWeight: '700',
    color: theme.text,
    textAlign: 'center',
  },
  outfitLock: {
    fontSize: 11,
    lineHeight: 15,
    color: theme.textMuted,
    textAlign: 'center',
  },
  faded: {
    opacity: 0.5,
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
