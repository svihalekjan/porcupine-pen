import { createContext, memo, use } from 'react';
import Svg, { Path } from 'react-native-svg';

import { CAST } from '@/constants/theme';
import { STARTER, type CharacterId } from '@/core/characters';

import { CHARACTER_ART, type Mood } from './CharacterArt';

/** Who is on the board now: everyone unlocked and not benched. */
export const SquadContext = createContext<readonly CharacterId[]>([STARTER]);

interface CharacterIconProps {
  readonly size: number;
  readonly mood?: Mood;
  /** The first of the squad if left out. */
  readonly character?: CharacterId;
}

function CharacterIconView({ size, mood = 'calm', character }: CharacterIconProps) {
  const [lead] = use(SquadContext);
  const { outline, draw } = CHARACTER_ART[character ?? lead];
  return (
    // Room around the 100 × 100 drawing for the light edge.
    <Svg width={size} height={size} viewBox="-6 -6 112 112">
      {outline.map((d) => (
        <Path key={d} d={d} fill={CAST.white} stroke={CAST.white} strokeWidth={13} strokeLinejoin="round" />
      ))}
      {draw(mood)}
    </Svg>
  );
}

export const CharacterIcon = memo(CharacterIconView);
