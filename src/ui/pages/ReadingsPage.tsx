// One kind of measurement: write it down, see where it falls in the published limits and how it changes (RF-28)
import React, { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import Svg, { Circle, Line, Path } from "react-native-svg";
import { momentText, readingText } from "../../domain/describe.ts";
import { toNumber } from "../../domain/form.ts";
import type { Reading, ReadingKind } from "../../domain/journal.ts";
import { comparePressure, readingLevel, readingsOf } from "../../domain/journal.ts";
import { Body, Button, Card, Field, Notice } from "../components.tsx";
import { Icon } from "../icons.tsx";
import { Page } from "../parts.tsx";
import type { Scale } from "../settings.tsx";
import { useStyles, useUi } from "../settings.tsx";
import type { Palette } from "../theme.ts";
import { FONT } from "../theme.ts";

const SHOWN = 6, CHART = 30;

export function ReadingsPage({ kind }: { kind: ReadingKind }) {
  const { state: { journal, data: { doses }, now }, t } = useUi();
  const list = readingsOf(journal, kind), last = list.at(-1);
  const compared = kind === "pressure" ? comparePressure(journal, doses, now) : null;
  return (
    <Page title={t.health.kinds[kind]} testID={`readings-${kind}`}>
      <AddCard kind={kind} />
      {last && kind !== "weight" && <LevelNotice reading={last} />}
      {list.length > 1 && <Card><Chart list={list.slice(-CHART)} kind={kind} /></Card>}
      {compared && <Card testID="compare"><Body>{t.health.compare(compared.complete, compared.incomplete)}</Body><Body muted small>{t.health.compareNote}</Body></Card>}
      {list.length > 0 && <History list={[...list].reverse()} />}
      <Body muted small>{t.health.sources[kind]}</Body>
    </Page>
  );
}

function AddCard({ kind }: { kind: ReadingKind }) {
  const { session, t } = useUi();
  const s = useStyles(makeStyles);
  const [value, setValue] = useState("");
  const [lower, setLower] = useState("");
  const [result, setResult] = useState<"saved" | "bad" | null>(null);
  const pressure = kind === "pressure";
  const ready = value.trim() !== "" && (!pressure || lower.trim() !== "");
  const save = () => {
    const ok = session.addReading({ kind, value: toNumber(value), ...(pressure ? { lower: toNumber(lower) } : {}) });
    setResult(ok ? "saved" : "bad");
    if (ok) { setValue(""); setLower(""); }
  };
  const change = (set: (v: string) => void) => (v: string) => { set(v); setResult(null); };
  return (
    <Card>
      <View style={s.fields}>
        <View style={s.flex}><Field label={pressure ? t.health.high : `${t.health.value} (${t.health.units[kind]})`} hint={{ pressure: "120", glucose: "100", weight: "70" }[kind]} value={value} onChangeText={change(setValue)} inputMode="decimal" maxLength={5} invalid={result === "bad"} testID="field-value" /></View>
        {pressure && <View style={s.flex}><Field label={t.health.lowNumber} hint="80" value={lower} onChangeText={change(setLower)} inputMode="decimal" maxLength={5} invalid={result === "bad"} testID="field-lower" /></View>}
      </View>
      <Button title={t.health.add} kind="primary" icon="plus" onPress={save} disabled={!ready} testID="save-reading" />
      {result === "bad" && <Notice tone="error" testID="reading-bad">{t.health.bad}</Notice>}
      {result === "saved" && <Notice tone="success" testID="reading-saved">{t.health.saved}</Notice>}
    </Card>
  );
}

function LevelNotice({ reading }: { reading: Reading }) {
  const { state: { now }, t } = useUi();
  const level = readingLevel(reading);
  return (
    <Notice tone={level === "urgent" ? "error" : level === "usual" ? "success" : "warning"} testID={`level-${level}`}>
      <Body>{`${readingText(reading, t)}, ${momentText(new Date(reading.at), now, t)}. ${t.health.level[level]}.`}</Body>
      {level !== "usual" && <Body>{level === "urgent" ? t.health.urgent : t.health.talk}</Body>}
    </Notice>
  );
}

const HEIGHT = 180, LEFT = 42, RIGHT = 12, TOP = 12, BOTTOM = 28;

/** One line, or two for the pressure, over the real dates. The list below gives the same values as text. */
function Chart({ list, kind }: { list: Reading[]; kind: ReadingKind }) {
  const { colors: c, t } = useUi();
  const s = useStyles(makeStyles);
  const [width, setWidth] = useState(0);
  const values = list.flatMap((r) => [r.value, ...(r.lower === undefined ? [] : [r.lower])]);
  const step = kind === "weight" ? 5 : 20;
  const min = Math.floor((Math.min(...values) - 1) / step) * step, max = Math.ceil((Math.max(...values) + 1) / step) * step;
  const first = list[0].at, range = Math.max(1, list.at(-1)!.at - first);
  const x = (at: number) => LEFT + ((width - LEFT - RIGHT) * (at - first)) / range;
  const y = (v: number) => TOP + (HEIGHT - TOP - BOTTOM) * (1 - (v - min) / (max - min));
  const lines: { name: string; color: string; points: [number, number][] }[] = [
    { name: t.health.high, color: c.primary, points: list.map((r) => [r.at, r.value]) },
    ...(kind === "pressure" ? [{ name: t.health.lowNumber, color: c.missed, points: list.map((r): [number, number] => [r.at, r.lower!]) }] : []),
  ];
  const date = (at: number) => new Date(at).toLocaleDateString(t.locale, { day: "numeric", month: "short" });
  const ticks = [min, (min + max) / 2, max];
  return (
    <View style={s.gap}>
      {lines.length > 1 && <View style={s.legend}>{lines.map((l) => <View key={l.name} style={s.legendItem}><View style={[s.swatch, { backgroundColor: l.color }]} /><Body small>{l.name}</Body></View>)}</View>}
      <View role="img" aria-label={t.health.chart(t.health.kinds[kind], list.length, readingText(list.at(-1)!, t))} style={{ height: HEIGHT }} onLayout={(e) => setWidth(e.nativeEvent.layout.width)} testID="readings-chart">
        {width > 0 && (
          <>
            <Svg width={width} height={HEIGHT} aria-hidden>
              {ticks.map((v) => <Line key={v} x1={LEFT} x2={width - RIGHT} y1={y(v)} y2={y(v)} stroke={c.line} strokeWidth={1} />)}
              {lines.map((l) => <Path key={l.name} d={l.points.map(([at, v], i) => `${i ? "L" : "M"}${x(at).toFixed(1)} ${y(v).toFixed(1)}`).join("")} stroke={l.color} strokeWidth={3} strokeLinejoin="round" strokeLinecap="round" fill="none" />)}
              {lines.flatMap((l) => l.points.map(([at, v], i) => <Circle key={`${l.name}-${i}`} cx={x(at)} cy={y(v)} r={4.5} fill={l.color} stroke={c.surface} strokeWidth={2} />))}
            </Svg>
            {ticks.map((v) => <Text key={v} style={[s.axis, { top: y(v) - 10 }]} aria-hidden>{v}</Text>)}
            <Text style={[s.date, { left: LEFT }]} aria-hidden>{date(first)}</Text>
            <Text style={[s.date, { right: RIGHT }]} aria-hidden>{date(list.at(-1)!.at)}</Text>
          </>
        )}
      </View>
    </View>
  );
}

function History({ list }: { list: Reading[] }) {
  const { session, state: { now }, colors: c, t } = useUi();
  const s = useStyles(makeStyles);
  const [shown, setShown] = useState(SHOWN);
  return (
    <Card title={t.health.history}>
      {list.slice(0, shown).map((r) => {
        const level = readingLevel(r), value = readingText(r, t);
        return (
          <View key={r.id} style={s.row}>
            <View style={s.flex}>
              <Text style={s.value}>{value}</Text>
              <Body muted small>{`${momentText(new Date(r.at), now, t)}${r.kind === "weight" ? "" : `. ${t.health.level[level]}`}`}</Body>
            </View>
            {(level === "high" || level === "urgent") && <Icon name="warning" size={22} color={c.missed} />}
            <Button title={t.remove} label={t.health.removeOne(value)} kind="quiet" onPress={() => session.removeEntry("readings", r.id)} />
          </View>
        );
      })}
      {list.length > shown && <Button title={t.progress.more} onPress={() => setShown(shown + SHOWN)} testID="more-readings" />}
    </Card>
  );
}

const makeStyles = (c: Palette, f: Scale) => StyleSheet.create({
  flex: { flex: 1 },
  gap: { gap: 10 },
  fields: { flexDirection: "row", gap: 12 },
  legend: { flexDirection: "row", gap: 18 },
  legendItem: { flexDirection: "row", alignItems: "center", gap: 8 },
  swatch: { width: 18, height: 5, borderRadius: 3 },
  axis: { position: "absolute", left: 0, width: LEFT - 8, textAlign: "right", fontFamily: FONT.regular, fontSize: 13, lineHeight: 20, color: c.muted },
  date: { position: "absolute", bottom: 0, fontFamily: FONT.regular, fontSize: 14, color: c.muted },
  row: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: 56 },
  value: { fontFamily: FONT.bold, fontSize: f(18), color: c.ink },
});
