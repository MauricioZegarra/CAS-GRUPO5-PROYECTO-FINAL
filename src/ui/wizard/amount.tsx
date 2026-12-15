// How much each time, with food or not, for how long and how many there are at home.
import React from "react";
import { View } from "react-native";
import { toNumber } from "../../domain/form.ts";
import type { Meal } from "../../domain/medication.ts";
import { formatAmount } from "../../i18n/texts.ts";
import { formOfUnit } from "../art/things.ts";
import { Body, Card, Choice, Field, Heading } from "../components.tsx";
import { BigOption, Counter } from "../parts.tsx";
import { useUi } from "../settings.tsx";
import type { StepProps } from "./Wizard.tsx";

/** Tablets go in halves; a syrup, in steps of 2.5 ml. */
const STEP: Partial<Record<ReturnType<typeof formOfUnit>, number>> = { tablet: 0.5, syrup: 2.5 };
/** Half a tablet as people write it: ½, 1½. */
const pretty = (n: number, halves: boolean) => halves && n % 1 === 0.5 ? `${Math.floor(n) || ""}½` : String(n);

export function AmountStep({ form, put }: StepProps) {
  const { state: { preferences: { lang } }, t } = useUi();
  const kind = formOfUnit(form.doseUnit), amount = toNumber(form.doseAmount), step = STEP[kind] ?? 1, known = Number.isFinite(amount);
  const set = (value: number) => put({ doseAmount: String(value) });
  const unit = formatAmount(known ? amount : 1, form.doseUnit, lang).replace(/^[\d.,½]+ /, "");
  const { meal, meals, less, more } = t.wizard.amount;
  return (
    <>
      <Card>
        <Counter value={known ? pretty(amount, kind === "tablet") : "–"} unit={unit} label={t.form.fields.doseAmount.label} less={less} more={more} canLess={amount > step} canMore={!known || amount < 1000}
          onLess={() => set(Math.max(step, amount - step))} onMore={() => set(amount >= step ? amount + step : step)} testID="amount" />
      </Card>
      <Card title={meal}>
        <Choice<Meal | "none"> label={meal} showLabel={false} value={form.meal ?? "none"} onChange={(m) => put({ meal: m === "none" ? undefined : m })}
          options={(["none", "before", "with", "after"] as const).map((m) => ({ value: m, label: meals[m], testID: `meal-${m}` }))} />
      </Card>
    </>
  );
}

const COMMON_DAYS = [5, 7, 10, 14, 30];

export function UntilStep({ form, put }: StepProps) {
  const { t } = useUi();
  const days = toNumber(form.durationDays), stock = toNumber(form.stock), { until, amount: { less, more } } = t.wizard;
  const needed = form.mode === "needed";
  return (
    <>
      {!needed && (
        <View role="radiogroup" aria-label={until.title} style={{ gap: 12 }}>
          <BigOption icon="calendar" title={until.always} on={form.ongoing === true} onPress={() => put({ ongoing: true })} testID="until-always" />
          <BigOption icon="clock" title={until.some} on={form.ongoing !== true} onPress={() => put({ ongoing: false })} testID="until-days" />
        </View>
      )}
      {!needed && form.ongoing !== true && (
        <Card title={until.how}>
          <Counter value={Number.isFinite(days) ? String(days) : "–"} label={until.how} less={less} more={more} canLess={days > 1} canMore={!(days >= 365)}
            onLess={() => put({ durationDays: String(days - 1) })} onMore={() => put({ durationDays: String((days || 0) + 1) })} testID="days" />
          <Choice label={until.how} showLabel={false} value={form.durationDays} onChange={(durationDays) => put({ durationDays })} options={COMMON_DAYS.map((d) => ({ value: String(d), label: t.form.days(d), testID: `days-${d}` }))} />
        </Card>
      )}
      <Card>
        <Heading>{until.stock}</Heading>
        <Body muted small>{until.stockText}</Body>
        <Field label={until.stock} showLabel={false} hint={t.form.fields.stock.hint} value={form.stock} onChangeText={(v) => put({ stock: v })} inputMode="decimal" maxLength={5} invalid={form.stock.trim() !== "" && !(stock >= 0)} testID="field-stock" />
      </Card>
    </>
  );
}
