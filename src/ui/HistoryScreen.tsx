import React, { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import type { Medication } from "../domain/medication.ts";
import type { Dose } from "../domain/scheduler.ts";
import { adherenceAt, adherenceByMedication, summarize, viewStatus } from "../domain/tracking.ts";
import { buildDoctorReport, REPORT_DAYS } from "../domain/report.ts";
import { formatTime } from "../domain/form.ts";
import { Button, Card, ProgressBar, SectionTitle, StatusChip } from "./components.tsx";
import { useSettings, useStyles } from "./settings.tsx";
import type { Palette } from "./theme.ts";
import { statusColors } from "./theme.ts";

export const APP_VERSION = "1.1.0";

/** How the report left the app: share sheet, clipboard, or the user copies the visible text. */
export type ShareResult = "shared" | "copied" | "manual";

interface Props {
  medications: Medication[];
  doses: Dose[];
  now: Date;
  onRemove: (medicationId: string) => void;
  onLoadSamples: () => void;
  onShowIntro: () => void;
  onShare: (text: string) => Promise<ShareResult>;
}

export function HistoryScreen({ medications, doses, now, onRemove, onLoadSamples, onShowIntro, onShare }: Props) {
  const { t, lang, colors } = useSettings();
  const styles = useStyles(makeStyles);
  const tone = statusColors(colors);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [showReport, setShowReport] = useState(false);
  const [shareNote, setShareNote] = useState<ShareResult | null>(null);
  const byId = new Map(medications.map((m) => [m.id, m]));
  const s = summarize(doses, now);
  const perMed = adherenceByMedication(medications, doses, now);
  const report = buildDoctorReport(medications, doses, now, REPORT_DAYS, lang);
  const past = doses
    .filter((d) => d.time.getTime() <= now.getTime() || d.status !== "pending")
    .sort((a, b) => b.time.getTime() - a.time.getTime())
    .slice(0, 30);

  const share = async () => {
    const result = await onShare(report);
    if (result === "manual") setShowReport(true);
    setShareNote(result);
  };

  return (
    <View>
      <Card style={styles.summary} testID="adherence-card">
        <Text style={styles.label}>{t.history.adherence}</Text>
        <Text style={styles.rate} testID="adherence-rate">{adherenceAt(doses, now)}%</Text>
        <Text style={styles.muted}>{t.history.formula}</Text>
        <View style={styles.counts}>
          {(["taken", "skipped", "missed", "pending"] as const).map((k) => (
            <View key={k} style={[styles.count, { backgroundColor: tone[k].bg }]} testID={`count-${k}`}>
              <Text style={[styles.countNum, { color: tone[k].fg }]}>{s[k]}</Text>
              <Text style={[styles.countLabel, { color: tone[k].fg }]}>{t.status[k]}</Text>
            </View>
          ))}
        </View>
      </Card>

      <SectionTitle>{t.history.medicines}</SectionTitle>
      {medications.length === 0 && <Text style={styles.muted}>{t.history.noMedicines}</Text>}
      {perMed.map((a) => {
        const m = byId.get(a.medicationId)!;
        const confirming = confirmId === m.id;
        return (
          <Card key={m.id} style={styles.med} testID={`med-${m.name}`}>
            <View style={styles.medHead}>
              <Text style={styles.medName}>{m.name}</Text>
              <Text style={styles.medRate}>{a.due > 0 ? `${a.rate}%` : "–"}</Text>
            </View>
            <Text style={styles.muted}>
              {m.doseAmount} {m.doseUnit} • {t.history.plan(m.everyHours, m.durationDays, m.firstDoseTime)}
            </Text>
            <ProgressBar value={a.due > 0 ? a.rate : 0} label={t.history.barLabel(m.name, a.rate)} />
            {confirming ? (
              <View style={styles.confirm} testID="confirm-remove">
                <Text style={styles.confirmText}>{t.history.removeQuestion(m.name)}</Text>
                <View style={styles.confirmRow}>
                  <View style={{ flex: 1 }}>
                    <Button label={t.history.cancel} kind="secondary" testID="cancel-remove" onPress={() => setConfirmId(null)} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Button label={t.history.confirm} kind="danger" testID="confirm-remove-yes"
                      onPress={() => { setConfirmId(null); onRemove(m.id); }} />
                  </View>
                </View>
              </View>
            ) : (
              <Button label={t.history.remove} kind="ghost" testID={`remove-${m.name}`} hint={t.history.removeHint}
                onPress={() => setConfirmId(m.id)} />
            )}
          </Card>
        );
      })}

      {medications.length > 0 && (
        <>
          <SectionTitle>{t.history.reportTitle}</SectionTitle>
          <Card style={{ gap: 10 }} testID="report-card">
            <Text style={styles.muted}>{t.history.reportText(REPORT_DAYS)}</Text>
            <Button label={showReport ? t.history.hideReport : t.history.viewReport} kind="secondary" testID="toggle-report"
              onPress={() => setShowReport(!showReport)} />
            {showReport && <Text selectable style={styles.report} testID="report-text">{report}</Text>}
            <Button label={t.history.share} testID="share-report" onPress={share} />
            {shareNote && <Text style={styles.muted} testID="share-note">{t.history[shareNote]}</Text>}
          </Card>
        </>
      )}

      <SectionTitle>{t.history.doses}</SectionTitle>
      {past.length === 0 && <Text style={styles.muted}>{t.history.noDoses}</Text>}
      {past.map((d) => (
        <View key={d.id} style={styles.histRow}>
          <Text style={styles.histTime}>
            {d.time.toLocaleDateString(t.locale, { day: "2-digit", month: "short" })} {formatTime(d.time)}
          </Text>
          <Text style={styles.histName} numberOfLines={1}>{byId.get(d.medicationId)?.name}</Text>
          <StatusChip status={viewStatus(d, now)} />
        </View>
      ))}

      <View style={styles.demo}>
        <Button label={t.loadSamples} kind="secondary" testID="load-samples-history" onPress={onLoadSamples} />
        <Button label={t.intro.again} kind="ghost" testID="show-intro" onPress={onShowIntro} />
        <Text style={styles.version}>MediFácil v{APP_VERSION} • {t.history.local}</Text>
      </View>
    </View>
  );
}

const makeStyles = (c: Palette) => StyleSheet.create({
  summary: { alignItems: "center", paddingVertical: 20 },
  label: { fontSize: 16, fontWeight: "700", color: c.accent },
  rate: { fontSize: 52, fontWeight: "800", color: c.rate },
  muted: { fontSize: 14, color: c.muted },
  counts: { flexDirection: "row", gap: 8, marginTop: 16, flexWrap: "wrap", justifyContent: "center" },
  count: { borderRadius: 12, paddingVertical: 8, paddingHorizontal: 12, alignItems: "center", minWidth: 70 },
  countNum: { fontSize: 20, fontWeight: "800" },
  countLabel: { fontSize: 12, fontWeight: "700" },
  med: { gap: 8, marginBottom: 10 },
  medHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 },
  medName: { fontSize: 17, fontWeight: "700", color: c.ink, flex: 1 },
  medRate: { fontSize: 17, fontWeight: "800", color: c.title },
  confirm: { backgroundColor: c.redSoft, borderRadius: 12, padding: 12, gap: 10 },
  confirmText: { color: c.red, fontWeight: "700", fontSize: 15 },
  confirmRow: { flexDirection: "row", gap: 8 },
  report: {
    fontFamily: "monospace", fontSize: 13, color: c.ink, backgroundColor: c.bg,
    borderRadius: 10, padding: 12, lineHeight: 19,
  },
  histRow: {
    flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 10,
    borderBottomWidth: 1, borderBottomColor: c.line,
  },
  histTime: { fontSize: 14, color: c.title, fontWeight: "700", width: 110 },
  histName: { flex: 1, fontSize: 15, color: c.ink },
  demo: { marginTop: 24, gap: 10 },
  version: { fontSize: 12, color: c.muted, textAlign: "center" },
});
