// What the person shows to the doctor: a message, a page to print or save as PDF, and a clinical file (RF-08, RF-15, RF-19)
import React, { useState } from "react";
import { StyleSheet, Text } from "react-native";
import { buildDoctorReport, REPORT_DAYS } from "../../domain/report.ts";
import { buildFhirBundle } from "../../interop/fhir.ts";
import { reportPage } from "../../interop/reportPage.ts";
import type { ShareResult } from "../../platform/device.ts";
import { printPage, saveFile, shareText } from "../../platform/device";
import { Body, Button, Card, Notice } from "../components.tsx";
import { Page } from "../parts.tsx";
import type { Scale } from "../settings.tsx";
import { useStyles, useUi } from "../settings.tsx";
import type { Palette } from "../theme.ts";
import { FONT } from "../theme.ts";

export function ReportPage() {
  const { state, medications, t } = useUi();
  const s = useStyles(makeStyles);
  const [open, setOpen] = useState(false);
  const [result, setResult] = useState<ShareResult | null>(null);
  const { data: { doses }, journal, now, sample, preferences: { lang } } = state;
  const report = buildDoctorReport(medications, doses, now, REPORT_DAYS, lang, sample);
  const send = async () => {
    const r = await shareText(report);
    setResult(r);
    if (r === "manual") setOpen(true);
  };
  return (
    <Page title={t.share.title} text={t.share.text(REPORT_DAYS)} testID="report">
      <Card>
        <Button title={t.share.send} kind="primary" icon="share" big onPress={() => void send()} testID="share-report" />
        {result && <Notice tone={result === "manual" ? "info" : "success"} testID="share-result">{t.share[result]}</Notice>}
        <Button title={open ? t.share.hide : t.share.view} onPress={() => setOpen(!open)} testID="toggle-report" />
        {open && <Text selectable style={s.report} testID="report-text">{report}</Text>}
      </Card>
      <Card>
        <Button title={t.print.button} icon="print" onPress={() => void printPage(reportPage({ medications, doses, journal, now, sample, lang }))} testID="print-report" />
        <Body muted small>{t.print.text}</Body>
      </Card>
      <Card>
        <Button title={t.share.fhir} icon="clipboard" testID="save-fhir" onPress={() => void saveFile("medifacil-fhir.json", "application/fhir+json", JSON.stringify(buildFhirBundle(medications, doses, now), null, 1))} />
        <Body muted small>{t.share.fhirText}</Body>
      </Card>
    </Page>
  );
}

const makeStyles = (c: Palette, f: Scale) => StyleSheet.create({
  report: { fontFamily: FONT.regular, fontSize: f(16), lineHeight: f(24), color: c.ink, backgroundColor: c.sunken, borderRadius: 16, padding: 16 },
});
