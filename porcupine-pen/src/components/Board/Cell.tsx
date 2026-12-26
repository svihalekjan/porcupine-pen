import { memo, useEffect, type ReactNode } from 'react';
import { Platform, StyleSheet, Text, View, type AccessibilityActionEvent } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import type { Mood } from '@/components/UI/CharacterArt';
import { CharacterIcon } from '@/components/UI/CharacterIcon';
import type { CharacterId } from '@/core/characters';
import type { CellState } from '@/core/types';
import { makeStyles } from '@/constants/theme';

import { HOP_MS } from '@/constants/winTiming';

/** What a screen reader can do on a square: activate it, or pick one of the others from its actions menu. */
export type CellAction = 'activate' | 'place' | 'unmark' | 'readPen' | 'readRow' | 'readColumn';

const READ_ACTIONS: readonly { readonly name: CellAction; readonly label: string }[] = [
  { name: 'readPen', label: 'Read this turf' },
  { name: 'readRow', label: 'Read this row' },
  { name: 'readColumn', label: 'Read this column' },
];
const PLACE_ACTION = { name: 'place', label: 'Place a loner' } as const;
const UNMARK_ACTION = { name: 'unmark', label: 'Remove the ×' } as const;
/** Android needs activation as an action (`onAccessibilityTap` is iOS only); iOS would list it in the menu. */
const ACTIVATE = Platform.OS === 'android' ? [{ name: 'activate' }] : [];
/** Fixed lists, so cells don't get new ones on every render. */
const ACTIONS: Record<CellState, readonly { readonly name: string; readonly label?: string }[]> = {
  empty: [...ACTIVATE, PLACE_ACTION, ...READ_ACTIONS],
  marked: [...ACTIVATE, UNMARK_ACTION, ...READ_ACTIONS],
  porcupine: [...ACTIVATE, ...READ_ACTIONS],
};
const LESSON_ACTIONS = [...ACTIVATE, ...READ_ACTIONS];

interface CellProps {
  readonly index: number;
  readonly state: CellState;
  readonly conflict: boolean;
  /** Ruled out by a placed porcupine (Auto-X); drawn as a softer ×. */
  readonly autoMarked: boolean;
  /** Role in the current hint: where to look (focus) or what it's about (target, gets a ring). */
  readonly hint: 'focus' | 'target' | null;
  /**
   * Outside the part to look at: its pen colour is washed out. Never lift this for a
   * single cell, or its pen shows in two shades and looks like two pens.
   */
  readonly faded: boolean;
  /** Who stands here if the cell is filled: one character per pen. */
  readonly character: CharacterId;
  /** The porcupine's expression (ignored for cells without one). */
  readonly mood: Mood;
  readonly size: number;
  /** Draws the loner and × this many times bigger and shrinks them, so they stay sharp on a zoomed board. */
  readonly detail: number;
  /** Win animation: ms to wait before this porcupine hops, or null when there is none. */
  readonly hopAfter: number | null;
  readonly accessibilityLabel: string;
  /** Screen readers get actions for direct moves (not in lessons). */
  readonly canPlace: boolean;
  readonly onAction: (index: number, action: CellAction) => void;
}

const STATE_LABEL: Record<CellState, string> = {
  empty: 'empty',
  marked: 'marked as no loner',
  porcupine: 'loner',
};

/**
 * One grid square. Pen colours are drawn underneath by `PenLayer`. Borders are drawn by the grid's line layer; touches are
 * handled by the grid too (see `usePointerDrag`), so the cell ignores pointer
 * events and screen readers use it through `onAction`.
 * Memoized so a drag only re-renders cells that changed.
 */
function CellView({
  index,
  state,
  conflict,
  autoMarked,
  hint,
  faded,
  character,
  mood,
  size,
  detail,
  hopAfter,
  accessibilityLabel,
  canPlace,
  onAction,
}: CellProps) {
  const styles = useStyles();
  const drawn = size * detail;
  const shrink = { transform: [{ scale: 1 / detail }] };
  const label = [
    accessibilityLabel,
    STATE_LABEL[state],
    state === 'empty' && autoMarked ? 'ruled out' : null,
    conflict ? 'conflict' : null,
    hint === 'target' ? 'outlined' : hint === 'focus' ? 'highlighted' : null,
  ]
    .filter(Boolean)
    .join(', ');

  return (
    <View
      style={[styles.cell, { width: size, height: size }]}
      accessible
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityActions={canPlace ? ACTIONS[state] : LESSON_ACTIONS}
      onAccessibilityAction={(e: AccessibilityActionEvent) => onAction(index, e.nativeEvent.actionName as CellAction)}
      onAccessibilityTap={() => onAction(index, 'activate')}>
      {faded && <View style={styles.fade} />}
      {state === 'porcupine' && (
        <Hop after={hopAfter} height={size * 0.16} startled={mood === 'clash'}>
          <View
            style={[
              styles.token,
              shrink,
              { width: drawn * 0.92, height: drawn * 0.92, borderRadius: drawn },
              conflict && [styles.tokenConflict, { borderWidth: 2 * detail }],
            ]}>
            <CharacterIcon size={drawn * 0.84} character={character} mood={mood} />
          </View>
        </Hop>
      )}
      {!faded && (state === 'marked' || (state === 'empty' && autoMarked)) && <View style={styles.markShade} />}
      {state === 'marked' && (
        <Text style={[styles.mark, faded && styles.markFaded, shrink, { fontSize: drawn * 0.54, lineHeight: drawn * 0.62 }]}>
          ×
        </Text>
      )}
      {state === 'empty' && autoMarked && (
        <Text
          style={[styles.autoMark, faded && styles.markFaded, shrink, { fontSize: drawn * 0.46, lineHeight: drawn * 0.54 }]}>
          ×
        </Text>
      )}
      {hint === 'target' && <View style={styles.hintRing} />}
    </View>
  );
}

export const Cell = memo(CellView);

/**
 * Moves a porcupine: one jump, `after` ms from when that is set (win animation),
 * and a quick swell when it gets `startled` (a conflict).
 */
function Hop({
  after,
  height,
  startled,
  children,
}: {
  readonly after: number | null;
  readonly height: number;
  readonly startled: boolean;
  readonly children: ReactNode;
}) {
  const lift = useSharedValue(0);
  const swell = useSharedValue(0);

  useEffect(() => {
    if (startled) swell.set(withSequence(withTiming(1, { duration: 90 }), withTiming(0, { duration: 260 })));
  }, [startled, swell]);

  useEffect(() => {
    if (after === null) return;
    const half = HOP_MS / 2;
    lift.set(
      withDelay(
        after,
        withSequence(
          withTiming(1, { duration: half, easing: Easing.out(Easing.quad) }),
          withTiming(0, { duration: half, easing: Easing.in(Easing.quad) }),
        ),
      ),
    );
    return () => {
      cancelAnimation(lift);
      lift.set(0);
    };
  }, [after, lift]);

  const animated = useAnimatedStyle(() => ({
    transform: [{ translateY: -height * lift.get() }, { scale: 1 + 0.22 * lift.get() + 0.3 * swell.get() }],
  }));
  return <Animated.View style={animated}>{children}</Animated.View>;
}

const useStyles = makeStyles((theme) => ({
  cell: {
    alignItems: 'center',
    justifyContent: 'center',
    pointerEvents: 'none',
  },
  token: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  tokenConflict: {
    backgroundColor: theme.conflict,
    borderColor: theme.conflictRing,
  },
  markShade: {
    ...StyleSheet.absoluteFill,
    backgroundColor: theme.markShade,
  },
  mark: {
    color: theme.mark,
    fontWeight: '700',
  },
  autoMark: {
    color: theme.mark,
    opacity: 0.6,
    fontWeight: '500',
  },
  markFaded: {
    opacity: 0.45,
  },
  fade: {
    ...StyleSheet.absoluteFill,
    backgroundColor: theme.hintDim,
  },
  hintRing: {
    position: 'absolute',
    top: 4,
    left: 4,
    right: 4,
    bottom: 4,
    borderWidth: 3,
    borderColor: theme.hintText,
    borderRadius: 6,
  },
}));
