import { memo, useId, useMemo } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import { useTheme } from '@/constants/theme';

import { sceneShapes } from './scenes';

/** The theme's background: a gradient with a drawing on it. Never moves, so it costs nothing while playing. */
export const Backdrop = memo(function Backdrop() {
  const { scene } = useTheme();
  const { width, height } = useWindowDimensions();
  const { fill, line, glow } = useMemo(() => sceneShapes(scene.art, width, height), [scene.art, width, height]);
  const id = `scene${useId().replace(/\W/g, '')}`;
  return (
    <View style={styles.layer} aria-hidden>
      <Svg width={width} height={height}>
        <Defs>
          <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={scene.from} />
            <Stop offset="1" stopColor={scene.to} />
          </LinearGradient>
        </Defs>
        <Rect width={width} height={height} fill={`url(#${id})`} />
        {glow && scene.glow ? (
          // A wide faint line under a thin one looks like light, without a blur.
          <>
            <Path d={glow} stroke={scene.glow} strokeWidth={6} fill="none" opacity={0.08} />
            <Path d={glow} stroke={scene.glow} strokeWidth={1.2} fill="none" opacity={0.32} />
          </>
        ) : null}
        {line ? <Path d={line} stroke={scene.ink} strokeWidth={1.2} fill="none" opacity={glow ? 0.3 : 1} /> : null}
        {fill ? <Path d={fill} fill={scene.ink} opacity={glow ? 0.4 : 1} /> : null}
      </Svg>
    </View>
  );
});

const styles = StyleSheet.create({
  layer: {
    ...StyleSheet.absoluteFill,
    overflow: 'hidden',
    pointerEvents: 'none',
  },
});
