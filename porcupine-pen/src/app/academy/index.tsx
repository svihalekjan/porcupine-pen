import { useRef, useState } from 'react';
import { Pressable, ScrollView, Text, View, type ScrollViewInstance } from 'react-native';

import { TrickLevel } from '@/components/Academy/TrickLevel';
import { Mascot } from '@/components/UI/Mascot';
import { ScreenHeader } from '@/components/UI/ScreenHeader';
import { LESSONS, TRICK_IDS } from '@/core/academy';
import { HINTS_TO_SUGGEST, suggestedTrick, TOP_LEVEL, TRICK_LEVELS, trickRecord, trickTitle } from '@/core/practice';
import { Screen } from '@/components/UI/Screen';
import { makeStyles, regionColor, Spacing, useTheme } from '@/constants/theme';
import { useLevelNavigation } from '@/hooks/useLevelNavigation';
import { useProgress } from '@/store/ProgressContext';

/** /academy: the list of lessons. Any lesson can be opened, in any order. */
export default function AcademyScreen() {
  const theme = useTheme();
  const styles = useStyles();
  const navigation = useLevelNavigation();
  const { progress, restartLessons } = useProgress();
  const { lessonsDone, tricks } = progress;
  const suggestion = suggestedTrick(tricks);
  const list = useRef<ScrollViewInstance>(null);
  const [confirming, setConfirming] = useState(false);
  const allDone = LESSONS.every((lesson) => lessonsDone.includes(lesson.id));

  return (
    <Screen style={styles.screen}>
      <ScreenHeader title="Street School" onBack={navigation.back} />
      <ScrollView
        ref={list}
        contentContainerStyle={styles.scroll}
        // The question opens at the very bottom: bring its buttons into view.
        onContentSizeChange={() => {
          if (confirming) list.current?.scrollToEnd();
        }}>
        <View style={styles.intro}>
          <Mascot size={72} mood={allDone ? 'happy' : 'calm'} hops={2} delayMs={300} />
          <Text style={styles.introText}>
            {allDone
              ? 'You know all the tricks! Come back any time to practise.'
              : 'Learn the tricks behind every puzzle. Each lesson takes about a minute.'}
          </Text>
        </View>
        {suggestion ? (
          <Pressable
            onPress={() => navigation.openPractice(suggestion)}
            accessibilityRole="button"
            style={({ pressed }) => [styles.suggestion, pressed && styles.pressed]}>
            <View style={styles.lessonText}>
              <Text style={styles.suggestionTitle}>
                {trickTitle(suggestion)} caught you {trickRecord(tricks, suggestion).hints} times
              </Text>
              <Text style={styles.suggestionText}>Try five positions.</Text>
            </View>
            <Text style={[styles.arrow, styles.onSuggestion]}>›</Text>
          </Pressable>
        ) : null}
        {LESSONS.map((lesson, i) => {
          const done = lessonsDone.includes(lesson.id);
          return (
            <Pressable
              key={lesson.id}
              onPress={() => navigation.openLesson(lesson.id)}
              accessibilityRole="button"
              accessibilityLabel={`Lesson ${i + 1}, ${lesson.title}. ${lesson.summary}${done ? ' Done.' : ''}`}
              style={({ pressed }) => [styles.lesson, pressed && styles.pressed]}>
              <View style={[styles.badge, { backgroundColor: regionColor(theme, i) }]}>
                <Text style={styles.badgeLabel}>{done ? '✓' : i + 1}</Text>
              </View>
              <View style={styles.lessonText}>
                <Text style={styles.title}>{lesson.title}</Text>
                <Text style={styles.summary}>{lesson.summary}</Text>
              </View>
              <Text style={styles.arrow}>›</Text>
            </Pressable>
          );
        })}
        <Text style={styles.sectionTitle} accessibilityRole="header">
          Practice
        </Text>
        <Text style={styles.sectionNote}>Five positions a round. Solve four without a slip to move up.</Text>
        {TRICK_IDS.map((trick) => {
          const { hints, level } = trickRecord(tricks, trick);
          const name = TRICK_LEVELS[level];
          const note = hints >= HINTS_TO_SUGGEST ? `${name} · needed ${hints} hints` : name;
          return (
            <Pressable
              key={trick}
              onPress={() => navigation.openPractice(trick)}
              accessibilityRole="button"
              accessibilityLabel={`Practise ${trickTitle(trick)}. Level ${level + 1} of ${TOP_LEVEL + 1}, ${note}`}
              style={({ pressed }) => [styles.lesson, pressed && styles.pressed]}>
              <TrickLevel level={level} />
              <View style={styles.lessonText}>
                <Text style={styles.title}>{trickTitle(trick)}</Text>
                <Text style={styles.summary}>{note}</Text>
              </View>
              <Text style={styles.arrow}>›</Text>
            </Pressable>
          );
        })}
        {lessonsDone.length === 0 ? null : confirming ? (
          <View style={styles.confirm}>
            <Text style={styles.introText}>Clear the ticks of all lessons? Your achievements stay.</Text>
            <View style={styles.choices}>
              <TextButton label="Cancel" onPress={() => setConfirming(false)} />
              <TextButton
                label="Start over"
                onPress={() => {
                  setConfirming(false);
                  restartLessons();
                }}
              />
            </View>
          </View>
        ) : (
          <TextButton label="Start all lessons over" onPress={() => setConfirming(true)} />
        )}
      </ScrollView>
    </Screen>
  );
}

function TextButton({ label, onPress }: { readonly label: string; readonly onPress: () => void }) {
  const styles = useStyles();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [styles.textButton, pressed && styles.pressed]}>
      <Text style={styles.textButtonLabel}>{label}</Text>
    </Pressable>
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
    gap: 12,
    paddingHorizontal: Spacing.md,
    paddingBottom: Spacing.xl,
  },
  intro: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    paddingVertical: Spacing.sm,
  },
  introText: {
    flex: 1,
    fontSize: 16,
    lineHeight: 22,
    color: theme.textMuted,
  },
  lesson: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    padding: Spacing.md,
    borderRadius: 20,
    backgroundColor: theme.surface,
  },
  badge: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
  },
  badgeLabel: {
    fontSize: 22,
    fontWeight: '800',
    color: theme.text,
  },
  lessonText: {
    flex: 1,
    gap: 2,
  },
  title: {
    fontSize: 18,
    fontWeight: '800',
    color: theme.text,
  },
  summary: {
    fontSize: 14,
    lineHeight: 19,
    color: theme.textMuted,
  },
  arrow: {
    fontSize: 28,
    color: theme.textMuted,
  },
  suggestion: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: 18,
    backgroundColor: theme.accent,
  },
  suggestionTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: theme.onAccent,
  },
  onSuggestion: {
    color: theme.onAccent,
  },
  suggestionText: {
    fontSize: 14,
    color: theme.onAccent,
  },
  sectionTitle: {
    marginTop: Spacing.md,
    fontSize: 20,
    fontWeight: '800',
    color: theme.text,
  },
  sectionNote: {
    marginTop: -6,
    fontSize: 14,
    color: theme.textMuted,
  },
  confirm: {
    padding: Spacing.md,
    borderRadius: 20,
    backgroundColor: theme.surface,
  },
  choices: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  textButton: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 48,
    paddingHorizontal: Spacing.md,
  },
  textButtonLabel: {
    fontSize: 16,
    fontWeight: '700',
    color: theme.accent,
  },
  pressed: {
    opacity: 0.7,
  },
}));
