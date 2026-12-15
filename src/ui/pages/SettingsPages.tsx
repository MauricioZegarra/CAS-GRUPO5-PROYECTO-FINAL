// Reminders, appearance, own data, help and credits (RF-03, RF-09, RF-10, RF-13, RF-18, RF-20, RF-22)
import React, { useState } from "react";
import { StyleSheet, View } from "react-native";
import type { ThemeName } from "../../domain/preferences.ts";
import { NAME_MAX } from "../../domain/preferences.ts";
import type { Lang } from "../../i18n/texts.ts";
import { buildBackup } from "../../interop/backup.ts";
import { buildCalendar } from "../../interop/calendar.ts";
import { CATALOGUE } from "../../knowledge/interactions.ts";
import { PILLS_META } from "../../knowledge/pills.ts";
import { canPickFiles, pickFile, readText, remindersNeedOpenApp, saveFile } from "../../platform/device";
import { HowVideo } from "../../platform/HowVideo";
import { Body, Button, Card, Choice, Confirm, Field, Heading, Notice, Toggle } from "../components.tsx";
import { openPrivacy, openQuality } from "../MoreScreen.tsx";
import { Page } from "../parts.tsx";
import { useUi } from "../settings.tsx";

export function RemindersPage() {
  const { session, state: { preferences: p, access }, t } = useUi();
  return (
    <Page title={t.menu.reminders} testID="reminders">
      <Card>
        <Body testID="access-state">{t.access[access]}</Body>
        {(access === "unknown" || access === "approximate") && <Button title={t.access.ask} kind="primary" icon="bell" onPress={() => void session.askForReminders()} testID="ask-reminders" />}
        {remindersNeedOpenApp && access !== "unavailable" && <Body muted small>{t.access.webNote}</Body>}
      </Card>
      <Card><Toggle label={t.settings.smart} value={p.smartReminders} onChange={(smartReminders) => session.setPreferences({ smartReminders })} testID="smart-reminders" /></Card>
      <CalendarCard />
    </Page>
  );
}

function CalendarCard() {
  const { state, medications, t } = useUi();
  const [file, setFile] = useState<string | null>(null);
  const save = async () => {
    const name = "medifacil.ics";
    await saveFile(name, "text/calendar", buildCalendar(medications, state.data.doses, state.now, state.preferences.lang));
    setFile(name);
  };
  return (
    <Card>
      <Button title={t.settings.calendar} icon="calendar" onPress={() => void save()} disabled={medications.length === 0} testID="save-calendar" />
      <Body muted small>{t.settings.calendarText}</Body>
      {file && <Notice tone="success" testID="calendar-saved">{t.settings.saved(file)}</Notice>}
    </Card>
  );
}

export function LookPage() {
  const { session, state: { preferences: p }, t } = useUi();
  const s = t.settings;
  return (
    <Page title={t.menu.look} testID="look">
      <Card>
        <Toggle label={s.largeText} value={p.largeText} onChange={(largeText) => session.setPreferences({ largeText })} testID="large-text" />
        <Choice<ThemeName> label={s.theme} value={p.theme} onChange={(theme) => session.setPreferences({ theme })}
          options={[{ value: "light", label: s.day, testID: "theme-light" }, { value: "dark", label: s.night, testID: "theme-dark" }]} />
        <Choice<Lang> label={s.language} value={p.lang} onChange={(lang) => session.setPreferences({ lang })}
          options={[{ value: "es", label: "Español", testID: "lang-es" }, { value: "en", label: "English", testID: "lang-en" }]} />
        <Toggle label={s.sounds} value={p.sounds} onChange={(sounds) => session.setPreferences({ sounds })} testID="sounds" />
      </Card>
      <Card>
        <Field label={s.profile} hint="Rosa" value={p.name} onChangeText={(name) => session.setPreferences({ name })} maxLength={NAME_MAX} autoComplete="given-name" testID="field-profile" />
        <Body muted small>{s.profileText}</Body>
      </Card>
    </Page>
  );
}

type Message = { tone: "success" | "error"; text: string };

export function DataPage() {
  const { session, state, t } = useUi();
  const s = t.settings;
  const [message, setMessage] = useState<Message | null>(null);
  /** Content of the chosen backup, waiting for confirmation. */
  const [pending, setPending] = useState<string | null>(null);
  const [clearing, setClearing] = useState(false);
  const { medications } = state.data, { readings, feelings, visits, notes } = state.journal;
  const hasData = [medications, readings, feelings, visits, notes].some((list) => list.length > 0);

  const restore = (content: string) => {
    setPending(null);
    setMessage(session.restore(content) ? { tone: "success", text: s.restored } : { tone: "error", text: s.restoreBad });
  };
  const choose = async () => {
    const file = await pickFile("application/json,.json");
    if (!file) return;
    const content = await readText(file);
    if (hasData) setPending(content); else restore(content);
  };
  const backup = async () => {
    const name = `medifacil-${state.now.toISOString().slice(0, 10)}.json`;
    await saveFile(name, "application/json", buildBackup({ ...state.data, journal: state.journal }, state.now));
    setMessage({ tone: "success", text: s.saved(name) });
  };
  return (
    <Page title={t.menu.data} text={s.local} testID="data">
      <Card>
        <Button title={s.backup} icon="clipboard" onPress={() => void backup()} disabled={!hasData || state.sample} testID="backup" />
        {canPickFiles && <Button title={s.restore} icon="undo" onPress={() => void choose()} testID="restore" />}
        {pending !== null && <Confirm question={s.restoreQuestion} yes={s.restoreYes} onYes={() => restore(pending)} onNo={() => setPending(null)} testID="confirm-restore" />}
        {message && <Notice tone={message.tone} testID="data-message">{message.text}</Notice>}
      </Card>
      {clearing
        ? <Confirm question={s.clearQuestion} yes={s.clearYes} onYes={() => { session.clear(); setClearing(false); }} onNo={() => setClearing(false)} testID="confirm-clear" />
        : <Button title={s.clear} kind="danger" icon="trash" onPress={() => setClearing(true)} disabled={!hasData} testID="clear" />}
    </Page>
  );
}

/** Video of the app in use, and the same steps as text. */
export function HowPage() {
  const { session, state, t } = useUi();
  return (
    <Page title={t.settings.help} text={t.settings.helpText} testID="help">
      <HowVideo lang={state.preferences.lang} label={t.settings.play} />
      <Card>{t.intro.steps.map((step) => <View key={step.title}><Heading level={3}>{step.title}</Heading><Body muted>{step.text}</Body></View>)}</Card>
      <Button title={t.settings.intro} onPress={() => session.setPreferences({ introSeen: false })} testID="view-intro" />
    </Page>
  );
}

export function AboutPage() {
  const { t } = useUi();
  const s = t.settings;
  return (
    <Page title={s.about} testID="about">
      <Card><Body>{t.disclaimer}</Body></Card>
      <Card>
        <Body muted>{s.catalogue(CATALOGUE.stats.ingredients, CATALOGUE.version)}</Body>
        <Body muted>{s.photos(PILLS_META.stats.pills, PILLS_META.version)}</Body>
      </Card>
      <View style={styles.row}>
        <Button title={t.menu.quality} icon="progress" onPress={openQuality} testID="open-quality" />
        <Button title={s.privacy} icon="shield" onPress={openPrivacy} testID="open-privacy" />
      </View>
    </Page>
  );
}

const styles = StyleSheet.create({ row: { flexDirection: "row", flexWrap: "wrap", gap: 10 } });
