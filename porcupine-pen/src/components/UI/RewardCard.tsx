import { Pressable, Text, View } from 'react-native';

import type { Reward } from '@/core/rewards';
import { makeStyles, Spacing } from '@/constants/theme';
import { useProgress } from '@/store/ProgressContext';

import { PorcupineIcon } from './PorcupineIcon';

/** Puts on an earned outfit or theme, or takes it off again. */
export function UseRewardButton({ reward }: { readonly reward: Reward }) {
  const styles = useStyles();
  const { progress, updateSettings } = useProgress();
  const { settings } = progress;
  const isOutfit = reward.kind === 'outfit';
  const inUse = (isOutfit ? settings.outfit : settings.theme) === reward.id;
  const onPress = () => {
    if (reward.kind === 'outfit') updateSettings({ outfit: inUse ? 'none' : reward.id });
    else updateSettings({ theme: inUse ? 'meadow' : reward.id });
  };
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: inUse }}
      accessibilityLabel={`${inUse ? 'Stop using' : 'Use'} ${reward.name}`}
      hitSlop={8}
      style={({ pressed }) => [styles.use, inUse && styles.inUse, pressed && styles.pressed]}>
      <Text style={[styles.useLabel, inUse && styles.inUseLabel]}>
        {isOutfit ? (inUse ? 'Wearing' : 'Wear') : inUse ? 'In use' : 'Use'}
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
        {reward.kind === 'outfit' ? <PorcupineIcon size={52} mood="happy" outfit={reward.id} /> : null}
        <View style={styles.text}>
          <Text style={styles.detail}>{reward.title}! You unlocked</Text>
          <Text style={styles.name}>{reward.name}</Text>
        </View>
        <UseRewardButton reward={reward} />
      </View>
      {more.length > 0 ? (
        <Text style={styles.detail}>Also unlocked: {more.map(({ name }) => name).join(', ')}. See Achievements.</Text>
      ) : null}
    </View>
  );
}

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
