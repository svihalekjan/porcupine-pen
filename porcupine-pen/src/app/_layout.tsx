import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { Palette } from '@/constants/theme';
import { ProgressProvider, useProgress } from '@/store/ProgressContext';

export default function RootLayout() {
  return (
    <ProgressProvider>
      <StatusBar style="dark" />
      <Screens />
    </ProgressProvider>
  );
}

/** Waits for saved progress before showing any screen, so nothing flashes empty. */
function Screens() {
  const { ready } = useProgress();
  if (!ready) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator color={Palette.accent} accessibilityLabel="Loading your progress" />
      </View>
    );
  }
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: Palette.background },
      }}
    />
  );
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Palette.background,
  },
});
