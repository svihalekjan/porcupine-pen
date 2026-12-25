import { Circle, Ellipse, G, Path } from 'react-native-svg';

import type { OutfitId } from '@/core/rewards';
import { useTheme } from '@/constants/theme';

const PETALS = [0, 72, 144, 216, 288].map((degrees) => {
  const angle = ((degrees - 90) * Math.PI) / 180;
  return { x: 250 + 21 * Math.cos(angle), y: 212 + 21 * Math.sin(angle) };
});

/** What the hedgehog wears, outlined in `ink`, in the same coordinates as `PorcupineIcon` (its head is about 240 to 370 across, from 217 down). */
export function Outfit({ id, ink }: { readonly id: OutfitId; readonly ink: string }) {
  const { porcupine, wear } = useTheme();
  const edge = { stroke: ink, strokeWidth: 8, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
  switch (id) {
    case 'none':
      return null;
    case 'flower':
      return (
        <G>
          {PETALS.map(({ x, y }) => (
            <Circle key={x} cx={x} cy={y} r={17} fill={wear.white} {...edge} strokeWidth={6} />
          ))}
          <Circle cx={250} cy={212} r={15} fill={wear.gold} />
        </G>
      );
    case 'gradcap':
      return (
        <G>
          <Path d="M244 168V214Q302 240 360 214V168Z" fill={wear.blue} {...edge} />
          <Path d="M302 112L408 152L302 192L196 152Z" fill={wear.blue} {...edge} />
          <Path d="M302 152L386 168V206" {...edge} stroke={wear.gold} strokeWidth={9} fill="none" />
          <Circle cx={386} cy={210} r={10} fill={wear.gold} />
        </G>
      );
    case 'beanie':
      return (
        <G>
          <Path d="M242 214C242 156 268 138 302 138C336 138 362 156 362 214Z" fill={wear.blue} {...edge} />
          <Path d="M244 200H360Q372 200 372 212V218Q372 230 360 230H244Q232 230 232 218V212Q232 200 244 200Z" fill={wear.white} {...edge} />
          <Circle cx={302} cy={132} r={19} fill={wear.white} {...edge} />
        </G>
      );
    case 'glasses':
      return (
        <G>
          <Path d="M284 286L214 268M360 284L380 280" {...edge} strokeWidth={10} fill="none" />
          <Circle cx={322} cy={288} r={38} {...edge} strokeWidth={11} fill="none" />
        </G>
      );
    case 'bow':
      return (
        <G>
          <Path d="M250 414L198 382Q190 414 198 446ZM250 414L302 382Q310 414 302 446Z" fill={wear.red} {...edge} />
          <Circle cx={250} cy={414} r={15} fill={wear.red} {...edge} />
        </G>
      );
    case 'hardhat':
      return (
        <G>
          <Path d="M240 214C240 158 268 134 302 134C336 134 364 158 364 214Z" fill={wear.gold} {...edge} />
          <Path d="M286 138V188M318 138V188" {...edge} fill="none" />
          <Path d="M232 206H396Q406 206 406 216T396 226H232Q222 226 222 216T232 206Z" fill={wear.gold} {...edge} />
        </G>
      );
    case 'strawhat':
      return (
        <G>
          <Ellipse cx={302} cy={216} rx={112} ry={19} fill={wear.straw} {...edge} />
          <Path d="M246 212C246 156 270 136 302 136C334 136 358 156 358 212Q302 226 246 212Z" fill={wear.straw} {...edge} />
          <Path d="M249 194Q302 208 355 194L358 212Q302 226 246 212Z" fill={wear.red} />
        </G>
      );
    case 'wizard':
      return (
        <G>
          <Ellipse cx={302} cy={216} rx={104} ry={18} fill={wear.purple} {...edge} />
          <Path d="M250 210L304 112L330 124L356 210Q302 224 250 210Z" fill={wear.purple} {...edge} />
          <Circle cx={292} cy={184} r={8} fill={wear.gold} />
          <Circle cx={326} cy={194} r={6} fill={wear.gold} />
          <Circle cx={314} cy={150} r={7} fill={wear.gold} />
        </G>
      );
    case 'scarf':
      return (
        // Around the neck, along the back of the face, with one end hanging down.
        <Path
          d="M262 216C222 226 200 268 200 316C200 356 212 392 230 420M206 366L164 422"
          {...edge}
          stroke={porcupine.scarf}
          strokeWidth={34}
          fill="none"
        />
      );
    case 'headlamp':
      return (
        <G>
          {/* The band follows the forehead; the beam falls ahead of the nose. */}
          <Path d="M240 240Q288 196 352 226" {...edge} strokeWidth={34} fill="none" />
          <Path d="M240 240Q288 196 352 226" {...edge} stroke={wear.red} strokeWidth={18} fill="none" />
          <Path d="M372 200L406 184V252L376 236Z" fill={wear.gold} opacity={0.45} />
          <Path d="M330 186H366L380 200V238L366 250H330Z" fill={wear.white} {...edge} />
          <Ellipse cx={376} cy={218} rx={12} ry={24} fill={wear.gold} {...edge} />
        </G>
      );
    case 'crown':
      return <Path d="M254 226L240 138L276 172L302 118L328 172L364 138L350 226Z" fill={porcupine.crown} {...edge} />;
  }
}
