import { createContext, memo, use } from 'react';
import Svg, { Circle, Path } from 'react-native-svg';

import type { CoatId, OutfitId } from '@/core/rewards';
import { useTheme } from '@/constants/theme';

import { ICON_PATHS } from './logoArt';
import { Outfit } from './Outfit';

/** What every porcupine in the app wears (the player's choice in Settings). */
export const OutfitContext = createContext<OutfitId>('none');
/** The colour of its quills, chosen the same way. */
export const CoatContext = createContext<CoatId>('green');

/** calm: normal. puffed: quills up, wide-eyed (a conflict). asleep: idle. happy: solved. */
export type PorcupineMood = 'calm' | 'puffed' | 'asleep' | 'happy';

interface Shape {
  readonly quills: string;
  /** The quills standing up. */
  readonly puffed: string;
  readonly eye: number;
}

/**
 * The hedgehog of the logo, without its fence: the same quills and face, so the
 * two always match. Drawn in the logo's coordinates, facing right.
 */
const ADULT: Shape = {
  quills: ICON_PATHS.quills,
  puffed:
    'M132 430Q124 430 119.5 423.4L81.7 368.9Q76.6 361.5 83.1 355.2L120.4 319.3Q126.2 313.7 119.6 309.3L81.4 283.5Q73.9 278.5 82.8 277.2L128.5 270.2Q136.4 269 132.4 262L102.2 208.7Q97.7 200.9 105.8 204.8L155.7 228.8Q162.9 232.3 161.3 224.4L145.9 150.3Q144.1 141.5 149.9 148.4L196.2 203.2Q201.3 209.3 201.7 201.3L205.3 118.9Q205.7 109.9 209.2 118.2L242.3 196.6Q245.4 204 247.6 196.3L269.5 120Q272 111.3 273.4 120.2L286.8 209.2Q288 217.1 292.2 210.3L327.9 153.3Q332.7 145.7 333.6 154.6L353 340.1Q354 350 354 360L354 422Q354 430 346 430Z',
  eye: 17,
};

/** Hoglet: the same face with shorter, softer quills and a bigger eye. */
const BABY: Shape = {
  quills:
    'M132 430Q124 430 121.1 422.6L102.1 374.1Q93.4 351.8 102.7 334.4L110.3 320.2Q114.1 313.2 107.9 308.2L101.4 302.8Q90.9 294.4 106.4 282.1L119.1 272Q125.4 267 121.8 259.9L118.2 252.5Q112.2 240.6 131.4 235.4L147.2 231.2Q154.9 229.1 154.6 221.1L154.2 212.8Q153.7 199.5 173.5 202.2L189.7 204.3Q197.6 205.4 200.6 198L203.7 190.1Q208.8 177.6 225.8 187.7L239.7 195.9Q246.6 199.9 252.3 194.3L258.4 188.2Q268.1 178.6 279.7 194.3L289.1 207Q293.9 213.5 301.4 210.6L309.5 207.4Q322.3 202.4 327.4 225.8L351.9 340.2Q354 350 354 360L354 422Q354 430 346 430Z',
  puffed:
    'M132 430Q124 430 120 423.1L88.7 368.7Q82.7 358.3 90.8 349.5L118.4 319.6Q123.8 313.7 117.2 309.2L90 290.5Q80.1 283.7 91.7 280.5L126.4 271.1Q134.2 269 130.2 262L108.9 224.3Q103 213.8 114.4 217.4L153.7 229.8Q161.3 232.3 159.8 224.4L149.8 172.1Q147.6 160.4 156.4 168.5L194.7 203.9Q200.6 209.3 201.2 201.3L205.8 143.9Q206.8 131.9 212.5 142.5L241.9 196.9Q245.7 204 248.3 196.4L266.6 144.5Q270.6 133.2 273.2 144.9L287.5 209.3Q289.2 217.1 294 210.7L321.7 173.7Q328.9 164.1 330.5 176L352.7 340.1Q354 350 354 360L354 422Q354 430 346 430Z',
  eye: 22,
};

const EYE = { x: 322, y: 290 };
const NOSE = { x: 414, y: 320, r: 21 };

interface PorcupineIconProps {
  readonly size: number;
  /** The porcupette is drawn smaller, with baby proportions (Twins mode). */
  readonly baby?: boolean;
  readonly mood?: PorcupineMood;
  /** Shows this outfit instead of the player's choice (previews). */
  readonly outfit?: OutfitId;
  readonly coat?: CoatId;
}

function PorcupineIconView({ size, baby = false, mood = 'calm', outfit, coat }: PorcupineIconProps) {
  const chosen = use(OutfitContext);
  const wears = outfit ?? chosen;
  const chosenCoat = use(CoatContext);
  const { porcupine, coats } = useTheme();
  const coatId = coat ?? chosenCoat;
  const { body, edge, ink } =
    coatId === 'green' ? { body: porcupine.body, edge: porcupine.body, ink: porcupine.eye } : coats[coatId];
  const { quills, puffed, eye } = baby ? BABY : ADULT;
  // A scarf goes behind the eyes and mouth, everything else on top.
  const under = wears === 'scarf';
  const side = baby ? size * 0.8 : size;
  const line = { stroke: ink, strokeWidth: 12, strokeLinecap: 'round', strokeLinejoin: 'round', fill: 'none' } as const;
  return (
    <Svg width={side} height={side} viewBox="72 104 376 376">
      <Path d={mood === 'puffed' ? puffed : quills} fill={body} {...(edge !== body && { stroke: edge, strokeWidth: 8, strokeLinejoin: 'round' as const })} />
      <Path d={ICON_PATHS.face} fill={porcupine.face} stroke={edge} strokeWidth={8} strokeLinejoin="round" />
      {under && <Outfit id={wears} ink={ink} />}
      {mood === 'calm' && <Circle cx={EYE.x} cy={EYE.y} r={eye} fill={ink} />}
      {mood === 'puffed' && (
        <>
          <Circle cx={EYE.x} cy={EYE.y - 4} r={eye * 1.75} fill={porcupine.eyeWhite} stroke={ink} strokeWidth={7} />
          <Circle cx={EYE.x + 5} cy={EYE.y - 4} r={eye * 0.85} fill={ink} />
        </>
      )}
      {mood === 'asleep' && (
        <>
          {/* Closed eye, and a "Z" drawn as a path so it needs no font. */}
          <Path d={`M${EYE.x - 20} ${EYE.y}q20 20 40 0`} {...line} />
          <Path d="M408 112h30l-30 38h30" {...line} stroke={edge} strokeWidth={13} />
        </>
      )}
      {mood === 'happy' && (
        <>
          <Path d={`M${EYE.x - 20} ${EYE.y + 6}q20 -28 40 0`} {...line} />
          <Path d="M340 350q18 16 36 0" {...line} strokeWidth={10} />
        </>
      )}
      {!under && <Outfit id={wears} ink={ink} />}
      <Circle cx={NOSE.x} cy={NOSE.y} r={NOSE.r} fill={ink} />
    </Svg>
  );
}

export const PorcupineIcon = memo(PorcupineIconView);
