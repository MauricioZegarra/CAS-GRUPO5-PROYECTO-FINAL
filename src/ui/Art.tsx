// Drawings as components. Decorative unless they receive a label.
import React from "react";
import { Image, StyleSheet, Text, View } from "react-native";
import type { StyleProp, ViewStyle } from "react-native";
import { SvgXml } from "react-native-svg";
import type { Medication } from "../domain/medication.ts";
import { pillPhoto } from "../platform/pillPhoto";
import { DOCTOR, ROSA, ROSA_ARM } from "./art/people.ts";
import { branch, formOfUnit, MARK, medicineArt, PILLBOX, plant } from "./art/things.ts";
import { Sway } from "./motion.tsx";
import type { Scale } from "./settings.tsx";
import { useStyles, useUi } from "./settings.tsx";
import type { Palette } from "./theme.ts";
import { FONT, tintOf } from "./theme.ts";

/** One drawing of `w` x `h` units shown `width` pixels wide. */
export function Drawing({ xml, w, h, width, label, style }: { xml: string; w: number; h: number; width: number; label?: string; style?: StyleProp<ViewStyle> }) {
  const markup = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}">${xml}</svg>`;
  return (
    <View style={[{ width, height: (width * h) / w }, style]} {...(label ? { role: "img" as const, "aria-label": label } : { "aria-hidden": true })}>
      <SvgXml xml={markup} width={width} height={(width * h) / w} />
    </View>
  );
}

/**
 * The medicine as it looks: the official or own photo, or a drawing with the form of its unit and the colour chosen (RF-21, RF-24).
 * `faces` shows both sides of an official photo.
 */
export function MedicineTile({ med, size, faces = false }: { med: Pick<Medication, "doseUnit" | "color" | "photo">; size: number; faces?: boolean }) {
  const { state } = useUi();
  const tint = tintOf(med.color, state.preferences.theme);
  const pill = med.photo?.startsWith("pill:") ? med.photo.slice(5) : null;
  const width = pill && faces ? size * 2 : size;
  return (
    <View aria-hidden style={[styles.tile, { width, height: size, borderRadius: size * 0.24, backgroundColor: tint.soft }]}>
      {pill && <View style={{ width: width * 0.84, height: size * 0.84, overflow: "hidden" }}><Image source={pillPhoto(pill)} style={{ width: size * 1.68, height: size * 0.84 }} resizeMode="stretch" /></View>}
      {!pill && med.photo && <Image source={{ uri: med.photo }} style={{ width: size, height: size }} resizeMode="cover" />}
      {!med.photo && <Drawing xml={medicineArt(formOfUnit(med.doseUnit), tint)} w={100} h={100} width={size * 0.82} />}
    </View>
  );
}

export const Leaves = ({ width, tone = "teal", style }: { width: number; tone?: "teal" | "coral" | "mint"; style?: StyleProp<ViewStyle> }) => {
  const [leaf, stem] = { teal: ["#12A096", "#0B6F69"], coral: ["#FF9C8B", "#F06A55"], mint: ["#7FCFC6", "#4FB0A6"] }[tone];
  return <Sway style={style} period={4200}><Drawing xml={branch(leaf, stem)} w={160} h={240} width={width} /></Sway>;
};
export const Plant = ({ step, width }: { step: number; width: number }) => <Sway degrees={1.2} period={3800}><Drawing xml={plant(step)} w={200} h={200} width={width} /></Sway>;
export const PillBox = ({ width }: { width: number }) => <Drawing xml={PILLBOX} w={320} h={200} width={width} />;
export const Doctor = ({ width, label }: { width: number; label?: string }) => <Drawing xml={DOCTOR} w={300} h={340} width={width} label={label} />;

/** Rosa waves the hand that holds the phone. */
export function Rosa({ width }: { width: number }) {
  const height = (width * 340) / 300;
  return (
    <View style={{ width, height }} aria-hidden>
      <Drawing xml={ROSA} w={300} h={340} width={width} />
      <Sway style={styles.over} degrees={2.2} period={2600} origin="82% 100%"><Drawing xml={ROSA_ARM} w={300} h={340} width={width} /></Sway>
    </View>
  );
}

/** Symbol and name of the app. On the teal of the header or on the page. */
export function Wordmark({ onHero = false, size = 44 }: { onHero?: boolean; size?: number }) {
  const s = useStyles(makeStyles);
  return (
    <View style={s.mark}>
      <View style={[s.symbol, { width: size, height: size, borderRadius: size * 0.3 }, onHero && s.symbolOnHero]}><Drawing xml={MARK} w={100} h={100} width={size * 0.86} /></View>
      <Text style={[s.name, onHero && s.nameOnHero]}>MediFácil</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  tile: { alignItems: "center", justifyContent: "center", overflow: "hidden" },
  over: { position: "absolute", top: 0, left: 0 },
});
const makeStyles = (c: Palette, f: Scale) => StyleSheet.create({
  mark: { flexDirection: "row", alignItems: "center", gap: 10 },
  symbol: { backgroundColor: "#00766F", alignItems: "center", justifyContent: "center" },
  symbolOnHero: { backgroundColor: "rgba(255,255,255,0.16)" },
  name: { fontFamily: FONT.heavy, fontSize: f(23), color: c.ink },
  nameOnHero: { color: c.onHero },
});
