import Svg, { Path } from 'react-native-svg';

/** Simple line icons, drawn in a 24×24 box. */
const PATHS = {
  undo: 'M9 5L4 10L9 15M4 10H14.5A5 5 0 0 1 14.5 20H10',
  redo: 'M15 5L20 10L15 15M20 10H9.5A5 5 0 0 0 9.5 20H14',
  clear: 'M4 7H20M9.5 7V4H14.5V7M6 7L7 20H17L18 7',
  hint: 'M9.5 17C9.5 14.5 6.5 13.5 6.5 9.5A5.5 5.5 0 0 1 17.5 9.5C17.5 13.5 14.5 14.5 14.5 17ZM10 20.5H14',
  cross: 'M6.5 6.5L17.5 17.5M17.5 6.5L6.5 17.5',
};

export type IconName = keyof typeof PATHS;

interface IconProps {
  readonly name: IconName;
  readonly color: string;
  readonly size?: number;
}

export function Icon({ name, color, size = 24 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d={PATHS[name]} stroke={color} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </Svg>
  );
}
