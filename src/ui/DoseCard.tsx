// The dose to take now, or the one chosen in the list, with everything that can be done with it (RF-04, RF-05, RF-06, RF-07, RF-13, RF-22)
import React, { useEffect, useState } from "react";
import { StyleSheet, Text, useWindowDimensions, View } from "react-native";
import type { Medication } from "../domain/medication.ts";
import { FOLLOW_UP_MIN } from "../domain/reminders.ts";
import type { Dose } from "../domain/scheduler.ts";
import { canSnooze, logTiming, MAX_SNOOZES, MINUTE_MS, SNOOZE_MIN, snoozeCount } from "../domain/scheduler.ts";
import { viewStatus } from "../domain/tracking.ts";
import { formatAmount } from "../i18n/texts.ts";
import { speak, watchVoice } from "../platform/feedback";
import { MedicineTile } from "./Art.tsx";
import { Body, Button, Card, Confirm, Heading, IconButton, Notice } from "./components.tsx";
import { Pop } from "./motion.tsx";
import { neat } from "./neat.ts";
import type { Scale } from "./settings.tsx";
import { useStyles, useUi } from "./settings.tsx";
import type { Palette } from "./theme.ts";
import { FONT } from "./theme.ts";

/** The hour in large digits, with the "a. m." beside it in a smaller size. It never breaks in two lines. */
function Clock({ time }: { time: Date }) {
  const { t } = useUi();
  const s = useStyles(makeStyles);
  const [digits, ...half] = t.clock(time).split(" ");
  return <Text style={[s.time, digits.length > 4 && s.timeLong]} testID="next-time" aria-label={t.clock(time)}>{digits}<Text style={s.half}>{`\u00a0${half.join("\u00a0")}`}</Text></Text>;
}

/** Hours and minutes to the dose, or minutes since it was due. */
function relative(dose: Dose, now: Date, t: ReturnType<typeof useUi>["t"]): string {
  const minutes = Math.round((dose.time.getTime() - now.getTime()) / MINUTE_MS);
  if (minutes === 0) return t.today.now;
  if (minutes < 0) return t.today.lateBy(-minutes);
  return t.today.inTime(Math.floor(minutes / 60), minutes % 60);
}

/** Whether it is time, the hour, and how much is left. */
function When({ dose, due }: { dose: Dose; due: boolean }) {
  const { state: { now }, t } = useUi();
  const s = useStyles(makeStyles);
  const status = viewStatus(dose, now), wait = relative(dose, now, t);
  return (
    <View style={s.when}>
      <View style={[s.pill, due && s.pillDue]}><Text style={[s.pillText, due && s.pillTextDue]} testID="next-label">{status === "pending" ? t.today[due ? "due" : "next"] : t.status[status]}</Text></View>
      <Clock time={dose.time} />
      {status === "pending" && <Body muted>{dose.time.toDateString() === now.toDateString() ? wait : `${t.today.tomorrow}, ${wait}`}</Body>}
    </View>
  );
}

/** One dose with everything that can be done with it. */
export function DoseCard({ dose, med, onDone, onTaken }: { dose: Dose; med: Medication; onDone: () => void; onTaken: () => void }) {
  const { session, state, t } = useUi();
  const s = useStyles(makeStyles);
  const [asking, setAsking] = useState<"taken" | "skipped" | null>(null);
  const { width } = useWindowDimensions();
  const { now, preferences: { lang, largeText } } = state;
  const status = viewStatus(dose, now);
  const pending = status === "pending";
  const due = pending && dose.time.getTime() <= now.getTime();
  const amount = formatAmount(med.doseAmount, med.doseUnit, lang);

  const log = (value: "taken" | "skipped", confirmed = false) => {
    const result = session.log(dose.id, value, confirmed);
    if (result === "confirm") { setAsking(value); return; }
    if (result === "done" && value === "taken") onTaken();
    setAsking(null);
    onDone();
  };

  return (
    <Card testID="dose-panel" style={[s.dose, due && s.doseDue]}>
      <View style={s.doseTop}>
        <When dose={dose} due={due} />
        <Pop on={dose.id}><MedicineTile med={med} size={largeText || width < 385 ? 92 : 116} /></Pop>
      </View>
      <View>
        <Text style={s.name} testID="next-name">{neat(med.name)}</Text>
        <Text style={s.amount} testID="next-amount">{med.meal ? `${amount}. ${t.plan.meals[med.meal]}` : amount}</Text>
      </View>

      {asking && (
        <Confirm question={t.today.earlyTitle(t.clock(dose.time))} text={t.today.earlyText} yes={asking === "taken" ? t.today.earlyYes : t.today.earlySkip} danger={false}
          onYes={() => log(asking, true)} onNo={() => setAsking(null)} testID="confirm-early" />
      )}
      {pending && !asking && (
        <PendingActions dose={dose} spoken={t.today.spoken(med.name, amount, t.clock(dose.time))} onLog={log} />
      )}
      {status === "missed" && logTiming(dose, now) === "late" && <Button title={t.today.tookLate} kind="primary" icon="check" big onPress={() => log("taken")} testID="take-late" />}
      {dose.status !== "pending" && <Button title={t.today.undo} icon="undo" hint={t.today.undoHint} onPress={() => session.undo(dose.id)} testID="undo-chosen" />}

      {pending && <RiskNotice doseId={dose.id} />}
    </Card>
  );
}

/** What can be done with a dose that is waiting. */
function PendingActions({ dose, spoken, onLog }: { dose: Dose; spoken: string; onLog: (value: "taken" | "skipped") => void }) {
  const { session, state: { preferences: { lang } }, t } = useUi();
  const s = useStyles(makeStyles);
  const [voice, setVoice] = useState(false);
  useEffect(() => watchVoice(lang, setVoice), [lang]);
  const snoozes = snoozeCount(dose);
  return (
    <>
      <Button title={t.today.take} kind="primary" icon="check" big onPress={() => onLog("taken")} testID="take" />
      <View style={s.actions}>
        {canSnooze(dose) && <IconButton title={t.today.snoozeShort(SNOOZE_MIN)} label={t.today.snooze(SNOOZE_MIN)} icon="bell" onPress={() => session.snooze(dose.id)} testID="snooze" />}
        {voice && <IconButton title={t.today.listen} icon="speaker" onPress={() => speak(spoken, lang)} testID="listen" />}
        <IconButton title={t.today.skipShort} label={t.today.skip} icon="cross" onPress={() => onLog("skipped")} testID="skip" />
      </View>
      {snoozes > 0 && <Body muted small>{t.today.postponed(snoozes, MAX_SNOOZES)}</Body>}
    </>
  );
}

/** Shown when the dose is likely to be forgotten, with the reasons of the estimate. */
function RiskNotice({ doseId }: { doseId: string }) {
  const { state: { risk, preferences }, t: { today: { risk: t } } } = useUi();
  const estimate = risk.doses.get(doseId);
  if (!estimate?.high) return null;
  return (
    <Notice tone="warning" testID="risk-notice">
      <Heading level={3}>{t.title}</Heading>
      <Body small>{[t.percent(Math.round(estimate.risk * 100)), ...estimate.reasons.slice(0, 2).map((r) => t.reasons[r.feature])].join(" ")}</Body>
      {preferences.smartReminders && <Body small>{t.again(FOLLOW_UP_MIN)}</Body>}
    </Notice>
  );
}

const makeStyles = (c: Palette, f: Scale) => StyleSheet.create({
  dose: { gap: 16, borderWidth: 2, borderColor: "transparent" },
  doseDue: { borderColor: c.primary },
  doseTop: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 12 },
  when: { flexGrow: 1, flexShrink: 1, flexBasis: 176 },
  pill: { alignSelf: "flex-start", backgroundColor: c.sunken, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 5 },
  pillDue: { backgroundColor: c.primary },
  pillText: { fontFamily: FONT.semibold, fontSize: f(16), color: c.ink },
  pillTextDue: { color: c.onPrimary },
  time: { fontFamily: FONT.heavy, fontSize: 58, lineHeight: 72, color: c.ink, fontVariant: ["tabular-nums"], letterSpacing: -1.5 },
  timeLong: { fontSize: 45 },
  half: { fontFamily: FONT.bold, fontSize: 24, letterSpacing: 0 },
  name: { fontFamily: FONT.heavy, fontSize: f(26), lineHeight: f(32), color: c.ink },
  amount: { fontFamily: FONT.semibold, fontSize: f(20), lineHeight: f(28), color: c.muted },
  actions: { flexDirection: "row", gap: 6 },
});
