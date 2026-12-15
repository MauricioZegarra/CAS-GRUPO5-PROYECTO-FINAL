// Adherence, the four-week sheet, what the model learned and the report for the doctor (RF-05, RF-08, RF-13, RF-15, RF-19)
import React, { useMemo, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { MIN_HISTORY } from "../ai/risk.ts";
import { buildDoctorReport, REPORT_DAYS } from "../domain/report.ts";
import { adherenceAt, adherenceByMedication, currentStreak, dailyAdherence, dosesForDay, summarize, viewStatus } from "../domain/tracking.ts";
import { buildFhirBundle } from "../interop/fhir.ts";
import type { ShareResult } from "../platform/device.ts";
import { saveFile, shareText } from "../platform/device";
import { MonthSheet } from "./Blister.tsx";
import { Body, Button, Heading, Notice, Section } from "./components.tsx";
import type { Scale } from "./settings.tsx";
import { useStyles, useUi } from "./settings.tsx";
import type { Palette } from "./theme.ts";
import { FONT } from "./theme.ts";
import { DoseRow } from "./TodayScreen.tsx";

const SHEET_DAYS = 28;
const PAGE = 15;
const dayKey = (d: Date) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;

export function ProgressScreen({ wide }: { wide: boolean }) {
  const { state, medications, t } = useUi();
  const s = useStyles(makeStyles);
  const { data: { doses }, now } = state;
  const rate = adherenceAt(doses, now);
  const counts = summarize(doses, now);
  const streak = currentStreak(doses, now);

  return (
    <View>
      <Heading level={1}>{t.progress.title}</Heading>
      {rate === null ? <View style={s.first}><Body testID="no-data">{t.progress.noData}</Body></View> : (
        <View style={s.hero}>
          <Text style={s.rate} testID="adherence-rate">{rate} %</Text>
          <View style={s.heroText}>
            <Heading>{t.progress.adherence}</Heading>
            <Body muted>{t.progress.formula}</Body>
            <View style={s.counts}>
              {(["taken", "skipped", "missed"] as const).map((k) => <Body key={k} testID={`count-${k}`}>{`${t.status[k]}: ${counts[k]}`}</Body>)}
            </View>
            {streak > 0 && <Body testID="streak">{t.progress.streak(streak)}</Body>}
          </View>
        </View>
      )}
      <View style={wide ? s.columns : undefined}>
        <View style={wide ? s.column : undefined}>
          <Sheet />
          <ModelSection />
        </View>
        <View style={wide ? s.column : undefined}>
          <Section title={t.progress.byMedicine}>
            {adherenceByMedication(medications, doses, now).map((m) => (
              <View key={m.medicationId} style={s.med} testID={`adherence-${m.name}`}>
                <View style={s.medTop}><Body>{m.name}</Body>{m.rate !== null && <Text style={s.medRate}>{m.rate} %</Text>}</View>
                {m.rate === null ? <Body muted small>{t.progress.noDue}</Body> : (
                  <>
                    <View style={s.track} role="img" aria-label={t.progress.barLabel(m.name, m.rate)}><View style={[s.fill, { width: `${m.rate}%` }]} /></View>
                    <Body muted small>{t.progress.medicine(m.taken, m.due)}</Body>
                  </>
                )}
              </View>
            ))}
          </Section>
          <DoctorSection />
        </View>
      </View>
      <HistorySection />
    </View>
  );
}

function Sheet() {
  const { state, medications, t } = useUi();
  const s = useStyles(makeStyles);
  const [selected, setSelected] = useState<string | null>(null);
  const { data: { doses }, now } = state;
  const days = useMemo(() => dailyAdherence(doses, now, SHEET_DAYS), [doses, now]);
  const long = (d: Date) => d.toLocaleDateString(t.locale, { weekday: "long", day: "numeric", month: "long" });
  const byId = new Map(medications.map((m) => [m.id, m]));
  const chosen = days.find((d) => dayKey(d.day) === selected);
  return (
    <Section title={t.progress.sheet}>
      <Body muted small>{t.progress.sheetHint}</Body>
      <MonthSheet selected={selected} onSelect={(k) => setSelected(k === selected ? null : k)}
        weekdays={days.slice(0, 7).map((d) => d.day.toLocaleDateString(t.locale, { weekday: "narrow" }).toUpperCase())}
        days={days.map((d) => ({
          key: dayKey(d.day), number: d.day.getDate(), rate: d.rate, today: d.day.toDateString() === now.toDateString(),
          label: d.due === 0 ? t.progress.dayEmpty(long(d.day)) : t.progress.day(long(d.day), d.taken, d.due),
        }))} />
      {chosen && (
        <View testID="day-detail">
          <Heading level={3}>{chosen.due === 0 ? t.progress.dayEmpty(long(chosen.day)) : t.progress.day(long(chosen.day), chosen.taken, chosen.due)}</Heading>
          {dosesForDay(doses, chosen.day).map((d) => <DoseRow key={d.id} dose={d} med={byId.get(d.medicationId)!} />)}
        </View>
      )}
      <View style={s.legend}>
        {(["full", "part", "none", "empty"] as const).map((k) => (
          <View key={k} style={s.legendItem}>
            <View style={[s.swatch, s[`${k}Swatch`]]}>{k === "part" && <View style={s.partFill} />}</View>
            <Body small>{t.progress.legend[k]}</Body>
          </View>
        ))}
      </View>
    </Section>
  );
}

function ModelSection() {
  const { state: { risk }, t } = useUi();
  const m = t.progress.model;
  return (
    <Section title={m.title} testID="model">
      {!risk.ready ? <Body testID="model-waiting">{m.waiting(risk.learnedFrom, MIN_HISTORY)}</Body> : (
        <>
          <Body testID="model-ready">{`${m.ready(risk.learnedFrom)} ${m.risky([...risk.doses.values()].filter((d) => d.high).length)}`}</Body>
          <Body muted small>{`${m.error(risk.brier!.toFixed(2))} ${m.limit}`}</Body>
        </>
      )}
    </Section>
  );
}

function DoctorSection() {
  const { state, medications, t } = useUi();
  const s = useStyles(makeStyles);
  const [open, setOpen] = useState(false);
  const [result, setResult] = useState<ShareResult | null>(null);
  const { data: { doses }, now, sample, preferences: { lang } } = state;
  const report = buildDoctorReport(medications, doses, now, REPORT_DAYS, lang, sample);
  const send = async () => {
    const r = await shareText(report);
    setResult(r);
    if (r === "manual") setOpen(true);
  };
  return (
    <Section title={t.share.title}>
      <Body>{t.share.text(REPORT_DAYS)}</Body>
      <View style={s.buttons}>
        <Button title={t.share.send} onPress={send} testID="share-report" />
        <Button title={open ? t.share.hide : t.share.view} kind="quiet" onPress={() => setOpen(!open)} testID="toggle-report" />
      </View>
      {result && <Notice tone={result === "manual" ? "info" : "success"} testID="share-result">{t.share[result]}</Notice>}
      {open && <Text selectable style={s.report} testID="report-text">{report}</Text>}
      <View style={s.buttons}>
        <Button title={t.share.fhir} kind="quiet" testID="save-fhir"
          onPress={() => void saveFile("medifacil-fhir.json", "application/fhir+json", JSON.stringify(buildFhirBundle(medications, doses, now), null, 1))} />
      </View>
      <Body muted small>{t.share.fhirText}</Body>
    </Section>
  );
}

function HistorySection() {
  const { state: { data: { doses }, now }, medications, t } = useUi();
  const s = useStyles(makeStyles);
  const [shown, setShown] = useState(PAGE);
  const byId = new Map(medications.map((m) => [m.id, m]));
  const past = doses.filter((d) => viewStatus(d, now) !== "pending").sort((a, b) => b.time.getTime() - a.time.getTime());
  return (
    <Section title={t.progress.history} testID="history">
      {past.length === 0 && <Body muted>{t.progress.noDoses}</Body>}
      {past.slice(0, shown).map((d) => (
        <DoseRow key={d.id} dose={d} med={byId.get(d.medicationId)!} date={d.time.toLocaleDateString(t.locale, { day: "numeric", month: "short" })} />
      ))}
      {past.length > shown && <Button title={t.progress.more} onPress={() => setShown(shown + PAGE)} testID="more-history" style={s.more} />}
    </Section>
  );
}

const makeStyles = (c: Palette, f: Scale) => StyleSheet.create({
  first: { marginTop: 16 },
  hero: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 24, marginTop: 16 },
  rate: { fontFamily: FONT.heavy, fontSize: f(76), lineHeight: f(84), color: c.ink, letterSpacing: -2 },
  heroText: { flex: 1, minWidth: 230, gap: 2 },
  counts: { flexDirection: "row", flexWrap: "wrap", columnGap: 18 },
  columns: { flexDirection: "row", gap: 48, alignItems: "flex-start" },
  column: { flex: 1 },
  med: { gap: 6, paddingVertical: 6 },
  medTop: { flexDirection: "row", justifyContent: "space-between", gap: 12 },
  medRate: { fontFamily: FONT.heavy, fontSize: f(18), color: c.ink },
  track: { height: 12, borderRadius: 6, backgroundColor: c.foil, overflow: "hidden" },
  fill: { height: 12, backgroundColor: c.primary, borderTopRightRadius: 4, borderBottomRightRadius: 4 },
  legend: { flexDirection: "row", flexWrap: "wrap", columnGap: 18, rowGap: 6 },
  legendItem: { flexDirection: "row", alignItems: "center", gap: 7 },
  swatch: { width: 18, height: 18, borderRadius: 9, borderWidth: 2, overflow: "hidden", justifyContent: "flex-end" },
  fullSwatch: { backgroundColor: c.taken, borderColor: c.taken },
  partSwatch: { borderColor: c.taken, backgroundColor: c.surface },
  partFill: { height: 7, backgroundColor: c.taken },
  noneSwatch: { borderColor: c.missed, borderStyle: "dashed", backgroundColor: c.surface },
  emptySwatch: { borderWidth: 5, borderColor: c.bg, backgroundColor: c.foilEdge },
  buttons: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  report: { fontFamily: FONT.regular, fontSize: f(16), lineHeight: f(24), color: c.ink, backgroundColor: c.surface, borderRadius: 10, padding: 16 },
  more: { alignSelf: "flex-start" },
});
