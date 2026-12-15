import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { Cavity } from "./Blister.tsx";
import type { Scale } from "./settings.tsx";
import { useStyles } from "./settings.tsx";
import type { Palette } from "./theme.ts";
import { FONT } from "./theme.ts";

/** The capsule in its cavity, and the name. */
export function Wordmark() {
  const s = useStyles(makeStyles);
  return (
    <View style={s.mark}>
      <Cavity status="pending" size={44} />
      <Text style={s.name}>MediFácil</Text>
    </View>
  );
}

const makeStyles = (c: Palette, f: Scale) => StyleSheet.create({
  mark: { flexDirection: "row", alignItems: "center", gap: 8 },
  name: { fontFamily: FONT.heavy, fontSize: f(24), color: c.ink },
});
