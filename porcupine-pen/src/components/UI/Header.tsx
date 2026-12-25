import { Text, View } from 'react-native';

import { Spacing, makeStyles } from '@/constants/theme';

import { ArrowButton } from './ArrowButton';
import { PorcupineIcon } from './PorcupineIcon';
import { SettingsButton } from './SettingsButton';
import { Timer } from './Timer';

interface HeaderProps {
  readonly levelName: string;
  /** Difficulty label shown under the title, if known. */
  readonly difficulty: string | null;
  readonly placed: number;
  readonly total: number;
  readonly elapsedMs: number;
  readonly resumedAt: number | null;
  /** No leaving or settings for a moment (while a win is celebrated). */
  readonly locked: boolean;
  readonly onBack: () => void;
  readonly onOpenSettings: () => void;
}

export function Header({
  levelName,
  difficulty,
  placed,
  total,
  elapsedMs,
  resumedAt,
  locked,
  onBack,
  onOpenSettings,
}: HeaderProps) {
  const styles = useStyles();
  return (
    <View style={styles.container}>
      <View style={styles.titleRow}>
        <ArrowButton direction="back" label="Back" size={48} disabled={locked} onPress={onBack} />
        <Text style={styles.title} accessibilityRole="header" numberOfLines={1}>
          {levelName}
        </Text>
        <SettingsButton disabled={locked} onPress={onOpenSettings} />
      </View>
      <View style={styles.infoRow}>
        <Timer elapsedMs={elapsedMs} resumedAt={resumedAt} />
        {difficulty ? <Text style={styles.difficulty}>{difficulty}</Text> : null}
        <View style={styles.counter} accessible accessibilityLabel={`${placed} of ${total} hedgehogs placed`}>
          <PorcupineIcon size={24} outfit="none" />
          <Text style={styles.count}>
            {placed}/{total}
          </Text>
        </View>
      </View>
    </View>
  );
}

const useStyles = makeStyles((theme) => ({
  container: {
    alignSelf: 'stretch',
    gap: Spacing.xs,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  title: {
    flex: 1,
    fontSize: 22,
    fontWeight: '800',
    color: theme.text,
    textAlign: 'center',
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.xs,
  },
  difficulty: {
    fontSize: 14,
    fontWeight: '700',
    color: theme.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  counter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  count: {
    fontSize: 16,
    fontWeight: '700',
    color: theme.text,
    fontVariant: ['tabular-nums'],
  },
}));
