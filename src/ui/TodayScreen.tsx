// What to take now (RF-04, RF-05, RF-06, RF-07, RF-13, RF-22)
import React, { useEffect, useState } from "react";
import { Animated, Pressable, StyleSheet, Text, View } from "react-native";
import Svg, { Circle } from "react-native-svg";
import { nextVisits, noteTime, openNotes } from "../domain/journal.ts";
import type { Medication } from "../domain/medication.ts";
import type { Dose } from "../domain/scheduler.ts";
import { checkNeed, logTiming } from "../domain/scheduler.ts";
import type { DayPart } from "../domain/tracking.ts";
import { currentStreak, dosesForDay, nextDose, partOfDay, viewStatus } from "../domain/tracking.ts";
import { formatAmount } from "../i18n/texts.ts";
import { buzz, play } from "../platform/feedback";
import { PLANT_STEPS, plantStep } from "./art/things.ts";
import { Leaves, MedicineTile, PillBox, Plant } from "./Art.tsx";
import { Body, Button, Card, Heading, Hero, StatusTag, useWide } from "./components.tsx";
import { DayArc } from "./DayArc.tsx";
import { DoseCard } from "./DoseCard.tsx";
import type { IconName } from "./icons.tsx";
import { Icon } from "./icons.tsx";
import { Confetti, Pop, useEntrance } from "./motion.tsx";
import { useNav } from "./nav.tsx";
import { neat } from "./neat.ts";
import { NoteRow } from "./pages/DiaryPages.tsx";
import { MenuRow } from "./parts.tsx";
import type { Scale } from "./settings.tsx";
import { useStyles, useUi } from "./settings.tsx";
import type { Palette } from "./theme.ts";
import { FONT, TOUCH } from "./theme.ts";

const UNDO_SECONDS = 12;
const PART_ICON: Record<DayPart, IconName> = { morning: "sun", afternoon: "cloud", night: "moon" };

export function TodayScreen({ banners }: { banners: React.ReactNode }) {
  const { open } = useNav();
  const onAdd = () => open({ name: "add" });
  const { session, state, medications, t } = useUi();
  const s = useStyles(makeStyles);
  const wide = useWide();
  /** Dose chosen in the list; without one, the next dose is shown. */
  const [chosen, setChosen] = useState<string | null>(null);
  const [parties, setParties] = useState(0);
  const { data, now, preferences: p } = state;
  const byId = new Map(medications.map((m) => [m.id, m]));
  const today = dosesForDay(data.doses, now);
  const focus = data.doses.find((d) => d.id === chosen) ?? nextDose(data.doses, now);
  const count = (status: string) => today.filter((d) => viewStatus(d, now) === status).length;
  const taken = count("taken");
  const date = now.toLocaleDateString(t.locale, { weekday: "long", day: "numeric", month: "long" });
  const hello = `${t.today.hello[partOfDay(now)]}${p.name.trim() ? `, ${p.name.trim()}` : ""}`;
  const last = taken + 1 === today.length;

  const celebrate = () => {
    buzz();
    if (p.sounds) play(last ? "complete" : "taken");
    if (last) setParties((n) => n + 1);
  };

  if (medications.length === 0) {
    return (
      <View testID="empty">
        <Hero>
          <View style={s.emptyHero}>
            <Heading level={1} onHero>{hello}</Heading>
            <PillBox width={280} />
          </View>
        </Hero>
        <View style={s.page}>
          {banners}
          <Card>
            <Heading>{t.today.emptyTitle}</Heading>
            <Body>{t.today.emptyText}</Body>
            <Button title={t.medicines.add} kind="primary" icon="plus" big onPress={onAdd} testID="empty-add" />
            <Button title={t.sample.load} onPress={() => session.loadSamples()} testID="load-samples" />
          </Card>
          <Body muted small>{t.disclaimer}</Body>
        </View>
      </View>
    );
  }

  return (
    <View>
      <Confetti run={parties} />
      <Hero style={s.hero}>
        <Leaves width={96} tone="mint" style={s.heroLeaf} />
        <View style={s.heroTop}>
          <View style={s.flex}>
            <Heading level={1} onHero>{hello}</Heading>
            <Body onHero>{date.charAt(0).toUpperCase() + date.slice(1)}</Body>
          </View>
          {today.length > 0 && <DayRing taken={taken} total={today.length} />}
        </View>
        {today.length > 0 && <DayArc doses={today} label={t.today.arc(taken, count("pending"), count("missed"))} />}
      </Hero>
      <View style={[s.page, s.lifted]}>
        {banners}
        <UndoBanner byId={byId} />
        <View style={wide ? s.columns : s.stack}>
          <View style={[s.stack, wide && s.mainColumn]}>
            {focus ? <DoseCard key={focus.id} dose={focus} med={byId.get(focus.medicationId)!} onDone={() => setChosen(null)} onTaken={celebrate} /> : (
              <Card testID="all-done" style={s.center}>
                <Plant step={4} width={170} />
                <Heading>{t.today.allDone}</Heading>
                <Body muted>{t.today.allDoneText}</Body>
              </Card>
            )}
            <NeedCard meds={medications.filter((m) => m.asNeeded)} onTaken={celebrate} />
          </View>
          <View style={[s.stack, wide && s.sideColumn]}>
            {today.length === 0 ? <Card><Body muted>{t.today.none}</Body></Card>
              : <Timeline doses={today} byId={byId} focus={focus?.id} onChoose={setChosen} onTaken={celebrate} />}
            <AlsoToday />
          </View>
        </View>
        <Body muted small>{t.disclaimer}</Body>
      </View>
    </View>
  );
}

/** Medicines without a schedule: whether one more is allowed now and, if not, since when (RF-27). */
function NeedCard({ meds, onTaken }: { meds: Medication[]; onTaken: () => void }) {
  const { session, state: { data: { doses }, now }, t } = useUi();
  const s = useStyles(makeStyles);
  if (meds.length === 0) return null;
  return (
    <Card title={t.need.title} testID="need">
      {meds.map((med) => {
        const check = checkNeed(med, doses, now);
        return (
          <View key={med.id} style={s.need}>
            <View style={s.rowMain}>
              <MedicineTile med={med} size={64} />
              <View style={s.rowText}><Text style={s.rowName}>{neat(med.name)}</Text><Body muted small>{check.ok ? t.need.left(check.left) : t.need[check.reason](t.clock(check.next))}</Body></View>
            </View>
            {check.ok && <Button title={t.need.take} label={`${t.need.take}: ${med.name}`} icon="check" onPress={() => { if (session.takeNeeded(med.id)) onTaken(); }} testID={`need-${med.name}`} />}
          </View>
        );
      })}
    </Card>
  );
}

/** Appointments and own reminders of today. */
function AlsoToday() {
  const { state: { journal, now }, t } = useUi();
  const { open } = useNav();
  const end = new Date(now).setHours(24, 0, 0, 0);
  const visits = nextVisits(journal, now).filter((v) => v.at < end);
  const notes = openNotes(journal, now).filter((n) => noteTime(n, now) < end);
  if (visits.length + notes.length === 0) return null;
  return (
    <Card title={t.day.also} testID="also-today">
      {visits.map((v) => <MenuRow key={v.id} icon="calendar" title={v.doctor || t.day.visit} text={[t.clock(new Date(v.at)), v.place].filter(Boolean).join(", ")} onPress={() => open({ name: "visits" })} />)}
      {notes.map((n) => <NoteRow key={n.id} note={n} />)}
    </Card>
  );
}

const RING = 2 * Math.PI * 34;
const AnimatedCircle = Animated.createAnimatedComponent(Circle);

function DayRing({ taken, total }: { taken: number; total: number }) {
  const { colors: c, t } = useUi();
  const s = useStyles(makeStyles);
  const value = useEntrance(taken, 800);
  return (
    <View style={s.ring}>
      <Svg width={84} height={84} viewBox="0 0 84 84" aria-hidden style={s.ringArt}>
        <Circle cx={42} cy={42} r={34} stroke={c.onHeroMuted} strokeOpacity={0.3} strokeWidth={9} fill="none" />
        <AnimatedCircle cx={42} cy={42} r={34} stroke={c.sun} strokeWidth={9} strokeLinecap="round" fill="none" strokeDasharray={`${RING}`}
          strokeDashoffset={value.interpolate({ inputRange: [0, 1], outputRange: [RING, RING * (1 - taken / total)] })} opacity={taken === 0 ? 0 : 1} />
      </Svg>
      <View role="img" aria-label={t.today.count(taken, total)}><Text style={s.ringText} testID="today-count">{`${taken}/${total}`}</Text></View>
    </View>
  );
}

/** The plant that grows with the complete days in a row. It never shrinks on screen with a scolding text: it just starts again. */
export function PlantCard() {
  const { state, t } = useUi();
  const s = useStyles(makeStyles);
  const days = currentStreak(state.data.doses, state.now);
  const step = plantStep(days);
  const next = PLANT_STEPS.at(step + 1);
  return (
    <Card testID="plant" style={s.plant}>
      <Plant step={step} width={118} />
      <View style={s.plantText}>
        <Heading>{t.plant.stages[step]}</Heading>
        {days > 0 && <Text style={s.streak} testID="streak">{t.progress.complete(days)}</Text>}
        <Body muted small>{next === undefined ? t.plant.top : t.plant.next(next - days)}</Body>
      </View>
    </Card>
  );
}

/** Doses of the day grouped by morning, afternoon and night. */
function Timeline({ doses, byId, focus, onChoose, onTaken }: { doses: Dose[]; byId: Map<string, Medication>; focus?: string; onChoose: (id: string) => void; onTaken: () => void }) {
  const { t, colors: c } = useUi();
  const s = useStyles(makeStyles);
  const groups: { part: DayPart; doses: Dose[] }[] = [];
  for (const d of doses) {
    const part = partOfDay(d.time);
    const last = groups.at(-1);
    if (last && last.part === part) last.doses.push(d); else groups.push({ part, doses: [d] });
  }
  return (
    <Card title={t.today.list} icon="clock">
      {groups.map((g) => (
        <View key={g.doses[0].id} style={s.group}>
          <View style={s.groupHead}><Icon name={PART_ICON[g.part]} size={20} color={c.muted} /><Text style={s.groupText}>{t.today.parts[g.part]}</Text></View>
          {g.doses.map((d) => <DoseRow key={d.id} dose={d} med={byId.get(d.medicationId)!} current={d.id === focus} onPress={() => onChoose(d.id)} onTaken={onTaken} />)}
        </View>
      ))}
    </Card>
  );
}

/** One dose of a list. A dose missed by accident can be corrected here too (DEF-12). */
export function DoseRow({ dose, med, date, current = false, onPress, onTaken }: { dose: Dose; med: Medication; date?: string; current?: boolean; onPress?: () => void; onTaken?: () => void }) {
  const { session, state, t } = useUi();
  const s = useStyles(makeStyles);
  const status = viewStatus(dose, state.now);
  const late = status === "missed" && logTiming(dose, state.now) === "late";
  const time = t.clock(dose.time);
  const details = `${date === undefined ? "" : `${date}, `}${time}, ${formatAmount(med.doseAmount, med.doseUnit, state.preferences.lang)}${status === "taken" && dose.loggedAt && logTiming(dose, dose.loggedAt) === "late" ? `, ${t.progress.late}` : ""}`;
  const content = (
    <>
      <MedicineTile med={med} size={48} />
      <View style={s.rowText}>
        <Text style={s.rowName}>{neat(med.name)}</Text>
        <Body muted small>{details}</Body>
      </View>
      <StatusTag status={status} />
    </>
  );
  return (
    <View testID={`row-${dose.id}`} style={[s.row, current && s.rowCurrent]}>
      {onPress
        ? <Pressable onPress={onPress} role="button" aria-current={current ? "true" : undefined} testID={`choose-${dose.id}`} style={({ pressed }) => [s.rowMain, pressed && s.pressed]}>{content}</Pressable>
        : <View style={s.rowMain}>{content}</View>}
      {late && <Button title={t.today.tookLate} label={`${t.today.tookLate}: ${med.name}, ${time}`} onPress={() => { if (session.log(dose.id, "taken") === "done") onTaken?.(); }} testID={`late-${dose.id}`} style={s.late} />}
    </View>
  );
}

/** Confirms the logged dose and lets the user correct a wrong tap. */
function UndoBanner({ byId }: { byId: Map<string, Medication> }) {
  const { session, state, t, colors: c } = useUi();
  const s = useStyles(makeStyles);
  const action = state.lastAction;
  useEffect(() => {
    if (!action) return;
    const timer = setTimeout(session.forgetLastAction, UNDO_SECONDS * 1000);
    return () => clearTimeout(timer);
  }, [action, session]);
  if (!action) return null;
  const med = byId.get(state.data.doses.find((d) => d.id === action.doseId)!.medicationId)!;
  const taken = action.status === "taken";
  return (
    <View role="status" style={[s.undo, !taken && s.undoSkipped]} testID="undo-banner">
      <Pop on={action} style={[s.undoIcon, { backgroundColor: taken ? c.taken : c.skipped }]}><Icon name={taken ? "check" : "dash"} size={26} color={c.surface} weight={3.4} /></Pop>
      <View style={s.flex}><Text style={s.rowName}>{t.today.marked(med.name, action.status)}</Text></View>
      <Button title={t.today.undo} icon="undo" kind="quiet" hint={t.today.undoHint} onPress={() => session.undo(action.doseId)} testID="undo" />
    </View>
  );
}

const makeStyles = (c: Palette, f: Scale) => StyleSheet.create({
  flex: { flex: 1 },
  page: { padding: 16, gap: 16, width: "100%", maxWidth: 1120, alignSelf: "center" },
  lifted: { marginTop: -30 },
  stack: { gap: 16 },
  columns: { flexDirection: "row", gap: 20, alignItems: "flex-start" },
  mainColumn: { flex: 1.08 },
  sideColumn: { flex: 1 },
  center: { alignItems: "center" },
  emptyHero: { alignItems: "center", gap: 12, paddingBottom: 8 },
  hero: { paddingBottom: 46, gap: 6 },
  heroLeaf: { position: "absolute", right: 96, top: -44, opacity: 0.16 },
  heroTop: { flexDirection: "row", alignItems: "center", gap: 14 },
  ring: { width: 84, height: 84, alignItems: "center", justifyContent: "center" },
  ringArt: { position: "absolute", transform: [{ rotate: "-90deg" }] },
  ringText: { fontFamily: FONT.heavy, fontSize: Math.min(24, f(21)), color: c.onHero },
  need: { gap: 10 },
  plant: { flexDirection: "row", alignItems: "center", gap: 14, paddingVertical: 12 },
  plantText: { flex: 1, gap: 2 },
  streak: { fontFamily: FONT.heavy, fontSize: f(18), lineHeight: f(25), color: c.taken },
  group: { gap: 4 },
  groupHead: { flexDirection: "row", alignItems: "center", gap: 8, paddingTop: 6 },
  groupText: { fontFamily: FONT.semibold, fontSize: f(16), color: c.muted },
  row: { gap: 8, borderRadius: 18, padding: 8, marginHorizontal: -8 },
  rowCurrent: { backgroundColor: c.sunken },
  rowMain: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 12, minHeight: TOUCH, borderRadius: 14 },
  late: { alignSelf: "flex-start", marginLeft: 60 },
  rowText: { flex: 1, minWidth: 120 },
  rowName: { fontFamily: FONT.bold, fontSize: f(17), lineHeight: f(23), color: c.ink },
  pressed: { opacity: 0.7 },
  undo: { flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: c.takenSoft, borderRadius: 20, padding: 12 },
  undoSkipped: { backgroundColor: c.skippedSoft },
  undoIcon: { width: 46, height: 46, borderRadius: 23, alignItems: "center", justifyContent: "center" },
});
