import { useLocalSearchParams } from 'expo-router';
import { Pressable, StyleSheet, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { GameScreen } from '@/components/Game/GameScreen';
import { resolveLevel } from '@/core/levelRegistry';
import { Palette, Spacing } from '@/constants/theme';
import { useLevelNavigation } from '@/hooks/useLevelNavigation';

/** /play/<level id>: rebuilds the level from its id and shows it. */
export default function PlayRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const level = resolveLevel(id);
  const navigation = useLevelNavigation();

  if (!level) {
    return (
      <SafeAreaView style={styles.screen}>
        <Text style={styles.message}>This puzzle couldn’t be found.</Text>
        <Pressable onPress={navigation.home} accessibilityRole="button" style={styles.button}>
          <Text style={styles.buttonLabel}>Back to home</Text>
        </Pressable>
      </SafeAreaView>
    );
  }
  // `key` gives every level fresh game state, also when one replaces another.
  return <GameScreen key={level.id} level={level} />;
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.md,
    backgroundColor: Palette.background,
  },
  message: {
    fontSize: 17,
    color: Palette.text,
  },
  button: {
    minHeight: 48,
    paddingHorizontal: Spacing.lg,
    justifyContent: 'center',
    borderRadius: 14,
    backgroundColor: Palette.accent,
  },
  buttonLabel: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
