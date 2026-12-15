// Profile, help, appearance, reminders and control of the own data (RF-03, RF-09, RF-10, RF-13, RF-18, RF-20, RF-22)
import React, { useState } from "react";
import { StyleSheet, View } from "react-native";
import type { ThemeName } from "../domain/preferences.ts";
import { NAME_MAX } from "../domain/preferences.ts";
import type { Lang } from "../i18n/texts.ts";
import { buildBackup } from "../interop/backup.ts";
import { buildCalendar } from "../interop/calendar.ts";
import { CATALOGUE } from "../knowledge/interactions.ts";
import { canPickFiles, pickFile, readText, remindersNeedOpenApp, saveFile } from "../platform/device";
import { HowVideo } from "../platform/HowVideo";
import { Rosa } from "./Art.tsx";
import { Body, Button, Card, Choice, Confirm, Field, Heading, Notice, TitleHero, Toggle, useWide } from "./components.tsx";
import { useUi } from "./settings.tsx";

type Message = { tone: "success" | "error"; text: string };

export function SettingsScreen({ banners }: { banners: React.ReactNode }) {
  const { session, state, t } = useUi();
  const wide = useWide();
  const { preferences: p, access } = state;
  const s = t.settings;
  return (
    <View>
      <TitleHero title={s.title} art={<View style={styles.rosa}><Rosa width={118} /></View>} />
      <View style={styles.page}>
        {banners}
        <View style={wide ? styles.columns : styles.stack}>
          <View style={[styles.stack, wide && styles.column]}>
            <Card icon="user" title={s.profile}>
              <Field label={s.profile} showLabel={false} hint="Rosa" value={p.name} onChangeText={(name) => session.setPreferences({ name })} maxLength={NAME_MAX} autoComplete="given-name" testID="field-profile" />
              <Body muted small>{s.profileText}</Body>
            </Card>
            <Card icon="sun" title={s.look}>
              <Toggle label={s.largeText} value={p.largeText} onChange={(largeText) => session.setPreferences({ largeText })} testID="large-text" />
              <Choice<ThemeName> label={s.theme} value={p.theme} onChange={(theme) => session.setPreferences({ theme })}
                options={[{ value: "light", label: s.day, testID: "theme-light" }, { value: "dark", label: s.night, testID: "theme-dark" }]} />
              <Choice<Lang> label={s.language} value={p.lang} onChange={(lang) => session.setPreferences({ lang })}
                options={[{ value: "es", label: "Español", testID: "lang-es" }, { value: "en", label: "English", testID: "lang-en" }]} />
              <Toggle label={s.sounds} value={p.sounds} onChange={(sounds) => session.setPreferences({ sounds })} testID="sounds" />
            </Card>
            <Card icon="bell" title={s.reminders}>
              <Body testID="access-state">{t.access[access]}</Body>
              {(access === "unknown" || access === "approximate") && <Button title={t.access.ask} kind="primary" icon="bell" onPress={() => void session.askForReminders()} testID="ask-reminders" />}
              {remindersNeedOpenApp && access !== "unavailable" && <Body muted small>{t.access.webNote}</Body>}
              <Toggle label={s.smart} value={p.smartReminders} onChange={(smartReminders) => session.setPreferences({ smartReminders })} testID="smart-reminders" />
              <CalendarButton />
            </Card>
          </View>
          <View style={[styles.stack, wide && styles.column]}>
            <HelpCard />
            <DataCard />
            <Card icon="shield" title={s.about}>
              <Body>{t.disclaimer}</Body>
              <Body muted small>{s.catalogue(CATALOGUE.stats.ingredients, CATALOGUE.version)}</Body>
              <Button title={s.intro} onPress={() => session.setPreferences({ introSeen: false })} testID="view-intro" />
            </Card>
          </View>
        </View>
      </View>
    </View>
  );
}

/** Video of the app in use, and the same steps as text. */
export function HelpCard() {
  const { state, t } = useUi();
  return (
    <Card icon="play" title={t.settings.help} testID="help">
      <Body muted>{t.settings.helpText}</Body>
      <HowVideo lang={state.preferences.lang} label={t.settings.play} />
      {t.intro.steps.map((step) => <View key={step.title}><Heading level={3}>{step.title}</Heading><Body muted>{step.text}</Body></View>)}
    </Card>
  );
}

function CalendarButton() {
  const { state, medications, t } = useUi();
  const [file, setFile] = useState<string | null>(null);
  const save = async () => {
    const name = "medifacil.ics";
    await saveFile(name, "text/calendar", buildCalendar(medications, state.data.doses, state.now, state.preferences.lang));
    setFile(name);
  };
  return (
    <View style={styles.group}>
      <Button title={t.settings.calendar} icon="calendar" onPress={() => void save()} disabled={medications.length === 0} testID="save-calendar" />
      <Body muted small>{t.settings.calendarText}</Body>
      {file && <Notice tone="success" testID="calendar-saved">{t.settings.saved(file)}</Notice>}
    </View>
  );
}

function DataCard() {
  const { session, state, t } = useUi();
  const s = t.settings;
  const [message, setMessage] = useState<Message | null>(null);
  /** Content of the chosen backup, waiting for confirmation. */
  const [pending, setPending] = useState<string | null>(null);
  const [clearing, setClearing] = useState(false);
  const hasData = state.data.medications.length > 0;

  const restore = (content: string) => {
    setPending(null);
    setMessage(session.restore(content) ? { tone: "success", text: s.restored } : { tone: "error", text: s.restoreBad });
  };
  const choose = async () => {
    const file = await pickFile("application/json,.json", false);
    if (!file) return;
    const content = await readText(file);
    if (hasData) setPending(content); else restore(content);
  };
  const backup = async () => {
    const name = `medifacil-${state.now.toISOString().slice(0, 10)}.json`;
    await saveFile(name, "application/json", buildBackup(state.data, state.now));
    setMessage({ tone: "success", text: s.saved(name) });
  };
  return (
    <Card icon="clipboard" title={s.data}>
      <Body>{s.local}</Body>
      <View style={styles.row}>
        <Button title={s.backup} onPress={() => void backup()} disabled={!hasData || state.sample} testID="backup" style={styles.grow} />
        {canPickFiles && <Button title={s.restore} onPress={() => void choose()} testID="restore" style={styles.grow} />}
      </View>
      {pending !== null && <Confirm question={s.restoreQuestion} yes={s.restoreYes} onYes={() => restore(pending)} onNo={() => setPending(null)} testID="confirm-restore" />}
      {message && <Notice tone={message.tone} testID="data-message">{message.text}</Notice>}
      {clearing
        ? <Confirm question={s.clearQuestion} yes={s.clearYes} onYes={() => { session.clear(); setClearing(false); }} onNo={() => setClearing(false)} testID="confirm-clear" />
        : <Button title={s.clear} kind="danger" icon="trash" onPress={() => setClearing(true)} disabled={!hasData} testID="clear" />}
    </Card>
  );
}

const styles = StyleSheet.create({
  page: { padding: 16, gap: 16, width: "100%", maxWidth: 1120, alignSelf: "center" },
  rosa: { marginBottom: -22 },
  stack: { gap: 16 },
  columns: { flexDirection: "row", gap: 20, alignItems: "flex-start" },
  column: { flex: 1 },
  group: { gap: 8 },
  row: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  grow: { flexGrow: 1 },
});
