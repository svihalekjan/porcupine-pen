import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { Icon } from '@/components/UI/Icon';
import { Segmented } from '@/components/UI/Segmented';
import { formatDuration } from '@/core/format';
import { endlessKey } from '@/core/levelRegistry';
import { DIFFICULTIES, DIFFICULTY_LABEL, MODES, type Mode } from '@/core/packs';
import type { Difficulty } from '@/core/types';
import { closestEndless, endlessUnlock } from '@/core/unlock';
import { Shade } from '@/components/UI/Shade';
import { makeStyles, Spacing, useTheme } from '@/constants/theme';
import { useLevelNavigation } from '@/hooks/useLevelNavigation';
import { useProgress } from '@/store/ProgressContext';

import { Section } from './Section';

/** Endless puzzles by size and difficulty; only one line until something is unlocked. */
export function EndlessSection({ mode }: { readonly mode: Mode }) {
  const theme = useTheme();
  const styles = useStyles();
  const navigation = useLevelNavigation();
  const { progress } = useProgress();
  const [chosen, setChosen] = useState<Difficulty | null>(null);
  const endless = closestEndless(progress.completed, mode);
  // Until the player picks one, show a difficulty that is open.
  const difficulty = chosen ?? endless.difficulty;

  if (!endless.unlocked) {
    return (
      <View style={styles.locked} accessible>
        <View style={styles.lockedRow}>
          <Icon name="lock" size={18} color={theme.text} />
          <Text style={styles.lockedTitle}>Endless</Text>
        </View>
        <Text style={styles.lockedText}>
          Solve {endless.needed} levels of one size and difficulty to open it.
          {endless.solved > 0
            ? ` Closest: ${endless.size}×${endless.size} ${DIFFICULTY_LABEL[endless.difficulty]}, ${endless.solved}/${endless.needed}.`
            : ''}
        </Text>
      </View>
    );
  }

  return (
    <Section title="Endless">
      <Segmented
        accessibilityLabel="Endless difficulty"
        options={DIFFICULTIES.map((d) => ({ value: d, label: DIFFICULTY_LABEL[d] }))}
        value={difficulty}
        onChange={setChosen}
      />
      <View style={styles.tiles}>
        {MODES[mode].endlessSizes.map((size) => {
          const { unlocked, solved: towards, needed } = endlessUnlock(progress.completed, mode, size, difficulty);
          const record = progress.endless[endlessKey(mode, size, difficulty)];
          const inProgress = !!record?.currentId;
          const solved = record?.solved ?? 0;
          const status = unlocked
            ? `${inProgress ? 'continue' : 'new puzzle'}, ${solved} solved`
            : `locked, ${towards} of ${needed} levels solved`;
          return (
            <Pressable
              key={size}
              onPress={() => navigation.openEndless(mode, size, difficulty)}
              disabled={!unlocked}
              accessibilityRole="button"
              accessibilityState={{ disabled: !unlocked }}
              accessibilityLabel={`Endless ${size} by ${size}, ${status}`}
              style={({ pressed }) => [styles.tile, !unlocked && styles.tileLocked, pressed && styles.pressed]}>
              <Shade radius={18} />
              <Text style={styles.tileSize}>
                {size}×{size}
              </Text>
              {unlocked ? (
                <Text style={styles.tileAction}>{inProgress ? 'Continue' : 'New'}</Text>
              ) : (
                <Icon name="lock" size={18} color={theme.text} />
              )}
              <Text style={styles.tileStats}>
                {unlocked ? `${solved} solved` : `${towards}/${needed} levels`}
                {unlocked && record?.bestMs != null ? `\nbest ${formatDuration(record.bestMs)}` : ''}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </Section>
  );
}

const useStyles = makeStyles((theme) => ({
  tiles: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  tile: {
    flexGrow: 1,
    flexBasis: '30%',
    minHeight: 96,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    padding: Spacing.sm,
    borderRadius: 18,
    backgroundColor: theme.surface,
    borderWidth: 1,
    borderColor: theme.well,
  },
  tileSize: {
    fontSize: 23,
    fontWeight: '900',
    color: theme.text,
  },
  tileStats: {
    fontSize: 12,
    lineHeight: 16,
    color: theme.textMuted,
    textAlign: 'center',
  },
  tileLocked: {
    opacity: 0.5,
  },
  tileAction: {
    fontSize: 14,
    fontWeight: '700',
    color: theme.accent,
  },
  locked: {
    gap: 2,
    padding: Spacing.md,
    borderRadius: 16,
    backgroundColor: theme.well,
  },
  lockedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  lockedTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: theme.text,
  },
  lockedText: {
    fontSize: 14,
    color: theme.textMuted,
  },
  pressed: {
    opacity: 0.75,
  },
}));
