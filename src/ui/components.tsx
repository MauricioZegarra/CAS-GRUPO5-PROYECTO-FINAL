import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import type { ViewStatus } from "../domain/tracking.ts";
import { useSettings, useStyles } from "./settings.tsx";
import type { Palette } from "./theme.ts";
import { statusColors } from "./theme.ts";

export function Card({ children, style, testID }: { children: React.ReactNode; style?: object; testID?: string }) {
  const styles = useStyles(makeStyles);
  return <View testID={testID} style={[styles.card, style]}>{children}</View>;
}

type Kind = "primary" | "secondary" | "danger" | "ghost" | "onHeader";
const makeKinds = (colors: Palette) => ({
  primary: { box: { backgroundColor: colors.primary }, text: { color: "#FFFFFF" } },
  secondary: { box: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.line }, text: { color: colors.muted } },
  danger: { box: { backgroundColor: colors.redSoft }, text: { color: colors.red, fontSize: 14 } },
  ghost: { box: { backgroundColor: "transparent", minHeight: 44, paddingVertical: 10 }, text: { color: colors.accent, fontSize: 15 } },
  onHeader: { box: { backgroundColor: "transparent", minHeight: 44, paddingVertical: 10 }, text: { color: colors.onHeaderAccent, fontSize: 15 } },
});

interface ButtonProps {
  label: string;
  onPress: () => void;
  kind?: Kind;
  testID?: string;
  hint?: string;
  disabled?: boolean;
}

/** Large touch target (52 px high) with an accessible name, used for every action. */
export function Button({ label, onPress, kind = "primary", testID, hint, disabled = false }: ButtonProps) {
  const styles = useStyles(makeStyles);
  const k = useStyles(makeKinds)[kind];
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityHint={hint}
      accessibilityState={{ disabled }} disabled={disabled} testID={testID} onPress={onPress}
      style={({ pressed }) => [styles.button, k.box, pressed && { opacity: 0.8 }, disabled && { opacity: 0.45 }]}>
      <Text style={[styles.buttonText, k.text]}>{label}</Text>
    </Pressable>
  );
}

export function StatusChip({ status }: { status: ViewStatus }) {
  const { t, colors } = useSettings();
  const styles = useStyles(makeStyles);
  const s = statusColors(colors)[status];
  return (
    <View style={[styles.chip, { backgroundColor: s.bg }]}>
      <Text style={[styles.chipText, { color: s.fg }]}>{t.status[status]}</Text>
    </View>
  );
}

export function SectionTitle({ children }: { children: React.ReactNode }) {
  const styles = useStyles(makeStyles);
  return <Text accessibilityRole="header" style={styles.section}>{children}</Text>;
}

/** Horizontal bar for a percentage (0-100). Colour changes under 80 % so low adherence stands out. */
export function ProgressBar({ value, label }: { value: number; label: string }) {
  const { colors } = useSettings();
  const styles = useStyles(makeStyles);
  const color = value >= 80 ? colors.accent : value >= 50 ? colors.orange : colors.red;
  return (
    <View accessibilityRole="progressbar" accessibilityLabel={label}
      accessibilityValue={{ min: 0, max: 100, now: value }} style={styles.track}>
      <View style={[styles.fill, { width: `${Math.max(0, Math.min(100, value))}%`, backgroundColor: color }]} />
    </View>
  );
}

const makeStyles = (c: Palette) => StyleSheet.create({
  card: {
    backgroundColor: c.card, borderRadius: 16, padding: 16, borderWidth: 1, borderColor: c.line,
    shadowColor: "#94A3B8", shadowOpacity: 0.15, shadowRadius: 8, shadowOffset: { width: 0, height: 2 }, elevation: 2,
  },
  button: { borderRadius: 14, paddingVertical: 16, paddingHorizontal: 18, alignItems: "center", minHeight: 52, justifyContent: "center" },
  buttonText: { fontSize: 17, fontWeight: "700" },
  chip: { borderRadius: 999, paddingVertical: 4, paddingHorizontal: 10, alignSelf: "flex-start" },
  chipText: { fontSize: 13, fontWeight: "700" },
  section: { fontSize: 18, fontWeight: "700", color: c.title, marginTop: 20, marginBottom: 10 },
  track: { height: 10, borderRadius: 999, backgroundColor: c.track, overflow: "hidden" },
  fill: { height: 10, borderRadius: 999 },
});
