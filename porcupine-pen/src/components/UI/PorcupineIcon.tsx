import { memo } from 'react';
import Svg, { Circle, Path } from 'react-native-svg';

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

interface PorcupineIconProps {
  readonly size: number;
}

function PorcupineIconView({ size }: PorcupineIconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Path d={BODY_PATH} fill="#6E4A33" strokeLinejoin="round" />
      <Circle cx={80} cy={60} r={14} fill="#EBC9A4" />
      <Circle cx={83} cy={56} r={3.4} fill="#2E2420" />
      <Circle cx={94} cy={62} r={3.6} fill="#2E2420" />
    </Svg>
  );
}

export const PorcupineIcon = memo(PorcupineIconView);
