import { Modal, Pressable, Text, View } from 'react-native';

import { formatDuration } from '@/core/format';
import { Spacing, makeStyles } from '@/constants/theme';

import { Mascot } from './Mascot';

export interface WinAction {
  readonly label: string;
  readonly onPress: () => void;
}

interface WinModalProps {
  readonly visible: boolean;
  readonly levelName: string;
  readonly timeMs: number;
  readonly bestMs: number | null;
  /** Main button (next level, new puzzle, …), if there is something to continue with. */
  readonly primary: WinAction | null;
  /** "Challenge me": what the harder puzzle is, e.g. "Hard 7×7". Null at the top. */
  readonly challenge: WinAction | null;
  /** Optional extra line, e.g. endless stats. */
  readonly note?: string;
  /** A streak reward earned with this puzzle, and whether it's in use already. */
  readonly reward: { readonly days: number; readonly name: string; readonly inUse: boolean; readonly onUse: () => void } | null;
  /** Opens the share sheet with the result; only dailies have one. */
  readonly onShare: (() => void) | null;
  readonly onMenu: () => void;
  readonly onClose: () => void;
}

export function WinModal({ visible, levelName, timeMs, bestMs, primary, challenge, note, reward, onShare, onMenu, onClose }: WinModalProps) {
  const styles = useStyles();
  const isBest = bestMs !== null && timeMs <= bestMs;
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.card} accessibilityViewIsModal>
          <Mascot size={110} mood="happy" hops={3} delayMs={250} />
          <Text style={styles.title} accessibilityRole="header">
            Solved!
          </Text>
          <Text style={styles.body}>Every porcupine in {levelName} has its own space.</Text>
          <Text style={styles.time}>
            ⏱ {formatDuration(timeMs)}
            {isBest ? '  ·  New best!' : bestMs !== null ? `  ·  Best ${formatDuration(bestMs)}` : ''}
          </Text>
          {reward ? (
            <View style={styles.reward}>
              <View style={styles.rewardText}>
                <Text style={styles.rewardTitle}>🎁 {reward.name}</Text>
                <Text style={styles.rewardDetail}>Earned with a {reward.days}-day streak!</Text>
              </View>
              <Pressable
                onPress={reward.onUse}
                disabled={reward.inUse}
                accessibilityRole="button"
                accessibilityState={{ disabled: reward.inUse }}
                accessibilityLabel={reward.inUse ? `${reward.name} is on` : `Use ${reward.name}`}
                hitSlop={8}
                style={({ pressed }) => [styles.rewardUse, pressed && styles.pressed]}>
                <Text style={styles.rewardUseLabel}>{reward.inUse ? '✓ On' : 'Use it'}</Text>
              </Pressable>
            </View>
          ) : null}
          {note ? <Text style={styles.body}>{note}</Text> : null}

          {primary ? (
            <Pressable
              onPress={primary.onPress}
              accessibilityRole="button"
              style={({ pressed }) => [styles.primary, pressed && styles.pressed]}>
              <Text style={styles.primaryLabel}>{primary.label}</Text>
            </Pressable>
          ) : null}
          {onShare ? (
            <Pressable
              onPress={onShare}
              accessibilityRole="button"
              style={({ pressed }) => [styles.share, pressed && styles.pressed]}>
              <Text style={styles.shareLabel}>Share result</Text>
            </Pressable>
          ) : null}
          {challenge ? (
            <Pressable
              onPress={challenge.onPress}
              accessibilityRole="button"
              accessibilityLabel={`Challenge me: ${challenge.label}`}
              style={({ pressed }) => [styles.challenge, pressed && styles.pressed]}>
              <Text style={styles.challengeLabel}>💪 Challenge me</Text>
              <Text style={styles.challengeDetail}>{challenge.label}</Text>
            </Pressable>
          ) : null}
          <View style={styles.links}>
            <Pressable
              onPress={onMenu}
              accessibilityRole="button"
              style={({ pressed }) => [styles.secondary, pressed && styles.pressed]}>
              <Text style={styles.secondaryLabel}>Back to menu</Text>
            </Pressable>
            <Pressable
              onPress={onClose}
              accessibilityRole="button"
              style={({ pressed }) => [styles.secondary, pressed && styles.pressed]}>
              <Text style={styles.secondaryLabel}>View board</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const useStyles = makeStyles((theme) => ({
  backdrop: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: theme.backdrop,
    padding: Spacing.lg,
  },
  card: {
    width: '100%',
    maxWidth: 380,
    alignItems: 'center',
    gap: Spacing.sm,
    backgroundColor: theme.background,
    borderRadius: 24,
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
  time: {
    fontSize: 18,
    fontWeight: '700',
    color: theme.success,
    marginBottom: Spacing.sm,
    fontVariant: ['tabular-nums'],
  },
  reward: {
    alignSelf: 'stretch',
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    padding: 12,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: theme.hint,
    backgroundColor: theme.surface,
  },
  rewardText: {
    flex: 1,
  },
  rewardTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: theme.text,
  },
  rewardDetail: {
    fontSize: 13,
    color: theme.textMuted,
  },
  rewardUse: {
    minHeight: 36,
    justifyContent: 'center',
    paddingHorizontal: 14,
    borderRadius: 18,
    backgroundColor: theme.accent,
  },
  rewardUseLabel: {
    fontSize: 15,
    fontWeight: '700',
    color: theme.onAccent,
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
  share: {
    alignSelf: 'stretch',
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
    backgroundColor: theme.well,
  },
  shareLabel: {
    fontSize: 17,
    fontWeight: '700',
    color: theme.text,
  },
  challenge: {
    alignSelf: 'stretch',
    minHeight: 56,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
    borderWidth: 2,
    borderColor: theme.accent,
  },
  challengeLabel: {
    fontSize: 17,
    fontWeight: '800',
    color: theme.accent,
  },
  challengeDetail: {
    fontSize: 13,
    fontWeight: '600',
    color: theme.textMuted,
  },
  links: {
    flexDirection: 'row',
    alignSelf: 'stretch',
    gap: Spacing.sm,
  },
  secondary: {
    flex: 1,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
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
