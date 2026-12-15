// All the answers together before saving. Each row returns to its question.
import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { dayText, timesText } from "../../domain/describe.ts";
import type { MedicationForm } from "../../domain/form.ts";
import { toNumber } from "../../domain/form.ts";
import type { Medication } from "../../domain/medication.ts";
import { buildSchedule } from "../../domain/scheduler.ts";
import type { Texts } from "../../i18n/texts.ts";
import { formatAmount } from "../../i18n/texts.ts";
import { MedicineTile } from "../Art.tsx";
import { Button } from "../components.tsx";
import type { Scale } from "../settings.tsx";
import { useStyles, useUi } from "../settings.tsx";
import type { Palette } from "../theme.ts";
import { FONT, RADIUS } from "../theme.ts";
import type { Step } from "./Wizard.tsx";

/** "Until Friday 20 November" or "no end date". */
export function untilText(med: Medication, now: Date, t: Texts): string {
  if (med.asNeeded ?? med.ongoing) return t.plan.ongoing;
  const last = buildSchedule(med, now).at(-1);
  return last ? t.plan.until(dayText(last.time, t)) : t.plan.finished;
}

const lookText = (photo: string | undefined, { photo: official, own, drawing }: Texts["wizard"]["summary"]) => photo === undefined ? drawing : photo.startsWith("pill:") ? official : own;

export function Summary({ form, med, onChange }: { form: MedicationForm; med: Medication | null; onChange: (step: Step) => void }) {
  const { state: { now, preferences: { lang } }, t } = useUi();
  const s = useStyles(makeStyles);
  const { rows, changeName, change } = t.wizard.summary;
  const amount = toNumber(form.doseAmount);
  const list: { step: Exclude<Step, "summary">; value: string; art?: React.ReactNode }[] = [
    { step: "what", value: form.name || "–" },
    { step: "look", value: lookText(form.photo, t.wizard.summary), art: <MedicineTile med={form} size={64} /> },
    { step: "amount", value: `${Number.isFinite(amount) ? formatAmount(amount, form.doseUnit, lang) : "–"}${form.meal ? `. ${t.plan.meals[form.meal]}` : ""}` },
    { step: "when", value: med ? timesText(med, t) : "–" },
    { step: "until", value: `${med ? untilText(med, now, t) : "–"}${form.stock.trim() === "" ? "" : `. ${t.medicine.home}: ${form.stock}`}` },
  ];
  return (
    <View style={s.card} testID="summary">
      {list.map(({ step, value, art }, i) => (
        <View key={step} style={[s.row, i > 0 && s.line]}>
          {art}
          <View style={s.text}>
            <Text style={s.label}>{rows[step]}</Text>
            <Text style={s.value} testID={`summary-${step}`}>{value}</Text>
          </View>
          <Button title={change} label={changeName(rows[step])} kind="quiet" onPress={() => onChange(step)} testID={`change-${step}`} />
        </View>
      ))}
    </View>
  );
}

const makeStyles = (c: Palette, f: Scale) => StyleSheet.create({
  card: { backgroundColor: c.surface, borderRadius: RADIUS.card, paddingHorizontal: 16, boxShadow: "0 6px 24px rgba(10, 60, 64, 0.07)" },
  row: { flexDirection: "row", alignItems: "center", gap: 14, paddingVertical: 14 },
  line: { borderTopWidth: 1, borderTopColor: c.line },
  text: { flex: 1, gap: 1 },
  label: { fontFamily: FONT.regular, fontSize: f(15), color: c.muted },
  value: { fontFamily: FONT.bold, fontSize: f(18), lineHeight: f(25), color: c.ink },
});
