import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { Reward } from '@/core/rewards';
import { makeStyles, Spacing, THEMES } from '@/constants/theme';
import { DEFAULT_SETTINGS } from '@/services/storage';
import { useProgress } from '@/store/ProgressContext';

import { CelebrationPicture } from './Celebration';
import { PorcupineIcon } from './PorcupineIcon';

/** The hedgehog in an earned outfit or coat, a theme's garden colours, or a celebration. */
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
  // A coat is shown without the outfit, which can hide it.
  return reward.kind === 'coat' ? (
    <PorcupineIcon size={size} mood="happy" coat={reward.id} outfit="none" />
  ) : (
    <PorcupineIcon size={size} mood="happy" outfit={reward.id} />
  );
}

interface UseRewardButtonProps {
  readonly reward: Reward;
  readonly onUse?: () => void;
}

/** Puts on an earned outfit, coat, theme or celebration, or takes it off again. */
export function UseRewardButton({ reward, onUse }: UseRewardButtonProps) {
  const styles = useStyles();
  const { progress, updateSettings } = useProgress();
  const { settings } = progress;
  const inUse = settings[reward.kind] === reward.id;
  const onPress = () => {
    onUse?.();
    switch (reward.kind) {
      case 'outfit':
        return updateSettings({ outfit: inUse ? DEFAULT_SETTINGS.outfit : reward.id });
      case 'coat':
        return updateSettings({ coat: inUse ? DEFAULT_SETTINGS.coat : reward.id });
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
      accessibilityLabel={`${inUse ? 'Stop using' : 'Use'} ${reward.name}`}
      hitSlop={8}
      style={({ pressed }) => [styles.use, inUse && styles.inUse, pressed && styles.pressed]}>
      <Text style={[styles.useLabel, inUse && styles.inUseLabel]}>
        {reward.kind === 'theme' || reward.kind === 'celebration' ? (inUse ? 'In use' : 'Use') : inUse ? 'Wearing' : 'Wear'}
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
