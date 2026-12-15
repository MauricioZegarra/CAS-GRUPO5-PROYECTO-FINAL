// MediFácil - User preferences (RF-09, RF-10, RF-11, RF-13)
import type { Lang } from "../i18n/texts.ts";

export type ThemeName = "light" | "dark";

export interface Preferences {
  lang: Lang;
  theme: ThemeName;
  /** The introduction is shown only until the user leaves it once. */
  introSeen: boolean;
  /** Text 20 % larger on every screen. */
  largeText: boolean;
  /** Second reminder for the doses the on-device model considers likely to be missed (RF-13). */
  smartReminders: boolean;
  /** Short sounds when a dose is logged. */
  sounds: boolean;
  /** The person accepted that the voice service of the browser or phone turns the voice into text when the device cannot do it alone (RF-32). */
  onlineVoice: boolean;
  /** How the app greets the user. Optional, and never part of a report. */
  name: string;
}

export const NAME_MAX = 24;

/** First use: Spanish on a device set in Spanish, English on any other; day mode. */
export function defaultPreferences(locale: string): Preferences {
  return { lang: /^es\b/i.test(locale) ? "es" : "en", theme: "light", introSeen: false, largeText: false, smartReminders: true, sounds: true, onlineVoice: false, name: "" };
}

/**
 * Reads the saved preferences. Damaged or unknown values fall back to the default of each
 * field, so a bad record never stops the app from opening.
 */
export function parsePreferences(raw: string | null, locale: string): Preferences {
  const base = defaultPreferences(locale);
  let saved: Partial<Preferences>;
  try {
    saved = (JSON.parse(raw ?? "{}") ?? {}) as Partial<Preferences>;
  } catch {
    return base;
  }
  const flag = (key: "introSeen" | "largeText" | "smartReminders" | "sounds" | "onlineVoice") => (typeof saved[key] === "boolean" ? saved[key] : base[key]);
  return {
    lang: saved.lang === "en" || saved.lang === "es" ? saved.lang : base.lang,
    theme: saved.theme === "light" || saved.theme === "dark" ? saved.theme : base.theme,
    introSeen: flag("introSeen"),
    largeText: flag("largeText"),
    smartReminders: flag("smartReminders"),
    sounds: flag("sounds"),
    onlineVoice: flag("onlineVoice"),
    name: typeof saved.name === "string" ? saved.name.slice(0, NAME_MAX) : base.name,
  };
}
