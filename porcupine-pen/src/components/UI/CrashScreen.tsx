import { usePathname, type ErrorBoundaryProps } from 'expo-router';
import { Pressable, Text } from 'react-native';

import { makeStyles, Spacing } from '@/constants/theme';
import { useLevelNavigation } from '@/hooks/useLevelNavigation';

import { Mascot } from './Mascot';
import { Screen } from './Screen';
import { Shade } from './Shade';

/** Shown in place of a screen that failed, with a way out. */
export function CrashScreen({ retry }: ErrorBoundaryProps) {
  const styles = useStyles();
  const navigation = useLevelNavigation();
  const isHome = usePathname() === '/';
  return (
    <Screen style={styles.screen}>
      <Mascot size={110} mood="asleep" />
      <Text style={styles.title} accessibilityRole="header">
        Something went wrong
      </Text>
      <Text style={styles.text}>This screen couldn’t be shown. Your progress is safe.</Text>
      <Pressable
        onPress={() => void retry()}
        accessibilityRole="button"
        style={({ pressed }) => [styles.button, pressed && styles.pressed]}>
        <Shade radius={14} lit />
        <Text style={styles.buttonLabel}>Try again</Text>
      </Pressable>
      {isHome ? null : (
        <Pressable
          onPress={navigation.home}
          accessibilityRole="button"
          style={({ pressed }) => [styles.link, pressed && styles.pressed]}>
          <Text style={styles.linkLabel}>Back to menu</Text>
        </Pressable>
      )}
    </Screen>
  );
}

const useStyles = makeStyles((theme) => ({
  screen: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.md,
    padding: Spacing.lg,
    backgroundColor: theme.background,
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    color: theme.text,
  },
  text: {
    fontSize: 16,
    lineHeight: 22,
    color: theme.textMuted,
    textAlign: 'center',
  },
  button: {
    minHeight: 50,
    minWidth: 220,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
    backgroundColor: theme.accent,
  },
  buttonLabel: {
    fontSize: 17,
    fontWeight: '700',
    color: theme.onAccent,
  },
  link: {
    minHeight: 48,
    justifyContent: 'center',
    paddingHorizontal: Spacing.md,
  },
  linkLabel: {
    fontSize: 16,
    fontWeight: '700',
    color: theme.accent,
  },
  pressed: {
    opacity: 0.7,
  },
}));
