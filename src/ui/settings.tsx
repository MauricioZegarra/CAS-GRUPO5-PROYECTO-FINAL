// Session, language, colours and text size shared by every screen (RF-09, RF-10)
import React, { createContext, useContext, useMemo, useSyncExternalStore } from "react";
import type { Session, SessionState } from "../application/session.ts";
import { localizeMedications } from "../data/sampleData.ts";
import type { Medication } from "../domain/medication.ts";
import type { Texts } from "../i18n/texts.ts";
import { texts } from "../i18n/texts.ts";
import type { Palette } from "./theme.ts";
import { palettes } from "./theme.ts";

/** Converts a design size into the size chosen by the user (normal or large text). */
export type Scale = (size: number) => number;

interface Ui {
  session: Session;
  state: SessionState;
  /** Medicines with names and units in the language of the screen. */
  medications: Medication[];
  t: Texts;
  colors: Palette;
  scale: Scale;
}

const UiContext = createContext<Ui | null>(null);

const normal: Scale = (size) => size;
const large: Scale = (size) => Math.round(size * 1.22);

export function UiProvider({ session, children }: { session: Session; children: React.ReactNode }) {
  const state = useSyncExternalStore(session.subscribe, session.state, session.state);
  const { lang, theme, largeText } = state.preferences;
  const medications = useMemo(() => localizeMedications(state.data.medications, lang), [state.data.medications, lang]);
  const value = useMemo(
    () => ({ session, state, medications, t: texts(lang), colors: palettes[theme], scale: largeText ? large : normal }),
    [session, state, medications, lang, theme, largeText]);
  return <UiContext.Provider value={value}>{children}</UiContext.Provider>;
}

export function useUi(): Ui {
  const value = useContext(UiContext);
  if (!value) throw new Error("UiProvider is missing");
  return value;
}

/** Styles that follow the active colours and text size. `make` must be defined outside the component. */
export function useStyles<T>(make: (c: Palette, f: Scale) => T): T {
  const { colors, scale } = useUi();
  return useMemo(() => make(colors, scale), [make, colors, scale]);
}
