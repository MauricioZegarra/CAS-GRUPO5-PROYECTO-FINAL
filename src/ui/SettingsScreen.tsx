// Appearance, reminders and control of the own data (RF-03, RF-09, RF-10, RF-13, RF-18, RF-20)
import React, { useState } from "react";
import { StyleSheet, View } from "react-native";
import type { ThemeName } from "../domain/preferences.ts";
import type { Lang } from "../i18n/texts.ts";
import { buildBackup } from "../interop/backup.ts";
import { buildCalendar } from "../interop/calendar.ts";
import { CATALOGUE } from "../knowledge/interactions.ts";
import { canPickFiles, pickFile, readText, remindersNeedOpenApp, saveFile } from "../platform/device";
import { Body, Button, Choice, Confirm, Heading, Notice, Section, Toggle } from "./components.tsx";
import { useUi } from "./settings.tsx";

type Message = { tone: "success" | "error"; text: string };

export function SettingsScreen() {
  const { session, state, t } = useUi();
  const { preferences: p, access } = state;
  const s = t.settings;
  return (
    <View style={styles.screen}>
      <Heading level={1}>{s.title}</Heading>
      <Section title={s.look}>
        <Choice<Lang> label={s.language} value={p.lang} onChange={(lang) => session.setPreferences({ lang })}
          options={[{ value: "es", label: "Español", testID: "lang-es" }, { value: "en", label: "English", testID: "lang-en" }]} />
        <Choice<ThemeName> label={s.theme} value={p.theme} onChange={(theme) => session.setPreferences({ theme })}
          options={[{ value: "light", label: s.day, testID: "theme-light" }, { value: "dark", label: s.night, testID: "theme-dark" }]} />
        <Toggle label={s.largeText} value={p.largeText} onChange={(largeText) => session.setPreferences({ largeText })} testID="large-text" />
      </Section>
      <Section title={s.reminders}>
        <Body testID="access-state">{t.access[access]}</Body>
        {(access === "unknown" || access === "approximate") && <Button title={t.access.ask} icon="bell" onPress={() => void session.askForReminders()} testID="ask-reminders" style={styles.left} />}
        {remindersNeedOpenApp && access !== "unavailable" && <Body muted small>{t.access.webNote}</Body>}
        <Toggle label={s.smart} value={p.smartReminders} onChange={(smartReminders) => session.setPreferences({ smartReminders })} testID="smart-reminders" />
        <CalendarButton />
      </Section>
      <DataSection />
      <Section title={s.about}>
        <Body>{t.disclaimer}</Body>
        <Body muted small>{s.catalogue(CATALOGUE.stats.ingredients, CATALOGUE.version)}</Body>
        <Button title={s.intro} kind="quiet" onPress={() => session.setPreferences({ introSeen: false })} testID="view-intro" style={styles.left} />
      </Section>
    </View>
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
      <Button title={t.settings.calendar} onPress={() => void save()} disabled={medications.length === 0} testID="save-calendar" style={styles.left} />
      <Body muted small>{t.settings.calendarText}</Body>
      {file && <Notice tone="success" testID="calendar-saved">{t.settings.saved(file)}</Notice>}
    </View>
  );
}

function DataSection() {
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
    <Section title={s.data}>
      <Body>{s.local}</Body>
      <View style={styles.row}>
        <Button title={s.backup} onPress={() => void backup()} disabled={!hasData || state.sample} testID="backup" />
        {canPickFiles && <Button title={s.restore} onPress={() => void choose()} testID="restore" />}
      </View>
      {pending !== null && <Confirm question={s.restoreQuestion} yes={s.restoreYes} onYes={() => restore(pending)} onNo={() => setPending(null)} testID="confirm-restore" />}
      {message && <Notice tone={message.tone} testID="data-message">{message.text}</Notice>}
      {clearing
        ? <Confirm question={s.clearQuestion} yes={s.clearYes} onYes={() => { session.clear(); setClearing(false); }} onNo={() => setClearing(false)} testID="confirm-clear" />
        : <Button title={s.clear} kind="danger" onPress={() => setClearing(true)} disabled={!hasData} testID="clear" style={styles.left} />}
    </Section>
  );
}

const styles = StyleSheet.create({
  screen: { maxWidth: 640 },
  left: { alignSelf: "flex-start" },
  group: { gap: 8 },
  row: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
});
