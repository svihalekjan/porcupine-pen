import { Pressable, Text, View } from 'react-native';

import { CHARACTER_NAME, toggleBench, type CharacterId } from '@/core/characters';
import { earnedRewards, REWARDS, unlockedCharacters } from '@/core/rewards';
import { makeStyles, Spacing, THEMES } from '@/constants/theme';
import { useToday } from '@/hooks/useToday';
import { THEME_IDS, type Settings, type ThemeId } from '@/services/storage';
import { useProgress } from '@/store/ProgressContext';

import { CharacterIcon } from './CharacterIcon';

interface LooksProps {
  readonly settings: Settings;
  readonly onChange: (patch: Partial<Settings>) => void;
}

/** Theme and squad. Rewards show up once an achievement unlocks them. */
export function Looks({ settings, onChange }: LooksProps) {
  const today = useToday();
  const styles = useStyles();
  const { progress } = useProgress();
  // Only what is earned: the rest stays a surprise.
  const earned = earnedRewards(progress, today);
  const themes = THEME_IDS.filter((id) => !REWARDS.some((r) => r.id === id) || earned.some((r) => r.id === id) || settings.theme === id);
  const unlocked = unlockedCharacters(progress, today);
  return (
    <>
      <Text style={styles.sectionTitle} accessibilityRole="header">Theme</Text>
      <View style={styles.themes} accessibilityRole="radiogroup">
        {themes.map((id) => (
          <ThemeOption key={id} id={id} selected={settings.theme === id} onSelect={() => onChange({ theme: id })} />
        ))}
      </View>

      {unlocked.length > 1 ? (
        <>
          <Text style={styles.sectionTitle} accessibilityRole="header">Your squad</Text>
          <Text style={styles.note}>Tap to bench someone or bring them back. One always stays.</Text>
          <View style={styles.squad}>
            {unlocked.map((id) => (
              <SquadMember
                key={id}
                id={id}
                active={!settings.benched.includes(id)}
                onToggle={() => onChange({ benched: toggleBench(unlocked, settings.benched, id) })}
              />
            ))}
          </View>
        </>
      ) : null}
    </>
  );
}

interface SquadMemberProps {
  readonly id: CharacterId;
  readonly active: boolean;
  readonly onToggle: () => void;
}

function SquadMember({ id, active, onToggle }: SquadMemberProps) {
  const styles = useStyles();
  return (
    <Pressable
      onPress={onToggle}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: active }}
      accessibilityLabel={CHARACTER_NAME[id]}
      style={[styles.member, active && styles.memberActive]}>
      <View style={!active && styles.benched}>
        <CharacterIcon size={52} character={id} mood={active ? 'calm' : 'asleep'} />
      </View>
      <Text style={styles.memberName}>{CHARACTER_NAME[id]}</Text>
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
  note: {
    fontSize: 14,
    color: theme.textMuted,
  },
  squad: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  member: {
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
  memberActive: {
    borderColor: theme.accent,
  },
  benched: {
    opacity: 0.4,
  },
  memberName: {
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
