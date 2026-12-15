// Language and day/night mode shared by every screen (RF-09, RF-10)
import React, { createContext, useContext, useMemo } from "react";
import type { Preferences, ThemeName } from "../domain/preferences.ts";
import type { Lang, Texts } from "../i18n/texts.ts";
import { texts } from "../i18n/texts.ts";
import type { Palette } from "./theme.ts";
import { palettes } from "./theme.ts";

export interface Settings {
  lang: Lang;
  theme: ThemeName;
  t: Texts;
  colors: Palette;
  change: (part: Partial<Preferences>) => void;
}

const SettingsContext = createContext<Settings | null>(null);

export function SettingsProvider({ preferences, onChange, children }: {
  preferences: Preferences; onChange: Settings["change"]; children: React.ReactNode;
}) {
  const { lang, theme } = preferences;
  const value = useMemo(
    () => ({ lang, theme, t: texts(lang), colors: palettes[theme], change: onChange }),
    [lang, theme, onChange]);
  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export function useSettings(): Settings {
  const value = useContext(SettingsContext);
  if (!value) throw new Error("SettingsProvider is missing");
  return value;
}

/** Styles that follow the active palette. `make` must be defined outside the component. */
export function useStyles<T>(make: (c: Palette) => T): T {
  const { colors } = useSettings();
  return useMemo(() => make(colors), [make, colors]);
}
