import { Pressable, Text, View } from 'react-native';

import { formatDuration } from '@/core/format';
import type { Resume } from '@/core/resume';
import { makeStyles, Spacing } from '@/constants/theme';

const TITLE: Readonly<Record<Resume['kind'], string>> = {
  unfinished: 'Continue',
  next: 'Next level',
  endless: 'New puzzle',
};

interface ContinueCardProps {
  readonly resume: Resume;
  /** Leave the time out. */
  readonly relaxed: boolean;
  readonly onPress: () => void;
}

/** One tap back to where the player left off. */
export function ContinueCard({ resume, relaxed, onPress }: ContinueCardProps) {
  const styles = useStyles();
  const time = resume.kind === 'unfinished' && !relaxed ? formatDuration(resume.elapsedMs) : null;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${TITLE[resume.kind]}: ${resume.label}${time ? `, ${time} so far` : ''}`}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
      <View style={styles.text}>
        <Text style={styles.title}>{TITLE[resume.kind]}</Text>
        <Text style={styles.label} numberOfLines={1} adjustsFontSizeToFit>
          {resume.label}
        </Text>
      </View>
      {time ? <Text style={styles.time}>{time}</Text> : null}
      <Text style={styles.arrow}>›</Text>
    </Pressable>
  );
}

const useStyles = makeStyles((theme) => ({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    minHeight: 60,
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
    borderRadius: 18,
    backgroundColor: theme.accent,
  },
  text: {
    flex: 1,
  },
  title: {
    fontSize: 18,
    fontWeight: '800',
    color: theme.onAccent,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: theme.onAccent,
  },
  time: {
    fontSize: 15,
    fontWeight: '700',
    color: theme.onAccent,
    fontVariant: ['tabular-nums'],
  },
  arrow: {
    marginTop: -4,
    fontSize: 30,
    lineHeight: 34,
    color: theme.onAccent,
  },
  pressed: {
    opacity: 0.8,
  },
}));
