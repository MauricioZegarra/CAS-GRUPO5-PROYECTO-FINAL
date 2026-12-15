// When it is taken: fixed hours with the moments of the day, every so many hours, or only when needed.
import React, { useState } from "react";
import { StyleSheet, View } from "react-native";
import { clockOf } from "../../domain/describe.ts";
import type { PlanMode } from "../../domain/form.ts";
import { normalizeTime, toNumber } from "../../domain/form.ts";
import { TIME_PATTERN } from "../../domain/medication.ts";
import { Button, Card, Choice } from "../components.tsx";
import type { IconName } from "../icons.tsx";
import { BigOption, Counter } from "../parts.tsx";
import { useUi } from "../settings.tsx";
import { HourPicker } from "./HourPicker.tsx";
import type { StepProps } from "./Wizard.tsx";

const MOMENTS: [time: string, icon: IconName][] = [["07:00", "sun"], ["08:00", "sun"], ["13:00", "cloud"], ["19:00", "moon"], ["22:00", "moon"]];
const MODES: PlanMode[] = ["times", "hours", "needed"];
/** Monday first. */
const WEEK = [1, 2, 3, 4, 5, 6, 0];
type Part = Pick<StepProps, "form" | "put">;

export function WhenStep({ form, put }: StepProps) {
  const { t } = useUi();
  const { when } = t.wizard, mode = form.mode ?? "hours";
  const START: Record<PlanMode, Parameters<typeof put>[0]> = {
    times: { times: form.times?.length ? form.times : ["08:00"] }, hours: { everyHours: "8" }, needed: { everyHours: "8", perDay: form.perDay ?? "3" },
  };
  return (
    <>
      <Choice<PlanMode> label={when.title} showLabel={false} value={mode} onChange={(m) => put({ mode: m, ...START[m] })} options={MODES.map((m) => ({ value: m, label: when.modes[m], testID: `mode-${m}` }))} />
      {mode === "times" && <FixedTimes form={form} put={put} />}
      {mode === "hours" && <EveryHours form={form} put={put} />}
      {mode === "needed" && <Needed form={form} put={put} />}
    </>
  );
}

function FixedTimes({ form, put }: Part) {
  const { t } = useUi();
  const { when } = t.wizard;
  const times = form.times ?? [];
  const [adding, setAdding] = useState(false);
  const toggle = (time: string) => put({ times: times.includes(time) ? times.filter((x) => x !== time) : [...times, time].sort() });
  const extra = times.filter((x) => !MOMENTS.some(([m]) => m === x));
  return (
    <>
      <View style={styles.list}>
        {MOMENTS.map(([time, icon]) => <BigOption key={time} multi icon={icon} title={clockOf(time, t)} text={when.moments[time]} on={times.includes(time)} onPress={() => toggle(time)} testID={`time-${time}`} style={styles.item} />)}
        {extra.map((time) => <BigOption key={time} multi icon="clock" title={clockOf(time, t)} on onPress={() => toggle(time)} testID={`time-${time}`} style={styles.item} />)}
      </View>
      {adding ? <Card title={when.other}><HourPicker start="10:00" onPick={(time) => { if (!times.includes(time)) toggle(time); setAdding(false); }} /></Card>
        : <Button title={when.other} icon="plus" onPress={() => setAdding(true)} testID="other-time" />}
      <Weekdays form={form} put={put} />
    </>
  );
}

function Weekdays({ form, put }: Part) {
  const { t } = useUi();
  const { when } = t.wizard, weekdays = form.weekdays ?? [];
  const [some, setSome] = useState(weekdays.length > 0);
  return (
    <Card title={when.day}>
      <Choice label={when.day} showLabel={false} value={some ? "some" : "every"} onChange={(v) => { setSome(v === "some"); put({ weekdays: v === "some" ? [1, 3, 5] : [] }); }}
        options={[{ value: "every", label: when.every, testID: "every-day" }, { value: "some", label: when.some, testID: "some-days" }]} />
      {some && (
        <View style={styles.week}>
          {WEEK.map((d) => {
            const on = weekdays.includes(d);
            return <BigOption key={d} multi title={t.days.short[d]} on={on} onPress={() => put({ weekdays: on ? weekdays.filter((x) => x !== d) : [...weekdays, d] })} testID={`day-${d}`} style={styles.day} />;
          })}
        </View>
      )}
    </Card>
  );
}

const GAPS = [4, 6, 8, 12, 24];

/** Hours between two doses; used by both "every few hours" and "only when needed". */
function Gap({ form, put }: Part) {
  const { t } = useUi();
  const { when, amount } = t.wizard, hours = toNumber(form.everyHours), known = Number.isFinite(hours);
  return <Counter value={known ? String(hours) : "–"} label={when.gap} less={amount.less} more={amount.more} canLess={hours > 1} canMore={!(hours >= 24)} onLess={() => put({ everyHours: String(hours - 1) })} onMore={() => put({ everyHours: String((hours || 0) + 1) })} testID="gap" />;
}

function EveryHours({ form, put }: Part) {
  const { t } = useUi();
  const { when } = t.wizard, first = normalizeTime(form.firstDoseTime), valid = TIME_PATTERN.test(first);
  const [choosing, setChoosing] = useState(false);
  return (
    <>
      <Card title={when.gap}>
        <Gap form={form} put={put} />
        <Choice label={when.gap} showLabel={false} value={form.everyHours} onChange={(everyHours) => put({ everyHours })} options={GAPS.map((h) => ({ value: String(h), label: t.plan.hours(h), testID: `every-${h}` }))} />
      </Card>
      <Card title={when.start}>
        {choosing ? <HourPicker start={valid ? first : "08:00"} onPick={(firstDoseTime) => { put({ firstDoseTime }); setChoosing(false); }} action={t.save} />
          : <Button title={valid ? clockOf(first, t) : when.other} icon="clock" onPress={() => setChoosing(true)} testID="first-time" />}
      </Card>
    </>
  );
}

function Needed({ form, put }: Part) {
  const { t } = useUi();
  const { when, amount } = t.wizard, most = toNumber(form.perDay ?? "3");
  return (
    <>
      <Card title={when.gap}><Gap form={form} put={put} /></Card>
      <Card title={when.max}>
        <Counter value={String(most)} label={when.max} less={amount.less} more={amount.more} canLess={most > 1} canMore={most < 12} onLess={() => put({ perDay: String(most - 1) })} onMore={() => put({ perDay: String(most + 1) })} testID="max" />
      </Card>
    </>
  );
}

const styles = StyleSheet.create({
  list: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  item: { flexGrow: 1, flexBasis: 270 },
  week: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  day: { flexGrow: 1, flexBasis: 130, minHeight: 56, paddingVertical: 6 },
});
