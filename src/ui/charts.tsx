// Charts of the progress screen. One series each, in the teal of the app; the calendar below gives the same values as text.
import React, { useState } from "react";
import { Animated, Pressable, StyleSheet, Text, View } from "react-native";
import Svg, { Circle, Defs, Line, LinearGradient, Path, Stop } from "react-native-svg";
import type { DayAdherence } from "../domain/tracking.ts";
import type { IconName } from "./icons.tsx";
import { Icon } from "./icons.tsx";
import { useEntrance } from "./motion.tsx";
import type { Scale } from "./settings.tsx";
import { useStyles, useUi } from "./settings.tsx";
import type { Palette } from "./theme.ts";
import { FONT, TOUCH } from "./theme.ts";

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

/** Share of taken doses as a ring with the number inside. */
export function Ring({ rate, label, size = 190 }: { rate: number; label: string; size?: number }) {
  const { colors: c } = useUi();
  const s = useStyles(makeStyles);
  const value = useEntrance(rate, 1100);
  const r = size / 2 - 13, length = 2 * Math.PI * r;
  return (
    <View role="img" aria-label={label} style={[s.ring, { width: size, height: size }]}>
      <Svg width={size} height={size} aria-hidden style={s.ringArt}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={c.sunken} strokeWidth={20} fill="none" />
        <AnimatedCircle cx={size / 2} cy={size / 2} r={r} stroke={c.primary} strokeWidth={20} strokeLinecap="round" fill="none" strokeDasharray={`${length}`} opacity={rate === 0 ? 0 : 1}
          strokeDashoffset={value.interpolate({ inputRange: [0, 1], outputRange: [length, length * (1 - rate / 100)] })} />
      </Svg>
      <Text style={s.rate} testID="adherence-rate">{rate} %</Text>
    </View>
  );
}

const HEIGHT = 190, TOP = 14, BOTTOM = 30, LEFT = 46, RIGHT = 14;

/** Daily adherence. Straight segments: a smooth line would show values that never happened. Touch or hover to read one day. */
export function Curve({ days, label }: { days: DayAdherence[]; label: string }) {
  const { colors: c, t } = useUi();
  const s = useStyles(makeStyles);
  const [width, setWidth] = useState(0);
  const [chosen, setChosen] = useState<number | null>(null);
  const x = (i: number) => LEFT + ((width - LEFT - RIGHT) * i) / Math.max(1, days.length - 1);
  const y = (rate: number) => TOP + (HEIGHT - TOP - BOTTOM) * (1 - rate / 100);
  const points = days.map((d, i) => ({ ...d, i })).filter((d) => d.rate !== null);
  if (points.length < 2) return null;
  const line = points.map((p, n) => `${n ? "L" : "M"}${x(p.i).toFixed(1)} ${y(p.rate!).toFixed(1)}`).join("");
  const area = `${line}L${x(points.at(-1)!.i).toFixed(1)} ${y(0)}L${x(points[0].i).toFixed(1)} ${y(0)}Z`;
  const pick = (px: number) => setChosen(points.reduce((best, p) => (Math.abs(x(p.i) - px) < Math.abs(x(best.i) - px) ? p : best)).i);
  const shown = points.find((p) => p.i === chosen) ?? points.at(-1)!;
  const short = (d: Date) => d.toLocaleDateString(t.locale, { day: "numeric", month: "short" });
  const tip = Math.min(Math.max(x(shown.i) - 62, 0), Math.max(0, width - 124));
  return (
    <View role="img" aria-label={label} testID="curve" style={s.curve} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      onPointerMove={(e) => pick(e.nativeEvent.offsetX)} onPointerLeave={() => setChosen(null)}
      onStartShouldSetResponder={() => true} onResponderGrant={(e) => pick(e.nativeEvent.locationX)} onResponderMove={(e) => pick(e.nativeEvent.locationX)}>
      {width > 0 && (
        <View style={s.still}>
          <Svg width={width} height={HEIGHT} aria-hidden>
            <Defs><LinearGradient id="area" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor={c.primary} stopOpacity={0.28} /><Stop offset="1" stopColor={c.primary} stopOpacity={0.02} /></LinearGradient></Defs>
            {[0, 50, 100].map((v) => <Line key={v} x1={LEFT} x2={width - RIGHT} y1={y(v)} y2={y(v)} stroke={c.line} strokeWidth={1} />)}
            <Path d={area} fill="url(#area)" />
            <Path d={line} stroke={c.primary} strokeWidth={3} strokeLinejoin="round" strokeLinecap="round" fill="none" />
            <Line x1={x(shown.i)} x2={x(shown.i)} y1={y(100)} y2={y(0)} stroke={c.edge} strokeWidth={1} strokeDasharray="3 4" opacity={chosen === null ? 0 : 1} />
            <Circle cx={x(shown.i)} cy={y(shown.rate!)} r={7} fill={c.primary} stroke={c.surface} strokeWidth={3} />
          </Svg>
          {[0, 50, 100].map((v) => <Text key={v} style={[s.axis, { top: y(v) - 10 }]} aria-hidden>{v} %</Text>)}
          <Text style={[s.date, { left: LEFT }]} aria-hidden>{short(days[0].day)}</Text>
          <Text style={[s.date, { right: RIGHT }]} aria-hidden>{short(days.at(-1)!.day)}</Text>
          {chosen !== null && <View style={[s.tip, { left: tip }]}><Text style={s.tipText}>{`${short(shown.day)}: ${shown.rate} %`}</Text></View>}
        </View>
      )}
    </View>
  );
}

export type DayKind = "full" | "part" | "none" | "empty";
export const kindOf = (d: DayAdherence): DayKind => (d.rate === null ? "empty" : d.rate === 100 ? "full" : d.rate === 0 ? "none" : "part");
export const DAY_ICON: Record<DayKind, IconName | null> = { full: "check", part: "dash", none: "cross", empty: null };

export function dayColors(c: Palette, kind: DayKind): { bg: string; fg: string } {
  return { full: { bg: c.primary, fg: c.onPrimary }, part: { bg: c.primarySoft, fg: c.primary }, none: { bg: c.missedSoft, fg: c.missed }, empty: { bg: "transparent", fg: c.muted } }[kind];
}

/** Four weeks, one cell per day: number, icon and colour. */
export function Calendar({ days, today, selected, onSelect, describe }: {
  days: DayAdherence[]; today: Date; selected: number | null; onSelect: (index: number) => void; describe: (d: DayAdherence) => string;
}) {
  const { colors: c, t } = useUi();
  const s = useStyles(makeStyles);
  return (
    <View testID="month-sheet" style={s.calendar}>
      <View style={s.week} aria-hidden>{days.slice(0, 7).map((d) => <Text key={+d.day} style={s.weekday}>{d.day.toLocaleDateString(t.locale, { weekday: "narrow" }).toUpperCase()}</Text>)}</View>
      {Array.from({ length: days.length / 7 }, (_, w) => (
        <View key={w} style={s.week}>
          {days.slice(w * 7, w * 7 + 7).map((d, i) => {
            const index = w * 7 + i, kind = kindOf(d), { bg, fg } = dayColors(c, kind), icon = DAY_ICON[kind], isToday = d.day.toDateString() === today.toDateString();
            return (
              <Pressable key={index} role="button" aria-label={describe(d)} aria-pressed={selected === index} onPress={() => onSelect(index)} testID={`day-${d.day.getFullYear()}-${d.day.getMonth() + 1}-${d.day.getDate()}`}
                style={({ pressed }) => [s.day, { backgroundColor: bg }, isToday && s.today, selected === index && s.selected, pressed && s.pressed]}>
                <Text style={[s.dayNumber, { color: fg }]}>{d.day.getDate()}</Text>
                {icon && <Icon name={icon} size={16} color={fg} weight={3.4} />}
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}

const makeStyles = (c: Palette, f: Scale) => StyleSheet.create({
  ring: { alignItems: "center", justifyContent: "center" },
  ringArt: { position: "absolute", transform: [{ rotate: "-90deg" }] },
  rate: { fontFamily: FONT.heavy, fontSize: Math.min(52, f(46)), color: c.ink, letterSpacing: -1 },
  curve: { height: HEIGHT, width: "100%", ...({ touchAction: "pan-y" } as object) },
  still: { ...StyleSheet.absoluteFill, pointerEvents: "none" },
  axis: { position: "absolute", left: 0, width: LEFT - 8, textAlign: "right", fontFamily: FONT.regular, fontSize: 13, lineHeight: 20, color: c.muted },
  date: { position: "absolute", bottom: 0, fontFamily: FONT.regular, fontSize: 14, color: c.muted },
  tip: { position: "absolute", top: 0, width: 124, backgroundColor: c.ink, borderRadius: 10, paddingVertical: 6, alignItems: "center" },
  tipText: { fontFamily: FONT.semibold, fontSize: 15, color: c.surface },
  calendar: { gap: 4 },
  week: { flexDirection: "row", gap: 4 },
  weekday: { flex: 1, textAlign: "center", fontFamily: FONT.semibold, fontSize: f(14), color: c.muted },
  day: { flex: 1, minHeight: TOUCH + 4, borderRadius: 15, alignItems: "center", justifyContent: "center", borderWidth: 2.5, borderColor: "transparent" },
  today: { borderColor: c.coral },
  selected: { borderColor: c.ink },
  pressed: { opacity: 0.7 },
  dayNumber: { fontFamily: FONT.bold, fontSize: Math.min(19, f(16)) },
});
