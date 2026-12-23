import { memo } from 'react';
import Svg, { Circle, Path } from 'react-native-svg';

import { useTheme } from '@/constants/theme';

/** calm: normal. puffed: quills up, wide-eyed (a conflict). asleep: idle. happy: solved. */
export type PorcupineMood = 'calm' | 'puffed' | 'asleep' | 'happy';

interface Shape {
  readonly body: string;
  /** Body with the quills standing up. */
  readonly puffed: string;
  readonly face: { readonly x: number; readonly y: number; readonly r: number };
  readonly eye: { readonly x: number; readonly y: number; readonly r: number };
  readonly nose: { readonly x: number; readonly y: number; readonly r: number };
}

/**
 * Flat, minimal porcupine: one dark silhouette (a dome with quill points), a
 * light face and a single eye. Few shapes and solid colours keep it readable at
 * small cell sizes. Drawn in a 100×100 viewBox, facing right.
 */
const ADULT: Shape = {
  // Flat belly from tail to chin, then five quill points over the back.
  body: 'M8 74 L78 74 Q86 74 86 64 L80 46 L76 30 L64 38 L56 18 L46 34 L34 20 L30 38 L16 30 L18 50 L6 52 L12 62 Z',
  puffed:
    'M10 76 L78 76 Q87 76 87 64 L84 46 L90 22 L73 34 L68 4 L55 27 L42 0 L37 27 L17 6 L22 35 L1 25 L12 48 L0 56 L10 65 Z',
  face: { x: 80, y: 60, r: 14 },
  eye: { x: 83, y: 56, r: 3.4 },
  nose: { x: 94, y: 62, r: 3.6 },
};

/** Porcupette: rounder, with three soft quills and a bigger face (baby proportions). */
const BABY: Shape = {
  body: 'M14 76 L74 76 Q84 76 84 64 L76 42 L62 40 L54 26 L44 40 L32 30 L28 46 L14 50 Z',
  puffed:
    'M14 77 L74 77 Q85 77 85 64 L80 44 L82 24 L67 36 L58 8 L47 34 L30 12 L29 40 L8 32 L15 54 L4 62 Z',
  face: { x: 76, y: 60, r: 16 },
  eye: { x: 79, y: 56, r: 4 },
  nose: { x: 92, y: 63, r: 3.4 },
};

interface PorcupineIconProps {
  readonly size: number;
  /** The porcupette is drawn smaller, with baby proportions (Twins mode). */
  readonly baby?: boolean;
  readonly mood?: PorcupineMood;
}

function PorcupineIconView({ size, baby = false, mood = 'calm' }: PorcupineIconProps) {
  const { porcupine } = useTheme();
  const { body, puffed, face, eye, nose } = baby ? BABY : ADULT;
  const side = baby ? size * 0.8 : size;
  const line = { stroke: porcupine.eye, strokeWidth: 3, strokeLinecap: 'round', fill: 'none' } as const;
  return (
    <Svg width={side} height={side} viewBox="0 0 100 100">
      <Path d={mood === 'puffed' ? puffed : body} fill={porcupine.body} />
      <Circle cx={face.x} cy={face.y} r={face.r} fill={porcupine.face} />
      {mood === 'calm' && <Circle cx={eye.x} cy={eye.y} r={eye.r} fill={porcupine.eye} />}
      {mood === 'puffed' && (
        <>
          <Circle cx={eye.x} cy={eye.y - 1} r={eye.r * 1.9} fill={porcupine.eyeWhite} />
          <Circle cx={eye.x + 1} cy={eye.y - 1} r={eye.r} fill={porcupine.eye} />
        </>
      )}
      {mood === 'asleep' && (
        <>
          {/* Closed eye, and a "Z" drawn as a path so it needs no font. */}
          <Path d={`M${eye.x - 5} ${eye.y}q5 5 10 0`} {...line} />
          <Path d="M80 14h12l-12 14h12" {...line} stroke={porcupine.body} strokeWidth={4} strokeLinejoin="round" />
        </>
      )}
      {mood === 'happy' && (
        <>
          <Path d={`M${eye.x - 5} ${eye.y + 1}q5 -7 10 0`} {...line} />
          <Path d={`M${eye.x - 3} ${eye.y + 9}q4 4 8 0`} {...line} strokeWidth={2.6} />
        </>
      )}
      <Circle cx={nose.x} cy={nose.y} r={nose.r} fill={porcupine.eye} />
    </Svg>
  );
}

export const PorcupineIcon = memo(PorcupineIconView);
