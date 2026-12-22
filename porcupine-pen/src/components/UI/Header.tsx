import { Pressable, Text, View } from 'react-native';

import { Spacing, makeStyles } from '@/constants/theme';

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
        <IconButton glyph="‹" label="Back" onPress={onBack} large />
        <Text style={styles.title} accessibilityRole="header" numberOfLines={1}>
          {levelName}
        </Text>
        <IconButton glyph="⚙︎" label="Settings" onPress={onOpenSettings} />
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

interface IconButtonProps {
  readonly glyph: string;
  readonly label: string;
  readonly onPress: () => void;
  readonly large?: boolean;
}

function IconButton({ glyph, label, onPress, large }: IconButtonProps) {
  const styles = useStyles();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={8}
      style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]}>
      <Text style={[styles.iconGlyph, large && styles.iconGlyphLarge]}>{glyph}</Text>
    </Pressable>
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
  iconButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 22,
  },
  iconGlyph: {
    fontSize: 24,
    color: theme.textMuted,
  },
  iconGlyphLarge: {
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
