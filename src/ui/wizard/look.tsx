// Second question: how it looks. Official photos of that medicine and strength, a photo of the own pill, or a drawing.
import React, { useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { COLORS } from "../../domain/medication.ts";
import { localizeUnit } from "../../i18n/texts.ts";
import { pillsOf } from "../../knowledge/pills.ts";
import { canPhoto, ownPhoto, takePhoto } from "../../platform/device";
import type { MedicineForm as Kind } from "../art/things.ts";
import { formOfUnit } from "../art/things.ts";
import { MedicineTile } from "../Art.tsx";
import { Body, Button, Card, Choice, Notice } from "../components.tsx";
import { Icon } from "../icons.tsx";
import { MenuGroup, MenuRow } from "../parts.tsx";
import type { Scale } from "../settings.tsx";
import { useStyles, useUi } from "../settings.tsx";
import type { Palette } from "../theme.ts";
import { FONT, tintOf, TOUCH } from "../theme.ts";
import type { StepProps } from "./Wizard.tsx";

const KIND_UNIT: Record<Exclude<Kind, "spoon">, string> = { tablet: "tablet", capsule: "capsule", syrup: "ml", drops: "drops", inhaler: "puff", sachet: "sachet" };
const KINDS = Object.keys(KIND_UNIT) as (keyof typeof KIND_UNIT)[];
const FIRST = 6;

export function LookStep({ form, put }: StepProps) {
  const { state: { preferences: { lang } }, t } = useUi();
  const s = useStyles(makeStyles);
  const pills = useMemo(() => pillsOf(form.name), [form.name]);
  const [shown, setShown] = useState(FIRST);
  const [drawing, setDrawing] = useState(pills.length === 0 && form.photo === undefined);
  const [message, setMessage] = useState<"saved" | "failed" | null>(null);

  const own = async () => {
    const photo = await takePhoto();
    if (!photo) return;
    try {
      const { picture, look } = await ownPhoto(photo);
      put({ photo: picture, look });
      setDrawing(false);
      setMessage("saved");
    } catch { setMessage("failed"); }
  };
  const choose = (id: string, unit: string) => { put({ photo: `pill:${id}`, look: undefined, doseUnit: localizeUnit(unit, lang) }); setDrawing(false); setMessage(null); };
  const kind = formOfUnit(form.doseUnit);

  return (
    <>
      {form.photo && !drawing && <View style={s.chosen} testID="chosen-photo"><MedicineTile med={form} size={132} faces /></View>}
      {message === "saved" && <Notice tone="success" testID="own-saved">{t.wizard.look.saved}</Notice>}
      {message === "failed" && <Notice tone="error" testID="own-failed">{t.wizard.look.failed}</Notice>}
      {pills.length === 0 ? <Body muted testID="no-photos">{t.wizard.look.none}</Body> : (
        <Card title={t.wizard.look.photos}>
          <View role="radiogroup" aria-label={t.wizard.look.photos} style={s.grid}>
            {pills.slice(0, shown).map((p) => {
              const on = form.photo === `pill:${p.id}`, code = p.imprint.replaceAll(";", " ");
              return (
                <Pressable key={p.id} role="radio" aria-checked={on} aria-label={`${p.strength}, ${t.wizard.look.faces(code)}`} onPress={() => choose(p.id, p.form)} testID={`pill-${p.id}`} style={({ pressed }) => [s.pill, on && s.pillOn, pressed && s.pressed]}>
                  <MedicineTile med={{ doseUnit: p.form, color: form.color, photo: `pill:${p.id}` }} size={88} />
                  <Text style={s.strength}>{p.strength}</Text>
                  <Text style={s.code}>{code}</Text>
                </Pressable>
              );
            })}
          </View>
          {pills.length > shown && <Button title={t.wizard.look.more} onPress={() => setShown(shown + FIRST)} testID="more-photos" />}
          <Body muted small>{t.wizard.look.note}</Body>
        </Card>
      )}
      {drawing && (
        <Card title={t.wizard.summary.drawing}>
          <Choice label={t.form.kind} showLabel={false} value={kind === "spoon" ? null : kind} onChange={(k) => put({ doseUnit: localizeUnit(KIND_UNIT[k], lang), photo: undefined, look: undefined })}
            options={KINDS.map((k) => ({ value: k, label: t.form.kinds[k], testID: `kind-${k}`, art: <MedicineTile med={{ doseUnit: KIND_UNIT[k], color: form.color }} size={64} /> }))} />
          <ColorPicker value={form.color ?? 0} onChange={(color) => put({ color })} />
        </Card>
      )}
      <MenuGroup>
        {canPhoto && <MenuRow icon="camera" title={t.wizard.look.own} onPress={() => void own()} testID="own-photo" />}
        {!drawing && <MenuRow icon="pencil" title={t.wizard.look.drawing} onPress={() => { setDrawing(true); put({ photo: undefined, look: undefined }); setMessage(null); }} testID="use-drawing" />}
      </MenuGroup>
    </>
  );
}

/** Colour that tells this medicine from the others on every screen. */
function ColorPicker({ value, onChange }: { value: number; onChange: (color: number) => void }) {
  const { state: { preferences: { theme } }, t } = useUi();
  const s = useStyles(makeStyles);
  return (
    <View style={s.swatches} role="radiogroup" aria-label={t.form.color}>
      {Array.from({ length: COLORS }, (_, i) => {
        const on = value === i;
        return (
          <Pressable key={i} role="radio" aria-checked={on} aria-label={t.form.colors[i]} testID={`color-${i}`} onPress={() => onChange(i)} style={[s.swatch, on && s.swatchOn]}>
            <View style={[s.dot, { backgroundColor: tintOf(i, theme).main }]}>{on && <Icon name="check" size={22} color="#12304A" weight={3.4} />}</View>
          </Pressable>
        );
      })}
    </View>
  );
}

const makeStyles = (c: Palette, f: Scale) => StyleSheet.create({
  chosen: { alignItems: "center" },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  pill: { flexGrow: 1, flexBasis: 100, maxWidth: 160, alignItems: "center", gap: 3, padding: 10, borderRadius: 20, borderWidth: 2, borderColor: c.line },
  pillOn: { borderColor: c.primary, borderWidth: 3, backgroundColor: c.primarySoft },
  pressed: { opacity: 0.7 },
  strength: { fontFamily: FONT.bold, fontSize: f(17), color: c.ink },
  code: { fontFamily: FONT.regular, fontSize: f(14), color: c.muted, textAlign: "center" },
  swatches: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  swatch: { width: TOUCH + 4, height: TOUCH + 4, borderRadius: 26, alignItems: "center", justifyContent: "center", borderWidth: 3, borderColor: "transparent" },
  swatchOn: { borderColor: c.ink },
  dot: { width: 38, height: 38, borderRadius: 19, alignItems: "center", justifyContent: "center" },
});
