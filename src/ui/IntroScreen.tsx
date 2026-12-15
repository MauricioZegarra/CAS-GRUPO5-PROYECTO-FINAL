import React from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import type { IconName } from "./icons.tsx";
import { Icon } from "./icons.tsx";
import { Button } from "./components.tsx";
import { Logo } from "./Logo.tsx";
import { useSettings, useStyles } from "./settings.tsx";
import type { Palette } from "./theme.ts";

/** First contact with the app: what it does, language, day/night mode and the first action (RF-11). */
export function IntroScreen({ onAdd, onExplore }: { onAdd: () => void; onExplore: () => void }) {
  const { t, lang, theme, change } = useSettings();
  const styles = useStyles(makeStyles);
  return (
    <View style={styles.root} testID="intro">
      <View style={styles.hero}>
        <Logo size={84} />
        <Text style={styles.brand} accessibilityRole="header">MediFácil</Text>
        <Text style={styles.tagline}>{t.tagline}</Text>
      </View>
      <ScrollView style={styles.sheet} contentContainerStyle={styles.content}>
        <View style={styles.features}>
          <Feature icon="bell" text={t.intro.remind} />
          <Feature icon="check" text={t.intro.log} />
          <Feature icon="report" text={t.intro.report} />
        </View>
        <Choice label={t.intro.language} value={lang} onChange={(v) => change({ lang: v })}
          options={[{ value: "es", label: "Español" }, { value: "en", label: "English" }]} />
        <Choice label={t.intro.appearance} value={theme} onChange={(v) => change({ theme: v })}
          options={[{ value: "light", label: t.intro.day }, { value: "dark", label: t.intro.night }]} />
        <View style={styles.actions}>
          <Button label={t.today.add} testID="intro-add" onPress={onAdd} />
          <Button label={t.intro.explore} kind="secondary" testID="intro-explore" onPress={onExplore} />
        </View>
        <Text style={styles.note}>{t.disclaimer}</Text>
      </ScrollView>
    </View>
  );
}

function Feature({ icon, text }: { icon: IconName; text: string }) {
  const { colors } = useSettings();
  const styles = useStyles(makeStyles);
  return (
    <View style={styles.feature}>
      <View style={styles.featureIcon}><Icon name={icon} size={24} color={colors.accent} /></View>
      <Text style={styles.featureText}>{text}</Text>
    </View>
  );
}

interface ChoiceProps<T extends string> {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
}

/** Two options side by side; the chosen one is filled. */
function Choice<T extends string>({ label, value, options, onChange }: ChoiceProps<T>) {
  const styles = useStyles(makeStyles);
  return (
    <View style={styles.choice} accessibilityRole="radiogroup" accessibilityLabel={label}>
      <Text style={styles.choiceLabel}>{label}</Text>
      <View style={styles.segments}>
        {options.map((o) => (
          <Pressable key={o.value} testID={`choose-${o.value}`} accessibilityRole="radio" accessibilityLabel={o.label}
            accessibilityState={{ checked: o.value === value }} aria-checked={o.value === value}
            onPress={() => onChange(o.value)} style={[styles.segment, o.value === value && styles.segmentOn]}>
            <Text style={[styles.segmentText, o.value === value && styles.segmentTextOn]}>{o.label}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const makeStyles = (c: Palette) => StyleSheet.create({
  root: { flex: 1, backgroundColor: c.header },
  hero: { alignItems: "center", paddingTop: 28, paddingBottom: 24 },
  brand: { fontSize: 34, fontWeight: "800", color: c.onHeader, marginTop: 14 },
  tagline: { fontSize: 16, color: c.onHeaderMuted, marginTop: 2 },
  sheet: { flex: 1, backgroundColor: c.bg, borderTopLeftRadius: 28, borderTopRightRadius: 28 },
  content: { padding: 24, gap: 18, flexGrow: 1 },
  features: { gap: 14 },
  feature: { flexDirection: "row", alignItems: "center", gap: 14 },
  featureIcon: { width: 46, height: 46, borderRadius: 14, backgroundColor: c.accentSoft, alignItems: "center", justifyContent: "center" },
  featureText: { flex: 1, fontSize: 17, fontWeight: "600", color: c.ink },
  choice: { flexDirection: "row", alignItems: "center", gap: 12 },
  choiceLabel: { width: 92, fontSize: 15, fontWeight: "700", color: c.muted },
  segments: { flex: 1, flexDirection: "row", backgroundColor: c.track, borderRadius: 14, padding: 4 },
  segment: { flex: 1, minHeight: 44, borderRadius: 11, alignItems: "center", justifyContent: "center" },
  segmentOn: { backgroundColor: c.primary },
  segmentText: { fontSize: 15, fontWeight: "700", color: c.ink },
  segmentTextOn: { color: "#FFFFFF" },
  actions: { gap: 10, marginTop: "auto" },
  note: { fontSize: 13, color: c.muted, textAlign: "center" },
});
