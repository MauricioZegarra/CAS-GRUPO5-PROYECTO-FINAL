import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Pressable, ScrollView, Share, StyleSheet, Text, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import type { Medication } from "./src/domain/medication.ts";
import type { Dose } from "./src/domain/scheduler.ts";
import { buildSchedule } from "./src/domain/scheduler.ts";
import { logDoseById, snoozeDoseById, undoDoseById } from "./src/domain/tracking.ts";
import type { Preferences } from "./src/domain/preferences.ts";
import { parsePreferences } from "./src/domain/preferences.ts";
import type { AppData } from "./src/storage/types.ts";
import { buildSampleData, localizeMedications } from "./src/data/sampleData.ts";
// Platform files: Metro picks repository.web.ts / notifications.web.ts in the browser.
import { repository } from "./src/storage/repository";
import { rescheduleReminders, setupNotifications } from "./src/notifications";
import type { LastAction } from "./src/ui/TodayScreen.tsx";
import { TodayScreen } from "./src/ui/TodayScreen.tsx";
import { AddScreen } from "./src/ui/AddScreen.tsx";
import type { ShareResult } from "./src/ui/HistoryScreen.tsx";
import { HistoryScreen } from "./src/ui/HistoryScreen.tsx";
import { Header } from "./src/ui/Header.tsx";
import { Icon } from "./src/ui/icons.tsx";
import { IntroScreen } from "./src/ui/IntroScreen.tsx";
import { SplashScreen } from "./src/ui/SplashScreen.tsx";
import { SettingsProvider, useSettings, useStyles } from "./src/ui/settings.tsx";
import type { Palette } from "./src/ui/theme.ts";
import { palettes } from "./src/ui/theme.ts";

type Tab = "today" | "add" | "history";
const TABS: Tab[] = ["today", "add", "history"];

/** Seconds the UNDO option stays on screen after logging a dose (RF-07). */
const UNDO_SECONDS = 10;

/** Opens the system share sheet; in a browser without it, copies the report to the clipboard (RF-08). */
async function shareText(text: string): Promise<ShareResult> {
  try {
    await Share.share({ title: "MediFácil", message: text });
    return "shared";
  } catch {
    try {
      await globalThis.navigator?.clipboard?.writeText(text);
      return "copied";
    } catch {
      return "manual";
    }
  }
}

const deviceLocale = () => Intl.DateTimeFormat().resolvedOptions().locale;

/** Start of the app: loading screen, introduction on the first use, and then the three tabs (RF-11). */
export default function App() {
  const [preferences, setPreferences] = useState(() => parsePreferences(repository.loadPreferences(), deviceLocale()));
  const [loading, setLoading] = useState(true);
  const [firstTab, setFirstTab] = useState<Tab>("today");

  useEffect(() => repository.savePreferences(JSON.stringify(preferences)), [preferences]);
  // Screen readers and the browser need to know the language of the page.
  useEffect(() => { if (globalThis.document) globalThis.document.documentElement.lang = preferences.lang; }, [preferences.lang]);
  const change = useCallback((part: Partial<Preferences>) => setPreferences((p) => ({ ...p, ...part })), []);
  const leaveIntro = (tab: Tab) => {
    setFirstTab(tab);
    change({ introSeen: true });
  };

  return (
    <SafeAreaProvider>
      <SettingsProvider preferences={preferences} onChange={change}>
        <SafeAreaView style={{ flex: 1, backgroundColor: palettes[preferences.theme].header }} edges={["top", "bottom"]}>
          <StatusBar style="light" />
          {loading && <SplashScreen onDone={() => setLoading(false)} />}
          {!loading && !preferences.introSeen && <IntroScreen onAdd={() => leaveIntro("add")} onExplore={() => leaveIntro("today")} />}
          {!loading && preferences.introSeen && <Main firstTab={firstTab} />}
        </SafeAreaView>
      </SettingsProvider>
    </SafeAreaProvider>
  );
}

function Main({ firstTab }: { firstTab: Tab }) {
  const { lang, change } = useSettings();
  const styles = useStyles(makeStyles);
  const [data, setData] = useState<AppData>(() => repository.load());
  const [tab, setTab] = useState<Tab>(firstTab);
  const [now, setNow] = useState(() => new Date());
  const [lastAction, setLastAction] = useState<LastAction | undefined>();
  const medications = useMemo(() => localizeMedications(data.medications, lang), [data.medications, lang]);

  // Refresh "now" every 30 s so a dose turns from pending to missed on screen.
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(timer);
  }, []);

  // The UNDO banner disappears by itself.
  useEffect(() => {
    if (!lastAction) return;
    const timer = setTimeout(() => setLastAction(undefined), UNDO_SECONDS * 1000);
    return () => clearTimeout(timer);
  }, [lastAction]);

  // At start and when the language changes, so pending reminders also change language.
  useEffect(() => {
    setupNotifications(lang).then((ok) => { if (ok) rescheduleReminders(medications, data.doses, new Date(), lang); });
    // later changes of the data are handled by `update`
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lang]);

  const update = (next: AppData) => {
    setData(next);
    rescheduleReminders(localizeMedications(next.medications, lang), next.doses, new Date(), lang);
  };

  /** Saves the changed dose and refreshes the screen and the reminders. */
  const applyDoseChange = (doses: Dose[], id: string) => {
    const changed = doses.find((d) => d.id === id);
    if (changed) repository.updateDose(changed);
    update({ ...data, doses });
  };

  const addMedication = (med: Medication) => {
    const doses = buildSchedule(med, new Date());
    repository.addMedication(med, doses);
    update({ medications: [...data.medications, med], doses: [...data.doses, ...doses] });
    goTo("today");
  };

  /** Fills the database with demo medicines; names already saved are not added again. */
  const loadSamples = () => {
    const sample = buildSampleData(new Date(), data.medications.map((m) => m.name));
    for (const med of sample.medications) {
      repository.addMedication(med, sample.doses.filter((d) => d.medicationId === med.id));
    }
    update({ medications: [...data.medications, ...sample.medications], doses: [...data.doses, ...sample.doses] });
    setTab("today");
  };

  const logDose = (doseId: string, status: "taken" | "skipped") => {
    applyDoseChange(logDoseById(data.doses, doseId, status), doseId);
    setLastAction({ doseId, status });
  };

  const snooze = (doseId: string) => {
    applyDoseChange(snoozeDoseById(data.doses, doseId, new Date()), doseId);
    setLastAction(undefined);
  };

  const undo = (doseId: string) => {
    applyDoseChange(undoDoseById(data.doses, doseId), doseId);
    setLastAction(undefined);
  };

  const removeMedication = (id: string) => {
    repository.removeMedication(id);
    update({
      medications: data.medications.filter((m) => m.id !== id),
      doses: data.doses.filter((d) => d.medicationId !== id),
    });
  };

  const goTo = (next: Tab) => {
    setLastAction(undefined);
    setTab(next);
  };

  return (
    <View style={styles.root}>
      <Header now={now} />
      <ScrollView key={tab} style={styles.scroll} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {tab === "today" && (
          <TodayScreen medications={medications} doses={data.doses} now={now} lastAction={lastAction}
            onLog={logDose} onSnooze={snooze} onUndo={undo} onAdd={() => goTo("add")} onLoadSamples={loadSamples} />
        )}
        {tab === "add" && <AddScreen onSave={addMedication} />}
        {tab === "history" && (
          <HistoryScreen medications={medications} doses={data.doses} now={now} onRemove={removeMedication}
            onLoadSamples={loadSamples} onShowIntro={() => change({ introSeen: false })} onShare={shareText} />
        )}
      </ScrollView>
      <TabBar tab={tab} onChange={goTo} />
    </View>
  );
}

function TabBar({ tab, onChange }: { tab: Tab; onChange: (tab: Tab) => void }) {
  const { t, colors } = useSettings();
  const styles = useStyles(makeStyles);
  return (
    <View style={styles.tabs} accessibilityRole="tablist" testID="tab-bar">
      {TABS.map((key) => {
        const active = key === tab;
        return (
          <Pressable key={key} accessibilityRole="tab" accessibilityState={{ selected: active }} aria-selected={active}
            testID={`tab-${key}`} onPress={() => onChange(key)} style={[styles.tab, active && styles.tabActive]}>
            <Icon name={key} size={22} color={active ? colors.accent : colors.muted} />
            <Text style={[styles.tabText, active && styles.tabTextActive]}>{t.tabs[key]}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const makeStyles = (c: Palette) => StyleSheet.create({
  root: { flex: 1 },
  scroll: { flex: 1, backgroundColor: c.bg },
  content: { padding: 16, paddingBottom: 32, flexGrow: 1 },
  tabs: { flexDirection: "row", backgroundColor: c.card, borderTopWidth: 1, borderTopColor: c.line, padding: 8, gap: 8 },
  tab: { flex: 1, paddingVertical: 8, borderRadius: 12, alignItems: "center", gap: 2 },
  tabActive: { backgroundColor: c.accentSoft },
  tabText: { fontSize: 14, fontWeight: "700", color: c.muted },
  tabTextActive: { color: c.accent },
});
