import { Text, View } from 'react-native';

import { makeStyles, Spacing } from '@/constants/theme';

import { ArrowButton } from './ArrowButton';

interface ScreenHeaderProps {
  readonly title: string;
  readonly subtitle?: string;
  readonly onBack: () => void;
}

/** A back button and a title, for every screen but Home and the game. */
export function ScreenHeader({ title, subtitle, onBack }: ScreenHeaderProps) {
  const styles = useStyles();
  return (
    <View style={styles.header}>
      <ArrowButton direction="back" label="Back" onPress={onBack} />
      <View style={styles.text}>
        <Text style={styles.title} accessibilityRole="header" numberOfLines={1}>
          {title}
        </Text>
        {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      </View>
    </View>
  );
}

const useStyles = makeStyles((theme) => ({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    padding: Spacing.sm,
  },
  text: {
    flex: 1,
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    color: theme.text,
  },
  subtitle: {
    fontSize: 14,
    color: theme.textMuted,
  },
}));
