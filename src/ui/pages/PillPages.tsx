// Fill the weekly pillbox one compartment at a time (RF-33) and find which pill is the one of a photo (RF-25)
import React, { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { dayText } from "../../domain/describe.ts";
import { weekBox } from "../../domain/pillbox.ts";
import { formatAmount } from "../../i18n/texts.ts";
import type { Match } from "../../knowledge/pills.ts";
import { lookDistance, lookOfMedicine, matchPills, MINE_LIMIT } from "../../knowledge/pills.ts";
import { INGREDIENTS, ingredientName } from "../../knowledge/interactions.ts";
import { canPhoto, readPillPhoto, takePhoto } from "../../platform/device";
import type { PillProblem, PillReading } from "../../vision/pill.ts";
import { neat } from "../neat.ts";
import { MedicineTile, PillBox } from "../Art.tsx";
import { Body, Button, Card, Field, Notice } from "../components.tsx";
import { Icon } from "../icons.tsx";
import { Pop } from "../motion.tsx";
import { Page } from "../parts.tsx";
import type { Scale } from "../settings.tsx";
import { useStyles, useUi } from "../settings.tsx";
import type { Palette } from "../theme.ts";
import { FONT } from "../theme.ts";

export function BoxPage() {
  const { state: { data: { doses }, now, preferences: { lang } }, medications, t } = useUi();
  const s = useStyles(makeStyles);
  // The week is fixed when the page opens: a tick of the clock must not change it while somebody fills the box.
  const [{ compartments, needs }] = useState(() => weekBox(medications, doses, now));
  const [at, setAt] = useState(-1);
  if (compartments.length === 0) return <Page title={t.box.title}><Card><Body testID="box-empty">{t.box.none}</Body></Card></Page>;
  if (at >= compartments.length) {
    return <Page title={t.box.done} testID="box-done"><View style={s.center}><PillBox width={260} /></View><Body>{t.box.doneText}</Body></Page>;
  }
  if (at < 0) {
    return (
      <Page title={t.box.title} text={t.box.text} testID="box">
        <Card title={t.box.take}>
          {needs.map(({ med, units, missing }) => (
            <View key={med.id} style={s.row}>
              <MedicineTile med={med} size={64} />
              <View style={s.flex}>
                <Text style={s.name}>{t.box.units(units, med.name)}</Text>
                {missing !== null && missing > 0 && <Text style={s.low}>{t.box.missing(missing)}</Text>}
              </View>
            </View>
          ))}
        </Card>
        <Button title={t.box.start} kind="primary" big onPress={() => setAt(0)} testID="box-start" />
      </Page>
    );
  }
  const { day, part, items } = compartments[at], date = dayText(day, t);
  return (
    <Page title={`${date.charAt(0).toUpperCase()}${date.slice(1)}`} text={t.box.part[part]} onBack={() => setAt(at - 1)} above={<Text style={s.step}>{t.box.of(at + 1, compartments.length)}</Text>} testID="box-fill">
      <Card title={t.box.put}>
        {items.map(({ med, units }) => (
          <Pop key={`${at}-${med.id}`} on={at} style={s.row}>
            <MedicineTile med={med} size={96} />
            <View style={s.flex}><Text style={s.name}>{neat(med.name)}</Text><Text style={s.units} testID="box-units">{formatAmount(units, med.doseUnit, lang)}</Text></View>
          </Pop>
        ))}
      </Card>
      <Button title={t.box.ready} kind="primary" icon="check" big onPress={() => setAt(at + 1)} testID="box-next" />
    </Page>
  );
}

const FIRST = 6;

export function FinderPage() {
  const { t } = useUi();
  const s = useStyles(makeStyles);
  const [reading, setReading] = useState<PillReading | null>(null);
  const [busy, setBusy] = useState(false);
  const [code, setCode] = useState("");
  const shoot = async () => {
    const photo = await takePhoto();
    if (!photo) return;
    setBusy(true);
    try { setReading(await readPillPhoto(photo)); } catch { setReading({ ok: false, problem: "unclear" satisfies PillProblem }); } finally { setBusy(false); }
  };
  const look = reading?.ok ? reading.look : null;
  return (
    <Page title={t.finder.title} text={t.finder.text} testID="finder">
      {!reading?.ok && <View style={s.tips}>{t.finder.tips.map((x) => <View key={x} style={s.tip}><Icon name="check" size={20} color="#17734A" weight={3} /><Text style={s.tipText}>{x}</Text></View>)}</View>}
      {canPhoto && <Button title={reading ? t.finder.again : t.finder.photo} kind="primary" icon="camera" big onPress={() => void shoot()} disabled={busy} testID="find-pill" />}
      {busy && <Notice tone="info" testID="finder-busy">{t.finder.reading}</Notice>}
      {reading?.ok === false && <Notice tone="warning" testID={`pill-${reading.problem}`}>{t.finder.problem[reading.problem]}</Notice>}
      <Card>
        <Field label={t.finder.code} hint={t.finder.codeHint} value={code} onChangeText={setCode} autoCapitalize="characters" autoCorrect={false} maxLength={20} testID="field-code" />
        <Body muted small>{t.finder.codeText}</Body>
      </Card>
      {(look ?? code.trim() !== "") ? <Results matches={matchPills(look, code)} look={look} /> : null}
    </Page>
  );
}

/** First the own medicines, and then the ones of the official list. Always "it looks like", never "it is". */
function Results({ matches, look }: { matches: Match[]; look: Parameters<typeof lookDistance>[0] | null }) {
  const { state: { preferences: { lang } }, medications, t } = useUi();
  const s = useStyles(makeStyles);
  const [shown, setShown] = useState(FIRST);
  // The look alone finds few pills for sure (research/out/pills.json), so the app compares and never says that one is not yours.
  const mine = !look ? [] : medications.flatMap((med) => {
    const own = lookOfMedicine(med), limit = MINE_LIMIT[med.photo?.startsWith("pill:") ? "official" : "own"];
    return own ? [{ med, closeness: lookDistance(look, own) / limit }] : [];
  }).sort((a, b) => a.closeness - b.closeness);
  const nameOf = (rxcui: string) => { const i = INGREDIENTS.find((x) => x.rxcui === rxcui); return i ? ingredientName(i, lang) : ""; };
  return (
    <>
      <Notice tone="warning" testID="finder-warning">{t.finder.warning}</Notice>
      {mine.length > 0 && (
        <Card title={t.finder.mine} testID="finder-mine">
          <Body muted>{t.finder.mineNo}</Body>
          {mine.map(({ med, closeness }, i) => (
            <View key={med.id} style={s.row}>
              <MedicineTile med={med} size={84} />
              <View style={s.flex}><Text style={s.name}>{neat(med.name)}</Text>{i === 0 && closeness <= 1 && <Body testID="finder-near">{t.finder.mineYes}</Body>}</View>
            </View>
          ))}
        </Card>
      )}
      {matches.length === 0 ? <Notice tone="info" testID="finder-none">{t.finder.none}</Notice> : (
        <Card title={t.finder.others} testID="finder-matches">
          {matches.slice(0, shown).map(({ pill }) => {
            const name = nameOf(pill.rxcui);
            return (
              <View key={pill.id} style={s.row} testID="match">
                <MedicineTile med={{ doseUnit: pill.form, photo: `pill:${pill.id}` }} size={76} faces />
                <View style={s.flex}><Text style={s.name}>{`${name.charAt(0).toUpperCase()}${name.slice(1)} ${pill.strength}`}</Text><Body muted small>{t.wizard.look.faces(pill.imprint.replaceAll(";", " "))}</Body></View>
              </View>
            );
          })}
          {matches.length > shown && <Button title={t.finder.more} onPress={() => setShown(shown + FIRST)} testID="more-matches" />}
          <Body muted small>{`${t.wizard.look.note} ${t.finder.use}`}</Body>
        </Card>
      )}
    </>
  );
}

const makeStyles = (c: Palette, f: Scale) => StyleSheet.create({
  flex: { flex: 1 },
  center: { alignItems: "center" },
  row: { flexDirection: "row", alignItems: "center", gap: 14, minHeight: 70 },
  name: { fontFamily: FONT.bold, fontSize: f(19), lineHeight: f(26), color: c.ink },
  units: { fontFamily: FONT.heavy, fontSize: f(26), lineHeight: f(34), color: c.primary },
  low: { fontFamily: FONT.semibold, fontSize: f(16), color: c.missed },
  step: { fontFamily: FONT.semibold, fontSize: f(16), color: c.muted },
  tips: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  tip: { flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: "#DAF2E4", borderRadius: 14, paddingHorizontal: 14, paddingVertical: 8 },
  tipText: { fontFamily: FONT.semibold, fontSize: f(16), color: "#12304A" },
});
