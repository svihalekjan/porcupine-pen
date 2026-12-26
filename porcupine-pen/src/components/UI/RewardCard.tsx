import { Pressable, StyleSheet, Text, View } from 'react-native';

import { toggleBench } from '@/core/characters';
import { unlockedCharacters, type Reward } from '@/core/rewards';
import { makeStyles, Spacing, THEMES } from '@/constants/theme';
import { useToday } from '@/hooks/useToday';
import { DEFAULT_SETTINGS } from '@/services/storage';
import { useProgress } from '@/store/ProgressContext';

import { CelebrationPicture } from './Celebration';
import { CharacterIcon } from './CharacterIcon';
import { Shade } from './Shade';

/** An unlocked character, a theme's turf colours, or a celebration. */
export function RewardPicture({ reward, size }: { readonly reward: Reward; readonly size: number }) {
  if (reward.kind === 'theme') {
    const { regions, penBorder } = THEMES[reward.id];
    return (
      <View style={[swatches.box, { width: size * 0.75, height: size * 0.75, borderColor: penBorder }]}>
        {regions.slice(0, 4).map((color) => (
          <View key={color} style={[swatches.color, { backgroundColor: color }]} />
        ))}
      </View>
    );
  }
  if (reward.kind === 'celebration') return <CelebrationPicture id={reward.id} size={size} />;
  return <CharacterIcon size={size} character={reward.id} />;
}

interface UseRewardButtonProps {
  readonly reward: Reward;
  readonly onUse?: () => void;
}

/** Uses an earned theme or celebration, or benches a character; a second tap undoes it. */
export function UseRewardButton({ reward, onUse }: UseRewardButtonProps) {
  const styles = useStyles();
  const today = useToday();
  const { progress, updateSettings } = useProgress();
  const { settings } = progress;
  const isCharacter = reward.kind === 'character';
  const inUse = isCharacter ? !settings.benched.includes(reward.id) : settings[reward.kind] === reward.id;
  const onPress = () => {
    onUse?.();
    switch (reward.kind) {
      case 'character':
        return updateSettings({ benched: toggleBench(unlockedCharacters(progress, today), settings.benched, reward.id) });
      case 'celebration':
        return updateSettings({ celebration: inUse ? DEFAULT_SETTINGS.celebration : reward.id });
      case 'theme':
        return updateSettings({ theme: inUse ? DEFAULT_SETTINGS.theme : reward.id });
    }
  };
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: inUse }}
      accessibilityLabel={isCharacter ? `${reward.name} in the squad` : `${inUse ? 'Stop using' : 'Use'} ${reward.name}`}
      hitSlop={8}
      style={({ pressed }) => [styles.use, inUse && styles.inUse, pressed && styles.pressed]}>
      <Shade radius={18} />
      <Text style={[styles.useLabel, inUse && styles.inUseLabel]}>
        {isCharacter ? (inUse ? 'In squad' : 'Benched') : inUse ? 'In use' : 'Use'}
      </Text>
    </Pressable>
  );
}

/** Announces what was just unlocked (win card, end of a lesson). Shows one prize; a second one is mentioned. */
export function RewardCard({ rewards }: { readonly rewards: readonly Reward[] }) {
  const styles = useStyles();
  if (rewards.length === 0) return null;
  const [reward, ...more] = rewards;
  return (
    <View style={styles.card}>
      <View style={styles.row}>
        <RewardPicture reward={reward} size={52} />
        <View style={styles.text}>
          <Text style={styles.detail}>{reward.title}! {reward.kind === 'character' ? 'New in your squad' : 'You unlocked'}</Text>
          <Text style={styles.name}>{reward.name}</Text>
        </View>
        {/* A new character is on the board already. */}
        {reward.kind === 'character' ? null : <UseRewardButton reward={reward} />}
      </View>
      {more.length > 0 ? (
        <Text style={styles.detail}>Also unlocked: {more.map(({ name }) => name).join(', ')}. See Achievements.</Text>
      ) : null}
    </View>
  );
}

const swatches = StyleSheet.create({
  box: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    borderWidth: 2,
    borderRadius: 8,
    overflow: 'hidden',
  },
  color: {
    width: '50%',
    height: '50%',
  },
});

const useStyles = makeStyles((theme) => ({
  card: {
    alignSelf: 'stretch',
    gap: Spacing.xs,
    padding: 10,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: theme.hint,
    backgroundColor: theme.surface,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  text: {
    flex: 1,
  },
  name: {
    fontSize: 16,
    fontWeight: '800',
    color: theme.text,
  },
  detail: {
    fontSize: 13,
    color: theme.textMuted,
  },
  use: {
    minHeight: 36,
    justifyContent: 'center',
    paddingHorizontal: 14,
    borderRadius: 18,
    borderWidth: 2,
    borderColor: theme.accent,
    backgroundColor: theme.accent,
  },
  useLabel: {
    fontSize: 15,
    fontWeight: '700',
    color: theme.onAccent,
  },
  inUse: {
    backgroundColor: theme.surface,
  },
  inUseLabel: {
    color: theme.accent,
  },
  pressed: {
    opacity: 0.7,
  },
}));
