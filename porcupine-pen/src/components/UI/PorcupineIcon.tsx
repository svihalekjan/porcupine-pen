import { memo } from 'react';
import Svg, { Circle, Path } from 'react-native-svg';

import { useTheme } from '@/constants/theme';

/**
 * Flat, minimal porcupine: one dark silhouette (a dome with five quill
 * points), a light face and a single eye. Few shapes and solid colours keep it
 * readable at small cell sizes. Drawn in a 100×100 viewBox, facing right.
 */
const BODY_PATH =
  // Flat belly from tail to chin, then five quill points over the back.
  'M8 74 L78 74 ' +
  'Q86 74 86 64 ' +
  'L80 46 L76 30 L64 38 L56 18 L46 34 L34 20 L30 38 L16 30 L18 50 L6 52 L12 62 Z';

/** Porcupette: rounder, with three soft quills and a bigger face (baby proportions). */
const BABY_PATH =
  'M14 76 L74 76 Q84 76 84 64 ' +
  'L76 42 L62 40 L54 26 L44 40 L32 30 L28 46 L14 50 Z';

interface PorcupineIconProps {
  readonly size: number;
  /** The porcupette is drawn smaller, with baby proportions (Twins mode). */
  readonly baby?: boolean;
}

function PorcupineIconView({ size, baby = false }: PorcupineIconProps) {
  const { porcupine } = useTheme();
  if (baby) {
    return (
      <Svg width={size * 0.8} height={size * 0.8} viewBox="0 0 100 100">
        <Path d={BABY_PATH} fill={porcupine.body} />
        <Circle cx={76} cy={60} r={16} fill={porcupine.face} />
        <Circle cx={79} cy={56} r={4} fill={porcupine.eye} />
        <Circle cx={92} cy={63} r={3.4} fill={porcupine.eye} />
      </Svg>
    );
  }
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Path d={BODY_PATH} fill={porcupine.body} />
      <Circle cx={80} cy={60} r={14} fill={porcupine.face} />
      <Circle cx={83} cy={56} r={3.4} fill={porcupine.eye} />
      <Circle cx={94} cy={62} r={3.6} fill={porcupine.eye} />
    </Svg>
  );
}

export const PorcupineIcon = memo(PorcupineIconView);
