import React from "react";
import { Image } from "react-native";

const SOURCES = {
  bell: require("../../assets/ui/bell.png"),
  check: require("../../assets/ui/check.png"),
  report: require("../../assets/ui/report.png"),
  sun: require("../../assets/ui/sun.png"),
  moon: require("../../assets/ui/moon.png"),
  today: require("../../assets/ui/today.png"),
  add: require("../../assets/ui/add.png"),
  history: require("../../assets/ui/history.png"),
};
export type IconName = keyof typeof SOURCES;

/** Decorative icon painted in one colour; the text or the accessible name next to it carries the meaning. */
export function Icon({ name, size, color }: { name: IconName; size: number; color: string }) {
  return <Image source={SOURCES[name]} tintColor={color} style={{ width: size, height: size }} accessibilityElementsHidden aria-hidden />;
}
