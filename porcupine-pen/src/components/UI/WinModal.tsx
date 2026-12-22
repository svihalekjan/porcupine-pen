import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { Palette, Spacing } from '@/constants/theme';

import { PorcupineIcon } from './PorcupineIcon';
import { formatDuration } from './Timer';

export interface WinAction {
  readonly label: string;
  readonly onPress: () => void;
}

interface WinModalProps {
  readonly visible: boolean;
  readonly levelName: string;
  readonly timeMs: number;
  readonly bestMs: number | null;
  /** Main button (next level, new puzzle, …). */
  readonly primary: WinAction;
  /** Optional extra line, e.g. endless stats. */
  readonly note?: string;
  readonly onClose: () => void;
}

export function WinModal({ visible, levelName, timeMs, bestMs, primary, note, onClose }: WinModalProps) {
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
          {note ? <Text style={styles.body}>{note}</Text> : null}

          <Pressable
            onPress={primary.onPress}
            accessibilityRole="button"
            style={({ pressed }) => [styles.primary, pressed && styles.pressed]}>
            <Text style={styles.primaryLabel}>{primary.label}</Text>
          </Pressable>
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
