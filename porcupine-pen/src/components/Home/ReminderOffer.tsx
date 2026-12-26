import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { ReminderDenied } from '@/components/UI/ReminderDenied';
import { TimeStepper } from '@/components/UI/TimeStepper';
import { makeStyles, Spacing } from '@/constants/theme';
import { DEFAULT_REMINDER } from '@/core/reminder';
import { useReminderSwitch } from '@/hooks/useReminder';

interface ReminderOfferProps {
  readonly onAccept: (reminder: number | null) => void;
  readonly onDecline: () => void;
}

/** Offers the daily reminder on Home. Any answer makes it go away; Settings has it from then on. */
export function ReminderOffer({ onAccept, onDecline }: ReminderOfferProps) {
  const styles = useStyles();
  const [minutes, setMinutes] = useState(DEFAULT_REMINDER);
  const { denied, turnOn } = useReminderSwitch(onAccept);
  return (
    <View style={styles.card}>
      <Text style={styles.title}>Want a daily reminder?</Text>
      <Text style={styles.text}>Once a day, and never when you’ve already solved a daily. Change it any time in Settings.</Text>
      {denied ? <ReminderDenied /> : null}
      <View style={styles.row}>
        <TimeStepper minutes={minutes} onChange={setMinutes} />
        <View style={styles.buttons}>
          <TextButton label="No thanks" onPress={onDecline} />
          <TextButton label="Remind me" strong onPress={() => void turnOn(minutes)} />
        </View>
      </View>
    </View>
  );
}

interface TextButtonProps {
  readonly label: string;
  readonly strong?: boolean;
  readonly onPress: () => void;
}

function TextButton({ label, strong = false, onPress }: TextButtonProps) {
  const styles = useStyles();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [styles.button, pressed && styles.pressed]}>
      <Text style={[styles.label, strong && styles.labelStrong]}>{label}</Text>
    </Pressable>
  );
}

const useStyles = makeStyles((theme) => ({
  card: {
    gap: Spacing.sm,
    padding: 14,
    borderRadius: 20,
    backgroundColor: theme.surface,
  },
  title: {
    fontSize: 17,
    fontWeight: '800',
    color: theme.text,
  },
  text: {
    fontSize: 14,
    lineHeight: 20,
    color: theme.textMuted,
  },
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  buttons: {
    flexDirection: 'row',
    marginLeft: 'auto',
  },
  button: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  label: {
    fontSize: 15,
    fontWeight: '600',
    color: theme.textMuted,
  },
  labelStrong: {
    fontWeight: '800',
    color: theme.accent,
  },
  pressed: {
    opacity: 0.6,
  },
}));
