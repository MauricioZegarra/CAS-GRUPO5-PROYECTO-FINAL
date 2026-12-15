// Visual identity of MediFácil: the blister pack. Aluminium foil greys, indigo ink and a two-colour capsule.
// No React import, so the contrast of every pair is checked by unit tests (WCAG 2.2, 1.4.3 and 1.4.11).
import type { ThemeName } from "../domain/preferences.ts";
import type { ViewStatus } from "../domain/tracking.ts";

const light = {
  bg: "#EDF0F6",
  surface: "#FFFFFF",
  foil: "#D8DFEA",
  foilLight: "#EAEEF5",
  foilEdge: "#7C889B",     // outline of a cavity: 3:1 on the foil
  line: "#C9D1DE",
  ink: "#1D1F4E",
  muted: "#50557A",
  primary: "#2F4BDB",
  onPrimary: "#FFFFFF",
  primarySoft: "#E1E7FD",
  capsule: "#FFC83D",
  capsuleEnd: "#FFFFFF",
  hole: "#4A5068",
  taken: "#17694B",
  takenSoft: "#DCF0E7",
  missed: "#A9211A",
  missedSoft: "#FBE4E2",
  skipped: "#4F546F",
  skippedSoft: "#E2E6EE",
};
export type Palette = typeof light;

const dark: Palette = {
  bg: "#13142C",
  surface: "#1D1F42",
  foil: "#2A2D57",
  foilLight: "#343867",
  foilEdge: "#8D93BD",
  line: "#3B3F6E",
  ink: "#F1F3FC",
  muted: "#B7BCDA",
  primary: "#93A6FF",
  onPrimary: "#13142C",
  primarySoft: "#2C3270",
  capsule: "#FFC83D",
  capsuleEnd: "#F4F6FC",
  hole: "#0C0D1E",
  taken: "#79DDB2",
  takenSoft: "#183F34",
  missed: "#FFA39B",
  missedSoft: "#4C2230",
  skipped: "#C5C9E0",
  skippedSoft: "#343860",
};

export const palettes: Record<ThemeName, Palette> = { light, dark };

/** Text and background colours of each dose status. */
export function statusColors(c: Palette): Record<ViewStatus, { fg: string; bg: string }> {
  return {
    pending: { fg: c.ink, bg: c.foil },
    taken: { fg: c.taken, bg: c.takenSoft },
    skipped: { fg: c.skipped, bg: c.skippedSoft },
    missed: { fg: c.missed, bg: c.missedSoft },
  };
}

/** Atkinson Hyperlegible Next, designed by the Braille Institute for readers with low vision. */
export const FONT = { regular: "Atkinson-Regular", semibold: "Atkinson-SemiBold", heavy: "Atkinson-ExtraBold" } as const;

/** Smallest touch target. WCAG 2.2 asks for 24 px; 48 px is easier for an unsteady hand. */
export const TOUCH = 48;
/** From this width the sections move from the bottom bar to a side rail. */
export const WIDE = 900;
