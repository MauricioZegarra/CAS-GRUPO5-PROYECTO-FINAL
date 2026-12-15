// Tools, other people and the settings of the app: a list of doors, each one with a sentence that says what is behind
import React from "react";
import { Linking, Platform, StyleSheet, View } from "react-native";
import { WEB_ORIGIN } from "../platform/device";
import { Rosa } from "./Art.tsx";
import { TitleHero, useWide } from "./components.tsx";
import type { IconName } from "./icons.tsx";
import type { Page } from "./nav.tsx";
import { useNav } from "./nav.tsx";
import { MenuGroup, MenuRow } from "./parts.tsx";
import { useUi } from "./settings.tsx";

const openPage = (path: string) => void Linking.openURL(Platform.OS === "web" ? path : `${WEB_ORIGIN}${path}`);

type Door = [name: Extract<Page, { name: string }>["name"] & ("finder" | "box" | "notes" | "card" | "family" | "report" | "reminders" | "look" | "data" | "how" | "about"), icon: IconName, title: string, text: string];

/** Public pages: the quality evidence of this version and the privacy policy. */
export const openQuality = () => openPage("/calidad/");
export const openPrivacy = () => openPage("/privacidad/");

export function MoreScreen({ banners }: { banners: React.ReactNode }) {
  const { t } = useUi();
  const { open } = useNav();
  const wide = useWide();
  const m = t.menu;
  const groups: [string, Door[]][] = [
    [m.tools, [["finder", "camera", m.pill, t.finder.text], ["box", "box", t.box.title, t.box.text], ["notes", "bell", t.notes.title, t.notes.text]]],
    [m.people, [["card", "shield", t.card.title, t.card.text], ["family", "people", t.family.title, t.family.text], ["report", "share", m.report, m.reportText]]],
    [m.app, [["reminders", "bell", m.reminders, m.remindersText], ["look", "text", m.look, m.lookText], ["data", "clipboard", m.data, m.dataText], ["how", "play", m.how, m.howText], ["about", "user", m.about, m.aboutText]]],
  ];
  return (
    <View>
      <TitleHero title={t.sections.more.title} text={t.sections.more.text} art={<View style={styles.rosa}><Rosa width={118} /></View>} />
      <View style={styles.page}>
        {banners}
        <View style={wide ? styles.columns : styles.stack}>
          {groups.map(([title, doors]) => (
            <View key={title} style={wide && styles.column}>
              <MenuGroup title={title}>{doors.map(([name, icon, label, text]) => <MenuRow key={name} icon={icon} title={label} text={text} onPress={() => open({ name })} testID={`open-${name}`} />)}</MenuGroup>
            </View>
          ))}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { padding: 16, gap: 18, width: "100%", maxWidth: 1120, alignSelf: "center" },
  rosa: { marginBottom: -22 },
  stack: { gap: 20 },
  columns: { flexDirection: "row", gap: 20, alignItems: "flex-start" },
  column: { flex: 1 },
});
