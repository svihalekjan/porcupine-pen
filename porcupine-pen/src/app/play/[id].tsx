import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, Text } from 'react-native';

import { GameScreen } from '@/components/Game/GameScreen';
import { isInstant, resolveLevel } from '@/core/levelRegistry';
import type { LevelDefinition } from '@/core/types';
import { Screen } from '@/components/UI/Screen';
import { Shade } from '@/components/UI/Shade';
import { makeStyles, Spacing, useTheme } from '@/constants/theme';
import { useLevelNavigation } from '@/hooks/useLevelNavigation';

/**
 * /play/<level id>: rebuilds the level from its id and shows it.
 * Generated levels (daily, endless) are built after a first frame with a
 * spinner, so the screen never appears frozen while a big board is generated.
 */
export default function PlayRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const theme = useTheme();
  const styles = useStyles();
  const navigation = useLevelNavigation();
  const [generated, setGenerated] = useState<{ id: string; level: LevelDefinition | null } | null>(null);
  const instant = isInstant(id);
  // undefined = still generating, null = not a valid level.
  const level = instant ? resolveLevel(id) : generated?.id === id ? generated.level : undefined;

  useEffect(() => {
    if (instant) return;
    // Let the spinner render first, then generate.
    const timer = setTimeout(() => setGenerated({ id, level: resolveLevel(id) }), 50);
    return () => clearTimeout(timer);
  }, [id, instant]);

  if (level === undefined) {
    return (
      <Screen style={styles.screen}>
        <ActivityIndicator color={theme.accent} accessibilityLabel="Preparing puzzle" />
        <Text style={styles.muted}>Preparing your puzzle…</Text>
      </Screen>
    );
  }
  if (!level) {
    return (
      <Screen style={styles.screen}>
        <Text style={styles.message}>This puzzle couldn’t be found.</Text>
        <Pressable onPress={navigation.back} accessibilityRole="button" style={styles.button}>
          <Shade radius={14} lit />
          <Text style={styles.buttonLabel}>Go back</Text>
        </Pressable>
      </Screen>
    );
  }
  // `key` gives every level fresh game state, also when one replaces another.
  return <GameScreen key={level.id} level={level} />;
}

const useStyles = makeStyles((theme) => ({
  screen: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.md,
    backgroundColor: theme.background,
  },
  muted: {
    fontSize: 15,
    color: theme.textMuted,
  },
  message: {
    fontSize: 17,
    color: theme.text,
  },
  button: {
    minHeight: 48,
    paddingHorizontal: Spacing.lg,
    justifyContent: 'center',
    borderRadius: 14,
    backgroundColor: theme.accent,
  },
  buttonLabel: {
    fontSize: 16,
    fontWeight: '700',
    color: theme.onAccent,
  },
}));
