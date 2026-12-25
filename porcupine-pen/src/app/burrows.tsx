import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ScreenHeader } from '@/components/UI/ScreenHeader';
import { formatDuration } from '@/core/format';
import { burrowLevelId } from '@/core/levelRegistry';
import { DIFFICULTY_LABEL } from '@/core/packs';
import { BURROW_LEVELS } from '@/core/pool/burrows';
import { hasMoves } from '@/core/puzzle';
import { makeStyles, regionColor, Spacing, useTheme } from '@/constants/theme';
import { useLevelNavigation } from '@/hooks/useLevelNavigation';
import { useProgress } from '@/store/ProgressContext';

/** /burrows: the trial levels of the Burrows idea. All are open, in any order. */
export default function BurrowsScreen() {
  const theme = useTheme();
  const styles = useStyles();
  const navigation = useLevelNavigation();
  const { completed, games } = useProgress().progress;

  return (
    <SafeAreaView style={styles.screen}>
      <ScreenHeader title="Burrows (trial)" onBack={navigation.back} />
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={styles.intro}>
          Some gardens are split in two, joined by a tunnel. Both parts are one garden, so they share one hedgehog. All
          other rules stay the same.
        </Text>
        <View style={styles.tiles}>
          {BURROW_LEVELS.map(({ size, difficulty }, i) => {
            const id = burrowLevelId(i + 1);
            const best = completed[id]?.bestMs;
            const started = hasMoves(games[id]?.board ?? []);
            const status = best !== undefined ? `✓ ${formatDuration(best)}` : started ? 'Continue' : 'Play';
            return (
              <Pressable
                key={id}
                onPress={() => navigation.openLevel(id)}
                accessibilityRole="button"
                accessibilityLabel={`Burrows ${i + 1}, ${size} by ${size}, ${DIFFICULTY_LABEL[difficulty]}, ${
                  best !== undefined ? `solved in ${formatDuration(best)}` : started ? 'in progress' : 'not solved'
                }`}
                style={({ pressed }) => [
                  styles.tile,
                  { backgroundColor: regionColor(theme, i) },
                  pressed && styles.pressed,
                ]}>
                <Text style={styles.number}>{i + 1}</Text>
                <Text style={styles.detail}>
                  {size}×{size} · {DIFFICULTY_LABEL[difficulty]}
                </Text>
                <Text style={styles.status}>{status}</Text>
              </Pressable>
            );
          })}
        </View>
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
    gap: Spacing.md,
    paddingHorizontal: Spacing.md,
    paddingBottom: Spacing.xl,
  },
  intro: {
    fontSize: 16,
    lineHeight: 22,
    color: theme.textMuted,
  },
  tiles: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  tile: {
    flexGrow: 1,
    flexBasis: '45%',
    alignItems: 'center',
    gap: 2,
    paddingVertical: 12,
    borderRadius: 18,
    borderWidth: 2,
    borderColor: theme.penBorder,
  },
  number: {
    fontSize: 24,
    fontWeight: '900',
    color: theme.text,
  },
  detail: {
    fontSize: 14,
    fontWeight: '600',
    color: theme.text,
  },
  status: {
    fontSize: 15,
    fontWeight: '800',
    color: theme.text,
    fontVariant: ['tabular-nums'],
  },
  pressed: {
    opacity: 0.7,
  },
}));
