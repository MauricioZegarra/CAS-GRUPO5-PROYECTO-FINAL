// Composition of the app: real device services go into the session, and the session into the screens.
import React, { useEffect, useRef, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useFonts } from "expo-font";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { createSession } from "./src/application/session.ts";
// Platform files: Metro picks the .web.ts version in the browser.
import { reminders } from "./src/notifications";
import { repository } from "./src/storage/repository";
import { Doctor, Leaves, Wordmark } from "./src/ui/Art.tsx";
import { Body, Button, Notice, useWide } from "./src/ui/components.tsx";
import type { IconName } from "./src/ui/icons.tsx";
import { Icon } from "./src/ui/icons.tsx";
import { IntroScreen } from "./src/ui/IntroScreen.tsx";
import { MedicineForm } from "./src/ui/MedicineForm.tsx";
import { MedicinesScreen } from "./src/ui/MedicinesScreen.tsx";
import { ProgressScreen } from "./src/ui/ProgressScreen.tsx";
import type { Scale } from "./src/ui/settings.tsx";
import { UiProvider, useStyles, useUi } from "./src/ui/settings.tsx";
import { SettingsScreen } from "./src/ui/SettingsScreen.tsx";
import type { Palette } from "./src/ui/theme.ts";
import { FONT } from "./src/ui/theme.ts";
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
    [FONT.bold]: require("./assets/fonts/Nunito-Bold.ttf"),
    [FONT.heavy]: require("./assets/fonts/Nunito-ExtraBold.ttf"),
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
  const { state: { preferences: p, data }, colors: c, t } = useUi();
  const s = useStyles(makeStyles);
  const wide = useWide();
  const [tab, setTab] = useState<Tab>("today");
  const [form, setForm] = useState<Form>(null);
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);

  // Screen readers and the browser need the language of the page and the title of the section.
  useEffect(() => {
    if (!globalThis.document) return;
    document.documentElement.lang = p.lang;
    document.documentElement.style.colorScheme = p.theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", c.heroTop);
    document.title = `${t.tabs[tab]} - MediFácil`;
  }, [p.lang, p.theme, c.heroTop, tab, t]);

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
  const banners = <Banners />;

  const nav = wide ? (
    <View role="navigation" aria-label={t.navigation} style={s.rail} testID="tab-bar">
      <View style={s.brand}><Wordmark onHero /></View>
      {TABS.map((name) => <NavItem key={name} name={name} active={tab === name} wide onPress={() => go(name)} />)}
      <Pressable onPress={add} role="button" aria-label={t.medicines.add} testID="nav-add" style={({ pressed }) => [s.railAdd, pressed && s.pressed]}>
        <Icon name="plus" size={24} color={ADD_INK} weight={3} /><Text style={s.railAddText}>{t.medicines.add}</Text>
      </Pressable>
      <View style={s.railArt} aria-hidden><Leaves width={110} tone="mint" style={s.railLeaf} /><Doctor width={176} /></View>
    </View>
  ) : (
    <View role="navigation" aria-label={t.navigation} style={s.bar} testID="tab-bar">
      {TABS.slice(0, 2).map((name) => <NavItem key={name} name={name} active={tab === name} onPress={() => go(name)} />)}
      <Pressable onPress={add} role="button" aria-label={t.medicines.add} testID="nav-add" style={({ pressed }) => [s.add, pressed && s.pressed]}>
        <Icon name="plus" size={32} color={ADD_INK} weight={3.2} />
      </Pressable>
      {TABS.slice(2).map((name) => <NavItem key={name} name={name} active={tab === name} onPress={() => go(name)} />)}
    </View>
  );
  if (!p.introSeen) {
    return (
      <SafeAreaView style={s.app} edges={["top", "bottom"]}>
        <StatusBar style={p.theme === "dark" ? "light" : "dark"} />
        <ScrollView><View role="main"><IntroScreen onAdd={() => leaveIntro({ editing: null })} onExplore={() => { session.loadSamples(); leaveIntro(null); }} /></View></ScrollView>
      </SafeAreaView>
    );
  }
  return (
    <SafeAreaView style={[s.app, !wide && s.appHero]} edges={["top"]}>
      <StatusBar style="light" />
      <View style={[s.body, wide && s.bodyWide]}>
        {wide && nav}
        <ScrollView ref={scroll} style={s.scroll} contentContainerStyle={wide ? s.contentWide : s.content} keyboardShouldPersistTaps="handled">
          <View role="main" style={s.main}>
            {tab === "today" && <TodayScreen onAdd={add} banners={banners} />}
            {tab === "medicines" && !form && <MedicinesScreen onAdd={add} onEdit={(id) => go("medicines", { editing: id })} banners={banners} />}
            {tab === "medicines" && form && (
              <MedicineForm key={form.editing ?? "new"} editing={data.medications.find((m) => m.id === form.editing)}
                onClose={(saved) => go(saved && form.editing === null ? "today" : "medicines")} />
            )}
            {tab === "progress" && <ProgressScreen banners={banners} />}
            {tab === "settings" && <SettingsScreen banners={banners} />}
          </View>
        </ScrollView>
        {!wide && <SafeAreaView edges={["bottom"]} style={s.barArea}>{nav}</SafeAreaView>}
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
          <View style={s.bannerText}><Body>{t.sample.banner}</Body></View>
          <Button title={t.sample.clear} kind="primary" onPress={() => session.clear()} testID="clear-samples" />
        </Notice>
      )}
      {silent && (
        <Notice tone="info" inline testID="silent-banner">
          <View style={s.bannerText}><Body>{t.access[access]}</Body></View>
          {access === "unknown" && <Button title={t.access.ask} kind="primary" onPress={() => void session.askForReminders()} testID="banner-ask" />}
        </Notice>
      )}
    </View>
  );
}

function NavItem({ name, active, wide = false, onPress }: { name: Tab; active: boolean; wide?: boolean; onPress: () => void }) {
  const { colors: c, t } = useUi();
  const s = useStyles(makeStyles);
  const color = wide ? (active ? c.heroTop : c.onHero) : active ? c.primary : c.muted;
  return (
    <Pressable onPress={onPress} role="link" aria-label={t.tabs[name]} aria-current={active ? "page" : undefined} testID={`tab-${name}`}
      style={({ pressed }) => [wide ? s.railItem : s.barItem, wide && active && s.railActive, pressed && s.pressed]}>
      <View style={!wide && [s.barIcon, active && s.barIconOn]}><Icon name={name} size={26} color={wide && active ? RAIL_INK : color} weight={active ? 2.6 : 2} /></View>
      <Text style={[wide ? s.railText : s.barText, { color: wide && active ? RAIL_INK : color }]}>{t.tabs[name]}</Text>
    </Pressable>
  );
}

/** Ink over the coral button and over the white pill: the same in both themes. */
const ADD_INK = "#12304A";
const RAIL_INK = "#005A55";

const makeStyles = (c: Palette, f: Scale) => StyleSheet.create({
  app: { flex: 1, backgroundColor: c.bg },
  appHero: { backgroundColor: c.heroTop },
  body: { flex: 1, backgroundColor: c.bg },
  bodyWide: { flexDirection: "row", padding: 18, gap: 18 },
  scroll: { flex: 1 },
  content: { flexGrow: 1, paddingBottom: 28 },
  contentWide: { flexGrow: 1, paddingBottom: 24 },
  main: { width: "100%", flexGrow: 1 },
  banners: { gap: 10 },
  bannerText: { flexShrink: 1 },
  barArea: { backgroundColor: c.surface },
  bar: { flexDirection: "row", alignItems: "center", backgroundColor: c.surface, paddingHorizontal: 6, paddingTop: 6, paddingBottom: 8, boxShadow: "0 -4px 20px rgba(10, 60, 64, 0.10)" },
  barItem: { flex: 1, minHeight: 58, alignItems: "center", justifyContent: "center", borderRadius: 14, gap: 2 },
  barIcon: { paddingHorizontal: 14, paddingVertical: 3, borderRadius: 16 },
  barIconOn: { backgroundColor: c.primarySoft },
  barText: { fontFamily: FONT.semibold, fontSize: Math.min(15, f(14)) },
  add: { width: 64, height: 64, borderRadius: 32, marginTop: -30, marginHorizontal: 4, backgroundColor: c.coral, alignItems: "center", justifyContent: "center", borderWidth: 5, borderColor: c.surface },
  rail: { width: 252, backgroundColor: c.heroTop, borderRadius: 32, padding: 18, gap: 6, overflow: "hidden" },
  brand: { marginTop: 6, marginBottom: 24, paddingHorizontal: 4 },
  railItem: { minHeight: 56, flexDirection: "row", alignItems: "center", gap: 14, paddingHorizontal: 18, borderRadius: 28 },
  railActive: { backgroundColor: "#FFFFFF" },
  railText: { fontFamily: FONT.bold, fontSize: f(18) },
  railAdd: { minHeight: 56, marginTop: 14, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10, paddingHorizontal: 12, borderRadius: 28, backgroundColor: c.coral },
  railAddText: { fontFamily: FONT.bold, fontSize: f(17), color: ADD_INK, flexShrink: 1 },
  railArt: { marginTop: "auto", marginBottom: -20, alignItems: "center" },
  railLeaf: { position: "absolute", right: -14, bottom: 0, opacity: 0.5 },
  pressed: { opacity: 0.7 },
});
