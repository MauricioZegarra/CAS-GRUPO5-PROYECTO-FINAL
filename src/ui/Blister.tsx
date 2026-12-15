// The blister pack: each dose is a cavity, and taking it empties the cavity. The state is always written under it too.
import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Svg, { Circle, ClipPath, Defs, G, Path, Rect } from "react-native-svg";
import type { ViewStatus } from "../domain/tracking.ts";
import type { Palette } from "./theme.ts";
import { FONT } from "./theme.ts";
import type { Scale } from "./settings.tsx";
import { useStyles, useUi } from "./settings.tsx";

/** Torn foil around an empty cavity. */
const TORN = "M33 12l9-7 3 12 13-3-3 12 11 8-13 6 5 12-14-2-5 13-9-11-14 5 2-14-13-6 11-9-4-13 14 3Z";

/** One cavity, 72 x 72 units. `turned` gives neighbours a different angle, as in a real pack. */
export function Cavity({ status, size, turned = false }: { status: ViewStatus; size: number; turned?: boolean }) {
  const { colors: c } = useUi();
  const faded = status === "skipped" ? 0.45 : 1;
  return (
    <Svg width={size} height={size} viewBox="0 0 72 72" aria-hidden accessibilityElementsHidden importantForAccessibility="no">
      {status === "taken" ? (
        <G>
          <Path d={TORN} fill={c.foilLight} stroke={c.foilEdge} strokeWidth={1.5} strokeLinejoin="round" />
          <Circle cx={36} cy={36} r={18} fill={c.hole} />
          <Path d="M28 36.500l5.500 5.500L44.500 31" stroke="#FFFFFF" strokeWidth={4} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </G>
      ) : (
        <G>
          <Circle cx={36} cy={36} r={29} fill={c.foilLight} stroke={status === "missed" ? c.missed : c.foilEdge} strokeWidth={status === "missed" ? 3 : 1.5} />
          <G transform={`rotate(${turned ? 40 : -40} 36 36)`} opacity={faded}>
            <Path d="M36 25H25a11 11 0 0 0 0 22h11Z" fill={c.capsule} />
            <Path d="M36 25h11a11 11 0 0 1 0 22H36Z" fill={c.capsuleEnd} />
            <Rect x={14} y={25} width={44} height={22} rx={11} fill="none" stroke={c.hole} strokeWidth={1.5} />
            <Path d="M22 30.500h10" stroke="#FFFFFF" strokeWidth={3} strokeLinecap="round" opacity={0.8} />
          </G>
          <Path d="M17 25a22 22 0 0 1 13-11" stroke="#FFFFFF" strokeWidth={3} strokeLinecap="round" fill="none" opacity={0.7} />
          {status === "skipped" && <Path d="M18 54L54 18" stroke={c.skipped} strokeWidth={4} strokeLinecap="round" />}
        </G>
      )}
    </Svg>
  );
}

export interface StripDose { id: string; time: string; name: string; status: ViewStatus; statusText: string; current: boolean }

/** The doses of today in one strip of foil, in time order. Pressing a cavity goes to its dose. */
export function DayStrip({ doses, label, onPress }: { doses: StripDose[]; label: string; onPress: (id: string) => void }) {
  const s = useStyles(makeStyles);
  return (
    <View style={s.foil} role="group" aria-label={label} testID="day-strip">
      {doses.map((d, i) => (
        <Pressable key={d.id} style={({ pressed }) => [s.dose, d.current && s.current, pressed && s.pressed]} onPress={() => onPress(d.id)}
          role="button" aria-label={`${d.time}, ${d.name}, ${d.statusText}`} testID={`cavity-${d.id}`}>
          <Cavity status={d.status} size={60} turned={i % 2 === 1} />
          <Text style={s.time}>{d.time}</Text>
        </Pressable>
      ))}
    </View>
  );
}

export interface SheetDay { key: string; number: number; rate: number | null; label: string; today: boolean }

/** Share of the doses taken that day, drawn as the part of the pill that is gone. */
function DayCavity({ day, size }: { day: SheetDay; size: number }) {
  const { colors: c } = useUi();
  const id = `fill-${day.key}`;
  if (day.rate === null) {
    return <Svg width={size} height={size} viewBox="0 0 40 40" aria-hidden><Circle cx={20} cy={20} r={5} fill={c.line} /></Svg>;
  }
  const height = (day.rate / 100) * 32;
  return (
    <Svg width={size} height={size} viewBox="0 0 40 40" aria-hidden>
      <Defs><ClipPath id={id}><Circle cx={20} cy={20} r={16} /></ClipPath></Defs>
      <Circle cx={20} cy={20} r={16} fill={c.surface} />
      <Rect x={4} y={36 - height} width={32} height={height} fill={c.taken} clipPath={`url(#${id})`} />
      <Circle cx={20} cy={20} r={16} fill="none" stroke={day.rate === 0 ? c.missed : c.taken} strokeWidth={2.5} strokeDasharray={day.rate === 0 ? "4 3" : undefined} />
      {day.rate === 100 && <Path d="M13 20.500l5 5 9-10" stroke={c.surface} strokeWidth={3.500} fill="none" strokeLinecap="round" strokeLinejoin="round" />}
    </Svg>
  );
}

/** Four weeks as a sheet of seven columns. */
export function MonthSheet({ days, weekdays, selected, onSelect }: {
  days: SheetDay[]; weekdays: string[]; selected: string | null; onSelect: (key: string) => void;
}) {
  const s = useStyles(makeStyles);
  return (
    <View style={s.sheet} testID="month-sheet">
      {weekdays.map((w, i) => <Text key={i} style={s.weekday} aria-hidden>{w}</Text>)}
      {days.map((d) => (
        <Pressable key={d.key} style={({ pressed }) => [s.day, (selected === d.key || d.today) && s.current, pressed && s.pressed]} onPress={() => onSelect(d.key)}
          role="button" aria-label={d.label} aria-pressed={selected === d.key} testID={`day-${d.key}`}>
          <DayCavity day={d} size={34} />
          <Text style={s.dayNumber}>{d.number}</Text>
        </Pressable>
      ))}
    </View>
  );
}

const makeStyles = (c: Palette, f: Scale) => StyleSheet.create({
  foil: { backgroundColor: c.foil, borderRadius: 18, padding: 10, flexDirection: "row", flexWrap: "wrap", gap: 4 },
  dose: { alignItems: "center", paddingHorizontal: 8, paddingVertical: 8, borderRadius: 12, borderWidth: 2, borderColor: "transparent", minWidth: 80 },
  current: { borderColor: c.primary },
  pressed: { transform: [{ scale: 0.95 }] },
  time: { fontFamily: FONT.semibold, fontSize: f(16), color: c.ink, marginTop: 2, fontVariant: ["tabular-nums"] },
  sheet: { backgroundColor: c.foil, borderRadius: 18, padding: 8, flexDirection: "row", flexWrap: "wrap", maxWidth: 460, width: "100%" },
  weekday: { width: "14.28%", textAlign: "center", fontFamily: FONT.semibold, fontSize: f(14), color: c.ink, paddingVertical: 4 },
  day: { width: "14.28%", alignItems: "center", paddingVertical: 5, borderRadius: 10, borderWidth: 2, borderColor: "transparent", minHeight: 58 },
  dayNumber: { fontFamily: FONT.regular, fontSize: f(14), color: c.ink, fontVariant: ["tabular-nums"] },
});
