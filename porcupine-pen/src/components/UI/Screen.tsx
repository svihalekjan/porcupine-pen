import type { ComponentProps } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Backdrop } from './Backdrop';

/** Every screen: the theme's background behind content that stays clear of the notch. */
export function Screen({ children, ...props }: ComponentProps<typeof SafeAreaView>) {
  return (
    <SafeAreaView {...props}>
      <Backdrop />
      {children}
    </SafeAreaView>
  );
}
