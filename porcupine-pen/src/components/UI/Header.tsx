import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Palette, Spacing } from '@/constants/theme';

import { Timer } from './Timer';

interface HeaderProps {
  readonly levelName: string;
  readonly placed: number;
  readonly total: number;
  readonly elapsedMs: number;
  readonly resumedAt: number | null;
  readonly onBack: () => void;
  readonly onOpenSettings: () => void;
}

export function Header({
  levelName,
  placed,
  total,
  elapsedMs,
  resumedAt,
  onBack,
  onOpenSettings,
}: HeaderProps) {
  return (
    <View style={styles.container}>
      <View style={styles.titleRow}>
        <IconButton glyph="‹" label="Back to home" onPress={onBack} large />
        <Text style={styles.title} accessibilityRole="header" numberOfLines={1}>
          {levelName}
        </Text>
        <IconButton glyph="⚙︎" label="Settings" onPress={onOpenSettings} />
      </View>
      <View style={styles.infoRow}>
        <Timer elapsedMs={elapsedMs} resumedAt={resumedAt} />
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

const styles = StyleSheet.create({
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
    color: Palette.text,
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
    color: Palette.textMuted,
  },
  iconGlyphLarge: {
    fontSize: 38,
    lineHeight: 42,
    marginTop: -4,
  },
  pressed: {
    backgroundColor: Palette.well,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.xs,
  },
  count: {
    fontSize: 16,
    fontWeight: '700',
    color: Palette.text,
    fontVariant: ['tabular-nums'],
  },
});
