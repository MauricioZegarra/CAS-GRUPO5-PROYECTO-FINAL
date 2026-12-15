// What the official labels say about the medicines of the person taken together (RF-14, RF-17)
import React, { useMemo, useState } from "react";
import { Linking, Pressable, StyleSheet, Text, View } from "react-native";
import type { Medication } from "../../domain/medication.ts";
import type { Finding } from "../../knowledge/interactions.ts";
import { checkInteractions, ingredientName } from "../../knowledge/interactions.ts";
import { MedicineTile } from "../Art.tsx";
import { Body, Button, Notice } from "../components.tsx";
import { Page } from "../parts.tsx";
import type { Scale } from "../settings.tsx";
import { useStyles, useUi } from "../settings.tsx";
import type { Palette } from "../theme.ts";
import { FONT, TOUCH } from "../theme.ts";

export function TogetherPage() {
  const { medications, t } = useUi();
  const { findings, unknown } = useMemo(() => checkInteractions(medications), [medications]);
  return (
    <Page title={t.check.title} text={t.check.subtitle} testID="together">
      {findings.map((f, i) => <FindingNotice key={i} finding={f} medications={medications} />)}
      {findings.length === 0 && unknown.length < medications.length && <Notice tone="info" testID="no-findings">{t.check.none}</Notice>}
      {unknown.length > 0 && <Body muted testID="not-checked">{t.check.unknown(unknown.map((m) => m.name).join(", "))}</Body>}
      {findings.length > 0 && <Body muted>{t.check.advice}</Body>}
    </Page>
  );
}

function FindingNotice({ finding, medications }: { finding: Finding; medications: Medication[] }) {
  const { state, t } = useUi();
  const s = useStyles(makeStyles);
  const [open, setOpen] = useState(false);
  const { lang } = state.preferences;
  const [a, b] = finding.names.map((n) => ingredientName(n, lang));
  const { quote } = finding;
  const of = quote && ingredientName(quote.of, lang);
  return (
    <Notice tone="warning" testID={`finding-${finding.kind}`}>
      <View style={s.pair} aria-hidden>{medications.filter((m) => finding.meds.includes(m.id)).map((m) => <MedicineTile key={m.id} med={m} size={56} />)}</View>
      <Body>{finding.kind === "duplicate" ? t.check.duplicate(a) : finding.kind === "sameGroup" ? t.check.sameGroup(a, b) : t.check.label(of!, of === a ? b : a)}</Body>
      {quote && !open && <Button title={t.check.quote} kind="quiet" onPress={() => setOpen(true)} testID="show-quote" style={s.left} />}
      {quote && open && (
        <>
          <Text style={s.quote} {...{ lang: "en" }} testID="label-quote">{quote.text}</Text>
          <Pressable role="link" onPress={() => void Linking.openURL(quote.url)} style={s.link} testID="label-source">
            <Text style={s.linkText}>{t.check.source(quote.date)}</Text>
          </Pressable>
        </>
      )}
    </Notice>
  );
}

const makeStyles = (c: Palette, f: Scale) => StyleSheet.create({
  pair: { flexDirection: "row", gap: 8 },
  left: { alignSelf: "flex-start", paddingHorizontal: 0 },
  quote: { fontFamily: FONT.regular, fontSize: f(16), lineHeight: f(24), color: c.ink, backgroundColor: c.surface, borderRadius: 14, padding: 14 },
  link: { minHeight: TOUCH, justifyContent: "center" },
  linkText: { fontFamily: FONT.semibold, fontSize: f(16), color: c.ink, textDecorationLine: "underline" },
});
