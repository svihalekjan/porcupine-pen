import { Pressable, Text, View } from 'react-native';

import { Spacing, makeStyles } from '@/constants/theme';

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
  onBack,
  onOpenSettings,
}: HeaderProps) {
  const styles = useStyles();
  return (
    <View style={styles.container}>
      <View style={styles.titleRow}>
        <Pressable
          onPress={onBack}
          accessibilityRole="button"
          accessibilityLabel="Back"
          hitSlop={8}
          style={({ pressed }) => [styles.back, pressed && styles.pressed]}>
          <Text style={styles.backGlyph}>‹</Text>
        </Pressable>
        <Text style={styles.title} accessibilityRole="header" numberOfLines={1}>
          {levelName}
        </Text>
        <SettingsButton onPress={onOpenSettings} />
      </View>
      <View style={styles.infoRow}>
        <Timer elapsedMs={elapsedMs} resumedAt={resumedAt} />
        {difficulty ? <Text style={styles.difficulty}>{difficulty}</Text> : null}
        <Text style={styles.count} accessibilityLabel={`${placed} of ${total} porcupines placed`}>
          🦔 {placed}/{total}
        </Text>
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
  back: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 24,
  },
  backGlyph: {
    color: theme.textMuted,
    fontSize: 38,
    lineHeight: 42,
    marginTop: -4,
  },
  pressed: {
    backgroundColor: theme.well,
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
  count: {
    fontSize: 16,
    fontWeight: '700',
    color: theme.text,
    fontVariant: ['tabular-nums'],
  },
}));
