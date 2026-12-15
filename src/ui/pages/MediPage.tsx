// Talk to Medi (RF-32). The person says or types one sentence; Medi answers, or repeats the exact change and waits for a "yes".
// Barriers against a wrong hearing: several versions of what was heard, the names of the own medicines as hints, one question when
// a datum is missing, the confirmation of every change, and typing always at hand.
import React, { useEffect, useRef, useState } from "react";
import { Animated, Easing, Linking, Pressable, StyleSheet, Text, View } from "react-native";
import type { Change, Reply } from "../../assistant/answers.ts";
import { apply, bestHeard, reply } from "../../assistant/answers.ts";
import type { Command } from "../../assistant/commands.ts";
import { complete, understand } from "../../assistant/commands.ts";
import type { Intent } from "../../assistant/intents.ts";
import { guess } from "../../assistant/intents.ts";
import { buzz, speak, watchVoice } from "../../platform/feedback";
import type { VoiceMode, VoiceProblem } from "../../platform/voice.ts";
import { hasVoice, listen, voiceMode } from "../../platform/voice";
import { Doctor } from "../Art.tsx";
import { Body, Button, Card, Field, Heading, Notice } from "../components.tsx";
import { Icon } from "../icons.tsx";
import { NATIVE, useReducedMotion } from "../motion.tsx";
import type { Page as Route } from "../nav.tsx";
import { useNav } from "../nav.tsx";
import { Page } from "../parts.tsx";
import type { Scale } from "../settings.tsx";
import { useStyles, useUi } from "../settings.tsx";
import type { Palette } from "../theme.ts";
import { FONT } from "../theme.ts";
import { neat } from "../neat.ts";

interface Turn { said: string; answer: Reply; guesses: Intent[] }
/** Page that does by hand what the person wanted to say. */
const PAGE_OF: Partial<Record<Intent, Route>> = { addMedicine: { name: "add" }, reading: { name: "readings", kind: "pressure" }, visit: { name: "visits" }, note: { name: "notes" }, progress: { name: "progress" } };

/** Everything that happens between a sentence and the screen. */
function useConversation() {
  const { session, state, medications, t } = useUi();
  const { lang } = state.preferences;
  const [turn, setTurn] = useState<Turn | null>(null);
  const [result, setResult] = useState<"done" | "failed" | "cancelled" | null>(null);
  const [canSpeak, setCanSpeak] = useState(false);
  useEffect(() => watchVoice(lang, setCanSpeak), [lang]);

  const say = (text: string) => { if (canSpeak) speak(text, lang); };
  const read = (text: string): Command => {
    const pending = turn?.answer.ask;
    return pending ? complete(pending, text, medications, state.now) : understand(text, medications, state.now);
  };
  const hear = (versions: string[]) => {
    const said = bestHeard(versions, read).trim();
    if (said === "") return;
    const answer = reply(read(said), state, medications);
    setTurn({ said, answer, guesses: answer.lost ? guess(said) : [] });
    setResult(null);
    say(answer.text);
  };
  const confirm = (change: Change) => {
    const ok = apply(change, session);
    if (ok) buzz();
    setResult(ok ? "done" : "failed");
    setTurn(null);
    say(ok ? t.medi.done : t.medi.failed);
  };
  const cancel = () => { setTurn(null); setResult("cancelled"); };
  return { turn, result, hear, confirm, cancel };
}

export function MediPage() {
  const { t } = useUi();
  const s = useStyles(makeStyles);
  const { turn, result, hear, confirm, cancel } = useConversation();
  return (
    <Page title={t.medi.title} text={turn || result ? undefined : t.medi.hello} testID="medi">
      {turn && <Answer turn={turn} onYes={confirm} onNo={cancel} onSay={(text) => hear([text])} />}
      {result && <Notice tone={result === "done" ? "success" : result === "failed" ? "error" : "info"} testID={`medi-${result}`}>{t.medi[result]}</Notice>}
      <Ear onHeard={hear} />
      <Typing onSend={(text) => hear([text])} />
      {!turn && (
        <Card title={t.medi.examples}>
          <View style={s.samples}>{t.medi.samples.map((x, i) => (
            <Pressable key={x} role="button" aria-label={x} onPress={() => hear([x])} testID={`sample-${i}`} style={({ pressed }) => [s.sample, pressed && s.pressed]}><Text style={s.sampleText}>{`“${x}”`}</Text></Pressable>
          ))}</View>
        </Card>
      )}
    </Page>
  );
}

/** What was heard, the answer, and what can be done with it. */
function Answer({ turn: { said, answer, guesses }, onYes, onNo, onSay }: { turn: Turn; onYes: (change: Change) => void; onNo: () => void; onSay: (text: string) => void }) {
  const { t } = useUi();
  const s = useStyles(makeStyles);
  const { replace, open, go } = useNav();
  const { change, draft, call } = answer;
  const chosen = (g: Intent) => {
    const page = PAGE_OF[g];
    if (page) open(page); else if (g === "feeling") go("health"); else if (g === "logDose") go("today"); else onSay(t.medi.intents[g]);
  };
  return (
    <View style={s.talk} aria-live="polite">
      <View style={s.mine}><Text style={s.mineText} testID="medi-heard">{t.medi.heard(said)}</Text></View>
      <View style={[s.hers, call && s.danger]}>
        <View style={s.face}><Doctor width={54} /></View>
        <View style={s.flex}><Text style={s.hersText} testID="medi-answer">{guesses.length > 0 ? t.medi.didYouMean : neat(answer.text)}</Text></View>
      </View>
      {change && (
        <View style={s.row}>
          <Button title={t.medi.yes} kind="primary" icon="check" big onPress={() => onYes(change)} testID="medi-yes" style={s.flex} />
          <Button title={t.medi.no} big onPress={onNo} testID="medi-no" />
        </View>
      )}
      {draft && <Button title={t.medi.change} icon="pencil" onPress={() => replace({ name: "add", draft })} testID="medi-review" />}
      {call?.map((n) => <Button key={n} title={t.medi.say.call(n)} kind="danger" icon="phone" big onPress={() => void Linking.openURL(`tel:${n}`)} testID={`call-${n}`} />)}
      {guesses.map((g) => <Button key={g} title={t.medi.intents[g]} onPress={() => chosen(g)} testID={`guess-${g}`} />)}
    </View>
  );
}

/** The button that listens. It says where the voice is turned into text, and asks before using a service outside the device. */
function Ear({ onHeard }: { onHeard: (versions: string[]) => void }) {
  const { session, state: { preferences: { lang, onlineVoice } }, medications, t } = useUi();
  const s = useStyles(makeStyles);
  const [mode, setMode] = useState<VoiceMode | null>(null);
  const [asking, setAsking] = useState(false);
  const [partial, setPartial] = useState("");
  const [problem, setProblem] = useState<VoiceProblem | null>(null);
  const stop = useRef<(() => void) | null>(null);
  const [on, setOn] = useState(false);
  useEffect(() => () => stop.current?.(), []);

  const start = async (allowed: boolean) => {
    const now = await voiceMode(lang);
    setMode(now);
    if (now === "none") return;
    if (now === "online" && !allowed) { setAsking(true); return; }
    setOn(true); setProblem(null); setPartial("");
    const end = () => { setOn(false); stop.current = null; };
    stop.current = await listen({
      lang, online: allowed, hints: medications.map((m) => m.name), onPartial: setPartial,
      onResult: (versions) => { end(); onHeard(versions); }, onProblem: (p) => { end(); setProblem(p); },
    });
  };
  const voice = t.medi.voice;
  if (mode === "none" || !hasVoice()) return <Notice tone="info" testID="voice-none">{voice.none}</Notice>;
  if (asking) {
    return (
      <Notice tone="info" testID="voice-consent">
        <Body>{voice.ask}</Body>
        <Button title={voice.accept} kind="primary" icon="mic" onPress={() => { session.setPreferences({ onlineVoice: true }); setAsking(false); void start(true); }} testID="voice-accept" />
        <Button title={voice.reject} onPress={() => setAsking(false)} testID="voice-reject" />
      </Notice>
    );
  }
  return (
    <View style={s.ear}>
      <Waves on={on}>
        <Pressable onPress={() => { if (on) stop.current?.(); else void start(onlineVoice); }} role="button" aria-label={on ? t.medi.stop : t.medi.press} testID="listen-button" style={({ pressed }) => [s.mic, on && s.micOn, pressed && s.pressed]}>
          <Icon name={on ? "check" : "mic"} size={62} color={MIC_INK} weight={2.2} />
        </Pressable>
      </Waves>
      <Heading level={3}>{on ? t.medi.listening : t.medi.press}</Heading>
      {on && partial !== "" && <Body muted testID="medi-partial">{partial}</Body>}
      {!on && mode === "device" && <Body muted small>{voice.device}</Body>}
      {problem && <Notice tone="warning" testID={`voice-${problem}`}>{voice[problem]}</Notice>}
    </View>
  );
}

function Typing({ onSend }: { onSend: (text: string) => void }) {
  const { t } = useUi();
  const s = useStyles(makeStyles);
  const [text, setText] = useState("");
  const send = () => { if (text.trim() !== "") { onSend(text); setText(""); } };
  return (
    <View style={s.typing}>
      <View style={s.flex}><Field label={t.medi.type} showLabel={false} hint={t.medi.type} value={text} onChangeText={setText} onSubmitEditing={send} returnKeyType="send" maxLength={200} testID="medi-text" /></View>
      <Button title={t.medi.send} kind="primary" onPress={send} disabled={text.trim() === ""} testID="medi-send" />
    </View>
  );
}

/** Rings around the microphone while it listens. Still when the device asks for less movement. */
function Waves({ on, children }: { on: boolean; children: React.ReactNode }) {
  const s = useStyles(makeStyles);
  const value = useRef(new Animated.Value(0)).current;
  const reduced = useReducedMotion();
  useEffect(() => {
    if (!on || reduced !== false) { value.setValue(0); return; }
    const run = Animated.loop(Animated.timing(value, { toValue: 1, duration: 1400, easing: Easing.out(Easing.quad), useNativeDriver: NATIVE }));
    run.start();
    return () => run.stop();
  }, [on, reduced, value]);
  const ring = (from: number, to: number) => ({ opacity: value.interpolate({ inputRange: [0, 1], outputRange: [0.45, 0] }), transform: [{ scale: value.interpolate({ inputRange: [0, 1], outputRange: [from, to] }) }] });
  return (
    <View style={s.waves}>
      {on && <Animated.View style={[s.wave, ring(1, 1.5)]} />}
      {on && <Animated.View style={[s.wave, ring(1, 1.25)]} />}
      {children}
    </View>
  );
}

/** Same ink as the coral button of the navigation, in both themes. */
const MIC_INK = "#12304A";

const makeStyles = (c: Palette, f: Scale) => StyleSheet.create({
  flex: { flex: 1 },
  talk: { gap: 14 },
  mine: { alignSelf: "flex-end", maxWidth: "88%", backgroundColor: c.sunken, borderRadius: 22, borderBottomRightRadius: 6, paddingHorizontal: 18, paddingVertical: 12 },
  mineText: { fontFamily: FONT.regular, fontSize: f(18), lineHeight: f(26), color: c.ink },
  hers: { flexDirection: "row", gap: 14, alignItems: "center", backgroundColor: c.surface, borderRadius: 24, borderTopLeftRadius: 6, padding: 16, boxShadow: "0 6px 24px rgba(10, 60, 64, 0.07)" },
  danger: { borderWidth: 3, borderColor: c.missed },
  face: { width: 62, height: 62, borderRadius: 31, overflow: "hidden", alignItems: "center", backgroundColor: c.primarySoft },
  hersText: { fontFamily: FONT.bold, fontSize: f(20), lineHeight: f(28), color: c.ink },
  row: { flexDirection: "row", gap: 10 },
  ear: { alignItems: "center", gap: 10, paddingVertical: 8 },
  waves: { width: 190, height: 170, alignItems: "center", justifyContent: "center" },
  wave: { position: "absolute", width: 136, height: 136, borderRadius: 68, backgroundColor: c.coral },
  mic: { width: 136, height: 136, borderRadius: 68, backgroundColor: c.coral, alignItems: "center", justifyContent: "center", borderWidth: 8, borderColor: c.coralSoft },
  micOn: { borderColor: c.surface },
  typing: { flexDirection: "row", alignItems: "center", gap: 10 },
  samples: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  sample: { minHeight: 52, maxWidth: "100%", justifyContent: "center", paddingHorizontal: 16, paddingVertical: 10, borderRadius: 18, backgroundColor: c.primarySoft },
  sampleText: { fontFamily: FONT.semibold, fontSize: f(16), lineHeight: f(22), color: c.primary },
  pressed: { opacity: 0.75 },
});
