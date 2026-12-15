// Add or edit a medicine: photographing the box, copying the prescription or filling it in (RF-01, RF-12, RF-16, RF-17, RF-21)
import React, { useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import type { MedicationForm } from "../domain/form.ts";
import { EMPTY_FORM, formatTime, formOf, parseMedicationForm } from "../domain/form.ts";
import type { Medication } from "../domain/medication.ts";
import { COLORS, freeColor, LIMITS } from "../domain/medication.ts";
import { buildSchedule } from "../domain/scheduler.ts";
import { parseSig } from "../domain/sig.ts";
import type { Texts } from "../i18n/texts.ts";
import { localizeUnit } from "../i18n/texts.ts";
import { canScan, pickFile, readPhoto } from "../platform/device";
import { readLabel } from "../vision/label.ts";
import type { MedicineForm as Kind } from "./art/things.ts";
import { formOfUnit } from "./art/things.ts";
import { MedicineTile } from "./Art.tsx";
import { Body, Button, Card, Choice, Field, Notice, TitleHero } from "./components.tsx";
import type { IconName } from "./icons.tsx";
import { Icon } from "./icons.tsx";
import type { Scale } from "./settings.tsx";
import { useStyles, useUi } from "./settings.tsx";
import type { Palette } from "./theme.ts";
import { FONT, RADIUS, tintOf, TOUCH } from "./theme.ts";

type FieldKey = Exclude<keyof MedicationForm, "color">;
const FIELDS: Record<FieldKey, { numeric?: boolean; max: number }> = {
  name: { max: LIMITS.nameMax }, doseAmount: { numeric: true, max: 6 }, doseUnit: { max: LIMITS.unitMax }, firstDoseTime: { max: 5 },
  everyHours: { numeric: true, max: 2 }, durationDays: { numeric: true, max: 3 }, stock: { numeric: true, max: 5 },
};
const KEYS = Object.keys(FIELDS) as FieldKey[];
/** Field each error belongs to, to mark it. */
const ERROR_FIELD: Record<Exclude<keyof Texts["errors"], "color">, FieldKey> = {
  nameShort: "name", nameLong: "name", doseZero: "doseAmount", doseHigh: "doseAmount", unitLong: "doseUnit",
  time: "firstDoseTime", hours: "everyHours", days: "durationDays", stock: "stock",
};
/** Unit written for each drawing. */
const KIND_UNIT: Record<Exclude<Kind, "spoon">, string> = { tablet: "tablet", capsule: "capsule", syrup: "ml", drops: "drops", inhaler: "puff", sachet: "sachet" };
const KINDS = Object.keys(KIND_UNIT) as (keyof typeof KIND_UNIT)[];
const COMMON_HOURS = ["24", "12", "8", "6"];
const COMMON_TIMES = ["07:00", "08:00", "13:00", "20:00", "22:00"];
const COMMON_DAYS = ["7", "14", "30", "90"];

type Reading = { kind: "filled"; fields: FieldKey[] } | { kind: "nothing" } | { kind: "failed" } | { kind: "scanning"; percent: number };

export function MedicineForm({ editing, onClose }: { editing?: Medication; onClose: (saved: boolean) => void }) {
  const { session, state, medications, t } = useUi();
  const s = useStyles(makeStyles);
  const { lang } = state.preferences;
  const [form, setForm] = useState<MedicationForm>(() => editing ? formOf(editing)
    : { ...EMPTY_FORM, doseUnit: localizeUnit(EMPTY_FORM.doseUnit, lang), color: state.sample ? 0 : freeColor(medications) });
  /** The form as it was when saving failed; its messages are rebuilt so they follow the language. */
  const [rejected, setRejected] = useState<MedicationForm | null>(null);

  const check = rejected && parseMedicationForm(rejected, "", lang);
  const errors = check && !check.ok ? check.errors : [];
  const invalid = new Set((Object.keys(ERROR_FIELD) as (keyof typeof ERROR_FIELD)[]).filter((k) => errors.includes(t.errors[k])).map((k) => ERROR_FIELD[k]));
  const preview = useMemo(() => describePlan(form, state.now, t), [form, state.now, t]);

  const put = (part: Partial<MedicationForm>) => setForm((f) => ({ ...f, ...part }));
  const save = () => {
    const result = parseMedicationForm(form, editing?.id ?? `med-${Date.now()}`);
    if (!result.ok) { setRejected(form); return; }
    const saved = editing ? session.editMedication(result.medication) : session.addMedication(result.medication);
    if (saved) onClose(true);
  };
  const field = (key: FieldKey) => (
    <Field label={t.form.fields[key].label} hint={t.form.fields[key].hint} value={form[key]} onChangeText={(v) => put({ [key]: v })}
      inputMode={FIELDS[key].numeric ? "decimal" : "text"} maxLength={FIELDS[key].max} invalid={invalid.has(key)} testID={`field-${key}`} />
  );
  const kind = formOfUnit(form.doseUnit);

  return (
    <View testID="medicine-form">
      <TitleHero title={editing ? t.form.editTitle : t.form.addTitle} art={<MedicineTile med={form} size={92} />} />
      <View style={s.page}>
        {!editing && <Capture onRead={put} />}

        <Card title={t.form.what} icon="medicines">
          {field("name")}
          <Choice label={t.form.kind} value={kind === "spoon" ? null : kind} onChange={(k) => put({ doseUnit: localizeUnit(KIND_UNIT[k], lang) })}
            options={KINDS.map((k) => ({ value: k, label: t.form.kinds[k], testID: `kind-${k}`, art: <MedicineTile med={{ doseUnit: KIND_UNIT[k], color: form.color }} size={64} /> }))} />
          <View style={s.pair}><View style={s.half}>{field("doseAmount")}</View><View style={s.half}>{field("doseUnit")}</View></View>
          <ColorPicker value={form.color ?? 0} onChange={(color) => put({ color })} />
        </Card>

        <Card title={t.form.when} icon="clock">
          <Choice label={t.form.fields.everyHours.label} showLabel={false} value={form.everyHours} onChange={(v) => put({ everyHours: v })}
            options={COMMON_HOURS.map((h) => ({ value: h, label: t.form.daily(24 / Number(h)), testID: `every-${h}` }))} />
          <View style={s.pair}>
            <View style={s.half}>{field("firstDoseTime")}
              <Choice label={t.form.fields.firstDoseTime.label} showLabel={false} value={form.firstDoseTime} onChange={(v) => put({ firstDoseTime: v })} options={COMMON_TIMES.map((h) => ({ value: h, label: h, testID: `time-${h}` }))} />
            </View>
            <View style={s.half}>{field("durationDays")}
              <Choice label={t.form.fields.durationDays.label} showLabel={false} value={form.durationDays} onChange={(v) => put({ durationDays: v })} options={COMMON_DAYS.map((d) => ({ value: d, label: t.form.days(Number(d)), testID: `days-${d}` }))} />
            </View>
          </View>
          {field("everyHours")}
          {preview && <Notice tone="info" testID="plan-preview">{preview}</Notice>}
        </Card>

        <Card title={t.form.home}>{field("stock")}</Card>

        {errors.length > 0 && <Notice tone="error" testID="form-errors"><View>{errors.map((e) => <Body key={e}>{e}</Body>)}</View></Notice>}
        <Button title={editing ? t.form.saveEdit : t.form.save} kind="primary" icon="check" big onPress={save} testID="save" />
        <Button title={t.cancel} kind="quiet" onPress={() => onClose(false)} testID="cancel-form" />
      </View>
    </View>
  );
}

/** Adds a medicine from a photo of the box or from the text of the prescription, and says what it understood. */
function Capture({ onRead }: { onRead: (fields: Partial<MedicationForm>) => void }) {
  const { state: { preferences: { lang } }, t } = useUi();
  const s = useStyles(makeStyles);
  const [copying, setCopying] = useState(false);
  const [sig, setSig] = useState("");
  const [reading, setReading] = useState<Reading | null>(null);

  /** Fills only what was understood and says which fields, so the user knows what to check. */
  const fill = (fields: Partial<MedicationForm>) => {
    const keys = KEYS.filter((k) => fields[k] !== undefined);
    onRead({ ...fields, ...(fields.doseUnit ? { doseUnit: localizeUnit(fields.doseUnit, lang) } : {}) });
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

  return (
    <Card title={t.form.how}>
      <View style={s.ways}>
        {canScan && <Way icon="camera" title={t.form.scan} text={t.form.scanText} onPress={() => void scan()} disabled={reading?.kind === "scanning"} testID="scan" />}
        <Way icon="clipboard" title={t.form.copy} text={t.form.copyText} onPress={() => setCopying(!copying)} expanded={copying} testID="copy-sig" />
      </View>
      {copying && (
        <View style={s.copy}>
          <Field label={t.form.sig} hint={t.form.sigHint} value={sig} onChangeText={setSig} multiline maxLength={300} testID="field-sig" />
          <Button title={t.form.sigRead} kind="primary" onPress={() => fill(parseSig(sig))} disabled={sig.trim() === ""} testID="read-sig" />
        </View>
      )}
      {canScan && <Body muted small>{t.form.scanLocal}</Body>}
      {reading?.kind === "scanning" && (
        <Notice tone="info" testID="scanning">
          <Body>{t.form.scanning(reading.percent)}</Body>
          <View style={s.track} aria-hidden><View style={[s.fill, { width: `${Math.max(4, reading.percent)}%` }]} /></View>
        </Notice>
      )}
      {reading?.kind === "filled" && <Notice tone="success" testID="filled">{t.form.filled(reading.fields.map((k) => t.form.fields[k].label.toLowerCase()).join(", "))}</Notice>}
      {reading?.kind === "nothing" && <Notice tone="warning" testID="not-recognised">{t.form.nothing}</Notice>}
      {reading?.kind === "failed" && <Notice tone="error" testID="scan-failed">{t.form.scanFailed}</Notice>}
    </Card>
  );
}

/** Colour that tells this medicine from the others on every screen. */
function ColorPicker({ value, onChange }: { value: number; onChange: (color: number) => void }) {
  const { state: { preferences: { theme } }, t } = useUi();
  const s = useStyles(makeStyles);
  return (
    <View style={s.colors} role="radiogroup" aria-label={t.form.color}>
      <Text style={s.label} aria-hidden>{t.form.color}</Text>
      <View style={s.swatches}>
        {Array.from({ length: COLORS }, (_, i) => {
          const on = value === i;
          const tint = tintOf(i, theme);
          return (
            <Pressable key={i} role="radio" aria-checked={on} aria-label={t.form.colors[i]} testID={`color-${i}`} onPress={() => onChange(i)} style={[s.swatch, on && s.swatchOn]}>
              <View style={[s.dot, { backgroundColor: tint.main }]}>{on && <Icon name="check" size={22} color="#12304A" weight={3.4} />}</View>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

/** One way to add a medicine: a large card with its icon. */
function Way({ icon, title, text, onPress, testID, disabled = false, expanded }: { icon: IconName; title: string; text: string; onPress: () => void; testID: string; disabled?: boolean; expanded?: boolean }) {
  const s = useStyles(makeStyles);
  const { colors: c } = useUi();
  return (
    <Pressable onPress={onPress} disabled={disabled} role="button" aria-label={`${title}. ${text}`} aria-expanded={expanded} testID={testID} style={({ pressed }) => [s.way, expanded && s.wayOpen, pressed && s.pressed, disabled && s.disabled]}>
      <View style={s.wayIcon}><Icon name={icon} size={30} color={c.onPrimary} weight={2.2} /></View>
      <View style={s.wayText}><Text style={s.wayTitle}>{title}</Text><Body muted small>{text}</Body></View>
    </Pressable>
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

const makeStyles = (c: Palette, f: Scale) => StyleSheet.create({
  page: { padding: 16, gap: 16, width: "100%", maxWidth: 820, alignSelf: "center" },
  ways: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  way: { flexGrow: 1, flexBasis: 250, flexDirection: "row", alignItems: "center", gap: 14, padding: 14, borderRadius: RADIUS.card, backgroundColor: c.primarySoft, borderWidth: 2, borderColor: "transparent" },
  wayOpen: { borderColor: c.primary },
  wayIcon: { width: 58, height: 58, borderRadius: 18, backgroundColor: c.primary, alignItems: "center", justifyContent: "center" },
  wayText: { flex: 1 },
  wayTitle: { fontFamily: FONT.heavy, fontSize: f(18), lineHeight: f(24), color: c.ink },
  pressed: { opacity: 0.75 },
  disabled: { opacity: 0.5 },
  copy: { gap: 12 },
  track: { height: 10, borderRadius: 5, backgroundColor: c.surface, overflow: "hidden" },
  fill: { height: 10, borderRadius: 5, backgroundColor: c.primary },
  pair: { flexDirection: "row", flexWrap: "wrap", columnGap: 16, rowGap: 16 },
  half: { flexGrow: 1, flexBasis: 250, gap: 10 },
  colors: { gap: 8 },
  label: { fontFamily: FONT.semibold, fontSize: f(17), color: c.ink },
  swatches: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  swatch: { width: TOUCH + 4, height: TOUCH + 4, borderRadius: 26, alignItems: "center", justifyContent: "center", borderWidth: 3, borderColor: "transparent" },
  swatchOn: { borderColor: c.ink },
  dot: { width: 38, height: 38, borderRadius: 19, alignItems: "center", justifyContent: "center" },
});
