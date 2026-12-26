import type { ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';

import { COAT_IDS, COAT_LABEL, earnedRewards, OUTFIT_IDS, OUTFIT_LABEL, REWARDS, type Reward } from '@/core/rewards';
import { makeStyles, Spacing, THEMES } from '@/constants/theme';
import { useToday } from '@/hooks/useToday';
import { THEME_IDS, type Settings, type ThemeId } from '@/services/storage';
import { useProgress } from '@/store/ProgressContext';

import { PorcupineIcon } from './PorcupineIcon';

interface LooksProps {
  readonly settings: Settings;
  readonly onChange: (patch: Partial<Settings>) => void;
}

/** Theme, coat and outfit. Rewards show up once an achievement unlocks them. */
export function Looks({ settings, onChange }: LooksProps) {
  const today = useToday();
  const styles = useStyles();
  const { progress } = useProgress();
  // Only what is earned: the rest stays a surprise.
  const earned = earnedRewards(progress, today);
  const has = (kind: Reward['kind'], id: string) => earned.some((r) => r.kind === kind && r.id === id);
  const themes = THEME_IDS.filter((id) => !REWARDS.some((r) => r.id === id) || has('theme', id) || settings.theme === id);
  const outfits = OUTFIT_IDS.filter((id) => has('outfit', id));
  const coats = COAT_IDS.filter((id) => has('coat', id));
  return (
    <>
      <Text style={styles.sectionTitle} accessibilityRole="header">Theme</Text>
      <View style={styles.themes} accessibilityRole="radiogroup">
        {themes.map((id) => (
          <ThemeOption key={id} id={id} selected={settings.theme === id} onSelect={() => onChange({ theme: id })} />
        ))}
      </View>

      {coats.length > 0 ? (
        <>
          <Text style={styles.sectionTitle} accessibilityRole="header">Your hedgehog’s coat</Text>
          <View style={styles.outfits} accessibilityRole="radiogroup">
            {(['green', ...coats] as const).map((id) => (
              <LookOption key={id} label={COAT_LABEL[id]} selected={settings.coat === id} onSelect={() => onChange({ coat: id })}>
                {/* Without the outfit, which can hide it. */}
                <PorcupineIcon size={48} coat={id} outfit="none" />
              </LookOption>
            ))}
          </View>
        </>
      ) : null}
      {outfits.length > 0 ? (
        <>
          <Text style={styles.sectionTitle} accessibilityRole="header">Your hedgehog wears</Text>
          <View style={styles.outfits} accessibilityRole="radiogroup">
            {(['none', ...outfits] as const).map((id) => (
              <LookOption key={id} label={OUTFIT_LABEL[id]} selected={settings.outfit === id} onSelect={() => onChange({ outfit: id })}>
                <PorcupineIcon size={48} outfit={id} />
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
      accessibilityState={{ checked: selected }}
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
  readonly id: ThemeId;
  readonly selected: boolean;
  readonly onSelect: () => void;
}) {
  const styles = useStyles();
  const preview = THEMES[id];
  return (
    <Pressable
      onPress={onSelect}
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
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

const useStyles = makeStyles((theme) => ({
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
  sectionTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: theme.text,
    marginTop: Spacing.xs,
  },
}));
