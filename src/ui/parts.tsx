// Pieces of the pages: header with "back", rows that open something, large options and the − / + control.
import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import type { StyleProp, ViewStyle } from "react-native";
import { Body, Heading } from "./components.tsx";
import type { IconName } from "./icons.tsx";
import { Icon } from "./icons.tsx";
import { neat } from "./neat.ts";
import { useNav } from "./nav.tsx";
import type { Scale } from "./settings.tsx";
import { useStyles, useUi } from "./settings.tsx";
import type { Palette } from "./theme.ts";
import { FONT, RADIUS, TOUCH } from "./theme.ts";

/** A page opened from a section: how to go back, its title and one sentence that says what it is for. */
export function Page({ title, text, children, onBack, above, testID }: { title: string; text?: string; children: React.ReactNode; onBack?: () => void; above?: React.ReactNode; testID?: string }) {
  const { t, colors: c } = useUi();
  const s = useStyles(makeStyles);
  const { back } = useNav();
  return (
    <View style={s.page} testID={testID}>
      <View style={s.head}>
        <Pressable onPress={onBack ?? back} role="button" aria-label={t.back} testID="back" style={({ pressed }) => [s.back, pressed && s.pressed]}>
          <View style={s.flip}><Icon name="next" size={26} color={c.ink} weight={2.6} /></View>
        </Pressable>
        <View style={s.flex}>{above}</View>
      </View>
      <View style={s.titles}>
        <Heading level={1}>{title}</Heading>
        {text !== undefined && <Body muted>{text}</Body>}
      </View>
      {children}
    </View>
  );
}

/** A row that opens a page. The whole row is the button. */
export function MenuRow({ icon, title, text, onPress, testID, art, end }: { icon?: IconName; title: string; text?: string; onPress: () => void; testID?: string; art?: React.ReactNode; end?: React.ReactNode }) {
  const { colors: c } = useUi();
  const s = useStyles(makeStyles);
  return (
    <Pressable onPress={onPress} role="button" testID={testID} style={({ pressed }) => [s.row, pressed && s.pressed]}>
      {art ?? (icon && <View style={s.icon}><Icon name={icon} size={26} color={c.primary} weight={2.2} /></View>)}
      <View style={s.flex}>
        <Text style={s.rowTitle}>{neat(title)}</Text>
        {text !== undefined && <Body muted small>{text}</Body>}
      </View>
      {end}
      <Icon name="next" size={22} color={c.muted} weight={2.4} />
    </Pressable>
  );
}

/** Rows of the same kind, in one card with its title. */
export function MenuGroup({ title, children }: { title?: string; children: React.ReactNode }) {
  const s = useStyles(makeStyles);
  const rows = React.Children.toArray(children);
  return (
    <View style={s.groupBox}>
      {title !== undefined && <Heading>{title}</Heading>}
      <View style={s.group}>{rows.map((row, i) => <View key={i} style={i > 0 && s.line}>{row}</View>)}</View>
    </View>
  );
}

/** One answer of a question, with its drawing. Used as a radio button or, with `multi`, as a check box. */
export function BigOption({ title, text, on, onPress, icon, art, multi = false, testID, style }: {
  title: string; text?: string; on: boolean; onPress: () => void; icon?: IconName; art?: React.ReactNode; multi?: boolean; testID?: string; style?: StyleProp<ViewStyle>;
}) {
  const { colors: c } = useUi();
  const s = useStyles(makeStyles);
  return (
    <Pressable onPress={onPress} role={multi ? "checkbox" : "radio"} aria-checked={on} aria-label={text === undefined ? title : `${title}, ${text}`} testID={testID} style={({ pressed }) => [s.option, on && s.optionOn, pressed && s.pressed, style]}>
      {art ?? (icon && <View style={[s.icon, on && s.iconOn]}><Icon name={icon} size={26} color={on ? c.onPrimary : c.primary} weight={2.2} /></View>)}
      <View style={s.flex}>
        <Text style={s.rowTitle}>{neat(title)}</Text>
        {text !== undefined && <Body muted small>{text}</Body>}
      </View>
      <View style={[s.mark, multi && s.markSquare, on && s.markOn]}>{on && <Icon name="check" size={18} color={c.onPrimary} weight={3.6} />}</View>
    </Pressable>
  );
}

/** A number changed with two large buttons, so nobody has to open the keyboard. */
export function Counter({ value, label, unit, less, more, onLess, onMore, testID, canLess = true, canMore = true }: {
  value: string; label: string; unit?: string; less: string; more: string; onLess: () => void; onMore: () => void; testID: string; canLess?: boolean; canMore?: boolean;
}) {
  const { colors: c } = useUi();
  const s = useStyles(makeStyles);
  const button = (icon: "dash" | "plus", name: string, onPress: () => void, can: boolean) => (
    <Pressable onPress={onPress} disabled={!can} role="button" aria-label={`${name}: ${label}`} aria-disabled={!can} testID={`${testID}-${icon === "plus" ? "more" : "less"}`} style={({ pressed }) => [s.round, !can && s.off, pressed && s.pressed]}>
      <Icon name={icon} size={30} color={c.onPrimary} weight={3.2} />
    </Pressable>
  );
  return (
    <View style={s.counter}>
      {button("dash", less, onLess, canLess)}
      <View style={s.count} role="status" aria-label={`${label}: ${value} ${unit ?? ""}`.trim()}>
        <Text style={s.number} testID={testID}>{value}</Text>
        {unit !== undefined && <Text style={s.unit}>{unit}</Text>}
      </View>
      {button("plus", more, onMore, canMore)}
    </View>
  );
}

const makeStyles = (c: Palette, f: Scale) => StyleSheet.create({
  flex: { flex: 1 },
  page: { padding: 16, gap: 18, width: "100%", maxWidth: 760, alignSelf: "center" },
  head: { flexDirection: "row", alignItems: "center", gap: 14 },
  back: { width: 52, height: 52, borderRadius: 26, backgroundColor: c.surface, alignItems: "center", justifyContent: "center", boxShadow: "0 2px 10px rgba(10, 60, 64, 0.10)" },
  flip: { transform: [{ rotate: "180deg" }] },
  titles: { gap: 4, paddingHorizontal: 4 },
  pressed: { opacity: 0.7 },
  groupBox: { gap: 10 },
  group: { backgroundColor: c.surface, borderRadius: RADIUS.card, paddingHorizontal: 16, boxShadow: "0 6px 24px rgba(10, 60, 64, 0.07)" },
  line: { borderTopWidth: 1, borderTopColor: c.line },
  row: { flexDirection: "row", alignItems: "center", gap: 14, minHeight: 74, paddingVertical: 10 },
  rowTitle: { fontFamily: FONT.bold, fontSize: f(18), lineHeight: f(24), color: c.ink },
  icon: { width: 50, height: 50, borderRadius: 16, backgroundColor: c.primarySoft, alignItems: "center", justifyContent: "center" },
  iconOn: { backgroundColor: c.primary },
  option: { flexDirection: "row", alignItems: "center", gap: 14, minHeight: 76, padding: 13, borderRadius: 20, borderWidth: 2, borderColor: c.line, backgroundColor: c.surface },
  optionOn: { borderColor: c.primary, backgroundColor: c.primarySoft },
  mark: { width: 30, height: 30, borderRadius: 15, borderWidth: 2, borderColor: c.edge, alignItems: "center", justifyContent: "center" },
  markSquare: { borderRadius: 9 },
  markOn: { backgroundColor: c.primary, borderColor: c.primary },
  counter: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 12, paddingVertical: 6 },
  round: { width: Math.max(TOUCH, 66), height: 66, borderRadius: 33, backgroundColor: c.primary, alignItems: "center", justifyContent: "center" },
  off: { opacity: 0.35 },
  count: { flexGrow: 1, flexShrink: 1, maxWidth: 160, alignItems: "center" },
  number: { fontFamily: FONT.heavy, fontSize: f(54), lineHeight: f(62), color: c.ink },
  unit: { fontFamily: FONT.semibold, fontSize: f(17), color: c.muted },
});
