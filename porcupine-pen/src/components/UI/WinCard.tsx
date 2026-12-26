import { use, useEffect, type ReactNode } from 'react';
import { BackHandler, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  FadeOutDown,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { formatDuration } from '@/core/format';
import type { Reward } from '@/core/rewards';
import { Spacing, makeStyles } from '@/constants/theme';

import { useReaderFocus } from '@/hooks/useScreenReader';

import { SquadContext } from './CharacterIcon';
import { Mascot } from './Mascot';
import { MOVE_ROOM } from './moves';
import { RewardCard } from './RewardCard';

export interface WinAction {
  readonly label: string;
  readonly onPress: () => void;
}

interface WinCardProps {
  /** Out of the way at the bottom, with only the main buttons, so the board can be seen. */
  readonly docked: boolean;
  readonly levelName: string;
  readonly timeMs: number;
  readonly bestMs: number | null;
  /** Leave the times out. */
  readonly relaxed: boolean;
  /** Main button (next level, new puzzle, …), if there is something to continue with. */
  readonly primary: WinAction | null;
  /** "Challenge me": what the harder puzzle is, e.g. "Hard 7×7". Null at the top. */
  readonly challenge: WinAction | null;
  /** Optional extra line, e.g. endless stats. */
  readonly note?: string;
  /** What this win unlocked. */
  readonly rewards: readonly Reward[];
  /** Opens the share sheet with the result; only dailies have one. */
  readonly onShare: (() => void) | null;
  readonly onMenu: () => void;
  /** "View board". */
  readonly onDock: () => void;
  /** Back to the whole card. */
  readonly onOpen: () => void;
}

const MOVE = { duration: 480, easing: Easing.bezier(0.3, 0, 0.1, 1) };
/** The buttons are placed by hand, so they can glide from below each other to side by side. */
const BUTTON_HEIGHT = 56;
const BUTTON_GAP = Spacing.sm;
const HANDLE_HEIGHT = 20;
const DOCKED_PADDING = 10;
const DOCKED_HEIGHT = HANDLE_HEIGHT + BUTTON_HEIGHT + DOCKED_PADDING;
/** Large system fonts must still fit the fixed button height. */
const MAX_FONT_SCALE = 1.25;
const MASCOT_SIZE = 110;
/** The space above the character. Inside the part that folds away, as that cuts off what sticks out. */
const MASCOT_ROOM = MASCOT_SIZE * MOVE_ROOM;

/**
 * The result of a solved puzzle, over the game screen. "View board" moves it to
 * the bottom, where the buttons to go on stay within reach.
 *
 * Part of the screen rather than a `Modal`: so the board and buttons work while it
 * is docked, and iOS, which shows one modal at a time, can't refuse to open it.
 */
export function WinCard(props: WinCardProps) {
  const { docked, levelName, timeMs, bestMs, relaxed, challenge, note, rewards, onShare, onMenu, onDock, onOpen } = props;
  const styles = useStyles();
  const window = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const title = useReaderFocus(!docked);
  // 0 = in the middle, 1 = docked.
  const dock = useSharedValue(docked ? 1 : 0);
  const screenHeight = useSharedValue(window.height);

  useEffect(() => {
    dock.set(withTiming(docked ? 1 : 0, MOVE));
  }, [dock, docked]);

  // Android's back button shows the board first, then leaves.
  useEffect(() => {
    if (docked) return;
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      onDock();
      return true;
    });
    return () => subscription.remove();
  }, [docked, onDock]);

  // Everyone in the squad gets a turn. The time stays the same while the card is open.
  const squad = use(SquadContext);
  const character = squad[Math.floor(timeMs / 1000) % squad.length];

  const isBest = bestMs !== null && timeMs <= bestMs;
  // There is always a button to go on with, also when the card is docked.
  const primary = props.primary ?? (challenge ? null : { label: 'Back to menu', onPress: onMenu });
  const menuIsPrimary = !props.primary && !challenge;

  const openWidth = Math.min(window.width - Spacing.lg * 2, 380);
  const dockedWidth = Math.min(window.width - 12 * 2, 480);
  const bottomGap = Math.max(insets.bottom, 12);

  const cardStyle = useAnimatedStyle(() => {
    const d = dock.get();
    return {
      width: interpolate(d, [0, 1], [openWidth, dockedWidth]),
      paddingBottom: interpolate(d, [0, 1], [Spacing.md, DOCKED_PADDING]),
      // The card is centred, so this is how far its middle moves.
      transform: [{ translateY: d * (screenHeight.get() / 2 - DOCKED_HEIGHT / 2 - bottomGap) }],
    };
  });
  const backdropStyle = useAnimatedStyle(() => ({ opacity: 1 - dock.get() }));
  const handleStyle = useAnimatedStyle(() => ({
    height: HANDLE_HEIGHT * dock.get(),
    opacity: interpolate(dock.get(), [0.6, 1], [0, 1], 'clamp'),
  }));

  const both = primary !== null && challenge !== null;
  /** How far the second button is below the first. */
  const secondRow = (d: number) => {
    'worklet';
    return interpolate(d, [0.45, 1], [BUTTON_HEIGHT + BUTTON_GAP, 0], 'clamp');
  };
  const buttonsStyle = useAnimatedStyle(() => ({
    height: BUTTON_HEIGHT + (both ? secondRow(dock.get()) : 0),
  }));
  const innerWidth = (d: number) => {
    'worklet';
    return interpolate(d, [0, 1], [openWidth - Spacing.lg * 2, dockedWidth - DOCKED_PADDING * 2]);
  };
  const buttonWidth = (d: number) => {
    'worklet';
    const full = innerWidth(d);
    // Half the width by halfway, so the second button can then move up without crossing the first.
    return both ? interpolate(d, [0, 0.5], [full, (full - BUTTON_GAP) / 2], 'clamp') : full;
  };
  const primaryStyle = useAnimatedStyle(() => ({ width: buttonWidth(dock.get()) }));
  const challengeStyle = useAnimatedStyle(() => {
    const d = dock.get();
    return {
      width: buttonWidth(d),
      transform: [
        { translateX: innerWidth(d) - buttonWidth(d) },
        { translateY: both ? secondRow(d) : 0 },
      ],
    };
  });
  const areaStyle = useAnimatedStyle(() => ({ width: innerWidth(dock.get()) }));

  return (
    <Animated.View
      entering={FadeIn.duration(250)}
      exiting={FadeOutDown.duration(180)}
      // As a prop: animated views ignore it as a style on the web.
      pointerEvents="box-none"
      style={styles.layer}
      onLayout={(e) => screenHeight.set(e.nativeEvent.layout.height)}>
      <Animated.View pointerEvents={docked ? 'none' : 'auto'} style={[styles.backdrop, backdropStyle]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onDock} accessible={false} />
      </Animated.View>
      <Animated.View style={[styles.card, cardStyle]} accessibilityViewIsModal={!docked} onAccessibilityEscape={onDock}>
        <Animated.View style={[styles.handle, handleStyle]} aria-hidden={!docked}>
          <Pressable
            onPress={onOpen}
            disabled={!docked}
            accessibilityRole="button"
            accessibilityLabel="Show the result"
            hitSlop={{ top: 12, bottom: 4, left: 60, right: 60 }}
            style={styles.handleTouch}>
            <View style={styles.handleBar} />
          </Pressable>
        </Animated.View>

        <Collapsible dock={dock} docked={docked} width={openWidth - Spacing.lg * 2}>
          <View style={styles.mascot}>
            <Mascot size={MASCOT_SIZE} character={character} mood="happy" hops={2} delayMs={250} />
          </View>
          <Text ref={title} style={styles.title} accessibilityRole="header">
            Solved!
          </Text>
          <Text style={styles.body}>Every loner in {levelName} has its own space.</Text>
          {relaxed ? null : (
            <Text style={styles.time}>
              {formatDuration(timeMs)}
              {isBest ? '  ·  New best!' : bestMs !== null ? `  ·  Best ${formatDuration(bestMs)}` : ''}
            </Text>
          )}
          <RewardCard rewards={rewards} />
          {note ? <Text style={styles.body}>{note}</Text> : null}
          <View style={styles.space} />
        </Collapsible>

        <Animated.View style={[areaStyle, buttonsStyle]}>
          {primary ? (
            <Animated.View style={[styles.button, primaryStyle]}>
              <Pressable
                onPress={primary.onPress}
                accessibilityRole="button"
                style={({ pressed }) => [styles.fill, styles.primary, pressed && styles.pressed]}>
                <Text
                  style={styles.primaryLabel}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  maxFontSizeMultiplier={MAX_FONT_SCALE}>
                  {primary.label}
                </Text>
              </Pressable>
            </Animated.View>
          ) : null}
          {challenge ? (
            <Animated.View style={[styles.button, challengeStyle]}>
              <Pressable
                onPress={challenge.onPress}
                accessibilityRole="button"
                accessibilityLabel={`Challenge me: ${challenge.label}`}
                style={({ pressed }) => [styles.fill, styles.challenge, pressed && styles.pressed]}>
                <Text style={styles.challengeLabel} numberOfLines={1} maxFontSizeMultiplier={MAX_FONT_SCALE}>
                  Challenge me
                </Text>
                <Text style={styles.challengeDetail} numberOfLines={1} maxFontSizeMultiplier={MAX_FONT_SCALE}>
                  {challenge.label}
                </Text>
              </Pressable>
            </Animated.View>
          ) : null}
        </Animated.View>

        <Collapsible dock={dock} docked={docked} width={openWidth - Spacing.lg * 2}>
          <View style={styles.more}>
            {onShare ? (
              <Pressable
                onPress={onShare}
                accessibilityRole="button"
                style={({ pressed }) => [styles.share, pressed && styles.pressed]}>
                <Text style={styles.shareLabel}>Share result</Text>
              </Pressable>
            ) : null}
            <View style={styles.links}>
              {menuIsPrimary ? null : (
                <Pressable
                  onPress={onMenu}
                  accessibilityRole="button"
                  style={({ pressed }) => [styles.secondary, pressed && styles.pressed]}>
                  <Text style={styles.secondaryLabel}>Back to menu</Text>
                </Pressable>
              )}
              <Pressable
                onPress={onDock}
                accessibilityRole="button"
                style={({ pressed }) => [styles.secondary, pressed && styles.pressed]}>
                <Text style={styles.secondaryLabel}>View board</Text>
              </Pressable>
            </View>
          </View>
        </Collapsible>
      </Animated.View>
    </Animated.View>
  );
}

interface CollapsibleProps {
  readonly dock: SharedValue<number>;
  readonly docked: boolean;
  /** Fixed, so the text doesn't wrap differently while the card changes its width. */
  readonly width: number;
  readonly children: ReactNode;
}

/** A part of the card that folds away while it docks. */
function Collapsible({ dock, docked, width, children }: CollapsibleProps) {
  const styles = useStyles();
  // Its natural height; until that is measured, more than it can be.
  const height = useSharedValue(2000);
  const animated = useAnimatedStyle(() => {
    const d = dock.get();
    return { maxHeight: height.get() * (1 - d), opacity: interpolate(d, [0, 0.6], [1, 0], 'clamp') };
  });
  return (
    <Animated.View
      pointerEvents={docked ? 'none' : 'auto'}
      style={[styles.collapsible, animated]}
      aria-hidden={docked}>
      <View style={[styles.content, { width }]} onLayout={(e) => height.set(e.nativeEvent.layout.height)}>
        {children}
      </View>
    </Animated.View>
  );
}

const useStyles = makeStyles((theme) => ({
  layer: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: theme.backdrop,
  },
  card: {
    alignItems: 'center',
    borderRadius: 24,
    borderWidth: 1,
    borderColor: theme.well,
    backgroundColor: theme.background,
    // Lifts the docked card off the screen, which has the same colour.
    boxShadow: '0 2px 16px rgba(0, 0, 0, 0.22)',
  },
  handle: {
    alignSelf: 'stretch',
    overflow: 'hidden',
  },
  handleTouch: {
    height: HANDLE_HEIGHT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  handleBar: {
    width: 44,
    height: 5,
    borderRadius: 3,
    backgroundColor: theme.textMuted,
    opacity: 0.6,
  },
  mascot: {
    paddingTop: MASCOT_ROOM,
  },
  collapsible: {
    overflow: 'hidden',
  },
  content: {
    flexShrink: 0,
    alignItems: 'center',
    gap: Spacing.sm,
  },
  button: {
    position: 'absolute',
    top: 0,
    left: 0,
    height: BUTTON_HEIGHT,
  },
  fill: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.sm,
    borderRadius: 14,
  },
  primary: {
    backgroundColor: theme.accent,
  },
  challenge: {
    backgroundColor: theme.well,
  },
  // Above the buttons; the gap before it does the rest.
  space: {
    height: 4,
  },
  more: {
    alignSelf: 'stretch',
    gap: Spacing.sm,
    paddingTop: Spacing.sm,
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
  },
  shareLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: theme.accent,
  },
  challengeLabel: {
    fontSize: 17,
    fontWeight: '700',
    color: theme.text,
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
