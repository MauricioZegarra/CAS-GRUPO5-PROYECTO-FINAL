// Medicines of the user, what is left of each one and what their labels say about taking them together (RF-07, RF-14, RF-16, RF-17)
import React, { useMemo, useState } from "react";
import { Linking, Pressable, StyleSheet, Text, View } from "react-native";
import type { Medication } from "../domain/medication.ts";
import { daysOfStock } from "../domain/tracking.ts";
import type { Finding } from "../knowledge/interactions.ts";
import { checkInteractions, ingredientName } from "../knowledge/interactions.ts";
import { formatAmount } from "../i18n/texts.ts";
import { Body, Button, Confirm, Heading, Notice, Section } from "./components.tsx";
import type { Scale } from "./settings.tsx";
import { useStyles, useUi } from "./settings.tsx";
import type { Palette } from "./theme.ts";
import { FONT, TOUCH } from "./theme.ts";

/** Below this number of days the stock notice asks to buy more. */
const LOW_STOCK_DAYS = 5;

export function MedicinesScreen({ onAdd, onEdit }: { onAdd: () => void; onEdit: (id: string) => void }) {
  const { session, medications, t } = useUi();
  const s = useStyles(makeStyles);
  return (
    <View>
      <View style={s.head}>
        <Heading level={1}>{t.medicines.title}</Heading>
        <Button title={t.medicines.add} kind="primary" icon="plus" onPress={onAdd} testID="add-medicine" />
      </View>
      {medications.length === 0 && (
        <View style={s.empty}>
          <Body testID="no-medicines">{t.medicines.empty}</Body>
          <Button title={t.sample.load} kind="quiet" onPress={() => session.loadSamples()} testID="load-samples" />
        </View>
      )}
      {medications.map((m) => <MedicineRow key={m.id} med={m} onEdit={() => onEdit(m.id)} />)}
      {medications.length > 1 && <TogetherSection medications={medications} />}
    </View>
  );
}

function MedicineRow({ med, onEdit }: { med: Medication; onEdit: () => void }) {
  const { session, state, t } = useUi();
  const s = useStyles(makeStyles);
  const [removing, setRemoving] = useState(false);
  const last = Math.max(...state.data.doses.filter((d) => d.medicationId === med.id).map((d) => d.time.getTime()));
  const until = new Date(last).toLocaleDateString(t.locale, { day: "numeric", month: "long" });
  const finished = last < state.now.getTime();
  const days = daysOfStock(med);
  const { lang } = state.preferences;
  const units = formatAmount(med.stock ?? 0, med.doseUnit, lang);
  const low = days !== null && days <= LOW_STOCK_DAYS && !finished;
  return (
    <View style={s.row} testID={`med-${med.name}`}>
      <View style={s.text}>
        <Text style={s.name}>{med.name}</Text>
        <Body muted>{finished ? t.medicines.finished : t.medicines.plan(formatAmount(med.doseAmount, med.doseUnit, lang), med.everyHours, until)}</Body>
        {days !== null && !finished && <Text style={[s.stock, low && s.low]} testID={`stock-${med.name}`}>{low ? t.medicines.stockLow(units, days) : t.medicines.stock(units, days)}</Text>}
      </View>
      {removing ? (
        <Confirm question={t.medicines.removeQuestion(med.name)} yes={t.medicines.confirm} onYes={() => session.removeMedication(med.id)} onNo={() => setRemoving(false)} testID="confirm-remove" />
      ) : (
        <View style={s.buttons}>
          <Button title={t.medicines.edit} label={t.medicines.editName(med.name)} onPress={onEdit} testID={`edit-${med.name}`} />
          <Button title={t.medicines.remove} label={t.medicines.removeName(med.name)} kind="danger" onPress={() => setRemoving(true)} testID={`remove-${med.name}`} />
        </View>
      )}
    </View>
  );
}

function TogetherSection({ medications }: { medications: Medication[] }) {
  const { t } = useUi();
  const { findings, unknown } = useMemo(() => checkInteractions(medications), [medications]);
  return (
    <Section title={t.check.title} testID="together">
      {findings.map((f, i) => <FindingNotice key={i} finding={f} />)}
      {findings.length === 0 && unknown.length < medications.length && <Body testID="no-findings">{t.check.none}</Body>}
      {unknown.length > 0 && <Body muted testID="not-checked">{t.check.unknown(unknown.map((m) => m.name).join(", "))}</Body>}
      {findings.length > 0 && <Body muted small>{t.check.advice}</Body>}
    </Section>
  );
}

function FindingNotice({ finding }: { finding: Finding }) {
  const { state, t } = useUi();
  const s = useStyles(makeStyles);
  const [open, setOpen] = useState(false);
  const { lang } = state.preferences;
  const [a, b] = finding.names.map((n) => ingredientName(n, lang));
  const { quote } = finding;
  const of = quote && ingredientName(quote.of, lang);
  return (
    <Notice tone="warning" testID={`finding-${finding.kind}`}>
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
  head: { gap: 14, marginBottom: 12 },
  empty: { gap: 8, alignItems: "flex-start" },
  row: { flexDirection: "row", flexWrap: "wrap", gap: 14, alignItems: "center", paddingVertical: 18, borderBottomWidth: 1, borderBottomColor: c.line },
  text: { flexGrow: 1, flexShrink: 1, flexBasis: 240, gap: 2 },
  name: { fontFamily: FONT.heavy, fontSize: f(20), lineHeight: f(26), color: c.ink },
  stock: { fontFamily: FONT.regular, fontSize: f(16), lineHeight: f(23), color: c.ink },
  low: { fontFamily: FONT.semibold, color: c.missed },
  buttons: { flexDirection: "row", gap: 10 },
  left: { alignSelf: "flex-start", paddingHorizontal: 0 },
  quote: { fontFamily: FONT.regular, fontSize: f(16), lineHeight: f(24), color: c.ink, backgroundColor: c.foilLight, borderRadius: 8, padding: 12 },
  link: { minHeight: TOUCH, justifyContent: "center" },
  linkText: { fontFamily: FONT.semibold, fontSize: f(16), color: c.primary, textDecorationLine: "underline" },
});
