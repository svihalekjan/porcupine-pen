import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Mascot } from '@/components/UI/Mascot';
import { ScreenHeader } from '@/components/UI/ScreenHeader';
import { LESSONS } from '@/core/academy';
import { makeStyles, regionColor, Spacing, useTheme } from '@/constants/theme';
import { useLevelNavigation } from '@/hooks/useLevelNavigation';
import { useProgress } from '@/store/ProgressContext';

/** /academy: the list of lessons. Any lesson can be opened, in any order. */
export default function AcademyScreen() {
  const theme = useTheme();
  const styles = useStyles();
  const navigation = useLevelNavigation();
  const { lessonsDone } = useProgress().progress;
  const allDone = LESSONS.every((lesson) => lessonsDone.includes(lesson.id));

  return (
    <SafeAreaView style={styles.screen}>
      <ScreenHeader title="Porcupine Academy" onBack={navigation.back} />
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.intro}>
          <Mascot size={72} mood={allDone ? 'happy' : 'calm'} hops={2} delayMs={300} />
          <Text style={styles.introText}>
            {allDone
              ? 'You know all the tricks! Come back any time to practise.'
              : 'Learn the tricks behind every puzzle. Each lesson takes about a minute.'}
          </Text>
        </View>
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
      </ScrollView>
    </SafeAreaView>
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
    borderWidth: 1,
    borderColor: theme.well,
  },
  badge: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
    borderWidth: 2,
    borderColor: theme.penBorder,
  },
  badgeLabel: {
    fontSize: 22,
    fontWeight: '900',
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
  pressed: {
    opacity: 0.7,
  },
}));
