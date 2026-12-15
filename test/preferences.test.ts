// Saved preferences (RF-09, RF-10, RF-11) and colour contrast of both modes (RF-10)
import { test } from "node:test";
import assert from "node:assert/strict";
import { defaultPreferences, parsePreferences } from "../src/domain/preferences.ts";
import { palettes, statusColors } from "../src/ui/theme.ts";
import type { Palette } from "../src/ui/theme.ts";

test("TC-95 first use: language of the device, day mode, introduction not seen", () => {
  assert.deepEqual(defaultPreferences("es-PE"), { lang: "es", theme: "light", introSeen: false });
  assert.equal(defaultPreferences("en-US").lang, "en");
  assert.equal(defaultPreferences("fr-FR").lang, "en");
  assert.deepEqual(parsePreferences(null, "es-PE"), defaultPreferences("es-PE"));
});

test("TC-96 saved preferences are read back and win over the device language", () => {
  const saved = { lang: "en", theme: "dark", introSeen: true };
  assert.deepEqual(parsePreferences(JSON.stringify(saved), "es-PE"), saved);
  const other = { lang: "es", theme: "light", introSeen: false };
  assert.deepEqual(parsePreferences(JSON.stringify(other), "en-US"), other);
});

test("TC-97 damaged or unknown preferences fall back to the default values", () => {
  for (const raw of ["{not json", "null", "[]", '{"lang":"xx","theme":"pink","introSeen":"yes"}']) {
    assert.deepEqual(parsePreferences(raw, "es-PE"), defaultPreferences("es-PE"), raw);
  }
});

/** WCAG 2.2 contrast ratio between two #RRGGBB colours. */
function contrast(a: string, b: string): number {
  const lum = (hex: string) => {
    const [r, g, bl] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
      .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

const PAIRS = (c: Palette): [string, string, string][] => [
  ["text on card", c.ink, c.card], ["text on background", c.ink, c.bg], ["text on switch", c.ink, c.track],
  ["title on card", c.title, c.card], ["title on background", c.title, c.bg],
  ["muted on card", c.muted, c.card], ["muted on background", c.muted, c.bg],
  ["accent on card", c.accent, c.card], ["active tab", c.accent, c.accentSoft], ["adherence rate", c.rate, c.card],
  ["main button", "#FFFFFF", c.primary], ["error", c.red, c.redSoft],
  ["header", c.onHeader, c.header], ["date", c.onHeaderMuted, c.header], ["UNDO", c.onHeaderAccent, c.header],
  ["language switch", c.onHeader, c.headerControl],
  ...Object.entries(statusColors(c)).map(([k, s]): [string, string, string] => [`status ${k}`, s.fg, s.bg]),
];

for (const [id, theme] of [["TC-98", "light"], ["TC-99", "dark"]] as const) {
  test(`${id} every text of the ${theme} mode has a contrast of 4.5:1 or more (WCAG 2.2 AA)`, () => {
    for (const [name, fg, bg] of PAIRS(palettes[theme])) {
      const ratio = contrast(fg, bg);
      assert.ok(ratio >= 4.5, `${name}: ${ratio.toFixed(2)}`);
    }
  });
}
