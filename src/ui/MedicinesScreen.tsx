// Medicines of the user, what is left of each one and what their labels say about taking them together (RF-07, RF-14, RF-16, RF-17, RF-21)
import React, { useMemo, useState } from "react";
import { Linking, Pressable, StyleSheet, Text, View } from "react-native";
import type { Medication } from "../domain/medication.ts";
import { daysOfStock } from "../domain/tracking.ts";
import { formatAmount } from "../i18n/texts.ts";
import type { Finding } from "../knowledge/interactions.ts";
import { checkInteractions, ingredientName } from "../knowledge/interactions.ts";
import { MedicineTile, PillBox } from "./Art.tsx";
import { Body, Button, Card, Confirm, Notice, TitleHero, useWide } from "./components.tsx";
import type { Scale } from "./settings.tsx";
import { useStyles, useUi } from "./settings.tsx";
import type { Palette } from "./theme.ts";
import { FONT, TOUCH } from "./theme.ts";

/** Below this number of days the stock notice asks to buy more. */
const LOW_STOCK_DAYS = 5;
/** Days of stock that fill the whole bar. */
const FULL_STOCK_DAYS = 30;

export function MedicinesScreen({ onAdd, onEdit, banners }: { onAdd: () => void; onEdit: (id: string) => void; banners: React.ReactNode }) {
  const { session, medications, t } = useUi();
  const s = useStyles(makeStyles);
  const wide = useWide();
  return (
    <View>
      <TitleHero title={t.medicines.title} art={<PillBox width={wide ? 200 : 148} />} />
      <View style={s.page}>
        {banners}
        {medications.length === 0 && (
          <Card>
            <Body testID="no-medicines">{t.medicines.empty}</Body>
            <Button title={t.sample.load} onPress={() => session.loadSamples()} testID="load-samples" />
          </Card>
        )}
        <View style={s.grid}>{medications.map((m) => <MedicineCard key={m.id} med={m} onEdit={() => onEdit(m.id)} />)}</View>
        <Button title={t.medicines.add} kind="primary" icon="plus" big onPress={onAdd} testID="add-medicine" />
        {medications.length > 1 && <TogetherCard medications={medications} />}
      </View>
    </View>
  );
}

function MedicineCard({ med, onEdit }: { med: Medication; onEdit: () => void }) {
  const { session, state, t } = useUi();
  const s = useStyles(makeStyles);
  const [removing, setRemoving] = useState(false);
  const last = Math.max(...state.data.doses.filter((d) => d.medicationId === med.id).map((d) => d.time.getTime()));
  const until = new Date(last).toLocaleDateString(t.locale, { day: "numeric", month: "long" });
  const finished = last < state.now.getTime();
  return (
    <Card testID={`med-${med.name}`} style={s.card}>
      <View style={s.head}>
        <MedicineTile med={med} size={84} />
        <View style={s.text}>
          <Text role="heading" aria-level={2} style={s.name}>{med.name}</Text>
          <Body muted>{finished ? t.medicines.finished : t.medicines.plan(formatAmount(med.doseAmount, med.doseUnit, state.preferences.lang), med.everyHours, until)}</Body>
        </View>
      </View>
      {!finished && <Stock med={med} />}
      {removing ? (
        <Confirm question={t.medicines.removeQuestion(med.name)} yes={t.medicines.confirm} onYes={() => session.removeMedication(med.id)} onNo={() => setRemoving(false)} testID="confirm-remove" />
      ) : (
        <View style={s.buttons}>
          <Button title={t.medicines.edit} label={t.medicines.editName(med.name)} icon="pencil" onPress={onEdit} testID={`edit-${med.name}`} style={s.grow} />
          <Button title={t.medicines.remove} label={t.medicines.removeName(med.name)} icon="trash" kind="danger" onPress={() => setRemoving(true)} testID={`remove-${med.name}`} style={s.grow} />
        </View>
      )}
    </Card>
  );
}

/** Units at home and the days they last, with a bar of one month. */
function Stock({ med }: { med: Medication }) {
  const { state, t } = useUi();
  const s = useStyles(makeStyles);
  const days = daysOfStock(med);
  if (days === null) return null;
  const low = days <= LOW_STOCK_DAYS;
  const units = formatAmount(med.stock ?? 0, med.doseUnit, state.preferences.lang);
  return (
    <View style={s.stock} testID={`stock-${med.name}`}>
      <Text style={[s.stockText, low && s.low]}>{low ? t.medicines.stockLow(units, days) : t.medicines.stock(units, days)}</Text>
      <View style={s.track} aria-hidden><View style={[s.fill, low && s.fillLow, { width: `${Math.max(4, Math.min(100, (days / FULL_STOCK_DAYS) * 100))}%` }]} /></View>
    </View>
  );
}

function TogetherCard({ medications }: { medications: Medication[] }) {
  const { t } = useUi();
  const { findings, unknown } = useMemo(() => checkInteractions(medications), [medications]);
  return (
    <Card title={t.check.title} icon="shield" testID="together">
      <Body muted>{t.check.subtitle}</Body>
      {findings.map((f, i) => <FindingNotice key={i} finding={f} medications={medications} />)}
      {findings.length === 0 && unknown.length < medications.length && <Body testID="no-findings">{t.check.none}</Body>}
      {unknown.length > 0 && <Body muted testID="not-checked">{t.check.unknown(unknown.map((m) => m.name).join(", "))}</Body>}
      {findings.length > 0 && <Body muted small>{t.check.advice}</Body>}
    </Card>
  );
}

function FindingNotice({ finding, medications }: { finding: Finding; medications: Medication[] }) {
  const { state, t } = useUi();
  const s = useStyles(makeStyles);
  const [open, setOpen] = useState(false);
  const { lang } = state.preferences;
  const [a, b] = finding.names.map((n) => ingredientName(n, lang));
  const { quote } = finding;
  const of = quote && ingredientName(quote.of, lang);
  return (
    <Notice tone="warning" testID={`finding-${finding.kind}`}>
      <View style={s.pair} aria-hidden>{medications.filter((m) => finding.meds.includes(m.id)).map((m) => <MedicineTile key={m.id} med={m} size={44} />)}</View>
      <Body>{finding.kind === "duplicate" ? t.check.duplicate(a) : finding.kind === "sameGroup" ? t.check.sameGroup(a, b) : t.check.label(of!, of === a ? b : a)}</Body>
      {quote && !open && <Button title={t.check.quote} kind="quiet" onPress={() => setOpen(true)} testID="show-quote" style={s.left} />}
      {quote && open && (
        <>
          <Text style={s.quote} {...{ lang: "en" }} testID="label-quote">{quote.text}</Text>
          <Pressable role="link" onPress={() => Linking.openURL(quote.url)} style={s.link} testID="label-source">
            <Text style={s.linkText}>{t.check.source(quote.date)}</Text>
          </Pressable>
        </>
      )}
    </Notice>
  );
}

const makeStyles = (c: Palette, f: Scale) => StyleSheet.create({
  page: { padding: 16, gap: 16, width: "100%", maxWidth: 1120, alignSelf: "center" },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 16 },
  card: { flexGrow: 1, flexBasis: 320 },
  head: { flexDirection: "row", gap: 14, alignItems: "center" },
  text: { flex: 1, gap: 2 },
  name: { fontFamily: FONT.heavy, fontSize: f(21), lineHeight: f(27), color: c.ink },
  stock: { gap: 8 },
  stockText: { fontFamily: FONT.semibold, fontSize: f(16), lineHeight: f(23), color: c.ink },
  low: { color: c.missed },
  track: { height: 12, borderRadius: 6, backgroundColor: c.sunken, overflow: "hidden" },
  fill: { height: 12, borderRadius: 6, backgroundColor: c.primary },
  fillLow: { backgroundColor: c.missed },
  buttons: { flexDirection: "row", flexWrap: "wrap", gap: 10, marginTop: "auto" },
  grow: { flexGrow: 1 },
  pair: { flexDirection: "row", gap: 6 },
  left: { alignSelf: "flex-start", paddingHorizontal: 0 },
  quote: { fontFamily: FONT.regular, fontSize: f(16), lineHeight: f(24), color: c.ink, backgroundColor: c.surface, borderRadius: 14, padding: 14 },
  link: { minHeight: TOUCH, justifyContent: "center" },
  linkText: { fontFamily: FONT.semibold, fontSize: f(16), color: c.ink, textDecorationLine: "underline" },
});
