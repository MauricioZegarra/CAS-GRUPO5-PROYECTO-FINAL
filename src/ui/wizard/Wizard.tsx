// Add or edit a medicine, one question at a time (RF-01, RF-12, RF-16, RF-17, RF-21, RF-24, RF-26, RF-27).
// The last step shows everything together, and editing starts there: each row changes only its answer.
import React, { useState } from "react";
import { StyleSheet, View } from "react-native";
import type { MedicineDraft } from "../../assistant/commands.ts";
import type { MedicationForm, PlanMode } from "../../domain/form.ts";
import { EMPTY_FORM, formOf, parseMedicationForm } from "../../domain/form.ts";
import type { Medication } from "../../domain/medication.ts";
import { freeColor } from "../../domain/medication.ts";
import type { Texts } from "../../i18n/texts.ts";
import { localizeUnit } from "../../i18n/texts.ts";
import { Body, Button, Notice } from "../components.tsx";
import { Page } from "../parts.tsx";
import { useUi } from "../settings.tsx";
import { AmountStep, UntilStep } from "./amount.tsx";
import { LookStep } from "./look.tsx";
import { Summary } from "./summary.tsx";
import { WhatStep } from "./what.tsx";
import { WhenStep } from "./when.tsx";

export const STEPS = ["what", "look", "amount", "when", "until"] as const;
export type Step = (typeof STEPS)[number] | "summary";
export interface StepProps { form: MedicationForm; put: (part: Partial<MedicationForm>) => void; next: () => void }

type ErrorKey = keyof Texts["errors"];
/** Messages that belong to each question. The step does not let go on while one of them is true. */
const ERRORS: Record<Step, ErrorKey[]> = {
  what: ["nameShort", "nameLong"], look: ["photo", "color"], amount: ["doseZero", "doseHigh", "unitLong"], when: ["time", "hours", "times", "weekdays", "asNeeded"], until: ["days", "stock"], summary: [],
};

/** Schedule that a sentence or a prescription described. */
function formFromDraft({ times, weekdays, ongoing, ...fields }: MedicineDraft, lang: "es" | "en"): Partial<MedicationForm> {
  const mode: PlanMode = !times && fields.everyHours && fields.everyHours !== "24" ? "hours" : "times";
  return {
    ...fields, ...(fields.doseUnit ? { doseUnit: localizeUnit(fields.doseUnit, lang) } : {}), mode,
    ...(mode === "times" ? { times: times ?? [fields.firstDoseTime ?? "08:00"], weekdays: weekdays ?? [] } : {}), ...(ongoing ? { ongoing } : fields.durationDays ? { ongoing: false } : {}),
  };
}

interface Start { editing?: Medication; draft?: MedicineDraft; onClose: (saved: boolean) => void }

/** Answers of the first moment: the saved medicine, what was said or photographed, or the most common plan. */
function useForm({ editing, draft }: Start) {
  const { state, medications } = useUi();
  const { lang } = state.preferences;
  const [form, setForm] = useState<MedicationForm>(() => editing ? formOf(editing) : {
    ...EMPTY_FORM, doseUnit: localizeUnit(EMPTY_FORM.doseUnit, lang), mode: "times", times: ["08:00"], weekdays: [], ongoing: true, color: state.sample ? 0 : freeColor(medications),
    ...(draft ? formFromDraft(draft, lang) : {}),
  });
  return { form, put: (part: Partial<MedicationForm>) => setForm((f) => ({ ...f, ...part })), result: parseMedicationForm(form, editing?.id ?? `med-${state.now.getTime()}`, lang) };
}

/** Which question is open, and what stops going on. */
function useSteps(start: Start) {
  const { session, state: { preferences: { lang } }, t } = useUi();
  const { editing, draft, onClose } = start;
  const { form, put, result } = useForm(start);
  const [step, setStep] = useState<Step>(editing || draft ? "summary" : "what");
  /** A row of the summary opened a question: "next" returns to the summary. */
  const [fixing, setFixing] = useState(false);
  const [tried, setTried] = useState(false);
  const at = step === "summary" ? STEPS.length : STEPS.indexOf(step);
  const errors = result.ok ? [] : step === "summary" ? result.errors : ERRORS[step].map((k) => t.errors[k]).filter((m) => result.errors.includes(m));

  const show = (to: Step, fix = false) => { setStep(to); setFixing(fix); setTried(false); };
  const next = () => {
    if (errors.length > 0) setTried(true); else show(fixing ? "summary" : STEPS[at + 1] ?? "summary");
  };
  const back = () => {
    const first = at === 0 || (step === "summary" && (editing ?? draft) !== undefined);
    if (fixing) show("summary"); else if (first) onClose(false); else show(STEPS[at - 1]);
  };
  const save = () => {
    if (!result.ok) { setTried(true); return; }
    if (editing ? session.editMedication(result.medication) : session.addMedication(result.medication)) onClose(true);
  };
  /** A photo of the box or a copied prescription fills several answers at once and goes to the summary. */
  const fill = (fields: MedicineDraft) => {
    put(formFromDraft(fields, lang));
    if (fields.name && (fields.everyHours ?? fields.times)) show("summary");
  };
  return { form, put, medication: result.ok ? result.medication : null, step, at, fixing, errors: tried ? errors : [], show, next, back, save, fill };
}

export function Wizard(start: Start) {
  const { t } = useUi();
  const { editing } = start;
  const { form, put, medication, step, at, fixing, errors, show, next, back, save, fill } = useSteps(start);
  const props = { form, put, next };
  const summary = step === "summary";
  return (
    <View testID="medicine-form">
      <Page title={summary ? editing ? t.form.editTitle : t.wizard.summary.title : t.wizard[step].title} text={step === "look" ? t.wizard.look.text : undefined}
        onBack={back} above={editing || fixing ? undefined : <Progress at={at} of={STEPS.length} />}>
        {step === "what" && <WhatStep {...props} onFill={fill} />}
        {step === "look" && <LookStep {...props} />}
        {step === "amount" && <AmountStep {...props} />}
        {step === "when" && <WhenStep {...props} />}
        {step === "until" && <UntilStep {...props} />}
        {summary && <Summary form={form} med={medication} onChange={(to) => show(to, true)} />}
        {errors.length > 0 && <Notice tone="error" testID="form-errors"><View>{errors.map((e) => <Body key={e}>{e}</Body>)}</View></Notice>}
        {summary
          ? <Button title={editing ? t.form.saveEdit : t.form.save} kind="primary" icon="check" big onPress={save} testID="save" />
          : <Button title={t.next} kind="primary" big onPress={next} testID="next" />}
      </Page>
    </View>
  );
}

/** Small bars, one per question, with the same thing in words for screen readers. */
function Progress({ at, of }: { at: number; of: number }) {
  const { t, colors: c } = useUi();
  return (
    <View role="progressbar" aria-label={at < of ? t.wizard.step(at + 1, of) : t.wizard.summary.title} aria-valuemin={0} aria-valuemax={of} aria-valuenow={at} style={styles.bars} testID="steps">
      {Array.from({ length: of }, (_, i) => <View key={i} style={[styles.bar, { backgroundColor: i <= at ? c.primary : c.line }]} />)}
    </View>
  );
}

const styles = StyleSheet.create({
  bars: { flexDirection: "row", gap: 6 },
  bar: { flex: 1, height: 8, borderRadius: 4 },
});
