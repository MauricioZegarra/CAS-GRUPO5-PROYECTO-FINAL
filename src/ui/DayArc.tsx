// The path of the day: the sun (or the moon) goes over the doses. What is behind it is done or missed; what is ahead is still to come.
import React, { useState } from "react";
import { Animated, StyleSheet, Text, View } from "react-native";
import Svg, { Circle, G, Path } from "react-native-svg";
import type { Dose } from "../domain/scheduler.ts";
import { partOfDay, viewStatus } from "../domain/tracking.ts";
import type { ViewStatus } from "../domain/tracking.ts";
import { Icon } from "./icons.tsx";
import { useEntrance } from "./motion.tsx";
import { neat } from "./neat.ts";
import type { Scale } from "./settings.tsx";
import { useStyles, useUi } from "./settings.tsx";
import type { Palette } from "./theme.ts";
import { FONT } from "./theme.ts";

const HEIGHT = 122;
const BASE = 96;
const RISE = 70;
const SIDE = 22;
const STEPS = 24;
const dayFraction = (d: Date) => (d.getHours() * 60 + d.getMinutes()) / 1440;

/** Doses of the same minute share one mark, with the status that needs more attention. */
function marks(doses: Dose[], now: Date) {
  const groups = new Map<number, ViewStatus[]>();
  for (const d of doses) groups.set(dayFraction(d.time), [...(groups.get(dayFraction(d.time)) ?? []), viewStatus(d, now)]);
  const order: ViewStatus[] = ["missed", "pending", "skipped", "taken"];
  return [...groups].map(([at, list]) => ({ at, count: list.length, status: order.find((s) => list.includes(s))! }));
}

export function DayArc({ doses, label }: { doses: Dose[]; label: string }) {
  const { state: { now }, colors: c, t } = useUi();
  const s = useStyles(makeStyles);
  const [width, setWidth] = useState(0);
  const entrance = useEntrance(width > 0, 1500, 150);
  const x = (t: number) => SIDE + (width - 2 * SIDE) * t;
  const y = (t: number) => BASE - RISE * Math.sin(Math.PI * t);
  const path = (to: number) => Array.from({ length: STEPS + 1 }, (_, i) => `${i ? "L" : "M"}${x((to * i) / STEPS).toFixed(1)} ${y((to * i) / STEPS).toFixed(1)}`).join("");
  const here = dayFraction(now);
  const steps = Array.from({ length: STEPS + 1 }, (_, i) => i / STEPS);
  const night = partOfDay(now) === "night";
  return (
    <View role="img" aria-label={label} testID="day-arc" style={s.box} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      {width > 0 && (
        <>
          <Svg width={width} height={HEIGHT} aria-hidden>
            <Path d={path(1)} stroke={c.onHeroMuted} strokeOpacity={0.45} strokeWidth={4} strokeDasharray="2 10" strokeLinecap="round" fill="none" />
            <Path d={path(here)} stroke={c.sun} strokeWidth={5} strokeLinecap="round" fill="none" />
            {marks(doses, now).map((m) => <Mark key={m.at} status={m.status} count={m.count} x={x(m.at)} y={y(m.at)} c={c} />)}
          </Svg>
          {[6, 12, 18].map((h) => <Text key={h} style={[s.tick, { left: x(h / 24) - 36 }]} aria-hidden>{neat(t.clock(new Date(2026, 0, 1, h)).replace(":00", ""))}</Text>)}
          <Animated.View style={[s.sun, night && s.moon, { transform: [
            { translateX: entrance.interpolate({ inputRange: steps, outputRange: steps.map((t) => x(t * here) - 19) }) },
            { translateY: entrance.interpolate({ inputRange: steps, outputRange: steps.map((t) => y(t * here) - 19) }) },
          ] }]}>
            <Icon name={night ? "moon" : "sun"} size={24} color={night ? "#2B3A7A" : "#7A4A00"} weight={2.4} />
          </Animated.View>
        </>
      )}
    </View>
  );
}

function Mark({ status, count, x, y, c }: { status: ViewStatus; count: number; x: number; y: number; c: Palette }) {
  const r = count > 1 ? 13 : 11;
  const fill = { taken: "#FFFFFF", pending: c.heroTop, skipped: "#C3D0D8", missed: "#FF9C8B" }[status];
  const draw = { taken: "M-4.500 0.500l3 3.200 6-7", skipped: "M-4 0h8", missed: "M-3.500-3.500l7 7M3.500-3.500l-7 7", pending: "" }[status];
  return (
    <G transform={`translate(${x} ${y})`}>
      <Circle r={r} fill={fill} stroke="#FFFFFF" strokeWidth={3} />
      {draw !== "" && <Path d={draw} stroke={status === "taken" ? "#17734A" : "#12304A"} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" fill="none" />}
      {status === "pending" && count > 1 && [-4, 4].map((dx) => <Circle key={dx} cx={dx} r={2.4} fill="#FFFFFF" />)}
    </G>
  );
}

const makeStyles = (c: Palette, f: Scale) => StyleSheet.create({
  box: { height: HEIGHT, width: "100%" },
  tick: { position: "absolute", top: BASE + 6, width: 72, textAlign: "center", fontFamily: FONT.semibold, fontSize: Math.min(16, f(14)), color: c.onHeroMuted },
  sun: { position: "absolute", top: 0, left: 0, width: 38, height: 38, borderRadius: 19, backgroundColor: c.sun, alignItems: "center", justifyContent: "center", borderWidth: 3, borderColor: "#FFF3DC" },
  moon: { backgroundColor: "#E4E8FF", borderColor: "#FFFFFF" },
});
