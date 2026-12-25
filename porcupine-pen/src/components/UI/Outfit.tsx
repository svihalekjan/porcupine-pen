import { Circle, Ellipse, G, Path } from 'react-native-svg';

import type { OutfitId } from '@/core/rewards';
import { useTheme } from '@/constants/theme';

import type { PorcupineMood } from './PorcupineIcon';

const PETALS = [0, 72, 144, 216, 288].map((degrees) => {
  const angle = ((degrees - 90) * Math.PI) / 180;
  return { x: 250 + 21 * Math.cos(angle), y: 212 + 21 * Math.sin(angle) };
});

const HELMET = { cx: 320, cy: 306, r: 117 };

interface OutfitProps {
  readonly id: OutfitId;
  readonly ink: string;
}

/** The part of an outfit between the quills and the face. */
export function OutfitBehind({ id, ink }: OutfitProps) {
  const { wear } = useTheme();
  // The glass, tinted only around the face.
  if (id === 'astronaut') return <Circle {...HELMET} fill={wear.glass} opacity={0.5} />;
  if (id === 'wings') {
    const edge = { stroke: ink, strokeWidth: 8, strokeLinejoin: 'round' } as const;
    return (
      <G>
        <Path d="M250 344C160 318 92 346 90 392C90 440 176 452 250 344Z" fill={wear.pink} {...edge} />
        <Path d="M250 344C236 220 140 116 98 150C62 184 100 326 250 344Z" fill={wear.purple} {...edge} />
        <Path d="M214 316C196 244 144 184 122 196C106 212 142 294 214 316Z" fill={wear.pink} />
        <Circle cx={118} cy={176} r={9} fill={wear.white} />
        <Circle cx={102} cy={208} r={7} fill={wear.white} />
        <Ellipse cx={140} cy={392} rx={22} ry={16} fill={wear.gold} />
      </G>
    );
  }
  if (id !== 'hero') return null;
  return (
    <Path
      d="M240 270C196 280 134 318 90 384Q108 390 104 414Q128 412 138 440Q200 424 262 440L320 420Z"
      fill={wear.red}
      stroke={ink}
      strokeWidth={8}
      strokeLinejoin="round"
    />
  );
}

/** What the hedgehog wears, outlined in `ink`, in the same coordinates as `PorcupineIcon` (its head is about 240 to 370 across, from 217 down). */
export function Outfit({ id, ink, mood }: OutfitProps & { readonly mood: PorcupineMood }) {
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
    case 'sunglasses':
      return (
        // They slip down when it's startled, so its eyes show.
        <G transform={mood === 'puffed' ? 'translate(26 52)' : undefined}>
          <Path d="M286 272L212 256" {...edge} strokeWidth={13} fill="none" />
          <Path d="M274 262Q330 250 388 262Q392 318 344 322Q288 324 274 262Z" fill={wear.black} {...edge} />
          <Path d="M304 278L292 298M326 276L306 308" {...edge} stroke={wear.white} strokeWidth={9} />
        </G>
      );
    case 'headphones':
      return (
        <G>
          <Path d="M240 282C222 190 296 158 352 214" {...edge} strokeWidth={34} fill="none" />
          <Path d="M240 282C222 190 296 158 352 214" {...edge} stroke={wear.purple} strokeWidth={18} fill="none" />
          <Ellipse cx={246} cy={308} rx={33} ry={43} fill={wear.purple} {...edge} />
          <Ellipse cx={252} cy={308} rx={16} ry={25} fill={wear.gold} {...edge} strokeWidth={6} />
        </G>
      );
    case 'pirate':
      return (
        <G>
          {/* The patch flips up when it's startled. */}
          <Path d={mood === 'puffed' ? 'M222 244Q300 214 372 252' : 'M222 244L322 288L376 258'} {...edge} strokeWidth={9} fill="none" />
          <Path
            d={mood === 'puffed' ? 'M280 222H336Q336 258 308 258Q280 258 280 222Z' : 'M292 270H352Q354 318 322 318Q290 318 292 270Z'}
            fill={wear.black}
            {...edge}
          />
          <Path d="M206 226Q182 172 232 184Q250 118 304 118Q358 118 374 184Q424 172 398 226Q302 184 206 226Z" fill={wear.black} {...edge} />
          <Path d="M214 214Q302 172 390 214" {...edge} stroke={wear.gold} strokeWidth={9} fill="none" />
          <Path d="M278 178L330 150M278 150L330 178" {...edge} stroke={wear.white} strokeWidth={9} />
          <Circle cx={304} cy={158} r={18} fill={wear.white} />
          <Circle cx={298} cy={157} r={4.5} fill={wear.black} />
          <Circle cx={311} cy={157} r={4.5} fill={wear.black} />
        </G>
      );
    case 'viking':
      return (
        <G>
          <Path d="M254 206C214 212 184 178 190 118C206 150 230 160 262 160Z" fill={wear.horn} {...edge} />
          <Path d="M350 206C390 212 420 178 414 118C398 150 374 160 342 160Z" fill={wear.horn} {...edge} />
          <Path d="M242 216C242 160 268 134 302 134C336 134 362 160 362 216Z" fill={wear.steel} {...edge} />
          <Path d="M302 134V200" {...edge} strokeWidth={8} fill="none" />
          <Path d="M240 200H364Q374 200 374 210V218Q374 228 364 228H240Q230 228 230 218V210Q230 200 240 200Z" fill={wear.gold} {...edge} />
          <Circle cx={262} cy={214} r={5} fill={ink} />
          <Circle cx={302} cy={214} r={5} fill={ink} />
          <Circle cx={342} cy={214} r={5} fill={ink} />
        </G>
      );
    case 'hero':
      return (
        <G>
          <Path d="M232 262Q290 236 360 262Q388 280 376 304Q350 330 316 322Q280 318 232 290Z" fill={wear.blue} {...edge} />
          <Ellipse cx={322} cy={290} rx={33} ry={27} fill={wear.white} />
          <Path d="M210 366Q236 414 292 430" {...edge} strokeWidth={30} fill="none" />
          <Path d="M210 366Q236 414 292 430" {...edge} stroke={wear.red} strokeWidth={15} fill="none" />
          <Circle cx={250} cy={410} r={20} fill={wear.gold} {...edge} />
        </G>
      );
    case 'astronaut':
      return (
        <G>
          <Circle {...HELMET} {...edge} strokeWidth={22} fill="none" />
          <Circle {...HELMET} {...edge} stroke={wear.white} strokeWidth={10} fill="none" />
          <Path d="M352 214Q392 232 408 270" {...edge} stroke={wear.white} strokeWidth={13} fill="none" />
          <Path d="M232 404Q316 452 400 404L410 434Q316 484 222 434Z" fill={wear.white} {...edge} />
          <Circle cx={290} cy={447} r={9} fill={wear.red} />
          <Circle cx={320} cy={450} r={9} fill={wear.blue} />
        </G>
      );
    case 'ninja':
      return (
        <G>
          <Path d="M230 262L128 206L140 252L108 282L224 280Z" fill={wear.red} {...edge} />
          <Path d="M206 318Q300 342 402 312Q420 316 420 330C420 366 370 430 300 430C234 430 206 374 206 318Z" fill={wear.black} {...edge} />
          <Path d="M210 280Q214 216 268 212C316 206 344 230 360 262Q290 236 210 280Z" fill={wear.red} {...edge} />
          <Path d="M284 214L330 224L338 246L286 238Z" fill={wear.steel} {...edge} strokeWidth={6} />
        </G>
      );
    case 'detective':
      return (
        <G>
          <Path d="M244 206Q206 202 190 236Q220 244 262 226Z" fill={wear.tweedDark} {...edge} />
          <Path d="M346 206Q396 206 408 238Q374 246 338 226Z" fill={wear.tweedDark} {...edge} />
          <Path d="M240 222C240 160 266 136 302 136C338 136 364 160 364 222Q302 238 240 222Z" fill={wear.tweed} {...edge} />
          <Path d="M302 140V228M246 190Q302 206 358 190" {...edge} stroke={wear.tweedDark} strokeWidth={7} fill="none" />
          <Path d="M302 134L276 118V146ZM302 134L328 118V146Z" fill={wear.red} {...edge} strokeWidth={6} />
          <Path d="M348 324L386 378" {...edge} strokeWidth={28} />
          <Path d="M348 324L386 378" {...edge} stroke={wear.tweedDark} strokeWidth={13} />
          <Circle cx={322} cy={288} r={42} {...edge} strokeWidth={20} fill="none" />
          <Circle cx={322} cy={288} r={42} {...edge} stroke={wear.gold} strokeWidth={8} fill="none" />
        </G>
      );
    case 'knight':
      return (
        <G>
          <Path d="M306 188C290 126 222 106 160 142C190 146 182 170 158 184C196 184 214 200 232 224Z" fill={wear.red} {...edge} />
          {/* Open in front, so the eye shows; the visor is up. */}
          <Path
            d="M206 324C200 236 242 182 302 182C350 182 376 214 388 252L292 256Q270 276 274 330Q276 392 306 432C240 434 208 382 206 324Z"
            fill={wear.steel}
            {...edge}
          />
          <Path d="M252 236Q292 170 384 190L410 246Q330 226 266 262Z" fill={wear.steel} {...edge} />
          <Path d="M300 222L320 214M336 212L358 211" {...edge} strokeWidth={9} fill="none" />
          <Circle cx={254} cy={252} r={13} fill={wear.gold} {...edge} strokeWidth={6} />
          <Circle cx={236} cy={336} r={6} fill={ink} />
          <Circle cx={250} cy={382} r={6} fill={ink} />
        </G>
      );
    case 'wings':
      // The wings are behind the face; these are the feelers.
      return (
        <G>
          <Path d="M286 214Q276 160 240 142M316 214Q320 160 356 144" {...edge} strokeWidth={10} fill="none" />
          <Circle cx={238} cy={140} r={13} fill={wear.gold} {...edge} />
          <Circle cx={358} cy={142} r={13} fill={wear.gold} {...edge} />
        </G>
      );
    case 'crown':
      return <Path d="M254 226L240 138L276 172L302 118L328 172L364 138L350 226Z" fill={porcupine.crown} {...edge} />;
  }
}
