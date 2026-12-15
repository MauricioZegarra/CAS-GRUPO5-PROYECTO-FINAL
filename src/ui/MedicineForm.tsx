// Add or edit a medicine: typing, copying the prescription or photographing the box (RF-01, RF-12, RF-16, RF-17)
import React, { useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";
import type { MedicationForm } from "../domain/form.ts";
import { EMPTY_FORM, formatTime, formOf, parseMedicationForm } from "../domain/form.ts";
import type { Medication } from "../domain/medication.ts";
import { LIMITS } from "../domain/medication.ts";
import { buildSchedule } from "../domain/scheduler.ts";
import { parseSig } from "../domain/sig.ts";
import type { Texts } from "../i18n/texts.ts";
import { localizeUnit } from "../i18n/texts.ts";
import { canScan, pickFile, readPhoto } from "../platform/device";
import { readLabel } from "../vision/label.ts";
import { Body, Button, Choice, Field, Heading, Notice } from "./components.tsx";
import { useStyles, useUi } from "./settings.tsx";

type FieldKey = keyof MedicationForm;
const FIELDS: { key: FieldKey; numeric?: boolean; max: number }[] = [
  { key: "name", max: LIMITS.nameMax },
  { key: "doseAmount", numeric: true, max: 6 },
  { key: "doseUnit", max: LIMITS.unitMax },
  { key: "firstDoseTime", max: 5 },
  { key: "everyHours", numeric: true, max: 2 },
  { key: "durationDays", numeric: true, max: 3 },
  { key: "stock", numeric: true, max: 5 },
];
/** Field each error belongs to, to mark it. */
const ERROR_FIELD: Record<keyof Texts["errors"], FieldKey> = {
  nameShort: "name", nameLong: "name", doseZero: "doseAmount", doseHigh: "doseAmount", unitLong: "doseUnit",
  time: "firstDoseTime", hours: "everyHours", days: "durationDays", stock: "stock",
};
const COMMON_HOURS = ["6", "8", "12", "24"].map((value) => ({ value, label: `${value} h`, testID: `every-${value}` }));

type Reading = { kind: "filled"; fields: FieldKey[] } | { kind: "nothing" } | { kind: "failed" } | { kind: "scanning"; percent: number };

export function MedicineForm({ editing, onClose }: { editing?: Medication; onClose: (saved: boolean) => void }) {
  const { session, state, t } = useUi();
  const s = useStyles(makeStyles);
  const { lang } = state.preferences;
  const [form, setForm] = useState<MedicationForm>(() => editing ? formOf(editing) : { ...EMPTY_FORM, doseUnit: localizeUnit(EMPTY_FORM.doseUnit, lang) });
  /** The form as it was when saving failed; its messages are rebuilt so they follow the language. */
  const [rejected, setRejected] = useState<MedicationForm | null>(null);
  const [sig, setSig] = useState("");
  const [reading, setReading] = useState<Reading | null>(null);

  const check = rejected && parseMedicationForm(rejected, "", lang);
  const errors = check && !check.ok ? check.errors : [];
  const invalid = new Set((Object.keys(ERROR_FIELD) as (keyof Texts["errors"])[]).filter((k) => errors.includes(t.errors[k])).map((k) => ERROR_FIELD[k]));
  const preview = useMemo(() => describePlan(form, state.now, t), [form, state.now, t]);

  const put = (part: Partial<MedicationForm>) => setForm((f) => ({ ...f, ...part }));
  /** Fills only what was understood and says which fields, so the user knows what to check. */
  const fill = (fields: Partial<MedicationForm>) => {
    const keys = FIELDS.map((f) => f.key).filter((k) => fields[k] !== undefined);
    put({ ...fields, ...(fields.doseUnit ? { doseUnit: localizeUnit(fields.doseUnit, lang) } : {}) });
    setReading(keys.length > 0 ? { kind: "filled", fields: keys } : { kind: "nothing" });
  };
  const scan = async () => {
    const photo = await pickFile("image/*", true);
    if (!photo) return;
    setReading({ kind: "scanning", percent: 0 });
    try {
      const text = await readPhoto(photo, (percent) => setReading({ kind: "scanning", percent }));
      const { fields, ingredients } = readLabel(text, lang);
      // Without a known ingredient the rest of the text is not reliable either.
      fill(ingredients.length > 0 ? fields : {});
    } catch {
      setReading({ kind: "failed" });
    }
  };
  const save = () => {
    const result = parseMedicationForm(form, editing?.id ?? `med-${Date.now()}`);
    if (!result.ok) { setRejected(form); return; }
    const saved = editing ? session.editMedication(result.medication) : session.addMedication(result.medication);
    if (saved) onClose(true);
  };

  return (
    <View style={s.form} testID="medicine-form">
      <Heading level={1}>{editing ? t.form.editTitle : t.form.addTitle}</Heading>
      {!editing && (
        <View style={s.capture}>
          <Field label={t.form.sig} hint={t.form.sigHint} value={sig} onChangeText={setSig} multiline maxLength={300} testID="field-sig" />
          <View style={s.row}>
            <Button title={t.form.sigRead} onPress={() => fill(parseSig(sig))} disabled={sig.trim() === ""} testID="read-sig" />
            {canScan && <Button title={t.form.scan} icon="camera" onPress={scan} disabled={reading?.kind === "scanning"} testID="scan" />}
          </View>
          {canScan && <Body muted small>{t.form.scanLocal}</Body>}
          {reading?.kind === "scanning" && <Notice tone="info" testID="scanning">{t.form.scanning(reading.percent)}</Notice>}
          {reading?.kind === "filled" && <Notice tone="success" testID="filled">{t.form.filled(reading.fields.map((k) => t.form.fields[k].label.toLowerCase()).join(", "))}</Notice>}
          {reading?.kind === "nothing" && <Notice tone="warning" testID="not-recognised">{t.form.nothing}</Notice>}
          {reading?.kind === "failed" && <Notice tone="error" testID="scan-failed">{t.form.scanFailed}</Notice>}
        </View>
      )}
      <View style={s.fields}>
        {FIELDS.map((f) => (
          <View key={f.key} style={f.key === "name" ? s.full : s.half}>
            <Field label={t.form.fields[f.key].label} hint={t.form.fields[f.key].hint} value={form[f.key]} onChangeText={(v) => put({ [f.key]: v })}
              inputMode={f.numeric ? "decimal" : "text"} maxLength={f.max} invalid={invalid.has(f.key)} testID={`field-${f.key}`} />
            {f.key === "everyHours" && (
              <View style={s.common}>
                <Choice label={t.form.fields.everyHours.label} showLabel={false} options={COMMON_HOURS} value={form.everyHours} onChange={(v) => put({ everyHours: v })} />
              </View>
            )}
          </View>
        ))}
      </View>
      {preview && <Notice tone="info" testID="plan-preview">{preview}</Notice>}
      {errors.length > 0 && <Notice tone="error" testID="form-errors"><View>{errors.map((e) => <Body key={e}>{e}</Body>)}</View></Notice>}
      <View style={s.row}>
        <Button title={editing ? t.form.saveEdit : t.form.save} kind="primary" onPress={save} testID="save" style={s.grow} />
        <Button title={t.cancel} onPress={() => onClose(false)} testID="cancel-form" style={s.cancel} />
      </View>
    </View>
  );
}

/** Times of one day and the last day, to see a mistake before saving it. Null while the form is not valid. */
function describePlan(form: MedicationForm, now: Date, t: Texts): string | null {
  const result = parseMedicationForm({ ...form, name: form.name.trim().length > 1 ? form.name : "--" }, "preview");
  if (!result.ok) return null;
  const doses = buildSchedule(result.medication, now);
  const times = [...new Set(doses.slice(0, Math.ceil(24 / result.medication.everyHours)).map((d) => formatTime(d.time)))].sort();
  const last = doses[doses.length - 1].time;
  return t.form.preview(times.join(", "), last.toLocaleDateString(t.locale, { weekday: "long", day: "numeric", month: "long" }));
}

const makeStyles = () => StyleSheet.create({
  form: { gap: 22, maxWidth: 720 },
  capture: { gap: 12 },
  fields: { flexDirection: "row", flexWrap: "wrap", columnGap: 20, rowGap: 18 },
  full: { width: "100%" },
  half: { flexGrow: 1, flexBasis: 260 },
  common: { marginTop: 8 },
  row: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  grow: { flexGrow: 1 },
  cancel: { minHeight: 58 },
});
