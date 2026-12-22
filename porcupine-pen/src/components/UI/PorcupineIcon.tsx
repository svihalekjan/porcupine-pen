import { memo } from 'react';
import Svg, { Circle, Ellipse, Path } from 'react-native-svg';

/**
 * Quills: a zig-zag along an arc over the porcupine's back. Points alternate
 * between an inner radius (hidden behind the body) and an outer radius (the tips).
 * Computed once at module load in the 100×100 viewBox.
 */
const QUILLS_PATH = (() => {
  const cx = 44;
  const cy = 60;
  const spikes = 10;
  const points: string[] = [];
  for (let i = 0; i <= spikes * 2; i++) {
    const t = i / (spikes * 2);
    const angle = ((200 - t * 205) * Math.PI) / 180; // from the tail, over the back, to the head
    const tip = i % 2 === 1;
    const rx = tip ? 43 : 28;
    const ry = tip ? 40 : 20;
    const x = cx + rx * Math.cos(angle);
    const y = cy - ry * Math.sin(angle);
    points.push(`${x.toFixed(1)},${y.toFixed(1)}`);
  }
  return `M${points.join(' L')} Z`;
})();

interface PorcupineIconProps {
  readonly size: number;
}

/** A cozy porcupine facing right. */
function PorcupineIconView({ size }: PorcupineIconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Path d={QUILLS_PATH} fill="#6B4A35" />
      {/* feet */}
      <Ellipse cx={34} cy={82} rx={7} ry={4.5} fill="#7A5236" />
      <Ellipse cx={58} cy={82} rx={7} ry={4.5} fill="#7A5236" />
      {/* body */}
      <Ellipse cx={46} cy={62} rx={32} ry={21} fill="#B07C55" />
      {/* face */}
      <Ellipse cx={74} cy={63} rx={17} ry={14} fill="#F1D3B3" />
      <Circle cx={90} cy={64} r={3.6} fill="#3B2F2A" />
      <Circle cx={76} cy={58} r={3.2} fill="#3B2F2A" />
      <Circle cx={77.1} cy={56.9} r={1.1} fill="#FFFFFF" />
      <Circle cx={79} cy={68} r={3.2} fill="#F4A6A6" opacity={0.85} />
    </Svg>
  );
}

export const PorcupineIcon = memo(PorcupineIconView);
