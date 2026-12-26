import { useId } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { SHADE, useTheme } from '@/constants/theme';

interface ShadeProps {
  /** The corner radius of what it lies on. */
  readonly radius: number;
  /** A main button: glows in a theme with neon light. */
  readonly lit?: boolean;
}

/** Light from above on a button or card, over any colour. Put it first inside. Nothing in the Contrast theme. */
export function Shade({ radius, lit = false }: ShadeProps) {
  const { scene, neon } = useTheme();
  const id = `shade${useId().replace(/\W/g, '')}`;
  if (scene.art === 'none') return null;
  return (
    <View style={[styles.layer, { borderRadius: radius }, lit && neon ? { boxShadow: `0 0 14px ${neon}` } : null]} aria-hidden>
      <Svg width="100%" height="100%">
        <Defs>
          <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={SHADE.light} stopOpacity={0.24} />
            <Stop offset="0.45" stopColor={SHADE.light} stopOpacity={0} />
            <Stop offset="1" stopColor={SHADE.dark} stopOpacity={0.24} />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" rx={radius} fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  layer: {
    ...StyleSheet.absoluteFill,
    pointerEvents: 'none',
  },
});
