import { Text, View } from 'react-native';

import { makeStyles } from '@/constants/theme';
import { reminderOn, stepReminder } from '@/core/reminder';

import { ArrowButton } from './ArrowButton';

/** Minutes after midnight as the phone writes the time, e.g. "19:00" or "7:00 PM". */
export function clockTime(minutes: number): string {
  return reminderOn(new Date(2026, 0, 1), minutes).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

interface TimeStepperProps {
  /** Minutes after midnight. */
  readonly minutes: number;
  readonly onChange: (minutes: number) => void;
}

/** Picks a time of day in half hours. */
export function TimeStepper({ minutes, onChange }: TimeStepperProps) {
  const styles = useStyles();
  return (
    <View style={styles.row}>
      <ArrowButton direction="back" label="Earlier" onPress={() => onChange(stepReminder(minutes, -1))} />
      <Text style={styles.time} accessibilityLiveRegion="polite">
        {clockTime(minutes)}
      </Text>
      <ArrowButton direction="forward" label="Later" onPress={() => onChange(stepReminder(minutes, 1))} />
    </View>
  );
}

const useStyles = makeStyles((theme) => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
  },
  time: {
    minWidth: 84,
    fontSize: 19,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
    color: theme.text,
    textAlign: 'center',
  },
}));
