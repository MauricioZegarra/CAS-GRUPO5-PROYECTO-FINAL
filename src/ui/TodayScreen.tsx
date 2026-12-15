// What to take now (RF-04, RF-05, RF-06, RF-07, RF-13)
import React, { useEffect, useRef, useState } from "react";
import { AccessibilityInfo, Animated, Platform, StyleSheet, Text, View } from "react-native";
import { formatTime } from "../domain/form.ts";
import type { Medication } from "../domain/medication.ts";
import { FOLLOW_UP_MIN } from "../domain/reminders.ts";
import type { Dose } from "../domain/scheduler.ts";
import { canSnooze, logTiming, MAX_SNOOZES, MINUTE_MS, SNOOZE_MIN, snoozeCount } from "../domain/scheduler.ts";
import { dosesForDay, nextDose, viewStatus } from "../domain/tracking.ts";
import { Cavity, DayStrip } from "./Blister.tsx";
import { Body, Button, Confirm, Heading, Notice, Section, StatusTag } from "./components.tsx";
import type { Scale } from "./settings.tsx";
import { useStyles, useUi } from "./settings.tsx";
import { formatAmount } from "../i18n/texts.ts";
import type { Palette } from "./theme.ts";
import { FONT } from "./theme.ts";

const UNDO_SECONDS = 12;

export function TodayScreen({ onAdd, wide }: { onAdd: () => void; wide: boolean }) {
  const { session, state, medications, t } = useUi();
  const s = useStyles(makeStyles);
  /** Dose chosen in the strip; without one, the next dose is shown. */
  const [chosen, setChosen] = useState<string | null>(null);
  const { data, now } = state;
  const byId = new Map(medications.map((m) => [m.id, m]));
  const today = dosesForDay(data.doses, now);
  const next = nextDose(data.doses, now);
  const focus = data.doses.find((d) => d.id === chosen) ?? next;
  const taken = today.filter((d) => d.status === "taken").length;
  const date = now.toLocaleDateString(t.locale, { weekday: "long", day: "numeric", month: "long" });

  if (medications.length === 0) {
    return (
      <View style={s.empty} testID="empty">
        <View style={s.emptyPack}>{[0, 1, 2].map((i) => <Cavity key={i} status="pending" size={84} turned={i === 1} />)}</View>
        <Heading level={1}>{t.today.emptyTitle}</Heading>
        <Body>{t.today.emptyText}</Body>
        <Button title={t.medicines.add} kind="primary" icon="plus" onPress={onAdd} testID="empty-add" />
        <Button title={t.sample.load} kind="quiet" onPress={() => session.loadSamples()} testID="load-samples" />
        <Body muted small>{t.disclaimer}</Body>
      </View>
    );
  }

  return (
    <View>
      <View style={s.head}>
        <Heading level={1}>{date.charAt(0).toUpperCase() + date.slice(1)}</Heading>
        {today.length > 0 && <Body muted testID="today-count">{t.today.count(taken, today.length)}</Body>}
      </View>
      <UndoBanner byId={byId} />
      <View style={wide ? s.columns : undefined}>
        <View style={wide ? s.column : undefined}>
          {focus ? <DosePanel key={focus.id} dose={focus} med={byId.get(focus.medicationId)!} onDone={() => setChosen(null)} />
            : <View style={s.panel} testID="all-done"><Heading>{t.today.allDone}</Heading></View>}
        </View>
        <View style={wide ? s.column : s.side}>
          {today.length === 0 ? <Body muted>{t.today.none}</Body> : (
            <>
              <DayStrip label={t.today.list} onPress={setChosen} doses={today.map((d) => {
                const status = viewStatus(d, now);
                return { id: d.id, time: formatTime(d.time), name: byId.get(d.medicationId)!.name, status, statusText: t.status[status], current: d.id === focus?.id };
              })} />
              <Section title={t.today.list}>
                {today.map((d) => <DoseRow key={d.id} dose={d} med={byId.get(d.medicationId)!} />)}
              </Section>
            </>
          )}
        </View>
      </View>
      <View style={s.foot}><Body muted small>{t.disclaimer}</Body></View>
    </View>
  );
}

/** Hours and minutes to the dose, or minutes since it was due. */
function relative(dose: Dose, now: Date, t: ReturnType<typeof useUi>["t"]): string {
  const minutes = Math.round((dose.time.getTime() - now.getTime()) / MINUTE_MS);
  if (minutes < 0) return t.today.lateBy(-minutes);
  return t.today.inTime(Math.floor(minutes / 60), minutes % 60);
}

/** One dose with everything that can be done with it. */
function DosePanel({ dose, med, onDone }: { dose: Dose; med: Medication; onDone: () => void }) {
  const { session, state, t } = useUi();
  const s = useStyles(makeStyles);
  const [asking, setAsking] = useState<"taken" | "skipped" | null>(null);
  const { now, risk } = state;
  const status = viewStatus(dose, now);
  const pending = status === "pending";
  const due = pending && dose.time.getTime() <= now.getTime();
  const estimate = pending ? risk.doses.get(dose.id) : undefined;
  const tomorrow = dose.time.toDateString() !== now.toDateString() && pending;

  const log = (value: "taken" | "skipped", confirmed = false) => {
    const result = session.log(dose.id, value, confirmed);
    if (result === "confirm") setAsking(value); else { setAsking(null); onDone(); }
  };

  return (
    <View style={s.panel} testID="dose-panel">
      <View style={s.panelTop}>
        <View style={s.panelText}>
          <Text style={[s.label, due && s.labelDue]} testID="next-label">{due ? t.today.due : pending ? t.today.next : t.status[status]}</Text>
          <Text style={s.time} testID="next-time">{formatTime(dose.time)}</Text>
          {pending && <Body muted>{tomorrow ? `${t.today.tomorrow}, ${relative(dose, now, t)}` : relative(dose, now, t)}</Body>}
        </View>
        <Cavity status={status} size={116} />
      </View>
      <View>
        <Text style={s.name} testID="next-name">{med.name}</Text>
        <Body testID="next-amount">{formatAmount(med.doseAmount, med.doseUnit, state.preferences.lang)}</Body>
      </View>

      {estimate?.high && (
        <Notice tone="warning" testID="risk-notice">
          <Heading level={3}>{t.today.risk.title}</Heading>
          <Body small>{[t.today.risk.percent(Math.round(estimate.risk * 100)), ...estimate.reasons.slice(0, 2).map((r) => t.today.risk.reasons[r.feature])].join(" ")}</Body>
          {state.preferences.smartReminders && <Body small>{t.today.risk.again(FOLLOW_UP_MIN)}</Body>}
        </Notice>
      )}

      {asking && (
        <Confirm question={t.today.earlyTitle(formatTime(dose.time))} text={t.today.earlyText} yes={asking === "taken" ? t.today.earlyYes : t.today.earlySkip} danger={false}
          onYes={() => log(asking, true)} onNo={() => setAsking(null)} testID="confirm-early" />
      )}
      {pending && !asking && (
        <View style={s.actions}>
          <Button title={t.today.take} kind="primary" icon="check" onPress={() => log("taken")} testID="take" />
          <View style={s.secondary}>
            {canSnooze(dose) && <Button title={t.today.snooze(SNOOZE_MIN)} icon="bell" onPress={() => session.snooze(dose.id)} testID="snooze" style={s.grow} />}
            <Button title={t.today.skip} onPress={() => log("skipped")} testID="skip" style={s.grow} />
          </View>
          {snoozeCount(dose) > 0 && <Body muted small>{t.today.postponed(snoozeCount(dose), MAX_SNOOZES)}</Body>}
        </View>
      )}
      {status === "missed" && logTiming(dose, now) === "late" && <Button title={t.today.tookLate} kind="primary" icon="check" onPress={() => log("taken")} testID="take-late" />}
      {(status === "taken" || status === "skipped") && <Button title={t.today.undo} icon="undo" hint={t.today.undoHint} onPress={() => session.undo(dose.id)} testID="undo-chosen" />}
    </View>
  );
}

/** One dose of the list. A dose missed by accident can be corrected here too (DEF-12). */
export function DoseRow({ dose, med, date }: { dose: Dose; med: Medication; date?: string }) {
  const { session, state, t } = useUi();
  const s = useStyles(makeStyles);
  const status = viewStatus(dose, state.now);
  const late = status === "missed" && logTiming(dose, state.now) === "late";
  return (
    <View style={s.row} testID={`row-${dose.id}`}>
      <View style={s.rowTime}>
        <Text style={s.rowClock}>{formatTime(dose.time)}</Text>
        {date !== undefined && <Body muted small>{date}</Body>}
      </View>
      <View style={s.rowText}>
        <Body>{med.name}</Body>
        <Body muted small>{formatAmount(med.doseAmount, med.doseUnit, state.preferences.lang)}{status === "taken" && dose.loggedAt && logTiming(dose, dose.loggedAt) === "late" ? `, ${t.progress.late}` : ""}</Body>
      </View>
      <StatusTag status={status} />
      {late && <Button title={t.today.tookLate} label={`${t.today.tookLate}: ${med.name}, ${formatTime(dose.time)}`} onPress={() => session.log(dose.id, "taken")} testID={`late-${dose.id}`} />}
    </View>
  );
}

/** Confirms the logged dose and lets the user correct a wrong tap. */
function UndoBanner({ byId }: { byId: Map<string, Medication> }) {
  const { session, state, t } = useUi();
  const s = useStyles(makeStyles);
  const size = useRef(new Animated.Value(1)).current;
  const action = state.lastAction;

  useEffect(() => {
    if (!action) return;
    void AccessibilityInfo.isReduceMotionEnabled().then((reduced) => {
      if (reduced) return;
      size.setValue(0.6);
      Animated.spring(size, { toValue: 1, friction: 4, tension: 120, useNativeDriver: Platform.OS !== "web" }).start();
    });
    const timer = setTimeout(session.forgetLastAction, UNDO_SECONDS * 1000);
    return () => clearTimeout(timer);
  }, [action, session, size]);

  if (!action) return null;
  const med = byId.get(state.data.doses.find((d) => d.id === action.doseId)!.medicationId)!;
  return (
    <View role="status" style={s.undo} testID="undo-banner">
      <Animated.View style={{ transform: [{ scale: size }] }}><Cavity status={action.status} size={44} /></Animated.View>
      <View style={s.grow}><Body>{t.today.marked(med.name, action.status)}</Body></View>
      <Button title={t.today.undo} icon="undo" hint={t.today.undoHint} onPress={() => session.undo(action.doseId)} testID="undo" />
    </View>
  );
}

const makeStyles = (c: Palette, f: Scale) => StyleSheet.create({
  empty: { gap: 16, paddingTop: 24, maxWidth: 520 },
  emptyPack: { flexDirection: "row", backgroundColor: c.foil, borderRadius: 24, padding: 16, gap: 8, alignSelf: "flex-start" },
  head: { gap: 2, marginBottom: 16 },
  columns: { flexDirection: "row", gap: 36, alignItems: "flex-start" },
  column: { flex: 1 },
  side: { marginTop: 20 },
  panel: { backgroundColor: c.surface, borderRadius: 22, padding: 20, gap: 18, borderWidth: 1, borderColor: c.line },
  panelTop: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  panelText: { flex: 1 },
  label: { fontFamily: FONT.semibold, fontSize: f(18), color: c.muted },
  labelDue: { color: c.primary },
  time: { fontFamily: FONT.heavy, fontSize: f(64), lineHeight: f(70), color: c.ink, fontVariant: ["tabular-nums"], letterSpacing: -1 },
  name: { fontFamily: FONT.heavy, fontSize: f(26), lineHeight: f(32), color: c.ink },
  actions: { gap: 12 },
  secondary: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  grow: { flexGrow: 1, flexShrink: 1 },
  row: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 12, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: c.line },
  rowTime: { minWidth: 64 },
  rowClock: { fontFamily: FONT.heavy, fontSize: f(19), color: c.ink, fontVariant: ["tabular-nums"] },
  rowText: { flex: 1, minWidth: 130 },
  undo: { flexDirection: "row", alignItems: "center", gap: 12, backgroundColor: c.takenSoft, borderRadius: 14, padding: 10, marginBottom: 16 },
  foot: { marginTop: 32 },
});
