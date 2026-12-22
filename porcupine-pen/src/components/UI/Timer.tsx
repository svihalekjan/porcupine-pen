import { useEffect, useState } from 'react';
import { Text } from 'react-native';

import { makeStyles } from '@/constants/theme';

/** Formats milliseconds as m:ss (or h:mm:ss past an hour). */
export function formatDuration(ms: number): string {
  const totalSeconds = Math.floor(ms / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = String(totalSeconds % 60).padStart(2, '0');
  return hours > 0
    ? `${hours}:${String(minutes).padStart(2, '0')}:${seconds}`
    : `${minutes}:${seconds}`;
}

interface TimerProps {
  readonly elapsedMs: number;
  /** When the clock started running, or null while paused. */
  readonly resumedAt: number | null;
}

/**
 * Self-contained ticking clock. It owns its once-a-second re-render, so the
 * board never re-renders just because time passed.
 */
export function Timer({ elapsedMs, resumedAt }: TimerProps) {
  const styles = useStyles();
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (resumedAt === null) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [resumedAt]);

  const shown = resumedAt === null ? elapsedMs : elapsedMs + Math.max(0, now - resumedAt);
  return (
    <Text style={styles.timer} accessibilityLabel={`Time ${formatDuration(shown)}`}>
      ⏱ {formatDuration(shown)}
    </Text>
  );
}

const useStyles = makeStyles((theme) => ({
  timer: {
    fontSize: 16,
    fontWeight: '700',
    color: theme.text,
    fontVariant: ['tabular-nums'],
  },
}));
