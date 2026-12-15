// MediFácil - User preferences: language, day/night mode and introduction (RF-09, RF-10, RF-11)
import type { Lang } from "../i18n/texts.ts";

export type ThemeName = "light" | "dark";

export interface Preferences {
  lang: Lang;
  theme: ThemeName;
  /** The introduction is shown only until the user leaves it once. */
  introSeen: boolean;
}

/** First use: Spanish on a device set in Spanish, English on any other; day mode. */
export function defaultPreferences(locale: string): Preferences {
  return { lang: /^es\b/i.test(locale) ? "es" : "en", theme: "light", introSeen: false };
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
  return {
    lang: saved.lang === "en" || saved.lang === "es" ? saved.lang : base.lang,
    theme: saved.theme === "light" || saved.theme === "dark" ? saved.theme : base.theme,
    introSeen: saved.introSeen === true,
  };
}
