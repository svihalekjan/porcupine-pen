import { StyleSheet, Text, View } from 'react-native';

import { Palette, Spacing } from '@/constants/theme';

interface HeaderProps {
  readonly levelName: string;
  readonly placed: number;
  readonly total: number;
}

export function Header({ levelName, placed, total }: HeaderProps) {
  return (
    <View style={styles.container}>
      <Text style={styles.title} accessibilityRole="header">
        Porcupine Pen
      </Text>
      <View style={styles.row}>
        <Text style={styles.level}>{levelName}</Text>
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
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: Palette.text,
    textAlign: 'center',
  },
  row: {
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
