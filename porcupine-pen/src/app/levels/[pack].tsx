import { useLocalSearchParams } from 'expo-router';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PACK_DATA } from '@/core/packData';
import {
  bandOf,
  DIFFICULTIES,
  DIFFICULTY_LABEL,
  LEVELS_PER_PACK,
  MODES,
  packLevelId,
  packTitle,
  type Mode,
} from '@/core/packs';
import { makeStyles, Spacing } from '@/constants/theme';
import { useLevelNavigation } from '@/hooks/useLevelNavigation';
import { useProgress } from '@/store/ProgressContext';

const PACK_PATTERN = /^(classic|twins)-(\d{1,2})$/;

/** /levels/<mode>-<size>: the 30 levels of one pack, grouped by difficulty. */
export default function PackScreen() {
  const { pack } = useLocalSearchParams<{ pack: string }>();
  const styles = useStyles();
  const navigation = useLevelNavigation();
  const { progress } = useProgress();

  const match = PACK_PATTERN.exec(pack);
  const mode = match?.[1] as Mode | undefined;
  const size = Number(match?.[2]);
  if (!mode || !PACK_DATA[pack]) {
    return (
      <SafeAreaView style={styles.screen}>
        <Text style={styles.title}>This level pack doesn’t exist.</Text>
      </SafeAreaView>
    );
  }

  const ids = Array.from({ length: LEVELS_PER_PACK }, (_, i) => packLevelId(mode, size, i + 1));
  const solvedCount = ids.filter((id) => progress.completed[id]).length;

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.header}>
        <Pressable
          onPress={navigation.back}
          accessibilityRole="button"
          accessibilityLabel="Back"
          hitSlop={8}
          style={({ pressed }) => [styles.back, pressed && styles.pressedWell]}>
          <Text style={styles.backGlyph}>‹</Text>
        </Pressable>
        <View style={styles.headerText}>
          <Text style={styles.title} accessibilityRole="header">
            {packTitle(mode, size)}
          </Text>
          <Text style={styles.subtitle}>
            {solvedCount} / {LEVELS_PER_PACK} solved · {MODES[mode].quota === 2 ? 'two' : 'one'} per row, column and pen
          </Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        {DIFFICULTIES.map((difficulty) => (
          <View key={difficulty} style={styles.section}>
            <Text style={styles.sectionTitle}>{DIFFICULTY_LABEL[difficulty]}</Text>
            <View style={styles.grid}>
              {ids.map((id, i) => {
                const n = i + 1;
                if (bandOf(n) !== difficulty) return null;
                const solved = !!progress.completed[id];
                const started = !solved && (progress.games[id]?.board.some((c) => c !== 'empty') ?? false);
                return (
                  <Pressable
                    key={id}
                    onPress={() => navigation.openLevel(id)}
                    accessibilityRole="button"
                    accessibilityLabel={`Level ${n}${solved ? ', solved' : started ? ', in progress' : ''}`}
                    style={({ pressed }) => [
                      styles.tile,
                      solved && styles.tileSolved,
                      pressed && styles.pressed,
                    ]}>
                    <Text style={[styles.tileNumber, solved && styles.tileNumberSolved]}>{n}</Text>
                    <Text style={[styles.tileMark, solved && styles.tileNumberSolved]}>
                      {solved ? '✓' : started ? '•' : ' '}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const useStyles = makeStyles((theme) => ({
  screen: {
    flex: 1,
    backgroundColor: theme.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.sm,
  },
  back: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 22,
  },
  backGlyph: {
    fontSize: 38,
    lineHeight: 42,
    marginTop: -4,
    color: theme.textMuted,
  },
  headerText: {
    flex: 1,
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    color: theme.text,
  },
  subtitle: {
    fontSize: 14,
    color: theme.textMuted,
  },
  scroll: {
    alignSelf: 'center',
    width: '100%',
    maxWidth: 520,
    padding: Spacing.md,
    gap: Spacing.lg,
  },
  section: {
    gap: Spacing.sm,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: theme.text,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  tile: {
    width: '18%',
    flexGrow: 1,
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
    backgroundColor: theme.surface,
    borderWidth: 1,
    borderColor: theme.well,
  },
  tileSolved: {
    backgroundColor: theme.accent,
    borderColor: theme.accent,
  },
  tileNumber: {
    fontSize: 20,
    fontWeight: '800',
    color: theme.text,
  },
  tileNumberSolved: {
    color: theme.onAccent,
  },
  tileMark: {
    fontSize: 13,
    lineHeight: 15,
    fontWeight: '800',
    color: theme.accent,
  },
  pressed: {
    opacity: 0.7,
  },
  pressedWell: {
    backgroundColor: theme.well,
  },
}));
