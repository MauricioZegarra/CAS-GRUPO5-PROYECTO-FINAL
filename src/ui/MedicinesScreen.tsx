// Medicines of the person as a list with their picture (RF-14, RF-21, RF-24). Each one opens its own page.
import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { timesText } from "../domain/describe.ts";
import type { Medication } from "../domain/medication.ts";
import { daysOfStock } from "../domain/tracking.ts";
import { formatAmount } from "../i18n/texts.ts";
import { MedicineTile, PillBox } from "./Art.tsx";
import { Body, Button, Card, TitleHero, useWide } from "./components.tsx";
import { Icon } from "./icons.tsx";
import { useNav } from "./nav.tsx";
import { neat } from "./neat.ts";
import { MenuGroup, MenuRow } from "./parts.tsx";
import type { Scale } from "./settings.tsx";
import { useStyles, useUi } from "./settings.tsx";
import type { Palette } from "./theme.ts";
import { FONT } from "./theme.ts";

/** Below this number of days the app asks to buy more. */
export const LOW_STOCK_DAYS = 5;

export function MedicinesScreen({ banners }: { banners: React.ReactNode }) {
  const { session, medications, t } = useUi();
  const s = useStyles(makeStyles);
  const { open } = useNav();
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
        <View style={s.grid}>{medications.map((m) => <MedicineCard key={m.id} med={m} onPress={() => open({ name: "medicine", id: m.id })} />)}</View>
        <Button title={t.medicines.add} kind="primary" icon="plus" big onPress={() => open({ name: "add" })} testID="add-medicine" />
        {medications.length > 0 && (
          <MenuGroup>
            {medications.length > 1 && <MenuRow icon="shield" title={t.medicine.together} text={t.medicine.togetherText} onPress={() => open({ name: "together" })} testID="open-together" />}
            <MenuRow icon="box" title={t.box.title} text={t.box.text} onPress={() => open({ name: "box" })} testID="open-box" />
          </MenuGroup>
        )}
      </View>
    </View>
  );
}

function MedicineCard({ med, onPress }: { med: Medication; onPress: () => void }) {
  const { state: { data, now, preferences: { lang } }, t, colors: c } = useUi();
  const s = useStyles(makeStyles);
  const finished = !med.asNeeded && !data.doses.some((d) => d.medicationId === med.id && d.time >= now);
  const days = daysOfStock(med), low = !finished && days !== null && days <= LOW_STOCK_DAYS;
  const amount = formatAmount(med.doseAmount, med.doseUnit, lang), times = finished ? t.plan.finished : timesText(med, t);
  return (
    <Pressable onPress={onPress} role="button" testID={`med-${med.name}`} style={({ pressed }) => [s.card, pressed && s.pressed]}>
      <MedicineTile med={med} size={92} />
      <View style={s.text}>
        <Text style={s.name}>{neat(med.name)}</Text>
        <Body>{amount}</Body>
        <Body muted small>{times}</Body>
        {low && <Text style={s.low} testID={`low-${med.name}`}>{t.medicines.stockLow(formatAmount(med.stock!, med.doseUnit, lang), days)}</Text>}
      </View>
      <Icon name="next" size={22} color={c.muted} weight={2.4} />
    </Pressable>
  );
}

const makeStyles = (c: Palette, f: Scale) => StyleSheet.create({
  page: { padding: 16, gap: 18, width: "100%", maxWidth: 1120, alignSelf: "center" },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 14 },
  card: { flexGrow: 1, flexBasis: 320, flexDirection: "row", alignItems: "center", gap: 16, padding: 16, minHeight: 124, borderRadius: 24, backgroundColor: c.surface, boxShadow: "0 6px 24px rgba(10, 60, 64, 0.07)" },
  pressed: { opacity: 0.75 },
  text: { flex: 1, gap: 2 },
  name: { fontFamily: FONT.heavy, fontSize: f(20), lineHeight: f(26), color: c.ink },
  low: { fontFamily: FONT.semibold, fontSize: f(15), lineHeight: f(21), color: c.missed, marginTop: 4 },
});
