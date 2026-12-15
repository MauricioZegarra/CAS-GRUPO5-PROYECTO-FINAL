import React from "react";
import Svg, { Path } from "react-native-svg";

/** Line icons on a 24 px grid, drawn for this app. */
const PATHS = {
  today: "M4 11.500L12 5l8 6.500M6.500 10v9.500h11V10M10 19.500v-5h4v5",
  medicines: "M10.2 20.3a4.6 4.6 0 0 1-6.5-6.5l10-10a4.6 4.6 0 0 1 6.5 6.5l-10 10ZM8.7 8.8l6.5 6.5",
  progress: "M4 17l5-6 4 3.500L20 6M15.500 6H20v4.500",
  settings: "M5 7h14M5 12h14M5 17h14",
  check: "M5 12.5l4.5 4.5L19 7.5",
  cross: "M6 6l12 12M18 6L6 18",
  dash: "M6 12h12",
  plus: "M12 5v14M5 12h14",
  camera: "M4 8h3.2L9 5.5h6L16.800 8H20v11H4V8ZM12 16.500a3.200 3.200 0 1 0 0-6.400 3.200 3.200 0 0 0 0 6.400Z",
  bell: "M6 16.500V11a6 6 0 1 1 12 0v5.500l1.500 1.500h-15L6 16.500ZM10 21h4",
  undo: "M8.500 5L4.500 9l4 4M4.500 9H14a5 5 0 0 1 0 10h-4",
  warning: "M12 4l9 16H3l9-16ZM12 10.500v4M12 17.200v.1",
  sun: "M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM12 2.500v2M12 19.500v2M2.500 12h2M19.500 12h2M5.300 5.300l1.400 1.400M17.300 17.300l1.400 1.400M5.300 18.700l1.400-1.400M17.300 6.700l1.400-1.400",
  moon: "M20 14.500A8.500 8.500 0 0 1 9.500 4 8.500 8.500 0 1 0 20 14.500Z",
  cloud: "M7 18h10a4 4 0 0 0 .6-7.950A6 6 0 0 0 6.200 11 3.500 3.500 0 0 0 7 18Z",
  speaker: "M4 9.500v5h3.500L12 18.500v-13L7.500 9.500H4ZM15.500 9a4 4 0 0 1 0 6M18 6.500a7.500 7.500 0 0 1 0 11",
  clock: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM12 7v5l3.500 2",
  calendar: "M4.500 6.500h15v13h-15v-13ZM4.500 10.500h15M8.500 4v4M15.500 4v4",
  clipboard: "M7 5.500h10v15H7v-15ZM9.500 5.500V3.500h5v2M9.800 10.500h4.400M9.800 14.500h4.400",
  pencil: "M5 19l1-4L16.500 4.500l3 3L9 18l-4 1ZM14 7l3 3",
  trash: "M5 7h14M9.500 7V4.500h5V7M7 7l1 13h8l1-13M10.500 11v5.500M13.500 11v5.500",
  shield: "M12 3.500l7.500 3v5c0 4.500-3 7.800-7.500 9.500-4.500-1.700-7.500-5-7.500-9.500v-5l7.500-3ZM8.500 12l2.500 2.500 4.500-5",
  offline: "M4 5l16 14M8.500 15.500a5 5 0 0 1 6-.800M5 12a10 10 0 0 1 4-2.300M13.500 9.200A10 10 0 0 1 19 12M12 19v.1",
  user: "M12 11.500a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM4.500 20.500a7.500 7.500 0 0 1 15 0",
  play: "M8 5.500v13l10.500-6.500L8 5.500Z",
  share: "M12 15V4M8 7.500L12 3.500l4 4M5.500 12v8h13v-8",
  next: "M9.500 5.500L16 12l-6.500 6.500",
  brain: "M12 5.500A3 3 0 0 0 6.500 7 3.200 3.200 0 0 0 5 12.500 3.200 3.200 0 0 0 7 17.500a2.700 2.700 0 0 0 5 .500V5.500ZM12 5.500A3 3 0 0 1 17.500 7 3.200 3.200 0 0 1 19 12.500a3.200 3.200 0 0 1-2 5 2.700 2.700 0 0 1-5 .500M9 10.500c1 0 1.500.500 1.500 1.500M15 10.500c-1 0-1.500.500-1.500 1.500",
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
