import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ActivityIndicator, View } from 'react-native';

import { CrashScreen } from '@/components/UI/CrashScreen';
import { CoatContext, OutfitContext } from '@/components/UI/PorcupineIcon';
import { THEMES, ThemeContext } from '@/constants/theme';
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

  return (
    <ThemeContext value={theme}>
      <OutfitContext value={progress.settings.outfit}>
        <CoatContext value={progress.settings.coat}>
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
            </Stack>
          ) : (
            <View
              style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: theme.background }}>
              <ActivityIndicator color={theme.accent} accessibilityLabel="Loading your progress" />
            </View>
          )}
        </CoatContext>
      </OutfitContext>
    </ThemeContext>
  );
}
