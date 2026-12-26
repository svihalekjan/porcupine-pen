import { Pressable, Text } from 'react-native';

import { makeStyles, Spacing } from '@/constants/theme';

interface LinkCardProps {
  readonly title: string;
  /** Short progress at the end, e.g. "3/7". */
  readonly status?: string;
  /** What a screen reader says, if the title isn't enough. */
  readonly label?: string;
  /** Draws attention to it with a coloured status. */
  readonly highlighted?: boolean;
  readonly onPress: () => void;
}

/** A small card on Home that leads to another screen. */
export function LinkCard({ title, status, label = title, highlighted = false, onPress }: LinkCardProps) {
  const styles = useStyles();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [styles.link, pressed && styles.pressed]}>
      <Text style={styles.linkTitle} numberOfLines={1} adjustsFontSizeToFit>
        {title}
      </Text>
      {status ? <Text style={[styles.linkStatus, highlighted && styles.statusOpen]}>{status}</Text> : null}
    </Pressable>
  );
}

const useStyles = makeStyles((theme) => ({
  link: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    minHeight: 46,
    paddingHorizontal: 12,
    borderRadius: 16,
    backgroundColor: theme.surface,
  },
  linkStatus: {
    fontSize: 14,
    color: theme.textMuted,
  },
  statusOpen: {
    fontWeight: '700',
    color: theme.accent,
  },
  linkTitle: {
    flex: 1,
    fontSize: 16,
    fontWeight: '700',
    color: theme.text,
  },
  pressed: {
    opacity: 0.75,
  },
}));
