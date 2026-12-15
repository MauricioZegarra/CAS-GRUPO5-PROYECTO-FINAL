// Everything about one medicine: how it is taken, what is left at home, its box and its official label (RF-07, RF-14, RF-16, RF-17, RF-24)
import React, { useState } from "react";
import { Image, Linking, StyleSheet, Text, View } from "react-native";
import { timesText, untilText } from "../../domain/describe.ts";
import { toNumber } from "../../domain/form.ts";
import type { Medication } from "../../domain/medication.ts";
import { daysOfStock } from "../../domain/tracking.ts";
import { formatAmount } from "../../i18n/texts.ts";
import type { LiveLabel } from "../../knowledge/liveMedicine.ts";
import { askLabels } from "../../knowledge/liveMedicine.ts";
import { remindersNeedOpenApp, WEB_ORIGIN } from "../../platform/device";
import { MedicineTile } from "../Art.tsx";
import { Body, Button, Card, Confirm, Field, Heading, Notice } from "../components.tsx";
import type { IconName } from "../icons.tsx";
import { Icon } from "../icons.tsx";
import { LOW_STOCK_DAYS } from "../MedicinesScreen.tsx";
import { useNav } from "../nav.tsx";
import { Page } from "../parts.tsx";
import type { Scale } from "../settings.tsx";
import { useStyles, useUi } from "../settings.tsx";
import type { Palette } from "../theme.ts";
import { FONT } from "../theme.ts";

/** Days of stock that fill the whole bar. */
const FULL_STOCK_DAYS = 30;
/** The web version asks its own address; the phone needs the complete one. */
const API_ORIGIN = remindersNeedOpenApp ? "" : WEB_ORIGIN;

export function MedicinePage({ id }: { id: string }) {
  const { session, state, medications, t } = useUi();
  const s = useStyles(makeStyles);
  const { back, open } = useNav();
  const [removing, setRemoving] = useState(false);
  const med = medications.find((m) => m.id === id);
  if (!med) return <Page title={t.medicines.title}><Body>{t.medicines.empty}</Body></Page>;
  const { preferences: { lang }, now } = state;
  const facts: [IconName, string][] = [
    ["medicines", formatAmount(med.doseAmount, med.doseUnit, lang)], ["clock", timesText(med, t)], ["calendar", untilText(med, now, t)], ...(med.meal ? [["sun", t.plan.meals[med.meal]] as [IconName, string]] : []),
  ];
  return (
    <Page title={med.name} testID="medicine-page">
      <View style={s.art}><MedicineTile med={med} size={150} faces /></View>
      <Card title={t.medicine.info}>
        {facts.map(([icon, text]) => <Fact key={icon} icon={icon} text={text} />)}
        <Button title={t.medicines.edit} label={t.medicines.editName(med.name)} icon="pencil" onPress={() => open({ name: "edit", id })} testID="edit" />
      </Card>
      <HomeCard med={med} />
      <BoxCard name={med.name} />
      {removing
        ? <Confirm question={t.medicines.removeQuestion(med.name)} yes={t.medicines.confirm} onYes={() => { if (session.removeMedication(id)) back(); }} onNo={() => setRemoving(false)} testID="confirm-remove" />
        : <Button title={t.medicines.remove} label={t.medicines.removeName(med.name)} icon="trash" kind="danger" onPress={() => setRemoving(true)} testID="remove" />}
    </Page>
  );
}

function Fact({ icon, text }: { icon: IconName; text: string }) {
  const { colors: c } = useUi();
  const s = useStyles(makeStyles);
  return <View style={s.fact}><Icon name={icon} size={24} color={c.primary} weight={2.2} /><View style={s.flex}><Body>{text}</Body></View></View>;
}

/** Units at home, the days they last and the purchase of more. */
function HomeCard({ med }: { med: Medication }) {
  const { session, state, t } = useUi();
  const s = useStyles(makeStyles);
  const [adding, setAdding] = useState(false);
  const [units, setUnits] = useState("");
  const days = daysOfStock(med), low = days !== null && days <= LOW_STOCK_DAYS, bought = toNumber(units);
  const save = () => {
    // The stored medicine has its original name, also when the screen shows the sample ones translated.
    const own = state.data.medications.find((m) => m.id === med.id)!;
    if (bought > 0 && session.editMedication({ ...own, stock: Math.min(10_000, (own.stock ?? 0) + bought) })) { setAdding(false); setUnits(""); }
  };
  const amount = formatAmount(med.stock ?? 0, med.doseUnit, state.preferences.lang);
  return (
    <Card title={t.medicine.home} testID="home-card">
      {days === null ? <Body muted>{t.wizard.until.stockText}</Body> : (
        <>
          <Text style={[s.stock, low && s.low]} testID="stock">{low ? t.medicines.stockLow(amount, days) : t.medicines.stock(amount, days)}</Text>
          <View style={s.track} aria-hidden><View style={[s.fill, low && s.fillLow, { width: `${Math.max(4, Math.min(100, (days / FULL_STOCK_DAYS) * 100))}%` }]} /></View>
        </>
      )}
      {adding ? (
        <>
          <Field label={t.medicine.refillText} hint="30" value={units} onChangeText={setUnits} inputMode="decimal" maxLength={5} autoFocus testID="field-refill" />
          <Button title={t.save} kind="primary" onPress={save} disabled={!(bought > 0)} testID="save-refill" />
        </>
      ) : <Button title={t.medicine.refill} icon="plus" onPress={() => setAdding(true)} testID="refill" />}
    </Card>
  );
}

type Search = { at: "idle" | "loading" | "failed" } | { at: "found"; labels: LiveLabel[] };

/** Live query to the official library. It only starts when the person asks for it. */
function BoxCard({ name }: { name: string }) {
  const { t } = useUi();
  const s = useStyles(makeStyles);
  const [search, setSearch] = useState<Search>({ at: "idle" });
  const ask = async () => {
    setSearch({ at: "loading" });
    try { setSearch({ at: "found", labels: await askLabels(name, API_ORIGIN) }); } catch { setSearch({ at: "failed" }); }
  };
  return (
    <Card title={t.medicine.box} testID="box-card">
      {search.at !== "found" && <Body muted>{t.medicine.boxText}</Body>}
      {(search.at === "idle" || search.at === "failed") && <Button title={t.medicine.boxAsk} icon="search" onPress={() => void ask()} testID="ask-box" />}
      {search.at === "loading" && <Body testID="box-loading">{t.medicine.boxLoading}</Body>}
      {search.at === "failed" && <Notice tone="error" testID="box-failed">{t.medicine.boxFailed}</Notice>}
      {search.at === "found" && search.labels.length === 0 && <Body testID="box-none">{t.medicine.boxNone}</Body>}
      {search.at === "found" && search.labels.map((l) => (
        <View key={l.url} style={s.label} testID="live-label">
          <Heading level={3}>{l.title}</Heading>
          <View style={s.pictures}>{l.pictures.slice(0, 2).map((p) => <Image key={p} source={{ uri: p }} style={s.picture} resizeMode="contain" accessibilityLabel={l.title} />)}</View>
          <Body muted small>{t.medicine.boxDate(l.date)}</Body>
          <Button title={t.medicine.boxOpen} kind="quiet" onPress={() => void Linking.openURL(l.url)} style={s.left} />
        </View>
      ))}
    </Card>
  );
}

const makeStyles = (c: Palette, f: Scale) => StyleSheet.create({
  flex: { flex: 1 },
  art: { alignItems: "center" },
  fact: { flexDirection: "row", alignItems: "center", gap: 14, minHeight: 34 },
  stock: { fontFamily: FONT.semibold, fontSize: f(17), lineHeight: f(24), color: c.ink },
  low: { color: c.missed },
  track: { height: 12, borderRadius: 6, backgroundColor: c.sunken, overflow: "hidden" },
  fill: { height: 12, borderRadius: 6, backgroundColor: c.primary },
  fillLow: { backgroundColor: c.missed },
  label: { gap: 8, borderTopWidth: 1, borderTopColor: c.line, paddingTop: 14 },
  pictures: { flexDirection: "row", gap: 10 },
  picture: { flex: 1, height: 170, borderRadius: 16, backgroundColor: "#FFFFFF" },
  left: { alignSelf: "flex-start", paddingHorizontal: 0 },
});
