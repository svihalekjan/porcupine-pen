import { View } from 'react-native';

import { makeStyles } from '@/constants/theme';
import { DEFAULT_REMINDER } from '@/core/reminder';
import { useReminderSwitch } from '@/hooks/useReminder';
import { canRemind } from '@/services/reminder';

import { ReminderDenied } from './ReminderDenied';
import { SettingRow } from './SettingRow';
import { TimeStepper } from './TimeStepper';

interface ReminderSettingProps {
  /** Minutes after midnight, or null when off. */
  readonly reminder: number | null;
  readonly onChange: (reminder: number | null) => void;
}

/** The daily reminder in Settings: a switch, and the time while it's on. */
export function ReminderSetting({ reminder, onChange }: ReminderSettingProps) {
  const styles = useStyles();
  const { denied, turnOn, turnOff } = useReminderSwitch(onChange);
  if (!canRemind) return null;
  return (
    <View style={styles.setting}>
      <SettingRow
        label="Daily reminder"
        description="Once a day, unless you’ve already solved a daily."
        value={reminder !== null}
        onValueChange={(on) => (on ? void turnOn(DEFAULT_REMINDER) : turnOff())}
      />
      {reminder !== null ? <TimeStepper minutes={reminder} onChange={onChange} /> : null}
      {denied ? <ReminderDenied /> : null}
    </View>
  );
}

const useStyles = makeStyles(() => ({
  setting: {
    gap: 6,
  },
}));
