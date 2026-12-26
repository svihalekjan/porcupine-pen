import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { FinishedView } from '@/components/Academy/FinishedView';
import { LessonPlayer } from '@/components/Academy/LessonPlayer';
import { TrickLevel } from '@/components/Academy/TrickLevel';
import { Screen } from '@/components/UI/Screen';
import { ScreenHeader } from '@/components/UI/ScreenHeader';
import { makeStyles, Spacing } from '@/constants/theme';
import type { TrickId } from '@/core/academy';
import { isTrickId, practiceRound, ROUND_SIZE, TRICK_LEVELS, trickRecord, trickTitle } from '@/core/practice';
import { useLevelNavigation } from '@/hooks/useLevelNavigation';
import { useProgress } from '@/store/ProgressContext';

/** /practice/<trick>: five positions that need one trick; `?from=hint` leads back to the puzzle. */
export default function PracticeRoute() {
  const { trick, from } = useLocalSearchParams<{ trick: string; from?: string }>();
  const styles = useStyles();
  const navigation = useLevelNavigation();
  const [round, setRound] = useState(0);
  return (
    <Screen style={styles.screen}>
      <ScreenHeader title={isTrickId(trick) ? trickTitle(trick) : 'Practice not found'} onBack={navigation.back} />
      {isTrickId(trick) ? (
        <Round key={round} trick={trick} fromHint={from === 'hint'} onAgain={() => setRound(round + 1)} />
      ) : null}
    </Screen>
  );
}

interface RoundProps {
  readonly trick: TrickId;
  readonly fromHint: boolean;
  readonly onAgain: () => void;
}

function Round({ trick, fromHint, onAgain }: RoundProps) {
  const styles = useStyles();
  const navigation = useLevelNavigation();
  const { progress, finishPractice } = useProgress();
  const { level, rounds } = trickRecord(progress.tricks, trick);
  // As they were at the start: finishing changes both.
  const [start] = useState({ level, steps: practiceRound(trick, rounds) });
  const [clean, setClean] = useState<number | null>(null);

  if (clean === null) {
    return (
      <LessonPlayer
        steps={start.steps}
        finishLabel="Finish"
        onFinish={(count) => {
          finishPractice(trick, count);
          setClean(count);
        }}
      />
    );
  }

  const risen = level > start.level;
  return (
    <FinishedView
      title={risen ? `${TRICK_LEVELS[level]}!` : `${clean} of ${ROUND_SIZE} clean`}
      body={
        risen
          ? `${clean} of ${ROUND_SIZE} without a slip. You moved up a level.`
          : clean >= ROUND_SIZE - 1
            ? 'Still a Legend. Nothing left to prove.'
            : 'Four without a slip move you up a level. The next round has new positions.'
      }
      primary={fromHint ? null : { label: 'Five more', onPress: onAgain }}
      back={{ label: fromHint ? 'Back to my puzzle' : 'Done', onPress: navigation.back }}>
      <View style={styles.level}>
        <TrickLevel level={level} size={44} />
        <Text style={styles.levelName}>{TRICK_LEVELS[level]}</Text>
      </View>
    </FinishedView>
  );
}

const useStyles = makeStyles((theme) => ({
  screen: {
    flex: 1,
    backgroundColor: theme.background,
  },
  level: {
    alignItems: 'center',
    gap: Spacing.xs,
  },
  levelName: {
    fontSize: 15,
    fontWeight: '700',
    color: theme.textMuted,
  },
}));
