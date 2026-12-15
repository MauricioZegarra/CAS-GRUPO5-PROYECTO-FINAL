// How the person is today, their measurements and the way to their progress and appointments (RF-05, RF-28, RF-29)
import React, { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { momentText, readingText } from "../domain/describe.ts";
import type { ReadingKind, Symptom } from "../domain/journal.ts";
import { nextVisits, READING_KINDS, readingsOf, SYMPTOMS } from "../domain/journal.ts";
import { DAY_MS } from "../domain/scheduler.ts";
import { adherenceAt } from "../domain/tracking.ts";
import { Leaves } from "./Art.tsx";
import { Body, Button, Card, Notice, TitleHero, useWide } from "./components.tsx";
import type { IconName } from "./icons.tsx";
import { Icon } from "./icons.tsx";
import { useNav } from "./nav.tsx";
import { MenuGroup, MenuRow } from "./parts.tsx";
import type { Scale } from "./settings.tsx";
import { useStyles, useUi } from "./settings.tsx";
import type { Palette } from "./theme.ts";
import { FONT } from "./theme.ts";
import { PlantCard } from "./TodayScreen.tsx";

export const KIND_ICON: Record<ReadingKind, IconName> = { pressure: "health", glucose: "drop", weight: "scale" };

export function HealthScreen({ banners }: { banners: React.ReactNode }) {
  const { state: { data: { doses }, journal, now }, t } = useUi();
  const s = useStyles(makeStyles);
  const wide = useWide();
  const { open } = useNav();
  const week = adherenceAt(doses.filter((d) => now.getTime() - d.time.getTime() < 7 * DAY_MS), now);
  const visit = nextVisits(journal, now).at(0);
  return (
    <View>
      <TitleHero title={t.sections.health.title} text={t.sections.health.text} art={<Leaves width={72} tone="coral" style={s.leaf} />} />
      <View style={s.page}>
        {banners}
        <View style={wide ? s.columns : s.stack}>
          <View style={[s.stack, wide && s.column]}>
            <FeelingCard />
            <PlantCard />
          </View>
          <View style={[s.stack, wide && s.column]}>
            <MenuGroup title={t.health.measures}>
              {READING_KINDS.map((kind) => {
                const last = readingsOf(journal, kind).at(-1);
                return <MenuRow key={kind} icon={KIND_ICON[kind]} title={t.health.kinds[kind]} text={last ? `${readingText(last, t)}, ${momentText(new Date(last.at), now, t)}` : t.health.none} onPress={() => open({ name: "readings", kind })} testID={`open-${kind}`} />;
              })}
            </MenuGroup>
            <MenuGroup>
              <MenuRow icon="progress" title={t.health.progress} text={week === null ? t.health.progressText : t.family.week(week)} onPress={() => open({ name: "progress" })} testID="open-progress" />
              <MenuRow icon="calendar" title={t.visits.title} text={visit ? `${visit.doctor || t.visits.noName}, ${momentText(new Date(visit.at), now, t)}` : t.health.visitsNone} onPress={() => open({ name: "visits" })} testID="open-visits" />
            </MenuGroup>
          </View>
        </View>
      </View>
    </View>
  );
}

/** The five faces, from very bad to very good. */
const FACES = ["😣", "🙁", "😐", "🙂", "😄"];

function FeelingCard() {
  const { session, t } = useUi();
  const s = useStyles(makeStyles);
  const [level, setLevel] = useState<number | null>(null);
  const [symptoms, setSymptoms] = useState<Symptom[]>([]);
  const [saved, setSaved] = useState(false);
  const save = () => {
    if (level !== null && session.addFeeling({ level, symptoms })) { setSaved(true); setLevel(null); setSymptoms([]); }
  };
  return (
    <Card title={t.health.today} testID="feeling">
      <View style={s.faces} role="radiogroup" aria-label={t.health.today}>
        {t.health.levels.map((name, i) => {
          const on = level === i + 1;
          return (
            <Pressable key={name} role="radio" aria-checked={on} aria-label={name} onPress={() => { setLevel(i + 1); setSaved(false); }} testID={`feel-${i + 1}`} style={({ pressed }) => [s.face, on && s.faceOn, pressed && s.pressed]}>
              <Text style={s.emoji} aria-hidden>{FACES[i]}</Text>
              <Text style={s.faceText}>{name}</Text>
            </Pressable>
          );
        })}
      </View>
      {level !== null && (
        <>
          <Body>{t.health.symptoms}</Body>
          <View style={s.symptoms}>
            {SYMPTOMS.map((x) => {
              const on = symptoms.includes(x);
              return (
                <Pressable key={x} role="checkbox" aria-checked={on} aria-label={t.health.symptom[x]} onPress={() => setSymptoms(on ? symptoms.filter((y) => y !== x) : [...symptoms, x])} testID={`symptom-${x}`} style={({ pressed }) => [s.symptom, on && s.symptomOn, pressed && s.pressed]}>
                  {on && <SymptomCheck />}
                  <Text style={s.symptomText}>{t.health.symptom[x]}</Text>
                </Pressable>
              );
            })}
          </View>
          <Button title={t.save} kind="primary" onPress={save} testID="save-feeling" />
        </>
      )}
      {saved && <Notice tone="success" testID="feeling-saved">{t.health.felt}</Notice>}
    </Card>
  );
}
const SymptomCheck = () => { const { colors: c } = useUi(); return <Icon name="check" size={18} color={c.primary} weight={3.2} />; };

const makeStyles = (c: Palette, f: Scale) => StyleSheet.create({
  page: { padding: 16, gap: 18, width: "100%", maxWidth: 1120, alignSelf: "center" },
  leaf: { marginBottom: -34 },
  stack: { gap: 18 },
  columns: { flexDirection: "row", gap: 20, alignItems: "flex-start" },
  column: { flex: 1 },
  faces: { flexDirection: "row", gap: 6 },
  face: { flex: 1, minHeight: 88, alignItems: "center", justifyContent: "center", gap: 4, paddingVertical: 8, borderRadius: 18, borderWidth: 2, borderColor: "transparent", backgroundColor: c.sunken },
  faceOn: { borderColor: c.primary, backgroundColor: c.primarySoft },
  emoji: { fontSize: 32, lineHeight: 40 },
  faceText: { fontFamily: FONT.semibold, fontSize: Math.min(15, f(14)), color: c.ink, textAlign: "center" },
  symptoms: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  symptom: { minHeight: 48, flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 14, borderRadius: 16, borderWidth: 1.5, borderColor: c.edge },
  symptomOn: { borderColor: c.primary, backgroundColor: c.primarySoft },
  symptomText: { fontFamily: FONT.semibold, fontSize: f(16), color: c.ink },
  pressed: { opacity: 0.75 },
});
