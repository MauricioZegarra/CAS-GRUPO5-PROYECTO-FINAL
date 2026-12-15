import React from "react";
import { StyleSheet, Text, View } from "react-native";
import type { Medication } from "../domain/medication.ts";
import type { Dose } from "../domain/scheduler.ts";
import { canSnooze, MAX_SNOOZES, SNOOZE_MIN, snoozeCount } from "../domain/scheduler.ts";
import { dosesForDay, nextDose, viewStatus } from "../domain/tracking.ts";
import { formatTime } from "../domain/form.ts";
import { Button, Card, SectionTitle, StatusChip } from "./components.tsx";
import { useSettings, useStyles } from "./settings.tsx";
import type { Palette } from "./theme.ts";

export interface LastAction { doseId: string; status: "taken" | "skipped" }

interface Props {
  medications: Medication[];
  doses: Dose[];
  now: Date;
  lastAction?: LastAction;
  onLog: (doseId: string, status: "taken" | "skipped") => void;
  onSnooze: (doseId: string) => void;
  onUndo: (doseId: string) => void;
  onAdd: () => void;
  onLoadSamples: () => void;
}

export function TodayScreen({ medications, doses, now, lastAction, onLog, onSnooze, onUndo, onAdd, onLoadSamples }: Props) {
  const { t } = useSettings();
  const styles = useStyles(makeStyles);
  if (medications.length === 0) return <Welcome onAdd={onAdd} onLoadSamples={onLoadSamples} />;

  const byId = new Map(medications.map((m) => [m.id, m]));
  const next = nextDose(doses, now);
  const lastDose = doses.find((d) => d.id === lastAction?.doseId);
  const nextMed = next && byId.get(next.medicationId);

  return (
    <View>
      {lastAction && lastDose && (
        <UndoBanner message={t.today.marked(byId.get(lastDose.medicationId)!.name, lastAction.status)} onUndo={() => onUndo(lastDose.id)} />
      )}
      {next && nextMed
        ? <NextDoseCard dose={next} med={nextMed} now={now} onLog={onLog} onSnooze={onSnooze} />
        : <Card testID="all-done"><Text style={styles.emptyText}>{t.today.allDone}</Text></Card>}
      <TodayList doses={dosesForDay(doses, now)} byId={byId} now={now} />
    </View>
  );
}

function Welcome({ onAdd, onLoadSamples }: { onAdd: () => void; onLoadSamples: () => void }) {
  const { t } = useSettings();
  const styles = useStyles(makeStyles);
  return (
    <Card style={styles.empty} testID="welcome">
      <Text style={styles.emptyTitle}>{t.today.welcome}</Text>
      <Text style={styles.emptyText}>{t.today.welcomeText}</Text>
      <Button label={t.today.add} testID="welcome-add" onPress={onAdd} />
      <Button label={t.loadSamples} kind="secondary" testID="load-samples" onPress={onLoadSamples} />
    </Card>
  );
}

/** Confirms the last action and offers UNDO, so a wrong tap is easy to correct (RF-07). */
function UndoBanner({ message, onUndo }: { message: string; onUndo: () => void }) {
  const { t } = useSettings();
  const styles = useStyles(makeStyles);
  return (
    <View style={styles.undo} testID="undo-banner" accessibilityLiveRegion="polite">
      <Text style={styles.undoText}>{message}</Text>
      <Button label={t.today.undo} kind="onHeader" testID="undo" hint={t.today.undoHint} onPress={onUndo} />
    </View>
  );
}

interface NextDoseProps {
  dose: Dose;
  med: Medication;
  now: Date;
  onLog: Props["onLog"];
  onSnooze: Props["onSnooze"];
}

/** The one main action of the app: take, postpone or skip the next dose (RF-04, RF-06). */
function NextDoseCard({ dose, med, now, onLog, onSnooze }: NextDoseProps) {
  const { t } = useSettings();
  const styles = useStyles(makeStyles);
  const isDue = dose.time.getTime() <= now.getTime();
  const otherDay = dose.time.toDateString() !== now.toDateString();
  return (
    <Card style={styles.next} testID="next-dose">
      <Text style={styles.nextLabel}>{isDue ? t.today.due : t.today.next}</Text>
      <Text style={styles.nextTime} testID="next-time">{formatTime(dose.time)}</Text>
      {otherDay && (
        <Text style={styles.nextDay}>{dose.time.toLocaleDateString(t.locale, { weekday: "long", day: "numeric", month: "short" })}</Text>
      )}
      <Text style={styles.nextMed} testID="next-name">{med.name}</Text>
      <Text style={styles.nextDose}>{med.doseAmount} {med.doseUnit}</Text>
      {snoozeCount(dose) > 0 && <Text style={styles.snoozed}>{t.today.postponed(snoozeCount(dose), MAX_SNOOZES)}</Text>}
      <View style={styles.actions}>
        <Button label={t.today.take} testID="take" onPress={() => onLog(dose.id, "taken")} />
        {canSnooze(dose) && (
          <Button label={t.today.snooze(SNOOZE_MIN)} kind="secondary" testID="snooze" onPress={() => onSnooze(dose.id)} />
        )}
        <Button label={t.today.skip} kind="secondary" testID="skip" onPress={() => onLog(dose.id, "skipped")} />
      </View>
    </Card>
  );
}

function TodayList({ doses, byId, now }: { doses: Dose[]; byId: Map<string, Medication>; now: Date }) {
  const { t } = useSettings();
  const styles = useStyles(makeStyles);
  return (
    <>
      <SectionTitle>{t.today.title}</SectionTitle>
      {doses.length === 0 && <Text style={styles.muted}>{t.today.none}</Text>}
      {doses.map((d) => {
        const med = byId.get(d.medicationId);
        return (
          <Card key={d.id} style={styles.row} testID={`today-row-${d.id}`}>
            <Text style={styles.rowTime}>{formatTime(d.time)}</Text>
            <View style={{ flex: 1 }}>
              <Text style={styles.rowName}>{med?.name}</Text>
              <Text style={styles.muted}>{med?.doseAmount} {med?.doseUnit}</Text>
            </View>
            <StatusChip status={viewStatus(d, now)} />
          </Card>
        );
      })}
    </>
  );
}

const makeStyles = (c: Palette) => StyleSheet.create({
  empty: { gap: 12, marginTop: 8 },
  emptyTitle: { fontSize: 22, fontWeight: "800", color: c.title },
  emptyText: { fontSize: 16, color: c.ink, lineHeight: 22 },
  undo: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8,
    backgroundColor: c.header, borderRadius: 14, paddingLeft: 16, paddingRight: 4, marginBottom: 12,
  },
  undoText: { color: c.onHeader, fontSize: 15, flex: 1 },
  next: { alignItems: "center", paddingVertical: 24 },
  nextLabel: { fontSize: 16, fontWeight: "700", color: c.accent },
  nextTime: { fontSize: 56, fontWeight: "800", color: c.title, marginVertical: 4 },
  nextDay: { fontSize: 14, color: c.muted, marginBottom: 4 },
  nextMed: { fontSize: 22, fontWeight: "700", color: c.ink, textAlign: "center" },
  nextDose: { fontSize: 16, color: c.muted, marginBottom: 16 },
  snoozed: { fontSize: 13, color: c.rate, fontWeight: "700", marginTop: -8, marginBottom: 12 },
  actions: { alignSelf: "stretch", gap: 10 },
  row: { flexDirection: "row", alignItems: "center", gap: 14, marginBottom: 10, paddingVertical: 12 },
  rowTime: { fontSize: 20, fontWeight: "800", color: c.title, width: 64 },
  rowName: { fontSize: 16, fontWeight: "700", color: c.ink },
  muted: { fontSize: 14, color: c.muted },
});
