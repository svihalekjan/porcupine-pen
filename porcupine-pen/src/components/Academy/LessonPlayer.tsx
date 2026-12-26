import { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Grid } from '@/components/Board/Grid';
import { Mascot } from '@/components/UI/Mascot';
import {
  dragStep,
  isStepDone,
  MISSES_BEFORE_HELP,
  NEW_STEP,
  stepAutoMarks,
  stepBoard,
  stepFocus,
  stepTask,
  tapStep,
  type LessonStep,
  type StepState,
} from '@/core/academy';
import { resolveLevel } from '@/core/levelRegistry';
import { createPuzzle } from '@/core/puzzle';
import { describeMarks } from '@/core/speech';
import type { CellIndex } from '@/core/types';
import { makeStyles, Spacing } from '@/constants/theme';
import { useAnnouncement } from '@/hooks/useScreenReader';
import { feedback } from '@/services/feedback';
import { useProgress } from '@/store/ProgressContext';

const MAX_BOARD = 420;
/** Height needed by everything except the board. */
const CHROME_HEIGHT = 345;
const NO_CELLS: ReadonlySet<number> = new Set();

function messageFor(step: LessonStep, state: StepState): string {
  if (isStepDone(step, state)) return step.done;
  const left = step.targets.length - state.found.length;
  switch (state.lastTap) {
    case 'none':
      return step.prompt;
    case 'right':
      return `Yes! ${left} more to find.`;
    case 'ruledOut':
      return `That cell is already ruled out. ${step.nudge}`;
    case 'wrong':
      return step.nudge;
  }
}

interface LessonPlayerProps {
  readonly steps: readonly LessonStep[];
  /** The last button, e.g. "Finish lesson". */
  readonly finishLabel: string;
  /** Called after the last step, with the number of steps solved without a wrong tap. */
  readonly onFinish: (clean: number) => void;
}

/** Plays a lesson or a round of practice step by step: a position, a question, and feedback from the porcupine. */
export function LessonPlayer({ steps, finishLabel, onFinish }: LessonPlayerProps) {
  const styles = useStyles();
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const { settings } = useProgress().progress;
  const [stepIndex, setStepIndex] = useState(0);
  const [clean, setClean] = useState(0);
  const [state, setState] = useState<StepState>(NEW_STEP);

  const step = steps[stepIndex];
  const puzzle = useMemo(() => {
    const level = resolveLevel(step.levelId);
    return level && createPuzzle(level);
  }, [step.levelId]);
  const done = isStepDone(step, state);
  const outline = !done && (step.showAnswer || state.misses >= MISSES_BEFORE_HELP);
  const outlined = outline ? step.targets.filter((cell) => !state.found.includes(cell)) : [];
  const message = messageFor(step, state);
  const marks = puzzle ? describeMarks(puzzle, stepFocus(step, state), outlined) : '';
  const spoken = done ? message : `${message} ${marks}`;
  // Also when the same nudge comes twice.
  useAnnouncement(spoken, `${stepIndex} ${state.found.length} ${state.misses}`);
  if (!puzzle) return <Text style={styles.message}>This lesson couldn’t be loaded.</Text>;

  const board = stepBoard(puzzle, step, state);
  const boardSize = Math.min(width - Spacing.md * 2, MAX_BOARD, height - insets.top - insets.bottom - CHROME_HEIGHT);
  const isLast = stepIndex === steps.length - 1;
  const missed = state.lastTap === 'wrong' || state.lastTap === 'ruledOut';

  // An updater, so quick moves of one drag build on each other.
  const answer = (update: (previous: StepState) => StepState) => {
    const next = update(state);
    if (next === state) return;
    if (isStepDone(step, next)) feedback.penComplete(settings);
    else if (next.lastTap === 'right') (step.action === 'place' ? feedback.place : feedback.mark)(settings);
    setState(update);
  };
  const onTap = (cell: CellIndex) => answer((previous) => tapStep(puzzle, step, previous, cell));
  const onNext = () => {
    const cleanNow = clean + (state.misses === 0 ? 1 : 0);
    setClean(cleanNow);
    if (isLast) {
      feedback.success(settings);
      onFinish(cleanNow);
      return;
    }
    setStepIndex(stepIndex + 1);
    setState(NEW_STEP);
  };

  return (
    <View style={styles.container}>
      <View style={styles.dots} accessible accessibilityLabel={`Step ${stepIndex + 1} of ${steps.length}`}>
        {steps.map((_, i) => (
          <View key={i} style={[styles.dot, i <= stepIndex && styles.dotReached]} />
        ))}
      </View>
      <Grid
        // A new grid per step, so nothing animates from the previous position.
        key={stepIndex}
        puzzle={puzzle}
        board={board}
        conflicts={NO_CELLS}
        autoMarks={stepAutoMarks(puzzle, step, state)}
        hintFocus={stepFocus(step, state)}
        hintTargets={outlined}
        completePens={NO_CELLS}
        penPatterns={settings.penPatterns}
        boldLines={settings.boldLines}
        celebrating={false}
        mood={done ? 'happy' : 'calm'}
        boardSize={boardSize}
        onTap={onTap}
        onAccessibilityTap={onTap}
        onDragMark={(cells) => answer((previous) => dragStep(step, previous, cells))}
      />
      <ScrollView style={styles.talk} contentContainerStyle={styles.talkContent}>
        <Mascot
          key={`${stepIndex}-${done}`}
          size={56}
          mood={done ? 'happy' : missed ? 'clash' : 'calm'}
          hops={done ? 2 : 0}
        />
        <View style={styles.words}>
          {done ? null : <Text style={styles.task}>{stepTask(step)}</Text>}
          <Text style={[styles.message, done && styles.messageDone]} accessibilityLabel={spoken}>
            {message}
          </Text>
        </View>
      </ScrollView>
      <Pressable
        onPress={onNext}
        disabled={!done}
        accessibilityRole="button"
        accessibilityState={{ disabled: !done }}
        style={({ pressed }) => [styles.next, !done && styles.nextOff, pressed && styles.pressed]}>
        <Text style={styles.nextLabel}>{isLast ? finishLabel : 'Next'}</Text>
      </Pressable>
    </View>
  );
}

const useStyles = makeStyles((theme) => ({
  container: {
    flex: 1,
    alignItems: 'center',
    gap: Spacing.md,
    paddingHorizontal: Spacing.md,
    paddingBottom: Spacing.md,
  },
  dots: {
    flexDirection: 'row',
    gap: 6,
  },
  dot: {
    width: 26,
    height: 6,
    borderRadius: 3,
    backgroundColor: theme.well,
  },
  dotReached: {
    backgroundColor: theme.accent,
  },
  talk: {
    flex: 1,
    alignSelf: 'stretch',
  },
  talkContent: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'center',
    width: '100%',
    maxWidth: MAX_BOARD,
    gap: 12,
    padding: 12,
    borderRadius: 20,
    backgroundColor: theme.surface,
  },
  words: {
    flex: 1,
    gap: 2,
  },
  task: {
    fontSize: 16,
    fontWeight: '900',
    color: theme.accent,
  },
  message: {
    fontSize: 15,
    lineHeight: 21,
    color: theme.text,
  },
  messageDone: {
    fontWeight: '600',
    color: theme.success,
  },
  next: {
    alignSelf: 'center',
    width: '100%',
    maxWidth: MAX_BOARD,
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
    backgroundColor: theme.accent,
  },
  nextOff: {
    opacity: 0.3,
  },
  nextLabel: {
    fontSize: 17,
    fontWeight: '700',
    color: theme.onAccent,
  },
  pressed: {
    opacity: 0.7,
  },
}));
