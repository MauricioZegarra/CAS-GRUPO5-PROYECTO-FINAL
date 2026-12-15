// Small pieces shared by the screens. Every control is at least 48 px high and has an accessible name.
import { LinearGradient } from "expo-linear-gradient";
import React from "react";
import { Pressable, StyleSheet, Text, TextInput, useWindowDimensions, View } from "react-native";
import type { StyleProp, TextInputProps, ViewStyle } from "react-native";
import type { ViewStatus } from "../domain/tracking.ts";
import type { IconName } from "./icons.tsx";
import { Icon } from "./icons.tsx";
import { neat } from "./neat.ts";
import type { Scale } from "./settings.tsx";
import { useStyles, useUi } from "./settings.tsx";
import type { Palette } from "./theme.ts";
import { FONT, RADIUS, statusColors, TOUCH, WIDE } from "./theme.ts";

export const useWide = () => useWindowDimensions().width >= WIDE;

type ButtonKind = "primary" | "secondary" | "quiet" | "danger";

export function Button({ title, onPress, kind = "secondary", icon, hint, label, testID, disabled = false, big = false, style }: {
  title: string; onPress: () => void; kind?: ButtonKind; icon?: IconName; hint?: string; label?: string; testID?: string; disabled?: boolean; big?: boolean; style?: StyleProp<ViewStyle>;
}) {
  const s = useStyles(makeStyles);
  const { colors: c } = useUi();
  const color = { primary: c.onPrimary, secondary: c.primary, quiet: c.primary, danger: c.missed }[kind];
  return (
    <Pressable onPress={onPress} disabled={disabled} role="button" aria-label={label ?? title} accessibilityHint={hint} aria-disabled={disabled} testID={testID}
      style={({ pressed }) => [s.button, s[kind], big && s.big, pressed && s.pressed, disabled && s.disabled, style]}>
      {icon && <Icon name={icon} size={big ? 28 : 22} color={color} weight={big ? 3 : 2.2} />}
      <Text style={[s.buttonText, big && s.bigText, kind === "quiet" && s.quietText, { color }]}>{title}</Text>
    </Pressable>
  );
}

/** Button with the icon over a short word, for secondary actions side by side. */
export function IconButton({ title, icon, label, onPress, testID }: { title: string; icon: IconName; label?: string; onPress: () => void; testID: string }) {
  const s = useStyles(makeStyles);
  const { colors: c } = useUi();
  return (
    <Pressable onPress={onPress} role="button" aria-label={label ?? title} testID={testID} style={({ pressed }) => [s.iconButton, pressed && s.pressed]}>
      <View style={s.iconCircle}><Icon name={icon} size={24} color={c.primary} weight={2.2} /></View>
      <Text style={s.iconText}>{title}</Text>
    </Pressable>
  );
}

/** Title of a screen (level 1), of a card (level 2) or inside a card (level 3). */
export function Heading({ children, level = 2, display = false, onHero = false, testID }: { children: React.ReactNode; level?: 1 | 2 | 3; display?: boolean; onHero?: boolean; testID?: string }) {
  const s = useStyles(makeStyles);
  return <Text role="heading" aria-level={level} testID={testID} style={[s.h2, level === 1 && s.h1, level === 3 && s.h3, display && s.display, onHero && s.onHero]}>{typeof children === "string" ? neat(children) : children}</Text>;
}

export function Body({ children, muted = false, small = false, onHero = false, testID }: { children: React.ReactNode; muted?: boolean; small?: boolean; onHero?: boolean; testID?: string }) {
  const s = useStyles(makeStyles);
  return <Text testID={testID} style={[s.body, small && s.small, muted && s.muted, onHero && s.onHeroMuted]}>{typeof children === "string" ? neat(children) : children}</Text>;
}

/** Teal header of a screen. Full width on a phone, rounded panel on a wide screen. */
export function Hero({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  const s = useStyles(makeStyles);
  const { colors: c } = useUi();
  const wide = useWide();
  return (
    <LinearGradient colors={[c.heroTop, c.heroEnd]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[s.hero, wide && s.heroWide]}>
      <View style={[s.heroInner, style]}>{children}</View>
    </LinearGradient>
  );
}

/** Header of the secondary screens: title, one line and a drawing at the right. */
export function TitleHero({ title, text, art }: { title: string; text?: string; art?: React.ReactNode }) {
  const s = useStyles(makeStyles);
  return (
    <Hero>
      <View style={s.titleRow}>
        <View style={s.titleText}>
          <Heading level={1} onHero>{title}</Heading>
          {text !== undefined && <Body onHero>{text}</Body>}
        </View>
        {art}
      </View>
    </Hero>
  );
}

export function Card({ title, icon, children, testID, style }: { title?: string; icon?: IconName; children: React.ReactNode; testID?: string; style?: StyleProp<ViewStyle> }) {
  const s = useStyles(makeStyles);
  const { colors: c } = useUi();
  return (
    <View style={[s.card, style]} testID={testID}>
      {title !== undefined && (
        <View style={s.cardHead}>
          {icon && <View style={s.cardIcon}><Icon name={icon} size={22} color={c.primary} weight={2.2} /></View>}
          <View style={s.flex}><Heading>{title}</Heading></View>
        </View>
      )}
      {children}
    </View>
  );
}

const NOTICE_ICON: Record<NoticeTone, IconName> = { info: "bell", warning: "warning", error: "warning", success: "check" };
type NoticeTone = "info" | "warning" | "error" | "success";

/** Message that needs the attention of the user. Errors are announced at once by screen readers. */
export function Notice({ tone, children, testID, inline = false }: { tone: NoticeTone; children: React.ReactNode; testID?: string; inline?: boolean }) {
  const s = useStyles(makeStyles);
  const { colors: c } = useUi();
  const color = { info: c.primary, warning: c.ink, error: c.missed, success: c.taken }[tone];
  return (
    <View role={tone === "error" ? "alert" : "status"} testID={testID} style={[s.notice, s[`${tone}Notice`]]}>
      <View style={s.noticeIcon}><Icon name={NOTICE_ICON[tone]} size={22} color={color} weight={2.4} /></View>
      <View style={[s.noticeBody, inline && s.noticeInline]}>{typeof children === "string" ? <Body>{children}</Body> : children}</View>
    </View>
  );
}

const STATUS_ICON: Record<ViewStatus, IconName> = { taken: "check", skipped: "dash", missed: "cross", pending: "clock" };

/** Status of a dose: word, icon and colour, so it never depends on the colour alone. */
export function StatusTag({ status }: { status: ViewStatus }) {
  const s = useStyles(makeStyles);
  const { colors, t } = useUi();
  const { fg, bg } = statusColors(colors)[status];
  return (
    <View style={[s.tag, { backgroundColor: bg }]}>
      <Icon name={STATUS_ICON[status]} size={16} color={fg} weight={3} />
      <Text style={[s.tagText, { color: fg }]}>{t.status[status]}</Text>
    </View>
  );
}

export function Field({ label, hint, testID, invalid = false, showLabel = true, ...input }: { label: string; hint: string; testID: string; invalid?: boolean; showLabel?: boolean } & TextInputProps) {
  const s = useStyles(makeStyles);
  const { colors: c } = useUi();
  return (
    <View style={s.field}>
      {showLabel && <Text style={s.label}>{label}</Text>}
      <TextInput {...input} style={[s.input, input.multiline && s.multiline, invalid && s.invalid]} placeholder={hint} placeholderTextColor={c.muted}
        aria-label={label} aria-invalid={invalid} testID={testID} />
    </View>
  );
}

export interface Option<T> { value: T; label: string; testID?: string; art?: React.ReactNode }

/** One choice among a few, as a group of radio buttons. With `art`, each option is a tile with its drawing. */
export function Choice<T extends string>({ label, options, value, onChange, showLabel = true }: {
  label: string; options: Option<T>[]; value: T | null; onChange: (value: T) => void; showLabel?: boolean;
}) {
  const s = useStyles(makeStyles);
  return (
    <View style={s.field}>
      {showLabel && <Text style={s.label} aria-hidden>{label}</Text>}
      <View role="radiogroup" aria-label={label} style={s.options}>
        {options.map((o) => {
          const on = o.value === value;
          return (
            <Pressable key={o.value} role="radio" aria-checked={on} aria-label={o.label} testID={o.testID} onPress={() => onChange(o.value)}
              style={({ pressed }) => [s.option, o.art !== undefined && s.optionTile, on && (o.art === undefined ? s.optionOn : s.optionTileOn), pressed && s.pressed]}>
              {o.art}
              <Text style={[s.optionText, on && o.art === undefined && s.optionTextOn]}>{o.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export function Toggle({ label, value, onChange, testID }: { label: string; value: boolean; onChange: (value: boolean) => void; testID: string }) {
  const s = useStyles(makeStyles);
  return (
    <Pressable role="switch" aria-checked={value} aria-label={label} testID={testID} onPress={() => onChange(!value)} style={({ pressed }) => [s.toggle, pressed && s.pressed]}>
      <Text style={[s.body, s.flex]}>{label}</Text>
      <View style={[s.track, value && s.trackOn]}><View style={[s.thumb, value && s.thumbOn]} /></View>
    </Pressable>
  );
}

/** Question before an action that cannot be undone. */
export function Confirm({ question, text, yes, onYes, onNo, testID, danger = true }: {
  question: string; text?: string; yes: string; onYes: () => void; onNo: () => void; testID: string; danger?: boolean;
}) {
  const s = useStyles(makeStyles);
  const { t } = useUi();
  return (
    <View role="alert" testID={testID} style={[s.confirm, danger && s.confirmDanger]}>
      <Heading level={3}>{question}</Heading>
      {text !== undefined && <Body>{text}</Body>}
      <View style={s.row}>
        <Button title={yes} kind={danger ? "danger" : "primary"} onPress={onYes} testID={`${testID}-yes`} />
        <Button title={t.cancel} kind="quiet" onPress={onNo} testID={`${testID}-no`} />
      </View>
    </View>
  );
}

const makeStyles = (c: Palette, f: Scale) => StyleSheet.create({
  flex: { flex: 1 },
  button: { minHeight: TOUCH, maxWidth: "100%", paddingHorizontal: 20, paddingVertical: 11, borderRadius: RADIUS.control, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 9 },
  primary: { backgroundColor: c.primary },
  secondary: { backgroundColor: c.primarySoft },
  quiet: { backgroundColor: "transparent", paddingHorizontal: 10 },
  danger: { backgroundColor: c.missedSoft },
  big: { minHeight: 68, borderRadius: 20 },
  pressed: { opacity: 0.75, transform: [{ scale: 0.98 }] },
  disabled: { opacity: 0.5 },
  buttonText: { fontFamily: FONT.bold, fontSize: f(17), textAlign: "center", flexShrink: 1 },
  quietText: { textAlign: "left" },
  bigText: { fontFamily: FONT.heavy, fontSize: f(23) },
  iconButton: { flexGrow: 1, flexBasis: 84, alignItems: "center", gap: 6, paddingVertical: 6, borderRadius: RADIUS.control },
  iconCircle: { width: 54, height: 54, borderRadius: 27, backgroundColor: c.primarySoft, alignItems: "center", justifyContent: "center" },
  iconText: { fontFamily: FONT.semibold, fontSize: f(15), color: c.ink, textAlign: "center" },
  h1: { fontFamily: FONT.heavy, fontSize: f(30), lineHeight: f(37) },
  h2: { fontFamily: FONT.heavy, fontSize: f(21), lineHeight: f(27), color: c.ink },
  h3: { fontFamily: FONT.bold, fontSize: f(18), lineHeight: f(24) },
  display: { fontSize: f(40), lineHeight: f(46), letterSpacing: -0.6 },
  onHero: { color: c.onHero },
  body: { fontFamily: FONT.regular, fontSize: f(17), lineHeight: f(25), color: c.ink },
  small: { fontSize: f(15), lineHeight: f(22) },
  muted: { color: c.muted },
  onHeroMuted: { color: c.onHeroMuted },
  hero: { borderBottomLeftRadius: RADIUS.hero, borderBottomRightRadius: RADIUS.hero, overflow: "hidden" },
  heroWide: { borderRadius: RADIUS.hero },
  heroInner: { width: "100%", maxWidth: 1120, alignSelf: "center", padding: 20 },
  titleRow: { flexDirection: "row", alignItems: "center", gap: 16, minHeight: 96 },
  titleText: { flex: 1, gap: 4 },
  card: { backgroundColor: c.surface, borderRadius: RADIUS.card, padding: 20, gap: 14, boxShadow: "0 6px 24px rgba(10, 60, 64, 0.07)" },
  cardHead: { flexDirection: "row", alignItems: "center", gap: 12 },
  cardIcon: { width: 42, height: 42, borderRadius: 13, backgroundColor: c.primarySoft, alignItems: "center", justifyContent: "center" },
  notice: { flexDirection: "row", gap: 12, padding: 16, borderRadius: 18 },
  noticeIcon: { paddingTop: 2 },
  noticeBody: { flex: 1, gap: 8 },
  noticeInline: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between" },
  infoNotice: { backgroundColor: c.primarySoft },
  warningNotice: { backgroundColor: c.coralSoft },
  errorNotice: { backgroundColor: c.missedSoft },
  successNotice: { backgroundColor: c.takenSoft },
  tag: { flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 11, paddingVertical: 5, borderRadius: 12 },
  tagText: { fontFamily: FONT.semibold, fontSize: f(15) },
  field: { gap: 8 },
  label: { fontFamily: FONT.semibold, fontSize: f(17), color: c.ink },
  input: { minHeight: 54, borderWidth: 1.5, borderColor: c.edge, borderRadius: RADIUS.control, paddingHorizontal: 16, paddingVertical: 10, fontFamily: FONT.regular, fontSize: f(18), color: c.ink, backgroundColor: c.surface },
  multiline: { minHeight: 96, textAlignVertical: "top" },
  invalid: { borderColor: c.missed, borderWidth: 2.5 },
  options: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  option: { minHeight: TOUCH, minWidth: 56, paddingHorizontal: 16, borderRadius: RADIUS.control, borderWidth: 1.5, borderColor: c.edge, backgroundColor: c.surface, alignItems: "center", justifyContent: "center" },
  optionOn: { backgroundColor: c.primary, borderColor: c.primary },
  optionTile: { width: 104, paddingVertical: 10, paddingHorizontal: 6, gap: 6, borderRadius: 20, borderColor: c.line },
  optionTileOn: { borderColor: c.primary, borderWidth: 3, backgroundColor: c.primarySoft },
  optionText: { fontFamily: FONT.semibold, fontSize: f(16), color: c.ink, textAlign: "center" },
  optionTextOn: { color: c.onPrimary },
  toggle: { flexDirection: "row", alignItems: "center", gap: 16, minHeight: 56 },
  track: { width: 62, height: 36, borderRadius: 18, backgroundColor: c.surface, borderWidth: 2, borderColor: c.edge, padding: 3 },
  trackOn: { backgroundColor: c.primary, borderColor: c.primary },
  thumb: { width: 26, height: 26, borderRadius: 13, backgroundColor: c.edge },
  thumbOn: { backgroundColor: c.onPrimary, marginLeft: 26 },
  confirm: { gap: 10, padding: 18, borderRadius: 18, backgroundColor: c.primarySoft },
  confirmDanger: { backgroundColor: c.surface, borderWidth: 2, borderColor: c.missed },
  row: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
});
