import Svg, { Path } from 'react-native-svg';

/** Simple line icons, drawn in a 24×24 box. */
const PATHS = {
  undo: 'M9 5L4 10L9 15M4 10H14.5A5 5 0 0 1 14.5 20H10',
  redo: 'M15 5L20 10L15 15M20 10H9.5A5 5 0 0 0 9.5 20H14',
  clear: 'M4 7H20M9.5 7V4H14.5V7M6 7L7 20H17L18 7',
  hint: 'M9.5 17C9.5 14.5 6.5 13.5 6.5 9.5A5.5 5.5 0 0 1 17.5 9.5C17.5 13.5 14.5 14.5 14.5 17ZM10 20.5H14',
  lock: 'M6 11H18V20H6ZM8.5 11V8A3.5 3.5 0 0 1 15.5 8V11',
  check: 'M5 12.5L10 17.5L19 7',
  flame: 'M12.5 3C13 7 18 9 18 14.5A6 6 0 0 1 6 14.5C6 12 7 10.5 8.5 9C9 11 9.8 11.8 11 12C12 9 11 6 12.5 3Z',
  snowflake:
    'M12.0 3.0L12.0 21.0M9.5 4.5L12.0 7.0L14.5 4.5M9.5 19.5L12.0 17.0L14.5 19.5M19.8 7.5L4.2 16.5M17.2 6.1L16.3 9.5L19.7 10.4M4.3 13.6L7.7 14.5L6.8 17.9M19.8 16.5L4.2 7.5M19.7 13.6L16.3 14.5L17.2 17.9M6.8 6.1L7.7 9.5L4.3 10.4',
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
