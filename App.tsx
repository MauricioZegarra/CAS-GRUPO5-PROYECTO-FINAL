// Composition of the app: real device services go into the session, and the session into the screens.
import React, { useEffect, useRef, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { useFonts } from "expo-font";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { createSession } from "./src/application/session.ts";
// Platform files: Metro picks the .web.ts version in the browser.
import { reminders } from "./src/notifications";
import { repository } from "./src/storage/repository";
import { Button, Notice } from "./src/ui/components.tsx";
import type { IconName } from "./src/ui/icons.tsx";
import { Icon } from "./src/ui/icons.tsx";
import { IntroScreen } from "./src/ui/IntroScreen.tsx";
import { Wordmark } from "./src/ui/Logo.tsx";
import { MedicineForm } from "./src/ui/MedicineForm.tsx";
import { MedicinesScreen } from "./src/ui/MedicinesScreen.tsx";
import { ProgressScreen } from "./src/ui/ProgressScreen.tsx";
import type { Scale } from "./src/ui/settings.tsx";
import { UiProvider, useStyles, useUi } from "./src/ui/settings.tsx";
import { SettingsScreen } from "./src/ui/SettingsScreen.tsx";
import type { Palette } from "./src/ui/theme.ts";
import { FONT, WIDE } from "./src/ui/theme.ts";
import { TodayScreen } from "./src/ui/TodayScreen.tsx";

const TABS = ["today", "medicines", "progress", "settings"] as const satisfies readonly IconName[];
type Tab = (typeof TABS)[number];
/** Form open over the current section: a new medicine or the id of the one being edited. */
type Form = { editing: string | null } | null;

const REFRESH_MS = 30_000;

const session = createSession({
  repository, reminders, clock: () => new Date(), locale: Intl.DateTimeFormat().resolvedOptions().locale,
});

export default function App() {
  const [loaded, failed] = useFonts({
    [FONT.regular]: require("./assets/fonts/AtkinsonHyperlegibleNext-Regular.ttf"),
    [FONT.semibold]: require("./assets/fonts/AtkinsonHyperlegibleNext-SemiBold.ttf"),
    [FONT.heavy]: require("./assets/fonts/AtkinsonHyperlegibleNext-ExtraBold.ttf"),
  });
  useEffect(() => {
    void session.start();
    const timer = setInterval(session.tick, REFRESH_MS);
    return () => clearInterval(timer);
  }, []);

  return (
    <SafeAreaProvider>
      <UiProvider session={session}>
        {/* Without the font the app still opens, with the font of the system. */}
        {loaded || failed ? <Shell /> : null}
      </UiProvider>
    </SafeAreaProvider>
  );
}

function Shell() {
  const { state: { preferences: p, data }, t } = useUi();
  const s = useStyles(makeStyles);
  const wide = useWindowDimensions().width >= WIDE;
  const [tab, setTab] = useState<Tab>("today");
  const [form, setForm] = useState<Form>(null);
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);

  // Screen readers and the browser need the language of the page and the title of the section.
  useEffect(() => {
    if (!globalThis.document) return;
    document.documentElement.lang = p.lang;
    document.documentElement.style.colorScheme = p.theme;
    document.title = `${t.tabs[tab]} - MediFácil`;
  }, [p.lang, p.theme, tab, t]);

  const go = (next: Tab, nextForm: Form = null) => {
    setTab(next);
    setForm(nextForm);
    scroll.current?.scrollTo({ y: 0, animated: false });
  };
  const leaveIntro = (nextForm: Form) => {
    go(nextForm ? "medicines" : "today", nextForm);
    session.setPreferences({ introSeen: true });
  };
  const add = () => go("medicines", { editing: null });

  const nav = (
    <View role="navigation" aria-label={t.navigation} style={wide ? s.rail : s.bar} testID="tab-bar">
      {wide && <View style={s.brand}><Wordmark /></View>}
      {TABS.map((name) => <NavItem key={name} name={name} active={tab === name} wide={wide} onPress={() => go(name)} />)}
    </View>
  );
  return (
    <SafeAreaView style={s.app} edges={["top", "bottom"]}>
      <StatusBar style={p.theme === "dark" ? "light" : "dark"} />
      <View style={wide && p.introSeen ? s.wide : s.narrow}>
        {wide && p.introSeen && nav}
        <ScrollView ref={scroll} style={s.scroll} contentContainerStyle={[s.content, wide && s.contentWide]} keyboardShouldPersistTaps="handled">
          <View role="main" style={s.main}>
            {!p.introSeen ? <IntroScreen wide={wide} onAdd={() => leaveIntro({ editing: null })} onExplore={() => leaveIntro(null)} /> : (
              <>
                <Banners />
                {tab === "today" && <TodayScreen wide={wide} onAdd={add} />}
                {tab === "medicines" && !form && <MedicinesScreen onAdd={add} onEdit={(id) => go("medicines", { editing: id })} />}
                {tab === "medicines" && form && (
                  <MedicineForm key={form.editing ?? "new"} editing={data.medications.find((m) => m.id === form.editing)}
                    onClose={(saved) => go(saved && form.editing === null ? "today" : "medicines")} />
                )}
                {tab === "progress" && <ProgressScreen wide={wide} />}
                {tab === "settings" && <SettingsScreen />}
              </>
            )}
          </View>
        </ScrollView>
        {!wide && p.introSeen && nav}
      </View>
    </SafeAreaView>
  );
}

/** What the user must know on any section: a change that was not saved, sample data, reminders that will not sound. */
function Banners() {
  const { state: { saveFailed, sample, access, data }, t } = useUi();
  const s = useStyles(makeStyles);
  const silent = !sample && data.medications.length > 0 && (access === "unknown" || access === "denied");
  if (!saveFailed && !sample && !silent) return null;
  return (
    <View style={s.banners}>
      {saveFailed && <Notice tone="error" testID="save-failed">{t.failure}</Notice>}
      {sample && (
        <Notice tone="info" inline testID="sample-banner">
          <Text style={s.bannerText}>{t.sample.banner}</Text>
          <Button title={t.sample.clear} onPress={() => session.clear()} testID="clear-samples" />
        </Notice>
      )}
      {silent && (
        <Notice tone="info" inline testID="silent-banner">
          <Text style={s.bannerText}>{t.access[access]}</Text>
          {access === "unknown" && <Button title={t.access.ask} onPress={() => void session.askForReminders()} testID="banner-ask" />}
        </Notice>
      )}
    </View>
  );
}

function NavItem({ name, active, wide, onPress }: { name: Tab; active: boolean; wide: boolean; onPress: () => void }) {
  const { colors: c, t } = useUi();
  const s = useStyles(makeStyles);
  const color = active ? c.primary : c.muted;
  return (
    <Pressable onPress={onPress} role="link" aria-label={t.tabs[name]} aria-current={active ? "page" : undefined} testID={`tab-${name}`}
      style={({ pressed }) => [wide ? s.railItem : s.barItem, active && s.active, pressed && s.pressed]}>
      <Icon name={name} size={26} color={color} weight={active ? 2.6 : 2} />
      <Text style={[wide ? s.railText : s.barText, { color }]}>{t.tabs[name]}</Text>
    </Pressable>
  );
}

const makeStyles = (c: Palette, f: Scale) => StyleSheet.create({
  app: { flex: 1, backgroundColor: c.bg },
  narrow: { flex: 1 },
  wide: { flex: 1, flexDirection: "row" },
  scroll: { flex: 1 },
  content: { flexGrow: 1, padding: 18, paddingBottom: 40, alignItems: "center" },
  contentWide: { paddingHorizontal: 48, paddingVertical: 36 },
  main: { width: "100%", maxWidth: 1080, flexGrow: 1 },
  banners: { gap: 10, marginBottom: 20 },
  bannerText: { flexShrink: 1, fontFamily: FONT.regular, fontSize: f(17), lineHeight: f(25), color: c.ink },
  bar: { flexDirection: "row", backgroundColor: c.surface, borderTopWidth: 1, borderTopColor: c.line, paddingHorizontal: 6, paddingVertical: 6, gap: 4 },
  barItem: { flex: 1, minHeight: 58, alignItems: "center", justifyContent: "center", borderRadius: 12, gap: 2 },
  barText: { fontFamily: FONT.semibold, fontSize: f(14) },
  rail: { width: 248, backgroundColor: c.surface, borderRightWidth: 1, borderRightColor: c.line, padding: 18, gap: 6 },
  brand: { marginBottom: 22 },
  railItem: { minHeight: 54, flexDirection: "row", alignItems: "center", gap: 14, paddingHorizontal: 14, borderRadius: 12 },
  railText: { fontFamily: FONT.semibold, fontSize: f(18) },
  active: { backgroundColor: c.primarySoft },
  pressed: { opacity: 0.7 },
});
