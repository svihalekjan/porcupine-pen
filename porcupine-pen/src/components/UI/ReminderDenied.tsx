import { Linking, Pressable, Text, View } from 'react-native';

import { makeStyles } from '@/constants/theme';

/** Shown when the phone doesn't allow notifications: only its settings can change that. */
export function ReminderDenied() {
  const styles = useStyles();
  return (
    <View style={styles.box}>
      <Text style={styles.text}>Notifications are turned off for this app. Allow them in your phone’s settings, then try again.</Text>
      <Pressable
        onPress={() => void Linking.openSettings()}
        accessibilityRole="button"
        hitSlop={8}
        style={({ pressed }) => pressed && styles.pressed}>
        <Text style={styles.link}>Open phone settings</Text>
      </Pressable>
    </View>
  );
}

const useStyles = makeStyles((theme) => ({
  box: {
    gap: 6,
  },
  text: {
    fontSize: 14,
    lineHeight: 20,
    color: theme.textMuted,
  },
  link: {
    fontSize: 15,
    fontWeight: '700',
    color: theme.accent,
  },
  pressed: {
    opacity: 0.6,
  },
}));
