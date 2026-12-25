import { useState, type ReactNode } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';

import {
  CELEBRATION_IDS,
  CELEBRATION_LABEL,
  COAT_IDS,
  COAT_LABEL,
  earnedRewards,
  OUTFIT_IDS,
  OUTFIT_LABEL,
  REWARDS,
  type CelebrationId,
  type Reward,
} from '@/core/rewards';
import { makeStyles, Spacing, THEMES, useTheme } from '@/constants/theme';
import { THEME_IDS, type Settings } from '@/services/storage';
import { useProgress } from '@/store/ProgressContext';

import { Celebration, CelebrationPicture } from './Celebration';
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
  // Plays a celebration when it is picked; `run` lets the same one play again.
  const [preview, setPreview] = useState<{ readonly id: CelebrationId; readonly run: number }>({ id: 'hop', run: 0 });
  const close = () => {
    setPreview({ id: 'hop', run: 0 });
    onClose();
  };
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={close}>
      <View style={styles.backdrop}>
        {/* Beside the card, not around it: a touchable parent would fight the list for scroll gestures. */}
        <Pressable style={StyleSheet.absoluteFill} onPress={close} accessibilityLabel="Close settings" />
        <View style={styles.card} accessibilityViewIsModal>
          <Text style={styles.title} accessibilityRole="header">
            Settings
          </Text>
          <ScrollView style={styles.list} contentContainerStyle={styles.cardContent}>
            <Looks
              settings={settings}
              onChange={onChange}
              onPreview={(id) => setPreview(({ run }) => ({ id, run: run + 1 }))}
            />

            <SettingRow
              label="Auto-X"
              description="Softly mark cells a placed hedgehog rules out."
              value={settings.autoX}
              onValueChange={(autoX) => onChange({ autoX })}
            />
            <SettingRow
              label="Double-tap to place"
              description="Tap for ×, double-tap for a hedgehog."
              value={settings.doubleTap}
              onValueChange={(doubleTap) => onChange({ doubleTap })}
            />
            <SettingRow
              label="Garden patterns"
              description="Add dots and stripes, so gardens don’t rely on colour."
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
                'Classic: one hedgehog in every row, column and garden. Twins: a hedgehog and its hoglet, two in each. Hedgehogs can’t touch, not even diagonally.'}
              {'\n\n'}
              {settings.doubleTap
                ? 'Tap a cell to add or remove ×. Double-tap to place a hedgehog, tap it to pick it up.'
                : 'Tap a cell to cycle × → hedgehog → empty.'}{' '}
              Drag across cells to mark many × at once.
            </Text>
          </ScrollView>
          <View style={styles.footer}>
            <Pressable
              onPress={close}
              accessibilityRole="button"
              style={({ pressed }) => [styles.done, pressed && styles.pressed]}>
              <Text style={styles.doneLabel}>Done</Text>
            </Pressable>
          </View>
        </View>
        <Celebration key={preview.run} id={preview.id} />
      </View>
    </Modal>
  );
}

interface LooksProps extends Pick<SettingsModalProps, 'settings' | 'onChange'> {
  readonly onPreview: (id: CelebrationId) => void;
}

/** Theme, coat, outfit and celebration. Rewards show up once an achievement unlocks them. */
function Looks({ settings, onChange, onPreview }: LooksProps) {
  const styles = useStyles();
  const { progress } = useProgress();
  // Only what is earned: the rest stays a surprise.
  const earned = earnedRewards(progress, new Date());
  const has = (kind: Reward['kind'], id: string) => earned.some((r) => r.kind === kind && r.id === id);
  const themes = THEME_IDS.filter((id) => !REWARDS.some((r) => r.id === id) || has('theme', id) || settings.theme === id);
  const outfits = OUTFIT_IDS.filter((id) => has('outfit', id));
  const coats = COAT_IDS.filter((id) => has('coat', id));
  const celebrations = CELEBRATION_IDS.filter((id) => id === 'hop' || has('celebration', id));
  return (
    <>
      <Text style={styles.sectionTitle}>Theme</Text>
      <View style={styles.themes} accessibilityRole="radiogroup">
        {themes.map((id) => (
          <ThemeOption key={id} id={id} selected={settings.theme === id} onSelect={() => onChange({ theme: id })} />
        ))}
      </View>

      {coats.length > 0 ? (
        <>
          <Text style={styles.sectionTitle}>Your hedgehog’s coat</Text>
          <View style={styles.outfits} accessibilityRole="radiogroup">
            {(['green', ...coats] as const).map((id) => (
              <LookOption key={id} label={COAT_LABEL[id]} selected={settings.coat === id} onSelect={() => onChange({ coat: id })}>
                <PorcupineIcon size={48} coat={id} />
              </LookOption>
            ))}
          </View>
        </>
      ) : null}
      {outfits.length > 0 ? (
        <>
          <Text style={styles.sectionTitle}>Your hedgehog wears</Text>
          <View style={styles.outfits} accessibilityRole="radiogroup">
            {(['none', ...outfits] as const).map((id) => (
              <LookOption key={id} label={OUTFIT_LABEL[id]} selected={settings.outfit === id} onSelect={() => onChange({ outfit: id })}>
                <PorcupineIcon size={48} outfit={id} />
              </LookOption>
            ))}
          </View>
        </>
      ) : null}
      {celebrations.length > 1 ? (
        <>
          <Text style={styles.sectionTitle}>When you solve a puzzle</Text>
          <View style={styles.outfits} accessibilityRole="radiogroup">
            {celebrations.map((id) => (
              <LookOption
                key={id}
                label={CELEBRATION_LABEL[id]}
                selected={settings.celebration === id}
                onSelect={() => {
                  onChange({ celebration: id });
                  onPreview(id);
                }}>
                {id === 'hop' ? <PorcupineIcon size={48} mood="happy" /> : <CelebrationPicture id={id} size={48} />}
              </LookOption>
            ))}
          </View>
        </>
      ) : null}
    </>
  );
}

interface LookOptionProps {
  readonly label: string;
  readonly selected: boolean;
  readonly onSelect: () => void;
  readonly children: ReactNode;
}

function LookOption({ label, selected, onSelect, children }: LookOptionProps) {
  const styles = useStyles();
  return (
    <Pressable
      onPress={onSelect}
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      accessibilityLabel={label}
      style={[styles.outfit, selected && styles.outfitSelected]}>
      {children}
      <Text style={styles.outfitName}>{label}</Text>
    </Pressable>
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
    justifyContent: 'space-between',
    rowGap: Spacing.sm,
  },
  themeOption: {
    width: '48%',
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
  outfits: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  outfit: {
    width: '31%',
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
