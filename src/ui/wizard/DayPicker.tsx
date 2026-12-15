// A day chosen on a calendar of one month. Past days cannot be chosen.
import React, { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Heading } from "../components.tsx";
import { Icon } from "../icons.tsx";
import type { Scale } from "../settings.tsx";
import { useStyles, useUi } from "../settings.tsx";
import type { Palette } from "../theme.ts";
import { FONT, TOUCH } from "../theme.ts";

/** Midnight of a day plus an hour "HH:mm". */
export function joinDay(day: number, time: string): Date {
  const [h, m] = time.split(":").map(Number), date = new Date(day);
  date.setHours(h, m, 0, 0);
  return date;
}

export function DayPicker({ value, onChange }: { value: number | null; onChange: (day: number) => void }) {
  const { state: { now }, colors: c, t } = useUi();
  const s = useStyles(makeStyles);
  const [month, setMonth] = useState(() => { const d = new Date(value ?? now); return new Date(d.getFullYear(), d.getMonth(), 1); });
  const today = new Date(now).setHours(0, 0, 0, 0), thisMonth = month.getFullYear() === now.getFullYear() && month.getMonth() === now.getMonth();
  const move = (by: number) => setMonth(new Date(month.getFullYear(), month.getMonth() + by, 1));
  const name = month.toLocaleDateString(t.locale, { month: "long", year: "numeric" });
  // Monday first. Empty cells complete the weeks.
  const before = (month.getDay() + 6) % 7, days = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const cells = [...Array.from({ length: before }, () => null), ...Array.from({ length: days }, (_, i) => new Date(month.getFullYear(), month.getMonth(), i + 1))];
  while (cells.length % 7 !== 0) cells.push(null);
  const arrow = (by: number, label: string, off: boolean) => (
    <Pressable onPress={() => move(by)} disabled={off} role="button" aria-label={label} aria-disabled={off} testID={by > 0 ? "month-next" : "month-back"} style={({ pressed }) => [s.arrow, off && s.off, pressed && s.pressed]}>
      <View style={by < 0 && s.flip}><Icon name="next" size={24} color={c.primary} weight={2.6} /></View>
    </Pressable>
  );
  return (
    <View style={s.box} testID="day-picker">
      <View style={s.head}>
        {arrow(-1, t.back, thisMonth)}
        <Heading level={3}>{name.charAt(0).toUpperCase() + name.slice(1)}</Heading>
        {arrow(1, t.next, false)}
      </View>
      <View style={s.week} aria-hidden>{[1, 2, 3, 4, 5, 6, 0].map((d) => <Text key={d} style={s.weekday}>{t.days.short[d]}</Text>)}</View>
      {Array.from({ length: cells.length / 7 }, (_, w) => (
        <View key={w} style={s.week}>
          {cells.slice(w * 7, w * 7 + 7).map((d, i) => {
            if (!d) return <View key={i} style={s.cell} />;
            const on = value === d.getTime(), past = d.getTime() < today;
            return (
              <Pressable key={i} onPress={() => onChange(d.getTime())} disabled={past} role="button" aria-pressed={on} aria-disabled={past} aria-label={d.toLocaleDateString(t.locale, { weekday: "long", day: "numeric", month: "long" })}
                testID={`pick-day-${d.getMonth() + 1}-${d.getDate()}`} style={({ pressed }) => [s.cell, d.getTime() === today && s.today, on && s.on, pressed && s.pressed]}>
                <Text style={[s.number, past && s.past, on && s.numberOn]}>{d.getDate()}</Text>
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}

const makeStyles = (c: Palette, f: Scale) => StyleSheet.create({
  box: { gap: 4, maxWidth: 460, width: "100%", alignSelf: "center" },
  head: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  arrow: { width: TOUCH, height: TOUCH, alignItems: "center", justifyContent: "center" },
  flip: { transform: [{ rotate: "180deg" }] },
  off: { opacity: 0.25 },
  pressed: { opacity: 0.6 },
  week: { flexDirection: "row", gap: 2 },
  weekday: { flex: 1, textAlign: "center", fontFamily: FONT.semibold, fontSize: Math.min(15, f(14)), color: c.muted },
  cell: { flex: 1, minHeight: TOUCH, alignItems: "center", justifyContent: "center", borderRadius: 14, borderWidth: 2, borderColor: "transparent" },
  today: { borderColor: c.coral },
  on: { backgroundColor: c.primary, borderColor: c.primary },
  number: { fontFamily: FONT.bold, fontSize: Math.min(20, f(17)), color: c.ink },
  numberOn: { color: c.onPrimary },
  past: { color: c.edge },
});
