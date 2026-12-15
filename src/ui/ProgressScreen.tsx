// Adherence, the curve and the calendar, what the model learned and the report for the doctor (RF-05, RF-08, RF-13, RF-15, RF-19)
import React, { useMemo, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { MIN_HISTORY } from "../ai/risk.ts";
import { buildDoctorReport, REPORT_DAYS } from "../domain/report.ts";
import type { DayAdherence } from "../domain/tracking.ts";
import { adherenceAt, adherenceByMedication, dailyAdherence, dosesForDay, summarize, viewStatus } from "../domain/tracking.ts";
import { buildFhirBundle } from "../interop/fhir.ts";
import type { ShareResult } from "../platform/device.ts";
import { saveFile, shareText } from "../platform/device";
import { Doctor, Leaves, MedicineTile } from "./Art.tsx";
import { Calendar, Curve, DAY_ICON, dayColors, Ring } from "./charts.tsx";
import { Body, Button, Card, Heading, Notice, StatusTag, TitleHero, useWide } from "./components.tsx";
import { Icon } from "./icons.tsx";
import type { Scale } from "./settings.tsx";
import { useStyles, useUi } from "./settings.tsx";
import type { Palette } from "./theme.ts";
import { FONT, tintOf } from "./theme.ts";
import { DoseRow, PlantCard } from "./TodayScreen.tsx";

const SHEET_DAYS = 28;
const PAGE = 10;

export function ProgressScreen({ banners }: { banners: React.ReactNode }) {
  const { state, t } = useUi();
  const s = useStyles(makeStyles);
  const wide = useWide();
  const { data: { doses }, now } = state;
  const days = useMemo(() => dailyAdherence(doses, now, SHEET_DAYS), [doses, now]);
  return (
    <View>
      <TitleHero title={t.progress.title} text={t.progress.formula} art={<Leaves width={72} tone="coral" style={s.leaf} />} />
      <View style={s.page}>
        {banners}
        <View style={wide ? s.columns : s.stack}>
          <View style={[s.stack, wide && s.column]}>
            <Summary />
            <CurveCard days={days} />
            <CalendarCard days={days} />
          </View>
          <View style={[s.stack, wide && s.column]}>
            <PlantCard />
            <ByMedicine />
            <DoctorCard />
            <ModelCard />
          </View>
        </View>
        <HistoryCard />
      </View>
    </View>
  );
}

function Summary() {
  const { state: { data: { doses }, now }, t } = useUi();
  const s = useStyles(makeStyles);
  const rate = adherenceAt(doses, now);
  const counts = summarize(doses, now);
  if (rate === null) return <Card title={t.progress.adherence} icon="progress"><Body testID="no-data">{t.progress.noData}</Body></Card>;
  return (
    <Card style={s.summary}>
      <Ring rate={rate} label={`${t.progress.adherence}: ${rate} %`} />
      <View style={s.summaryText}>
        <Heading>{t.progress.adherence}</Heading>
        {(["taken", "skipped", "missed"] as const).map((k) => (
          <View key={k} style={s.count}><StatusTag status={k} /><Text style={s.countText} testID={`count-${k}`}>{counts[k]}</Text></View>
        ))}
      </View>
    </Card>
  );
}

function CurveCard({ days }: { days: DayAdherence[] }) {
  const { t } = useUi();
  const rates = days.flatMap((d) => (d.rate === null ? [] : [d.rate]));
  if (rates.length < 2) return null;
  const long = (d: Date) => d.toLocaleDateString(t.locale, { day: "numeric", month: "long" });
  return (
    <Card title={t.progress.curve} icon="progress">
      <Body muted>{t.progress.curveText}</Body>
      <Curve days={days} label={t.progress.curveLabel(long(days[0].day), long(days.at(-1)!.day), Math.round(rates.reduce((a, b) => a + b) / rates.length))} />
    </Card>
  );
}

function CalendarCard({ days }: { days: DayAdherence[] }) {
  const { state: { data: { doses }, now }, medications, colors: c, t } = useUi();
  const s = useStyles(makeStyles);
  const [selected, setSelected] = useState<number | null>(null);
  const describe = (d: DayAdherence) => {
    const date = d.day.toLocaleDateString(t.locale, { weekday: "long", day: "numeric", month: "long" });
    return d.due === 0 ? t.progress.dayEmpty(date) : t.progress.day(date, d.taken, d.due);
  };
  const byId = new Map(medications.map((m) => [m.id, m]));
  const chosen = selected === null ? null : days[selected];
  return (
    <Card title={t.progress.sheet} icon="calendar">
      <Body muted>{t.progress.sheetHint}</Body>
      <Calendar days={days} today={now} selected={selected} onSelect={(i) => setSelected(i === selected ? null : i)} describe={describe} />
      <View style={s.legend}>
        {(["full", "part", "none"] as const).map((k) => {
          const { bg, fg } = dayColors(c, k);
          return <View key={k} style={s.legendItem}><View style={[s.swatch, { backgroundColor: bg }]}><Icon name={DAY_ICON[k]!} size={14} color={fg} weight={3.6} /></View><Body small>{t.progress.legend[k]}</Body></View>;
        })}
      </View>
      {chosen && (
        <View testID="day-detail" style={s.detail}>
          <Heading level={3}>{describe(chosen)}</Heading>
          {dosesForDay(doses, chosen.day).map((d) => <DoseRow key={d.id} dose={d} med={byId.get(d.medicationId)!} />)}
        </View>
      )}
    </Card>
  );
}

function ByMedicine() {
  const { state: { data: { doses }, now, preferences: { theme } }, medications, t } = useUi();
  const s = useStyles(makeStyles);
  if (medications.length === 0) return null;
  const byId = new Map(medications.map((m) => [m.id, m]));
  return (
    <Card title={t.progress.byMedicine} icon="medicines">
      {adherenceByMedication(medications, doses, now).map((m) => {
        const med = byId.get(m.medicationId)!;
        return (
          <View key={m.medicationId} style={s.med} testID={`adherence-${m.name}`}>
            <MedicineTile med={med} size={50} />
            <View style={s.flex}>
              <View style={s.medTop}><Text style={s.medName}>{m.name}</Text>{m.rate !== null && <Text style={s.medRate}>{m.rate} %</Text>}</View>
              {m.rate === null ? <Body muted small>{t.progress.noDue}</Body> : (
                <>
                  <View style={s.track} role="img" aria-label={t.progress.barLabel(m.name, m.rate)}><View style={[s.fill, { width: `${m.rate}%`, backgroundColor: tintOf(med.color, theme).main }]} /></View>
                  <Body muted small>{t.progress.medicine(m.taken, m.due)}</Body>
                </>
              )}
            </View>
          </View>
        );
      })}
    </Card>
  );
}

function ModelCard() {
  const { state: { risk }, t } = useUi();
  const m = t.progress.model;
  return (
    <Card title={m.title} icon="brain" testID="model">
      {!risk.ready ? <Body testID="model-waiting">{m.waiting(risk.learnedFrom, MIN_HISTORY)}</Body> : (
        <>
          <Body testID="model-ready">{`${m.ready(risk.learnedFrom)} ${m.risky([...risk.doses.values()].filter((d) => d.high).length)}`}</Body>
          <Body muted small>{`${m.error(risk.brier!.toFixed(2))} ${m.limit}`}</Body>
        </>
      )}
    </Card>
  );
}

function DoctorCard() {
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
    <Card style={s.doctor}>
      <View style={s.doctorTop}>
        <View style={s.doctorText}><Heading>{t.share.title}</Heading><Body>{t.share.text(REPORT_DAYS)}</Body></View>
        <View style={s.doctorArt}><Doctor width={132} /></View>
      </View>
      <Button title={t.share.send} kind="primary" icon="share" onPress={() => void send()} testID="share-report" />
      <Button title={open ? t.share.hide : t.share.view} onPress={() => setOpen(!open)} testID="toggle-report" />
      {result && <Notice tone={result === "manual" ? "info" : "success"} testID="share-result">{t.share[result]}</Notice>}
      {open && <Text selectable style={s.report} testID="report-text">{report}</Text>}
      <Button title={t.share.fhir} kind="quiet" testID="save-fhir"
        onPress={() => void saveFile("medifacil-fhir.json", "application/fhir+json", JSON.stringify(buildFhirBundle(medications, doses, now), null, 1))} />
      <Body muted small>{t.share.fhirText}</Body>
    </Card>
  );
}

function HistoryCard() {
  const { state: { data: { doses }, now }, medications, t } = useUi();
  const [shown, setShown] = useState(PAGE);
  const byId = new Map(medications.map((m) => [m.id, m]));
  const past = doses.filter((d) => viewStatus(d, now) !== "pending").sort((a, b) => b.time.getTime() - a.time.getTime());
  return (
    <Card title={t.progress.history} icon="clock" testID="history">
      {past.length === 0 && <Body muted>{t.progress.noDoses}</Body>}
      {past.slice(0, shown).map((d) => (
        <DoseRow key={d.id} dose={d} med={byId.get(d.medicationId)!} date={d.time.toLocaleDateString(t.locale, { day: "numeric", month: "short" })} />
      ))}
      {past.length > shown && <Button title={t.progress.more} onPress={() => setShown(shown + PAGE)} testID="more-history" />}
    </Card>
  );
}

const makeStyles = (c: Palette, f: Scale) => StyleSheet.create({
  flex: { flex: 1 },
  page: { padding: 16, gap: 16, width: "100%", maxWidth: 1120, alignSelf: "center" },
  leaf: { marginBottom: -34 },
  stack: { gap: 16 },
  columns: { flexDirection: "row", gap: 20, alignItems: "flex-start" },
  column: { flex: 1 },
  summary: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "center", gap: 24 },
  summaryText: { flexGrow: 1, gap: 8, minWidth: 170 },
  count: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 14 },
  countText: { fontFamily: FONT.heavy, fontSize: f(20), color: c.ink, fontVariant: ["tabular-nums"] },
  legend: { flexDirection: "row", flexWrap: "wrap", columnGap: 18, rowGap: 8 },
  legendItem: { flexDirection: "row", alignItems: "center", gap: 8 },
  swatch: { width: 24, height: 24, borderRadius: 8, alignItems: "center", justifyContent: "center" },
  detail: { gap: 8, borderTopWidth: 1, borderTopColor: c.line, paddingTop: 14 },
  med: { flexDirection: "row", gap: 12, alignItems: "center" },
  medTop: { flexDirection: "row", justifyContent: "space-between", gap: 12, marginBottom: 6 },
  medName: { flexShrink: 1, fontFamily: FONT.bold, fontSize: f(17), color: c.ink },
  medRate: { fontFamily: FONT.heavy, fontSize: f(18), color: c.ink },
  track: { height: 12, borderRadius: 6, backgroundColor: c.sunken, overflow: "hidden" },
  fill: { height: 12, borderRadius: 6 },
  doctor: { overflow: "hidden" },
  doctorTop: { flexDirection: "row", gap: 10, alignItems: "flex-end" },
  doctorText: { flex: 1, gap: 6, paddingBottom: 16 },
  doctorArt: { marginBottom: -14, backgroundColor: c.primarySoft, borderTopLeftRadius: 66, borderTopRightRadius: 66, overflow: "hidden", paddingTop: 10 },
  report: { fontFamily: FONT.regular, fontSize: f(16), lineHeight: f(24), color: c.ink, backgroundColor: c.sunken, borderRadius: 16, padding: 16 },
});
