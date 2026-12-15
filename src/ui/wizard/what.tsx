// First question: the name. It can be typed with suggestions, read from the box, copied from the prescription or said aloud.
import React, { useState } from "react";
import { StyleSheet, View } from "react-native";
import type { MedicineDraft } from "../../assistant/commands.ts";
import { parseSig } from "../../domain/sig.ts";
import { findIngredients, INGREDIENTS, ingredientName, plain } from "../../knowledge/interactions.ts";
import { canScan, readPhoto, takePhoto } from "../../platform/device";
import { readLabel } from "../../vision/label.ts";
import { Body, Button, Card, Field, Notice } from "../components.tsx";
import { useNav } from "../nav.tsx";
import { MenuGroup, MenuRow } from "../parts.tsx";
import { useUi } from "../settings.tsx";
import type { StepProps } from "./Wizard.tsx";

const SUGGESTIONS = 4;
type Reading = { kind: "nothing" } | { kind: "failed" } | { kind: "scanning"; percent: number };

export function WhatStep({ form, put, next, onFill }: StepProps & { onFill: (fields: MedicineDraft) => void }) {
  const { state: { preferences: { lang } }, colors: c, t } = useUi();
  const { replace } = useNav();
  const [copying, setCopying] = useState(false);
  const [sig, setSig] = useState("");
  const [reading, setReading] = useState<Reading | null>(null);

  const typed = plain(form.name);
  const exact = findIngredients(form.name).length > 0;
  const suggestions = typed.length < 2 || exact ? [] : INGREDIENTS.map((i) => ingredientName(i, lang)).filter((n) => plain(n).startsWith(typed)).slice(0, SUGGESTIONS)
    .map((n) => n.charAt(0).toUpperCase() + n.slice(1));

  const fill = (fields: MedicineDraft) => {
    if (Object.keys(fields).length === 0) { setReading({ kind: "nothing" }); return; }
    setReading(null);
    onFill(fields);
  };
  const scan = async () => {
    const photo = await takePhoto();
    if (!photo) return;
    setReading({ kind: "scanning", percent: 0 });
    try {
      const { fields, ingredients } = readLabel(await readPhoto(photo, (percent) => setReading({ kind: "scanning", percent })), lang);
      // Without a known ingredient the rest of the text is not reliable either.
      fill(ingredients.length > 0 ? fields : {});
    } catch { setReading({ kind: "failed" }); }
  };

  return (
    <>
      <Card>
        <Field label={t.form.fields.name.label} showLabel={false} hint={t.wizard.what.hint} value={form.name} onChangeText={(name) => put({ name })} maxLength={60} autoFocus onSubmitEditing={next} returnKeyType="next" testID="field-name" />
        {suggestions.length > 0 && (
          <View style={styles.row} testID="suggestions">
            {suggestions.map((name) => <Button key={name} title={name} onPress={() => put({ name })} testID={`suggest-${name}`} />)}
          </View>
        )}
      </Card>
      {reading?.kind === "scanning" && (
        <Notice tone="info" testID="scanning">
          <Body>{t.form.scanning(reading.percent)}</Body>
          <View style={[styles.track, { backgroundColor: c.surface }]} aria-hidden><View style={[styles.fill, { width: `${Math.max(4, reading.percent)}%`, backgroundColor: c.primary }]} /></View>
        </Notice>
      )}
      {reading?.kind === "nothing" && <Notice tone="warning" testID="not-recognised">{t.form.nothing}</Notice>}
      {reading?.kind === "failed" && <Notice tone="error" testID="scan-failed">{t.form.scanFailed}</Notice>}
      {copying && (
        <Card>
          <Field label={t.form.sig} hint={t.form.sigHint} value={sig} onChangeText={setSig} multiline maxLength={300} testID="field-sig" />
          <Button title={t.form.sigRead} kind="primary" onPress={() => fill(parseSig(sig))} disabled={sig.trim() === ""} testID="read-sig" />
        </Card>
      )}
      <MenuGroup title={t.wizard.what.faster}>
        <MenuRow icon="mic" title={t.wizard.what.speak} onPress={() => replace({ name: "medi" })} testID="say-it" />
        {canScan && <MenuRow icon="camera" title={t.wizard.what.scan} text={t.form.scanLocal} onPress={() => void scan()} testID="scan" />}
        {!copying && <MenuRow icon="clipboard" title={t.wizard.what.paste} onPress={() => setCopying(true)} testID="copy-sig" />}
      </MenuGroup>
    </>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  track: { height: 10, borderRadius: 5, overflow: "hidden" },
  fill: { height: 10, borderRadius: 5 },
});
