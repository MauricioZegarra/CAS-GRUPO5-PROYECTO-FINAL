import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Icon } from "./icons.tsx";
import { useSettings, useStyles } from "./settings.tsx";
import type { Palette } from "./theme.ts";

/** "lunes, 14 de diciembre" -> "Lunes, 14 de diciembre" */
const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Brand, date and the two settings that are always one tap away: language and day/night mode. */
export function Header({ now }: { now: Date }) {
  const { t, lang, theme, colors, change } = useSettings();
  const styles = useStyles(makeStyles);
  const isDark = theme === "dark";
  return (
    <View style={styles.header}>
      <View style={{ flex: 1 }}>
        <Text style={styles.brand} accessibilityRole="header">MediFácil</Text>
        <Text style={styles.date}>{capitalize(now.toLocaleDateString(t.locale, { weekday: "long", day: "numeric", month: "long" }))}</Text>
      </View>
      <Pressable testID="toggle-language" accessibilityRole="button" accessibilityLabel={t.header.toOtherLanguage}
        onPress={() => change({ lang: lang === "es" ? "en" : "es" })} style={styles.languages}>
        {(["es", "en"] as const).map((l) => (
          <View key={l} style={[styles.language, l === lang && styles.languageOn]}>
            <Text style={[styles.languageText, l === lang && styles.languageTextOn]}>{l.toUpperCase()}</Text>
          </View>
        ))}
      </Pressable>
      <Pressable testID="toggle-theme" accessibilityRole="button" accessibilityLabel={isDark ? t.header.toDay : t.header.toNight}
        onPress={() => change({ theme: isDark ? "light" : "dark" })} style={styles.round}>
        <Icon name={isDark ? "sun" : "moon"} size={22} color={colors.onHeader} />
      </Pressable>
    </View>
  );
}

const makeStyles = (c: Palette) => StyleSheet.create({
  header: { flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: c.header, paddingHorizontal: 20, paddingTop: 12, paddingBottom: 16 },
  brand: { fontSize: 28, fontWeight: "800", color: c.onHeader },
  date: { fontSize: 15, color: c.onHeaderMuted, marginTop: 2 },
  languages: { flexDirection: "row", height: 44, borderRadius: 22, padding: 4, backgroundColor: c.headerControl },
  language: { width: 36, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  languageOn: { backgroundColor: c.onHeader },
  languageText: { fontSize: 14, fontWeight: "700", color: c.onHeader },
  languageTextOn: { color: "#17324D" },
  round: { width: 44, height: 44, borderRadius: 22, backgroundColor: c.headerControl, alignItems: "center", justifyContent: "center" },
});
