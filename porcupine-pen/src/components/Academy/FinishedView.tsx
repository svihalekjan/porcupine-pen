import type { ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';

import { Mascot } from '@/components/UI/Mascot';
import { makeStyles, Spacing } from '@/constants/theme';
import { useReaderFocus } from '@/hooks/useScreenReader';

interface Action {
  readonly label: string;
  readonly onPress: () => void;
}

interface FinishedViewProps {
  readonly title: string;
  readonly body: string;
  /** What to go on with, if anything. */
  readonly primary: Action | null;
  /** The way back; the main button when there is nothing to go on with. */
  readonly back: Action;
  readonly children?: ReactNode;
}

/** The end of a lesson or a round of practice. */
export function FinishedView({ title, body, primary, back, children }: FinishedViewProps) {
  const styles = useStyles();
  const heading = useReaderFocus(true);
  return (
    <View style={styles.finished}>
      <Mascot size={130} mood="happy" hops={3} delayMs={150} />
      <Text ref={heading} style={styles.title} accessibilityRole="header">
        {title}
      </Text>
      <Text style={styles.body}>{body}</Text>
      {children}
      {primary ? (
        <Pressable
          onPress={primary.onPress}
          accessibilityRole="button"
          style={({ pressed }) => [styles.primary, pressed && styles.pressed]}>
          <Text style={styles.primaryLabel}>{primary.label}</Text>
        </Pressable>
      ) : null}
      <Pressable
        onPress={back.onPress}
        accessibilityRole="button"
        style={({ pressed }) => [primary ? styles.secondary : styles.primary, pressed && styles.pressed]}>
        <Text style={primary ? styles.secondaryLabel : styles.primaryLabel}>{back.label}</Text>
      </Pressable>
    </View>
  );
}

const useStyles = makeStyles((theme) => ({
  finished: {
    flex: 1,
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    maxWidth: 420,
    gap: Spacing.md,
    padding: Spacing.lg,
  },
  title: {
    fontSize: 30,
    fontWeight: '800',
    color: theme.text,
  },
  body: {
    fontSize: 16,
    lineHeight: 22,
    color: theme.textMuted,
    textAlign: 'center',
  },
  primary: {
    alignSelf: 'stretch',
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
    backgroundColor: theme.accent,
  },
  primaryLabel: {
    fontSize: 17,
    fontWeight: '700',
    color: theme.onAccent,
  },
  secondary: {
    alignSelf: 'stretch',
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: theme.accent,
  },
  pressed: {
    opacity: 0.7,
  },
}));
