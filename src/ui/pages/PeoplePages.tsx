// For other people: the emergency card and the day of the person for the family (RF-30, RF-34)
import React, { useState } from "react";
import { Linking, StyleSheet, Text, View } from "react-native";
import type { EmergencyCard } from "../../domain/journal.ts";
import { BLOOD_TYPES, TEXT_MAX } from "../../domain/journal.ts";
import { clockOf } from "../../domain/describe.ts";
import { cardText } from "../../interop/card.ts";
import type { FamilyDay } from "../../interop/family.ts";
import { familyDay, familyLink } from "../../interop/family.ts";
import type { ShareResult } from "../../platform/device.ts";
import { shareText, WEB_ORIGIN } from "../../platform/device";
import { Wordmark } from "../Art.tsx";
import { Body, Button, Card, Choice, Field, Heading, Notice, StatusTag } from "../components.tsx";
import { Page } from "../parts.tsx";
import { Qr } from "../Qr.tsx";
import type { Scale } from "../settings.tsx";
import { useStyles, useUi } from "../settings.tsx";
import type { Palette } from "../theme.ts";
import { FONT } from "../theme.ts";

export function CardPage() {
  const { state: { journal: { card } }, t } = useUi();
  const empty = Object.values(card).every((v) => v === "");
  const [editing, setEditing] = useState(empty);
  return (
    <Page title={t.card.title} text={t.card.text} testID="card">
      {editing ? <CardForm onDone={() => setEditing(false)} /> : <CardView onEdit={() => setEditing(true)} />}
    </Page>
  );
}

function CardView({ onEdit }: { onEdit: () => void }) {
  const { state: { journal: { card }, sample }, medications, t } = useUi();
  const s = useStyles(makeStyles);
  const rows = ([["blood", card.blood], ["allergies", card.allergies], ["conditions", card.conditions], ["meds", medications.map((m) => m.name).join(", ")], ["contact", [card.contact, card.phone].filter(Boolean).join(", ")]] as const);
  return (
    <>
      <View style={s.card} testID="card-view">
        <View style={s.band}><Text style={s.bandText}>{t.card.heading}</Text></View>
        <View style={s.inside}>
          <Text style={s.name}>{card.name || t.card.empty}</Text>
          {rows.map(([key, value]) => <View key={key}><Body muted small>{t.card[key]}</Body><Text style={s.value}>{value || t.card.empty}</Text></View>)}
          <View style={s.qr}><Qr text={cardText(card, medications, t)} label={t.card.qrLabel} /></View>
          <Body muted small>{t.card.qr}</Body>
          {sample && <Body muted small>{t.sample.banner}</Body>}
        </View>
      </View>
      {card.phone !== "" && <Button title={t.card.call(card.contact || card.phone)} kind="primary" icon="phone" big onPress={() => void Linking.openURL(`tel:${card.phone.replace(/ /g, "")}`)} testID="call-contact" />}
      <Button title={t.card.edit} icon="pencil" onPress={onEdit} testID="edit-card" />
    </>
  );
}

function CardForm({ onDone }: { onDone: () => void }) {
  const { session, state: { journal }, t } = useUi();
  const [card, setCard] = useState<EmergencyCard>(journal.card);
  const field = (key: Exclude<keyof EmergencyCard, "blood">, phone = false) => (
    <Field label={t.card[key]} hint="" value={card[key]} onChangeText={(v) => setCard({ ...card, [key]: v })} maxLength={phone ? 20 : TEXT_MAX} inputMode={phone ? "tel" : "text"} testID={`card-${key}`} />
  );
  return (
    <Card testID="card-form">
      {field("name")}
      <Choice label={t.card.blood} value={card.blood} onChange={(blood) => setCard({ ...card, blood })} options={BLOOD_TYPES.map((b) => ({ value: b, label: b, testID: `blood-${b}` }))} />
      {field("allergies")}{field("conditions")}{field("contact")}{field("phone", true)}
      <Button title={t.save} kind="primary" icon="check" big onPress={() => { if (session.saveCard(card)) onDone(); }} testID="save-card" />
    </Card>
  );
}

export function FamilyPage() {
  const { state: { data: { doses }, now, preferences: { name } }, medications, t } = useUi();
  const s = useStyles(makeStyles);
  const [shown, setShown] = useState(false);
  const [result, setResult] = useState<ShareResult | null>(null);
  const day = familyDay(name, medications, doses, now), link = familyLink(day, WEB_ORIGIN);
  return (
    <Page title={t.family.title} text={t.family.text} testID="family">
      <Card><DayList day={day} /></Card>
      <Button title={t.family.send} kind="primary" icon="share" big onPress={() => void shareText(`${t.family.message(day.name)}\n${link}`).then(setResult)} testID="send-day" />
      {result && <Notice tone={result === "manual" ? "info" : "success"} testID="family-result">{{ shared: t.family.sent, copied: t.family.copied, manual: t.family.manual }[result]}</Notice>}
      {result === "manual" && <Text selectable style={s.link} testID="family-link">{link}</Text>}
      <Button title={shown ? t.family.hide : t.family.show} onPress={() => setShown(!shown)} testID="family-qr" />
      {shown && <View style={s.qr}><Qr text={link} label={t.family.qrLabel} /></View>}
      <Body muted small>{t.family.private}</Body>
    </Page>
  );
}

/** What the family sees when it opens the link. It does not touch the data of who opens it. */
export function FamilyView({ day, onClose }: { day: FamilyDay; onClose: () => void }) {
  const { t } = useUi();
  const s = useStyles(makeStyles);
  return (
    <View style={s.viewer} testID="family-view">
      <Wordmark />
      <Heading level={1}>{t.family.viewTitle(day.name)}</Heading>
      <Body muted>{t.family.viewAt(day.at.toLocaleString(t.locale, { weekday: "long", day: "numeric", month: "long", hour: "numeric", minute: "2-digit" }))}</Body>
      <Card><DayList day={day} /></Card>
      <Body muted small>{t.family.private}</Body>
      <Button title={t.family.viewOpen} kind="primary" onPress={onClose} testID="leave-family" />
    </View>
  );
}

function DayList({ day }: { day: FamilyDay }) {
  const { t } = useUi();
  const s = useStyles(makeStyles);
  const hour = (minute: number) => clockOf(`${Math.floor(minute / 60)}:${minute % 60}`, t);
  return (
    <>
      {day.week !== null && <Heading level={3}>{t.family.week(day.week)}</Heading>}
      {day.doses.length === 0 && <Body>{t.family.viewNone}</Body>}
      {day.doses.map((d, i) => (
        <View key={i} style={s.row}>
          <View style={s.flex}><Text style={s.value}>{d.name}</Text><Body muted small>{hour(d.minute)}</Body></View>
          <StatusTag status={d.status} />
        </View>
      ))}
    </>
  );
}

const makeStyles = (c: Palette, f: Scale) => StyleSheet.create({
  flex: { flex: 1 },
  card: { borderRadius: 24, overflow: "hidden", backgroundColor: c.surface, borderWidth: 3, borderColor: c.missed },
  band: { backgroundColor: c.missed, paddingVertical: 10, paddingHorizontal: 20 },
  bandText: { fontFamily: FONT.heavy, fontSize: f(19), color: c.surface },
  inside: { padding: 20, gap: 12 },
  name: { fontFamily: FONT.heavy, fontSize: f(28), lineHeight: f(34), color: c.ink },
  value: { fontFamily: FONT.bold, fontSize: f(18), lineHeight: f(25), color: c.ink },
  qr: { alignItems: "center", paddingVertical: 8 },
  link: { fontFamily: FONT.regular, fontSize: f(15), color: c.ink, backgroundColor: c.sunken, borderRadius: 14, padding: 14 },
  row: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: 54 },
  viewer: { width: "100%", maxWidth: 640, alignSelf: "center", padding: 20, gap: 18 },
});
