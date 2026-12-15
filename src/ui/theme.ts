// Visual identity of MediFácil: clinical teal, a warm coral for people and plants, and navy ink. The sky of the header follows the day.
// No React import, so the contrast of every pair is checked by unit tests (WCAG 2.2, 1.4.3 and 1.4.11).
import type { ThemeName } from "../domain/preferences.ts";
import type { ViewStatus } from "../domain/tracking.ts";
import type { Tint } from "./art/things.ts";

const light = {
  bg: "#EEF7F6",
  surface: "#FFFFFF",
  sunken: "#E2F1EF",
  line: "#CFE2DF",
  edge: "#64808A",         // outline of a control: 3:1 on every background
  ink: "#12304A",
  muted: "#45606E",
  primary: "#00766F",
  onPrimary: "#FFFFFF",
  primarySoft: "#D5F0EC",
  heroTop: "#005A55",
  heroEnd: "#00726C",
  onHero: "#FFFFFF",
  onHeroMuted: "#D3F1EE",
  coral: "#FF7A66",        // drawings only: never carries text in white
  coralSoft: "#FFE9E4",
  sun: "#FFB84D",
  taken: "#17734A",
  takenSoft: "#DAF2E4",
  missed: "#B02E26",
  missedSoft: "#FDE4E0",
  skipped: "#4C5C6B",
  skippedSoft: "#E4EAEE",
};
export type Palette = typeof light;

const dark: Palette = {
  bg: "#0B1B22",
  surface: "#142A32",
  sunken: "#1C3740",
  line: "#2C4A54",
  edge: "#86A3AC",
  ink: "#F0F8F8",
  muted: "#B3C8CD",
  primary: "#63D8CD",
  onPrimary: "#06272A",
  primarySoft: "#144541",
  heroTop: "#06302F",
  heroEnd: "#0B5551",
  onHero: "#FFFFFF",
  onHeroMuted: "#BFE5E1",
  coral: "#FF8F7D",
  coralSoft: "#472722",
  sun: "#FFC56B",
  taken: "#7CDDA8",
  takenSoft: "#17402C",
  missed: "#FFA499",
  missedSoft: "#4C221E",
  skipped: "#C3D0D8",
  skippedSoft: "#2B3F49",
};

export const palettes: Record<ThemeName, Palette> = { light, dark };

/** Tones of the medicines, in the order of Medication.color. The name is always next to them, so colour is never the only clue. */
const TONES: Omit<Tint, "soft">[] = [
  { main: "#12A096", deep: "#0B6F69" }, { main: "#FF7A66", deep: "#C9402E" }, { main: "#7A70EA", deep: "#453DB0" },
  { main: "#FFB84D", deep: "#A86A00" }, { main: "#3D9BE9", deep: "#1C6DB5" }, { main: "#D26CC3", deep: "#8F3383" },
];
const SOFT: Record<ThemeName, string[]> = {
  light: ["#D5F1EE", "#FFE5E0", "#E8E6FD", "#FFEFD3", "#DDEEFD", "#F9E1F5"],
  dark: ["#12403D", "#4A2822", "#2D2A58", "#46351A", "#17384F", "#452444"],
};
export const tintOf = (color: number | undefined, theme: ThemeName): Tint => {
  const i = (color ?? 0) % TONES.length;
  return { ...TONES[i], soft: SOFT[theme][i] };
};

/** Text and background colours of each dose status. */
export function statusColors(c: Palette): Record<ViewStatus, { fg: string; bg: string }> {
  return {
    pending: { fg: c.primary, bg: c.primarySoft },
    taken: { fg: c.taken, bg: c.takenSoft },
    skipped: { fg: c.skipped, bg: c.skippedSoft },
    missed: { fg: c.missed, bg: c.missedSoft },
  };
}

/**
 * Reading text in Atkinson Hyperlegible Next, designed by the Braille Institute for readers with low vision.
 * Titles and large numbers in Nunito, round and open.
 */
export const FONT = { regular: "Atkinson-Regular", semibold: "Atkinson-SemiBold", bold: "Nunito-Bold", heavy: "Nunito-ExtraBold" } as const;

/** Smallest touch target. WCAG 2.2 asks for 24 px; 48 px is easier for an unsteady hand. */
export const TOUCH = 48;
/** From this width the sections move from the bottom bar to a side rail. */
export const WIDE = 960;
export const RADIUS = { control: 14, card: 24, hero: 32 } as const;
