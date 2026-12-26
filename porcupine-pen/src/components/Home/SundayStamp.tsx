import { View } from 'react-native';

import { makeStyles } from '@/constants/theme';

interface SundayStampProps {
  readonly solved: boolean;
  readonly color: string;
}

/** The Sunday Underpass in the calendar: a little arch, filled once it's solved. */
export function SundayStamp({ solved, color }: SundayStampProps) {
  const styles = useStyles();
  return <View style={[styles.arch, { borderColor: color }, solved && { backgroundColor: color }]} />;
}

const useStyles = makeStyles(() => ({
  arch: {
    width: 11,
    height: 10,
    borderTopLeftRadius: 6,
    borderTopRightRadius: 6,
    borderWidth: 1.5,
  },
}));
