// Small pieces shared by the screens. Every control is at least 48 px high and has an accessible name.
import React from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import type { StyleProp, TextInputProps, ViewStyle } from "react-native";
import type { ViewStatus } from "../domain/tracking.ts";
import type { IconName } from "./icons.tsx";
import { Icon } from "./icons.tsx";
import type { Scale } from "./settings.tsx";
import { useStyles, useUi } from "./settings.tsx";
import type { Palette } from "./theme.ts";
import { FONT, statusColors, TOUCH } from "./theme.ts";

type ButtonKind = "primary" | "secondary" | "quiet" | "danger";

export function Button({ title, onPress, kind = "secondary", icon, hint, label, testID, disabled = false, style }: {
  title: string; onPress: () => void; kind?: ButtonKind; icon?: IconName; hint?: string; label?: string; testID?: string; disabled?: boolean; style?: StyleProp<ViewStyle>;
}) {
  const s = useStyles(makeStyles);
  const { colors: c } = useUi();
  const color = { primary: c.onPrimary, secondary: c.ink, quiet: c.primary, danger: c.missed }[kind];
  return (
    <Pressable onPress={onPress} disabled={disabled} role="button" aria-label={label ?? title} accessibilityHint={hint} aria-disabled={disabled} testID={testID}
      style={({ pressed }) => [s.button, s[kind], pressed && s.pressed, disabled && s.disabled, style]}>
      {icon && <Icon name={icon} size={22} color={color} weight={2.4} />}
      <Text style={[s.buttonText, kind === "primary" && s.primaryText, { color }]}>{title}</Text>
    </Pressable>
  );
}

/** Title of a screen (level 1) or of a section (level 2). */
export function Heading({ children, level = 2, display = false, testID }: { children: React.ReactNode; level?: 1 | 2 | 3; display?: boolean; testID?: string }) {
  const s = useStyles(makeStyles);
  return <Text role="heading" aria-level={level} testID={testID} style={[s.h2, level === 1 && s.h1, level === 3 && s.h3, display && s.display]}>{children}</Text>;
}

export function Body({ children, muted = false, small = false, testID }: { children: React.ReactNode; muted?: boolean; small?: boolean; testID?: string }) {
  const s = useStyles(makeStyles);
  return <Text testID={testID} style={[s.body, small && s.small, muted && s.muted]}>{children}</Text>;
}

export function Section({ title, children, testID }: { title?: string; children: React.ReactNode; testID?: string }) {
  const s = useStyles(makeStyles);
  return <View style={s.section} testID={testID}>{title !== undefined && <Heading>{title}</Heading>}{children}</View>;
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
      <View style={s.noticeIcon}><Icon name={NOTICE_ICON[tone]} size={22} color={color} /></View>
      <View style={[s.noticeBody, inline && s.noticeInline]}>{typeof children === "string" ? <Body>{children}</Body> : children}</View>
    </View>
  );
}

const STATUS_ICON: Record<ViewStatus, IconName | null> = { taken: "check", skipped: "dash", missed: "cross", pending: null };

/** Status of a dose: word, icon and colour, so it never depends on the colour alone. */
export function StatusTag({ status }: { status: ViewStatus }) {
  const s = useStyles(makeStyles);
  const { colors, t } = useUi();
  const { fg, bg } = statusColors(colors)[status];
  const icon = STATUS_ICON[status];
  return (
    <View style={[s.tag, { backgroundColor: bg }]}>
      {icon && <Icon name={icon} size={16} color={fg} weight={3} />}
      <Text style={[s.tagText, { color: fg }]}>{t.status[status]}</Text>
    </View>
  );
}

export function Field({ label, hint, testID, invalid = false, ...input }: { label: string; hint: string; testID: string; invalid?: boolean } & TextInputProps) {
  const s = useStyles(makeStyles);
  const { colors: c } = useUi();
  return (
    <View style={s.field}>
      <Text style={s.label}>{label}</Text>
      <TextInput {...input} style={[s.input, input.multiline && s.multiline, invalid && s.invalid]} placeholder={hint} placeholderTextColor={c.muted}
        aria-label={label} aria-invalid={invalid} testID={testID} />
    </View>
  );
}

export interface Option<T> { value: T; label: string; testID?: string }

/** One choice among a few, as a group of radio buttons. */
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
              style={({ pressed }) => [s.option, on && s.optionOn, pressed && s.pressed]}>
              <Text style={[s.optionText, on && s.optionTextOn]}>{o.label}</Text>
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
      <Text style={[s.body, s.toggleLabel]}>{label}</Text>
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
    <View role="alert" testID={testID} style={s.confirm}>
      <Heading level={3}>{question}</Heading>
      {text !== undefined && <Body>{text}</Body>}
      <View style={s.row}>
        <Button title={yes} kind={danger ? "danger" : "primary"} onPress={onYes} testID={`${testID}-yes`} />
        <Button title={t.cancel} onPress={onNo} testID={`${testID}-no`} />
      </View>
    </View>
  );
}

const makeStyles = (c: Palette, f: Scale) => StyleSheet.create({
  button: { minHeight: TOUCH, paddingHorizontal: 18, paddingVertical: 10, borderRadius: 12, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 },
  primary: { backgroundColor: c.primary, minHeight: 58 },
  secondary: { backgroundColor: c.surface, borderWidth: 1.500, borderColor: c.foilEdge },
  quiet: { backgroundColor: "transparent", paddingHorizontal: 8 },
  danger: { backgroundColor: c.surface, borderWidth: 1.500, borderColor: c.missed },
  pressed: { opacity: 0.7 },
  disabled: { opacity: 0.5 },
  buttonText: { fontFamily: FONT.semibold, fontSize: f(17), textAlign: "center", flexShrink: 1 },
  primaryText: { fontFamily: FONT.heavy, fontSize: f(20) },
  h1: { fontFamily: FONT.heavy, fontSize: f(32), lineHeight: f(38) },
  h2: { fontFamily: FONT.heavy, fontSize: f(22), lineHeight: f(28), color: c.ink },
  display: { fontSize: f(46), lineHeight: f(50), letterSpacing: -1 },
  h3: { fontFamily: FONT.semibold, fontSize: f(18), lineHeight: f(24) },
  body: { fontFamily: FONT.regular, fontSize: f(17), lineHeight: f(25), color: c.ink },
  small: { fontSize: f(15), lineHeight: f(22) },
  muted: { color: c.muted },
  section: { gap: 12, marginTop: 28 },
  notice: { flexDirection: "row", gap: 12, padding: 14, borderRadius: 12 },
  noticeIcon: { paddingTop: 2 },
  noticeBody: { flex: 1, gap: 8 },
  noticeInline: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between" },
  infoNotice: { backgroundColor: c.primarySoft },
  warningNotice: { backgroundColor: c.surface, borderWidth: 2, borderColor: c.capsule },
  errorNotice: { backgroundColor: c.missedSoft },
  successNotice: { backgroundColor: c.takenSoft },
  tag: { flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 8 },
  tagText: { fontFamily: FONT.semibold, fontSize: f(15) },
  field: { gap: 6 },
  label: { fontFamily: FONT.semibold, fontSize: f(16), color: c.ink },
  input: { minHeight: 52, borderWidth: 1.500, borderColor: c.foilEdge, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 10, fontFamily: FONT.regular, fontSize: f(18), color: c.ink, backgroundColor: c.surface },
  multiline: { minHeight: 84, textAlignVertical: "top" },
  invalid: { borderColor: c.missed, borderWidth: 2.500 },
  options: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  option: { minHeight: TOUCH, minWidth: 56, paddingHorizontal: 16, borderRadius: 10, borderWidth: 1.500, borderColor: c.foilEdge, backgroundColor: c.surface, alignItems: "center", justifyContent: "center" },
  optionOn: { backgroundColor: c.primary, borderColor: c.primary },
  optionText: { fontFamily: FONT.semibold, fontSize: f(17), color: c.ink },
  optionTextOn: { color: c.onPrimary },
  toggle: { flexDirection: "row", alignItems: "center", gap: 16, minHeight: 56 },
  toggleLabel: { flex: 1 },
  track: { width: 60, height: 34, borderRadius: 17, backgroundColor: c.surface, borderWidth: 2, borderColor: c.foilEdge, padding: 3 },
  trackOn: { backgroundColor: c.primary, borderColor: c.primary },
  thumb: { width: 24, height: 24, borderRadius: 12, backgroundColor: c.foilEdge },
  thumbOn: { backgroundColor: c.onPrimary, marginLeft: 26 },
  confirm: { gap: 10, padding: 16, borderRadius: 12, backgroundColor: c.surface, borderWidth: 2, borderColor: c.missed },
  row: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
});
