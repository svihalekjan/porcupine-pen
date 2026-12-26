import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { FinishedView } from '@/components/Academy/FinishedView';
import { LessonPlayer } from '@/components/Academy/LessonPlayer';
import { RewardCard } from '@/components/UI/RewardCard';
import { ScreenHeader } from '@/components/UI/ScreenHeader';
import { lessonById, LESSONS, type Lesson } from '@/core/academy';
import { Screen } from '@/components/UI/Screen';
import { makeStyles } from '@/constants/theme';
import { useLevelNavigation } from '@/hooks/useLevelNavigation';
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
  const navigation = useLevelNavigation();
  const { finishLesson, news } = useProgress();
  const [finished, setFinished] = useState(false);

  if (!finished) {
    return (
      <LessonPlayer
        steps={lesson.steps}
        finishLabel="Finish lesson"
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
    <FinishedView
      title="Lesson done!"
      body={fromHint ? 'Now try it in your puzzle. The hint is still there.' : lesson.outro}
      primary={next ? { label: `Next: ${next.title}`, onPress: () => navigation.openLesson(next.id, { replace: true }) } : null}
      back={{ label: fromHint ? 'Back to my puzzle' : 'All lessons', onPress: navigation.back }}>
      <RewardCard rewards={news?.from === lesson.id ? news.rewards : []} />
    </FinishedView>
  );
}

const useStyles = makeStyles((theme) => ({
  screen: {
    flex: 1,
    backgroundColor: theme.background,
  },
}));
