import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { LessonPlayer } from '@/components/Academy/LessonPlayer';
import { Mascot } from '@/components/UI/Mascot';
import { RewardCard } from '@/components/UI/RewardCard';
import { ScreenHeader } from '@/components/UI/ScreenHeader';
import { lessonById, LESSONS, type Lesson } from '@/core/academy';
import { Screen } from '@/components/UI/Screen';
import { Shade } from '@/components/UI/Shade';
import { makeStyles, Spacing } from '@/constants/theme';
import { useLevelNavigation } from '@/hooks/useLevelNavigation';
import { useReaderFocus } from '@/hooks/useScreenReader';
import { useProgress } from '@/store/ProgressContext';

/** /academy/<lesson id>: plays one lesson, then offers the next one (or the way back to
 * the puzzle, with ?from=hint). */
export default function LessonRoute() {
  const { lesson: id, from } = useLocalSearchParams<{ lesson: string; from?: string }>();
  const styles = useStyles();
  const navigation = useLevelNavigation();
  const lesson = lessonById(id);
  return (
    <Screen style={styles.screen}>
      <ScreenHeader title={lesson?.title ?? 'Lesson not found'} onBack={navigation.back} />
      {/* `key` starts fresh when one lesson replaces another. */}
      {lesson ? <LessonContent key={lesson.id} lesson={lesson} fromHint={from === 'hint'} /> : null}
    </Screen>
  );
}

function LessonContent({ lesson, fromHint }: { readonly lesson: Lesson; readonly fromHint: boolean }) {
  const styles = useStyles();
  const navigation = useLevelNavigation();
  const { finishLesson, news } = useProgress();
  const [finished, setFinished] = useState(false);
  const title = useReaderFocus(finished);

  if (!finished) {
    return (
      <LessonPlayer
        lesson={lesson}
        onFinish={() => {
          finishLesson(lesson.id);
          setFinished(true);
        }}
      />
    );
  }

  // Opened from a hint: straight back to the puzzle.
  const next = fromHint ? undefined : LESSONS[LESSONS.indexOf(lesson) + 1];
  return (
    <View style={styles.finished}>
      <Mascot size={130} mood="happy" hops={3} delayMs={150} />
      <Text ref={title} style={styles.title} accessibilityRole="header">
        Lesson done!
      </Text>
      <Text style={styles.body}>
        {fromHint ? 'Now try it in your puzzle. The hint is still there.' : lesson.outro}
      </Text>
      <RewardCard rewards={news?.from === lesson.id ? news.rewards : []} />
      {next ? (
        <Pressable
          onPress={() => navigation.openLesson(next.id, { replace: true })}
          accessibilityRole="button"
          style={({ pressed }) => [styles.primary, pressed && styles.pressed]}>
          <Shade radius={14} />
          <Text style={styles.primaryLabel}>Next: {next.title}</Text>
        </Pressable>
      ) : null}
      <Pressable
        onPress={navigation.back}
        accessibilityRole="button"
        style={({ pressed }) => [next ? styles.secondary : styles.primary, pressed && styles.pressed]}>
        <Shade radius={14} />
        <Text style={next ? styles.secondaryLabel : styles.primaryLabel}>{fromHint ? 'Back to my puzzle' : 'All lessons'}</Text>
      </Pressable>
    </View>
  );
}

const useStyles = makeStyles((theme) => ({
  screen: {
    flex: 1,
    backgroundColor: theme.background,
  },
  finished: {
    flex: 1,
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    maxWidth: 420,
    gap: Spacing.md,
    padding: Spacing.lg,
  },
  title: {
    fontSize: 30,
    fontWeight: '800',
    color: theme.text,
  },
  body: {
    fontSize: 16,
    lineHeight: 22,
    color: theme.textMuted,
    textAlign: 'center',
  },
  primary: {
    alignSelf: 'stretch',
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
    backgroundColor: theme.accent,
  },
  primaryLabel: {
    fontSize: 17,
    fontWeight: '700',
    color: theme.onAccent,
  },
  secondary: {
    alignSelf: 'stretch',
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: theme.accent,
  },
  pressed: {
    opacity: 0.7,
  },
}));
