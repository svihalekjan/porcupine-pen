import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg from 'react-native-svg';

interface BoardSvgProps {
  readonly side: number;
  /** Pixels are drawn this many times finer, so the picture stays sharp on a zoomed board. */
  readonly detail: number;
  readonly children: ReactNode;
}

/** A drawing over the whole board. */
export function BoardSvg({ side, detail, children }: BoardSvgProps) {
  return (
    <View style={[styles.layer, { transform: [{ scale: 1 / detail }] }]}>
      <Svg width={side * detail} height={side * detail} viewBox={`0 0 ${side} ${side}`}>
        {children}
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  layer: {
    position: 'absolute',
    top: 0,
    left: 0,
    transformOrigin: 'top left',
    pointerEvents: 'none',
  },
});
