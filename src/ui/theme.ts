// Colour palettes of day and night mode (RF-10). No React import, so contrast is checked by unit tests.
import type { ThemeName } from "../domain/preferences.ts";
import type { ViewStatus } from "../domain/tracking.ts";

const light = {
  header: "#17324D",      // header, splash and undo banner
  onHeader: "#FFFFFF",
  onHeaderMuted: "#DCE6F0",
  onHeaderAccent: "#8FE0DA",
  headerControl: "#2A4763",
  title: "#17324D",
  primary: "#1F7C78",     // main button, white text on top
  accent: "#1B716D",
  accentSoft: "#E3F1F0",
  orange: "#E8913F",
  rate: "#B45F12",
  bg: "#F5F8FB",
  card: "#FFFFFF",
  ink: "#1E293B",
  muted: "#5B6B80",
  line: "#D5DEE8",
  track: "#E8EEF5",
  red: "#B83A34",
  redSoft: "#FBE9E8",
  pendingFg: "#17324D",
  pendingBg: "#E8EEF5",
  skippedFg: "#9A5212",
  skippedBg: "#FDEEE0",
};
export type Palette = typeof light;

const dark: Palette = {
  header: "#0B1622",
  onHeader: "#FFFFFF",
  onHeaderMuted: "#B7C6D5",
  onHeaderAccent: "#8FE0DA",
  headerControl: "#22364A",
  title: "#E6EEF6",
  primary: "#1F7C78",
  accent: "#6FD0C9",
  accentSoft: "#173B42",
  orange: "#E8913F",
  rate: "#F2A65E",
  bg: "#101D2B",
  card: "#1A2B3D",
  ink: "#E6EEF6",
  muted: "#A3B4C6",
  line: "#2E4358",
  track: "#2E4358",
  red: "#F59A94",
  redSoft: "#43252B",
  pendingFg: "#C9D8E8",
  pendingBg: "#2B4159",
  skippedFg: "#F4B77C",
  skippedBg: "#432F1F",
};

export const palettes: Record<ThemeName, Palette> = { light, dark };

/** Text and background colours of each dose status. */
export function statusColors(c: Palette): Record<ViewStatus, { fg: string; bg: string }> {
  return {
    pending: { fg: c.pendingFg, bg: c.pendingBg },
    taken: { fg: c.accent, bg: c.accentSoft },
    skipped: { fg: c.skippedFg, bg: c.skippedBg },
    missed: { fg: c.red, bg: c.redSoft },
  };
}
