// First use: one sentence, one pill to press and two ways to go on (RF-11)
import React, { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import type { Lang } from "../i18n/texts.ts";
import { Cavity } from "./Blister.tsx";
import { Body, Button, Choice, Heading } from "./components.tsx";
import { Wordmark } from "./Logo.tsx";
import { useStyles, useUi } from "./settings.tsx";
import type { Palette } from "./theme.ts";
import { TOUCH } from "./theme.ts";

const PILLS = 6;

export function IntroScreen({ onAdd, onExplore, wide }: { onAdd: () => void; onExplore: () => void; wide: boolean }) {
  const { session, state, t } = useUi();
  const s = useStyles(makeStyles);
  const [popped, setPopped] = useState<ReadonlySet<number>>(new Set([0]));
  const press = (i: number) => setPopped((p) => {
    const next = new Set(p);
    if (!next.delete(i)) next.add(i);
    return next;
  });
  return (
    <View style={s.screen} testID="intro">
      <View style={s.top}>
        <Wordmark />
        <Choice<Lang> label={t.settings.language} showLabel={false} value={state.preferences.lang} onChange={(lang) => session.setPreferences({ lang })}
          options={[{ value: "es", label: "ES", testID: "intro-es" }, { value: "en", label: "EN", testID: "intro-en" }]} />
      </View>
      <View style={[s.body, wide && s.wide]}>
        <View style={[s.packBox, wide && s.half]}>
          <View style={s.pack}>
            {Array.from({ length: PILLS }, (_, i) => (
              <Pressable key={i} onPress={() => press(i)} role="button" aria-label={`${t.intro.try} (${i + 1}/${PILLS})`} aria-pressed={popped.has(i)} testID={`pill-${i}`}
                style={({ pressed }) => [s.pill, pressed && s.pressed]}>
                <Cavity status={popped.has(i) ? "taken" : "pending"} size={wide ? 112 : 88} turned={i % 2 === 1} />
              </Pressable>
            ))}
          </View>
          <Body muted testID="pill-hint">{popped.size > 1 ? t.intro.popped : t.intro.try}</Body>
        </View>
        <View style={[s.words, wide && s.half]}>
          <Heading level={1} display>{t.intro.title}</Heading>
          <Body>{t.intro.text}</Body>
          <Body>{t.intro.privacy}</Body>
          <Button title={t.intro.start} kind="primary" onPress={onAdd} testID="intro-add" />
          <Button title={t.intro.explore} onPress={onExplore} testID="intro-explore" />
          <Body muted small>{t.disclaimer}</Body>
        </View>
      </View>
    </View>
  );
}

const makeStyles = (c: Palette) => StyleSheet.create({
  screen: { flexGrow: 1, gap: 24 },
  top: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  body: { gap: 24 },
  wide: { flexDirection: "row", alignItems: "center", gap: 64, flexGrow: 1 },
  half: { flex: 1 },
  packBox: { alignItems: "center", gap: 10 },
  pack: { backgroundColor: c.foil, borderRadius: 28, padding: 16, flexDirection: "row", flexWrap: "wrap", justifyContent: "center", maxWidth: 440 },
  pill: { minWidth: TOUCH, minHeight: TOUCH, margin: 4, borderRadius: 60 },
  pressed: { transform: [{ scale: 0.92 }] },
  words: { gap: 16, maxWidth: 560 },
});
