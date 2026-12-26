import { Pressable, Text } from 'react-native';

import { Shade } from '@/components/UI/Shade';
import { makeStyles, Spacing } from '@/constants/theme';

interface LinkCardProps {
  readonly title: string;
  /** Short progress at the end, e.g. "3/7". */
  readonly status?: string;
  /** What a screen reader says, if the title isn't enough. */
  readonly label?: string;
  /** Draws attention to it with a coloured border. */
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
      style={({ pressed }) => [styles.link, highlighted && styles.linkOpen, pressed && styles.pressed]}>
      <Shade radius={16} />
      <Text style={styles.linkTitle} numberOfLines={1} adjustsFontSizeToFit>
        {title}
      </Text>
      {status ? <Text style={styles.linkStatus}>{status}</Text> : null}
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
    borderWidth: 1,
    borderColor: theme.well,
  },
  linkOpen: {
    borderColor: theme.accent,
  },
  linkStatus: {
    fontSize: 14,
    color: theme.textMuted,
  },
  linkTitle: {
    flex: 1,
    fontSize: 16,
    fontWeight: '800',
    color: theme.text,
  },
  pressed: {
    opacity: 0.75,
  },
}));
