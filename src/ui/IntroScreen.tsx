// First use: who the app is for, what it does in three steps and two ways to start (RF-11)
import { LinearGradient } from "expo-linear-gradient";
import React from "react";
import { StyleSheet, Text, View } from "react-native";
import type { Lang } from "../i18n/texts.ts";
import { Doctor, Leaves, MedicineTile, Plant, Rosa, Wordmark } from "./Art.tsx";
import { Body, Button, Choice, Heading, useWide } from "./components.tsx";
import type { IconName } from "./icons.tsx";
import { Icon } from "./icons.tsx";
import type { Scale } from "./settings.tsx";
import { useStyles, useUi } from "./settings.tsx";
import type { Palette } from "./theme.ts";
import { FONT, RADIUS } from "./theme.ts";

const FACT_ICON: IconName[] = ["user", "offline", "shield"];

export function IntroScreen({ onAdd, onExplore }: { onAdd: () => void; onExplore: () => void }) {
  const { session, state, t, colors: c } = useUi();
  const s = useStyles(makeStyles);
  const wide = useWide();
  const size = wide ? 300 : 178;
  const stepArt = [
    <MedicineTile key="0" med={{ doseUnit: "capsule", color: 1 }} size={92} />,
    <View key="1" style={s.tap}><Icon name="check" size={56} color={c.onPrimary} weight={3.4} /></View>,
    <Plant key="2" step={3} width={104} />,
  ];
  return (
    <View style={s.screen} testID="intro">
      <View style={[s.top, s.limit]}>
        <Wordmark />
        <Choice<Lang> label={t.settings.language} showLabel={false} value={state.preferences.lang} onChange={(lang) => session.setPreferences({ lang })}
          options={[{ value: "es", label: "ES", testID: "intro-es" }, { value: "en", label: "EN", testID: "intro-en" }]} />
      </View>
      <View style={[s.limit, wide && s.wide]}>
        <View role="img" aria-label={t.intro.art} style={[s.scene, wide && s.half]}>
          <LinearGradient colors={[c.heroEnd, c.heroTop]} style={s.hill} />
          <Leaves width={size * 0.42} tone="mint" style={s.leafLeft} />
          <Leaves width={size * 0.4} tone="coral" style={s.leafRight} />
          <View style={s.people}>
            <View style={{ marginRight: -size * 0.2 }}><Doctor width={size * 0.94} /></View>
            <Rosa width={size} />
          </View>
        </View>
        <View style={[s.words, wide && s.half]}>
          <Heading level={1} display>{t.intro.title}</Heading>
          <Text style={s.lead}>{t.intro.text}</Text>
          <Button title={t.intro.start} kind="primary" icon="plus" big onPress={onAdd} testID="intro-add" />
          <Button title={t.intro.explore} onPress={onExplore} testID="intro-explore" />
          <View style={s.facts}>
            {t.intro.facts.map((fact, i) => <View key={fact} style={s.fact}><Icon name={FACT_ICON[i]} size={20} color={c.primary} weight={2.2} /><Body small>{fact}</Body></View>)}
          </View>
        </View>
      </View>
      <View style={[s.limit, s.works]}>
        <Heading>{t.intro.works}</Heading>
        <View style={s.steps}>
          {t.intro.steps.map((step, i) => (
            <View key={step.title} style={[s.step, wide && s.stepWide]}>
              <View style={s.stepArt}>{stepArt[i]}</View>
              <View style={s.stepText}>
                <Heading level={3}>{`${i + 1}. ${step.title}`}</Heading>
                <Body muted>{step.text}</Body>
              </View>
            </View>
          ))}
        </View>
        <Body muted small>{t.disclaimer}</Body>
      </View>
    </View>
  );
}

const makeStyles = (c: Palette, f: Scale) => StyleSheet.create({
  screen: { gap: 18, paddingBottom: 32 },
  limit: { width: "100%", maxWidth: 1180, alignSelf: "center", paddingHorizontal: 18 },
  top: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingTop: 16, zIndex: 2 },
  wide: { flexDirection: "row", alignItems: "center", gap: 48, minHeight: 540 },
  half: { flex: 1 },
  scene: { justifyContent: "flex-end", overflow: "hidden", borderRadius: RADIUS.hero, backgroundColor: c.primarySoft, paddingTop: 18 },
  hill: { position: "absolute", left: "-12%", right: "-12%", bottom: 0, height: "62%", borderTopLeftRadius: 400, borderTopRightRadius: 400 },
  leafLeft: { position: "absolute", left: -8, bottom: -6 },
  leafRight: { position: "absolute", right: -10, bottom: -14 },
  people: { flexDirection: "row", alignItems: "flex-end", justifyContent: "center" },
  words: { gap: 14, paddingTop: 18 },
  lead: { fontFamily: FONT.regular, fontSize: f(19), lineHeight: f(28), color: c.ink },
  facts: { flexDirection: "row", flexWrap: "wrap", columnGap: 18, rowGap: 8, paddingTop: 4 },
  fact: { flexDirection: "row", alignItems: "center", gap: 7 },
  works: { gap: 14, marginTop: 14 },
  steps: { flexDirection: "row", flexWrap: "wrap", gap: 16 },
  step: { flexGrow: 1, flexBasis: 300, flexDirection: "row", alignItems: "center", gap: 16, backgroundColor: c.surface, borderRadius: RADIUS.card, padding: 20 },
  stepWide: { flexDirection: "column", alignItems: "flex-start", gap: 8 },
  stepText: { flexShrink: 1, gap: 2 },
  stepArt: { width: 104, minHeight: 96, justifyContent: "center" },
  tap: { width: 92, height: 92, borderRadius: 46, backgroundColor: c.primary, alignItems: "center", justifyContent: "center", borderWidth: 8, borderColor: c.primarySoft },
});
