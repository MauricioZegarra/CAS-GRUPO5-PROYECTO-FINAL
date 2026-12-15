import React from "react";
import Svg, { Path } from "react-native-svg";

/** Line icons on a 24 px grid, drawn for this app. */
const PATHS = {
  today: "M12 4v3M12 17v3M4 12h3M17 12h3M12 12l3-2.5M12 12V8.5M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z",
  medicines: "M10.2 20.3a4.6 4.6 0 0 1-6.5-6.5l10-10a4.6 4.6 0 0 1 6.5 6.5l-10 10ZM8.7 8.8l6.5 6.5",
  progress: "M5 20v-6M12 20V9M19 20V4",
  settings: "M4 7h9M17 7h3M4 17h3M11 17h9M15 9.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5ZM9 19.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z",
  check: "M5 12.5l4.5 4.5L19 7.5",
  cross: "M6 6l12 12M18 6L6 18",
  dash: "M6 12h12",
  plus: "M12 5v14M5 12h14",
  camera: "M4 8h3.2L9 5.5h6L16.800 8H20v11H4V8ZM12 16.500a3.200 3.200 0 1 0 0-6.400 3.200 3.200 0 0 0 0 6.400Z",
  bell: "M6 16.500V11a6 6 0 1 1 12 0v5.500l1.500 1.500h-15L6 16.500ZM10 21h4",
  undo: "M8.500 5L4.500 9l4 4M4.500 9H14a5 5 0 0 1 0 10h-4",
  warning: "M12 4l9 16H3l9-16ZM12 10.500v4M12 17.200v.1",
  lock: "M6 11h12v9H6v-9ZM8.500 11V8a3.500 3.500 0 0 1 7 0v3",
} as const;
export type IconName = keyof typeof PATHS;

/** Decorative icon; the text or the accessible name next to it carries the meaning. */
export function Icon({ name, size, color, weight = 2 }: { name: IconName; size: number; color: string; weight?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden accessibilityElementsHidden importantForAccessibility="no">
      <Path d={PATHS[name]} stroke={color} strokeWidth={weight} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}
