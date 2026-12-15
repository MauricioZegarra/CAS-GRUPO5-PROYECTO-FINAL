import React, { useEffect, useState } from "react";
import { StyleSheet, Text, TextInput, View } from "react-native";
import type { Medication } from "../domain/medication.ts";
import { LIMITS } from "../domain/medication.ts";
import { localizeUnit } from "../i18n/texts.ts";
import { EMPTY_FORM, parseMedicationForm } from "../domain/form.ts";
import type { MedicationForm } from "../domain/form.ts";
import { Button, Card } from "./components.tsx";
import { useSettings, useStyles } from "./settings.tsx";
import type { Palette } from "./theme.ts";

const FIELDS: { key: keyof MedicationForm; numeric?: boolean; max: number }[] = [
  { key: "name", max: LIMITS.nameMax },
  { key: "doseAmount", numeric: true, max: 6 },
  { key: "doseUnit", max: LIMITS.unitMax },
  { key: "firstDoseTime", max: 5 },
  { key: "everyHours", numeric: true, max: 2 },
  { key: "durationDays", numeric: true, max: 3 },
];

export function AddScreen({ onSave }: { onSave: (med: Medication) => void }) {
  const [form, setForm] = useState<MedicationForm>(EMPTY_FORM);
  /** The form as it was when SAVE failed; its messages are rebuilt so they follow the language. */
  const [rejected, setRejected] = useState<MedicationForm | null>(null);
  const { t, lang, colors } = useSettings();
  const styles = useStyles(makeStyles);
  const check = rejected && parseMedicationForm(rejected, "", lang);
  const errors = check && !check.ok ? check.errors : [];

  useEffect(() => setForm((f) => ({ ...f, doseUnit: localizeUnit(f.doseUnit, lang) })), [lang]);

  const save = () => {
    const result = parseMedicationForm(form, `med-${Date.now()}`);
    if (!result.ok) { setRejected(form); return; }
    setRejected(null);
    setForm(EMPTY_FORM);
    onSave(result.medication);
  };

  return (
    <Card style={{ gap: 14 }} testID="add-form">
      <Text style={styles.title}>{t.add.title}</Text>
      {FIELDS.map((f) => (
        <View key={f.key}>
          <Text style={styles.label}>{t.add.fields[f.key].label}</Text>
          <TextInput
            accessibilityLabel={t.add.fields[f.key].label}
            testID={`field-${f.key}`}
            maxLength={f.max}
            style={styles.input}
            value={form[f.key]}
            placeholder={t.add.fields[f.key].hint}
            placeholderTextColor={colors.muted}
            keyboardType={f.numeric ? "decimal-pad" : "default"}
            onChangeText={(text) => setForm({ ...form, [f.key]: text })}
          />
        </View>
      ))}
      {errors.length > 0 && (
        <View style={styles.errors} accessibilityLiveRegion="polite" testID="form-errors">
          {errors.map((e) => <Text key={e} style={styles.errorText}>• {e}</Text>)}
        </View>
      )}
      <Button label={t.add.save} testID="save" onPress={save} />
      <Text style={styles.note}>{t.disclaimer}</Text>
    </Card>
  );
}

const makeStyles = (c: Palette) => StyleSheet.create({
  title: { fontSize: 22, fontWeight: "800", color: c.title },
  label: { fontSize: 15, fontWeight: "700", color: c.ink, marginBottom: 6 },
  input: {
    borderWidth: 1, borderColor: c.line, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12,
    fontSize: 17, color: c.ink, backgroundColor: c.bg,
  },
  errors: { backgroundColor: c.redSoft, borderRadius: 12, padding: 12, gap: 4 },
  errorText: { color: c.red, fontSize: 14, fontWeight: "600" },
  note: { fontSize: 13, color: c.muted, textAlign: "center" },
});
