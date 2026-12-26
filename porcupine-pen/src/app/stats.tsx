import { useMemo, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';

import { Mascot } from '@/components/UI/Mascot';
import { ScreenHeader } from '@/components/UI/ScreenHeader';
import { Segmented } from '@/components/UI/Segmented';
import { formatDuration } from '@/core/format';
import { DIFFICULTIES, DIFFICULTY_LABEL, MODE_LIST, MODES, type Mode } from '@/core/packs';
import { computeStats, type Summary } from '@/core/stats';
import { computeStreak, onTimeIds } from '@/core/streak';
import type { Difficulty } from '@/core/types';
import { Screen } from '@/components/UI/Screen';
import { makeStyles, Spacing } from '@/constants/theme';
import { useLevelNavigation } from '@/hooks/useLevelNavigation';
import { useToday } from '@/hooks/useToday';
import { useProgress } from '@/store/ProgressContext';

const time = (ms: number | null) => (ms === null ? '–' : formatDuration(ms));

/** /stats: what was solved, how fast, and how often without hints. */
export default function StatsScreen() {
  const styles = useStyles();
  const today = useToday();
  const navigation = useLevelNavigation();
  const { completed, endless, settings } = useProgress().progress;
  const { relaxed } = settings;
  const [mode, setMode] = useState<Mode>('classic');
  const [difficulty, setDifficulty] = useState<Difficulty | 'all'>('all');
  const stats = useMemo(() => computeStats({ completed, endless }), [completed, endless]);
  const streak = computeStreak(onTimeIds(completed), today);
  const { daily, levels, endless: endlessRows } = stats.byMode[mode];

  return (
    <Screen style={styles.screen}>
      <ScreenHeader title="Statistics" onBack={navigation.back} />
      {stats.solved === 0 ? (
        <View style={styles.empty}>
          <Mascot size={110} mood="asleep" />
          <Text style={styles.emptyText}>Nothing here yet. Solve your first puzzle and your numbers will show up.</Text>
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.scroll}>
          <View style={styles.tiles}>
            <Tile value={stats.solved} label="puzzles solved" />
            <Tile value={stats.withoutHints} label="without hints*" />
            <Tile value={streak.current} label="day streak" />
            <Tile value={streak.best} label="best streak" />
          </View>
          <Text style={styles.note}>
            * Levels and dailies.
            {stats.hintsUnknown > 0
              ? ` ${stats.hintsUnknown} solved before hints were counted ${stats.hintsUnknown === 1 ? 'isn’t' : 'aren’t'} included.`
              : ''}
          </Text>

          <Segmented
            accessibilityLabel="Game mode"
            options={MODE_LIST.map((m) => ({ value: m, label: MODES[m].label }))}
            value={mode}
            onChange={setMode}
          />

          <Card title="Levels">
            <Segmented
              accessibilityLabel="Difficulty"
              options={[
                { value: 'all', label: 'All' },
                ...DIFFICULTIES.map((d) => ({ value: d, label: DIFFICULTY_LABEL[d] })),
              ]}
              value={difficulty}
              onChange={setDifficulty}
            />
            <Row cells={summaryHead(relaxed)} head />
            {levels.map(({ size, total, by }) => (
              <SummaryRow key={size} label={`${size}×${size}`} summary={difficulty === 'all' ? total : by[difficulty]} relaxed={relaxed} />
            ))}
          </Card>

          {mode !== 'burrows' || daily.solved > 0 ? (
            <Card title={mode === 'burrows' ? 'Sunday puzzles' : 'Daily puzzles'}>
              <Row cells={summaryHead(relaxed)} head />
              <SummaryRow label={MODES[mode].label} summary={daily} relaxed={relaxed} />
            </Card>
          ) : null}

          {endlessRows.length > 0 ? (
            <Card title="Endless">
              <Row cells={relaxed ? ['', '', 'Solved'] : ['', '', 'Solved', 'Best']} head />
              {endlessRows.map((row) => (
                <Row
                  key={`${row.size}-${row.difficulty}`}
                  cells={[
                    `${row.size}×${row.size}`,
                    DIFFICULTY_LABEL[row.difficulty],
                    String(row.solved),
                    ...(relaxed ? [] : [time(row.bestMs)]),
                  ]}
                />
              ))}
            </Card>
          ) : null}
          {relaxed ? null : (
            <Text style={styles.note}>Average is the average of your best time on each puzzle.</Text>
          )}
        </ScrollView>
      )}
    </Screen>
  );
}

function Tile({ value, label }: { readonly value: number; readonly label: string }) {
  const styles = useStyles();
  return (
    <View style={styles.tile} accessible accessibilityLabel={`${value} ${label.replace('*', '')}`}>
      <Text style={styles.tileValue}>{value}</Text>
      <Text style={styles.tileLabel}>{label}</Text>
    </View>
  );
}

function Card({ title, children }: { readonly title: string; readonly children: React.ReactNode }) {
  const styles = useStyles();
  return (
    <View style={styles.card}>
      <Text style={styles.cardTitle} accessibilityRole="header">
        {title}
      </Text>
      {children}
    </View>
  );
}

/** The columns of a `SummaryRow`; Relaxed has none for times. */
function summaryHead(relaxed: boolean): readonly string[] {
  return relaxed ? ['', 'Solved', 'No hints'] : ['', 'Solved', 'Best', 'Average', 'No hints'];
}

interface SummaryRowProps {
  readonly label: string;
  readonly summary: Summary;
  readonly relaxed: boolean;
}

function SummaryRow({ label, summary, relaxed }: SummaryRowProps) {
  const { solved, bestMs, averageMs, withoutHints } = summary;
  const times = relaxed ? [] : [time(bestMs), time(averageMs)];
  return (
    <Row
      cells={[label, String(solved), ...times, solved > 0 ? String(withoutHints) : '–']}
      faded={solved === 0}
      spoken={
        solved === 0
          ? `${label}: none solved`
          : `${label}: ${solved} solved, ${relaxed ? '' : `best ${time(bestMs)}, average ${time(averageMs)}, `}${withoutHints} without hints`
      }
    />
  );
}

interface RowProps {
  readonly cells: readonly string[];
  readonly head?: boolean;
  readonly faded?: boolean;
  /** For screen readers, which would otherwise read bare numbers. */
  readonly spoken?: string;
}

function Row({ cells, head, faded, spoken }: RowProps) {
  const styles = useStyles();
  return (
    <View style={[styles.row, !head && styles.rowLine, faded && styles.faded]} accessible accessibilityLabel={spoken}>
      {cells.map((cell, i) => (
        <Text key={i} style={[styles.cell, i === 0 && styles.cellFirst, head && styles.cellHead]}>
          {cell}
        </Text>
      ))}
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
    gap: Spacing.md,
    paddingHorizontal: Spacing.md,
    paddingBottom: Spacing.xl,
  },
  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.md,
    padding: Spacing.xl,
  },
  emptyText: {
    maxWidth: 300,
    fontSize: 16,
    lineHeight: 22,
    textAlign: 'center',
    color: theme.textMuted,
  },
  tiles: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  tile: {
    flexGrow: 1,
    flexBasis: '45%',
    alignItems: 'center',
    paddingVertical: 12,
    borderRadius: 18,
    backgroundColor: theme.surface,
  },
  tileValue: {
    fontSize: 28,
    fontWeight: '900',
    color: theme.accent,
    fontVariant: ['tabular-nums'],
  },
  tileLabel: {
    fontSize: 13,
    color: theme.textMuted,
  },
  note: {
    marginTop: -Spacing.sm,
    fontSize: 13,
    lineHeight: 18,
    color: theme.textMuted,
  },
  card: {
    gap: Spacing.sm,
    padding: Spacing.md,
    borderRadius: 20,
    backgroundColor: theme.surface,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: theme.text,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  rowLine: {
    paddingTop: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: theme.well,
  },
  faded: {
    opacity: 0.5,
  },
  cell: {
    flex: 1,
    fontSize: 15,
    textAlign: 'right',
    color: theme.text,
    fontVariant: ['tabular-nums'],
  },
  cellFirst: {
    textAlign: 'left',
    fontWeight: '800',
  },
  cellHead: {
    fontSize: 12,
    fontWeight: '600',
    color: theme.textMuted,
  },
}));
