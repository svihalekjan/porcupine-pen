import { Pressable, Text, View } from 'react-native';

import { makeStyles, Spacing } from '@/constants/theme';

interface ScreenHeaderProps {
  readonly title: string;
  readonly onBack: () => void;
}

/** A back button and a title, for simple screens. */
export function ScreenHeader({ title, onBack }: ScreenHeaderProps) {
  const styles = useStyles();
  return (
    <View style={styles.header}>
      <Pressable
        onPress={onBack}
        accessibilityRole="button"
        accessibilityLabel="Back"
        hitSlop={8}
        style={({ pressed }) => [styles.back, pressed && styles.pressed]}>
        <Text style={styles.glyph}>‹</Text>
      </Pressable>
      <Text style={styles.title} accessibilityRole="header" numberOfLines={1}>
        {title}
      </Text>
    </View>
  );
}

const useStyles = makeStyles((theme) => ({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    padding: Spacing.sm,
  },
  back: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 22,
  },
  glyph: {
    fontSize: 38,
    lineHeight: 42,
    marginTop: -4,
    color: theme.textMuted,
  },
  title: {
    flex: 1,
    fontSize: 24,
    fontWeight: '800',
    color: theme.text,
  },
  pressed: {
    backgroundColor: theme.well,
  },
}));
