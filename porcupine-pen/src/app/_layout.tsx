import { useMemo } from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ActivityIndicator, View } from 'react-native';

import { CrashScreen } from '@/components/UI/CrashScreen';
import { SquadContext } from '@/components/UI/CharacterIcon';
import { THEMES, ThemeContext } from '@/constants/theme';
import { squadOf } from '@/core/characters';
import { unlockedCharacters } from '@/core/rewards';
import { useReminderPlan } from '@/hooks/useReminder';
import { useToday } from '@/hooks/useToday';
import { ProgressProvider, useProgress } from '@/store/ProgressContext';

// When a screen crashes, only that screen is replaced: the saved progress stays loaded.
export const unstable_settings = {
  screenErrorBoundary: CrashScreen,
};

export default function RootLayout() {
  return (
    <ProgressProvider>
      <ThemedApp />
    </ProgressProvider>
  );
}

/** Provides the chosen theme and waits for saved progress before showing any screen. */
function ThemedApp() {
  const { ready, progress } = useProgress();
  const theme = THEMES[progress.settings.theme];
  const today = useToday();
  useReminderPlan(progress, ready, today);
  const { completed, endless, lessonsDone, graduated, settings } = progress;
  // Counting every solved puzzle is only worth it when one was solved, not on every move.
  const unlocked = useMemo(
    () => unlockedCharacters({ completed, endless, lessonsDone, graduated }, today),
    [completed, endless, lessonsDone, graduated, today],
  );
  const squad = useMemo(() => squadOf(unlocked, settings.benched), [unlocked, settings.benched]);

  return (
    <ThemeContext value={theme}>
      <SquadContext value={squad}>
          <StatusBar style={theme.dark ? 'light' : 'dark'} />
          {ready ? (
            <Stack
              screenOptions={{
                headerShown: false,
                contentStyle: { backgroundColor: theme.background },
              }}>
              {/*
                No edge-swipe "back" on the game screen: dragging across the board
                from the left edge must mark cells, not leave the puzzle.
                The ‹ button still goes back.
              */}
              <Stack.Screen name="play/[id]" options={{ gestureEnabled: false }} />
              <Stack.Screen name="academy/[lesson]" options={{ gestureEnabled: false }} />
              <Stack.Screen name="practice/[trick]" options={{ gestureEnabled: false }} />
            </Stack>
          ) : (
            <View
              style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: theme.background }}>
              <ActivityIndicator color={theme.accent} accessibilityLabel="Loading your progress" />
            </View>
          )}
      </SquadContext>
    </ThemeContext>
  );
}
