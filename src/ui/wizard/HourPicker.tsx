// An hour chosen with four large buttons: the hours and the minutes go up and down. No 24-hour format to translate.
import React, { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { clockOf } from "../../domain/describe.ts";
import { Button } from "../components.tsx";
import { Counter } from "../parts.tsx";
import type { Scale } from "../settings.tsx";
import { useStyles, useUi } from "../settings.tsx";
import type { Palette } from "../theme.ts";
import { FONT } from "../theme.ts";

const pad = (n: number) => String(n).padStart(2, "0");
const DAY = 24 * 60;
const timeOf = (minutes: number) => `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`;

/** `onPick` adds a button that confirms the hour; `onChange` tells each movement, for a form with its own button. */
export function HourPicker({ start, onPick, onChange, action }: { start: string; onPick?: (time: string) => void; onChange?: (time: string) => void; action?: string }) {
  const { t } = useUi();
  const s = useStyles(makeStyles);
  const [minutes, setMinutes] = useState(() => { const [h, m] = start.split(":").map(Number); return h * 60 + m; });
  const move = (by: number) => { const next = (minutes + by + DAY) % DAY; setMinutes(next); onChange?.(timeOf(next)); };
  const { less, more } = t.wizard.amount;
  return (
    <View style={s.box} testID="hour-picker">
      <Text style={s.time} testID="picked-time" aria-live="polite">{clockOf(timeOf(minutes), t)}</Text>
      <Counter value={String(Math.floor(minutes / 60) % 12 || 12)} unit="h" label="h" less={less} more={more} onLess={() => move(-60)} onMore={() => move(60)} testID="pick-hour" />
      <Counter value={pad(minutes % 60)} unit="min" label="min" less={less} more={more} onLess={() => move(-5)} onMore={() => move(5)} testID="pick-minute" />
      {onPick && <Button title={action ?? t.wizard.when.addTime} kind="primary" onPress={() => onPick(timeOf(minutes))} testID="pick" />}
    </View>
  );
}

const makeStyles = (c: Palette, f: Scale) => StyleSheet.create({
  box: { gap: 10 },
  time: { fontFamily: FONT.heavy, fontSize: f(34), lineHeight: f(42), color: c.primary, textAlign: "center" },
});
