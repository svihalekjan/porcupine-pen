import { ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Icon } from '@/components/UI/Icon';
import { PorcupineIcon } from '@/components/UI/PorcupineIcon';
import { UseRewardButton } from '@/components/UI/RewardCard';
import { ScreenHeader } from '@/components/UI/ScreenHeader';
import { achievements, type Achievement } from '@/core/rewards';
import { makeStyles, Spacing, useTheme } from '@/constants/theme';
import { useLevelNavigation } from '@/hooks/useLevelNavigation';
import { useProgress } from '@/store/ProgressContext';

/** /achievements: the goals and how far along they are. What each one unlocks stays a surprise. */
export default function AchievementsScreen() {
  const styles = useStyles();
  const navigation = useLevelNavigation();
  const list = achievements(useProgress().progress, new Date());
  return (
    <SafeAreaView style={styles.screen}>
      <ScreenHeader title="Achievements" onBack={navigation.back} />
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={styles.intro}>Each one unlocks a surprise, mostly something for your hedgehog to wear.</Text>
        {list.map((item) => (
          <Row key={item.reward.id} item={item} />
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

function Row({ item: { reward, done, earned } }: { readonly item: Achievement }) {
  const styles = useStyles();
  const theme = useTheme();
  return (
    <View style={styles.row}>
      <View style={[styles.picture, earned && styles.pictureEarned]}>
        {!earned ? (
          <Icon name="lock" color={theme.textMuted} />
        ) : reward.kind === 'outfit' ? (
          <PorcupineIcon size={48} mood="happy" outfit={reward.id} />
        ) : (
          <Icon name="check" color={theme.success} />
        )}
      </View>
      <View
        style={styles.text}
        accessible
        accessibilityLabel={`${reward.title}. ${reward.goal}. ${earned ? `Done, unlocked ${reward.name}` : `${done} of ${reward.total}`}`}>
        <Text style={styles.title}>{reward.title}</Text>
        <Text style={styles.goal}>{reward.goal}</Text>
        {earned ? (
          <Text style={styles.prize}>{reward.name}</Text>
        ) : (
          <View style={styles.progress}>
            <View style={styles.track}>
              <View style={[styles.fill, { width: `${(done / reward.total) * 100}%` }]} />
            </View>
            <Text style={styles.count}>
              {done}/{reward.total}
            </Text>
          </View>
        )}
      </View>
      {earned ? <UseRewardButton reward={reward} /> : null}
    </View>
  );
}

const useStyles = makeStyles((theme) => ({
  screen: {
    flex: 1,
    backgroundColor: theme.background,
  },
  scroll: {
    alignSelf: 'center',
    width: '100%',
    maxWidth: 520,
    gap: Spacing.sm,
    paddingHorizontal: Spacing.md,
    paddingBottom: Spacing.xl,
  },
  intro: {
    marginBottom: Spacing.xs,
    fontSize: 15,
    lineHeight: 21,
    color: theme.textMuted,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: 18,
    backgroundColor: theme.surface,
    borderWidth: 1,
    borderColor: theme.well,
  },
  picture: {
    width: 56,
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 28,
    backgroundColor: theme.well,
  },
  pictureEarned: {
    borderRadius: 16,
    backgroundColor: theme.background,
  },
  text: {
    flex: 1,
    gap: 1,
  },
  title: {
    fontSize: 16,
    fontWeight: '800',
    color: theme.text,
  },
  goal: {
    fontSize: 14,
    color: theme.textMuted,
  },
  prize: {
    fontSize: 14,
    fontWeight: '700',
    color: theme.success,
  },
  progress: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginTop: 4,
  },
  track: {
    flex: 1,
    height: 6,
    borderRadius: 3,
    backgroundColor: theme.well,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: 3,
    backgroundColor: theme.accent,
  },
  count: {
    fontSize: 13,
    fontWeight: '600',
    color: theme.textMuted,
    fontVariant: ['tabular-nums'],
  },
}));
