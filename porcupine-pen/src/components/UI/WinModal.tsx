import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { Palette, Spacing } from '@/constants/theme';

import { PorcupineIcon } from './PorcupineIcon';
import { formatDuration } from './Timer';

interface WinModalProps {
  readonly visible: boolean;
  readonly levelName: string;
  readonly timeMs: number;
  readonly bestMs: number | null;
  readonly nextLevelName: string | null;
  readonly onNext: () => void;
  readonly onClose: () => void;
}

export function WinModal({
  visible,
  levelName,
  timeMs,
  bestMs,
  nextLevelName,
  onNext,
  onClose,
}: WinModalProps) {
  const isBest = bestMs !== null && timeMs <= bestMs;
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.card} accessibilityViewIsModal>
          <PorcupineIcon size={96} />
          <Text style={styles.title} accessibilityRole="header">
            Solved!
          </Text>
          <Text style={styles.body}>Every porcupine in {levelName} has its own space.</Text>
          <Text style={styles.time}>
            ⏱ {formatDuration(timeMs)}
            {isBest ? '  ·  New best!' : bestMs !== null ? `  ·  Best ${formatDuration(bestMs)}` : ''}
          </Text>

          {nextLevelName ? (
            <PrimaryButton label={`Next: ${nextLevelName}`} onPress={onNext} />
          ) : (
            <Text style={styles.body}>You’ve finished every starter level. More are on the way!</Text>
          )}
          <Pressable
            onPress={onClose}
            accessibilityRole="button"
            style={({ pressed }) => [styles.secondary, pressed && styles.pressed]}>
            <Text style={styles.secondaryLabel}>View board</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

function PrimaryButton({ label, onPress }: { readonly label: string; readonly onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [styles.primary, pressed && styles.pressed]}>
      <Text style={styles.primaryLabel}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(59, 47, 42, 0.45)',
    padding: Spacing.lg,
  },
  card: {
    width: '100%',
    maxWidth: 380,
    alignItems: 'center',
    gap: Spacing.sm,
    backgroundColor: Palette.background,
    borderRadius: 24,
    padding: Spacing.lg,
  },
  title: {
    fontSize: 30,
    fontWeight: '800',
    color: Palette.text,
  },
  body: {
    fontSize: 16,
    lineHeight: 22,
    color: Palette.textMuted,
    textAlign: 'center',
  },
  time: {
    fontSize: 18,
    fontWeight: '700',
    color: Palette.success,
    marginBottom: Spacing.sm,
    fontVariant: ['tabular-nums'],
  },
  primary: {
    alignSelf: 'stretch',
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
    backgroundColor: Palette.accent,
  },
  primaryLabel: {
    fontSize: 17,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  secondary: {
    alignSelf: 'stretch',
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
  },
  secondaryLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: Palette.accent,
  },
  pressed: {
    opacity: 0.7,
  },
});
