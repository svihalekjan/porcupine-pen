import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Palette, Spacing } from '@/constants/theme';

import { Timer } from './Timer';

interface HeaderProps {
  readonly levelName: string;
  readonly placed: number;
  readonly total: number;
  readonly elapsedMs: number;
  readonly resumedAt: number | null;
  readonly onOpenSettings: () => void;
}

export function Header({ levelName, placed, total, elapsedMs, resumedAt, onOpenSettings }: HeaderProps) {
  return (
    <View style={styles.container}>
      <View style={styles.titleRow}>
        <View style={styles.side} />
        <Text style={styles.title} accessibilityRole="header">
          Porcupine Pen
        </Text>
        <Pressable
          onPress={onOpenSettings}
          accessibilityRole="button"
          accessibilityLabel="Settings"
          hitSlop={8}
          style={({ pressed }) => [styles.side, styles.settings, pressed && styles.pressed]}>
          <Text style={styles.settingsGlyph}>⚙︎</Text>
        </Pressable>
      </View>
      <View style={styles.infoRow}>
        <Text style={styles.level}>{levelName}</Text>
        <Timer elapsedMs={elapsedMs} resumedAt={resumedAt} />
        <Text style={styles.count} accessibilityLabel={`${placed} of ${total} porcupines placed`}>
          🦔 {placed}/{total}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignSelf: 'stretch',
    gap: Spacing.xs,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  side: {
    width: 44,
    height: 44,
  },
  title: {
    flex: 1,
    fontSize: 28,
    fontWeight: '800',
    color: Palette.text,
    textAlign: 'center',
  },
  settings: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 22,
  },
  settingsGlyph: {
    fontSize: 24,
    color: Palette.textMuted,
  },
  pressed: {
    backgroundColor: Palette.well,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  level: {
    fontSize: 16,
    fontWeight: '600',
    color: Palette.textMuted,
  },
  count: {
    fontSize: 16,
    fontWeight: '700',
    color: Palette.text,
    fontVariant: ['tabular-nums'],
  },
});
