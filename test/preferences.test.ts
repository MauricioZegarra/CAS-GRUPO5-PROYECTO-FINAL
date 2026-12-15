// Saved preferences (RF-09, RF-10, RF-11) and colour contrast of both modes (RF-10)
import { test } from "node:test";
import assert from "node:assert/strict";
import { defaultPreferences, parsePreferences } from "../src/domain/preferences.ts";
import { palettes, statusColors } from "../src/ui/theme.ts";
import type { Palette } from "../src/ui/theme.ts";

test("TC-95 first use: language of the device, day mode, introduction not seen", () => {
  assert.deepEqual(defaultPreferences("es-PE"), { lang: "es", theme: "light", introSeen: false, largeText: false, smartReminders: true, sounds: true, onlineVoice: false, name: "" });
  assert.equal(defaultPreferences("en-US").lang, "en");
  assert.equal(defaultPreferences("fr-FR").lang, "en");
  assert.deepEqual(parsePreferences(null, "es-PE"), defaultPreferences("es-PE"));
});

test("TC-96 saved preferences are read back and win over the device language", () => {
  const saved = { lang: "en", theme: "dark", introSeen: true, largeText: true, smartReminders: false, sounds: false, onlineVoice: true, name: "Rosa" };
  assert.deepEqual(parsePreferences(JSON.stringify(saved), "es-PE"), saved);
  const other = { lang: "es", theme: "light", introSeen: false, largeText: false, smartReminders: true, sounds: true, onlineVoice: false, name: "" };
  assert.deepEqual(parsePreferences(JSON.stringify(other), "en-US"), other);
});

test("TC-97 damaged or unknown preferences fall back to the default values", () => {
  for (const raw of ["{not json", "null", "[]", '{"lang":"xx","theme":"pink","introSeen":"yes","largeText":1,"smartReminders":"no","sounds":1,"onlineVoice":"yes","name":7}']) {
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

/** [what, foreground, background, minimum]: 4.5 for text, 3 for outlines and drawings (WCAG 2.2, 1.4.3 and 1.4.11). */
const PAIRS = (c: Palette): [string, string, string, number][] => [
  ...([["page", c.bg], ["surface", c.surface], ["quiet", c.sunken], ["info", c.primarySoft], ["warning", c.coralSoft], ["done", c.takenSoft], ["skipped", c.skippedSoft], ["error", c.missedSoft]] as const)
    .map(([name, bg]): [string, string, string, number] => [`text on ${name}`, c.ink, bg, 4.5]),
  ["muted on page", c.muted, c.bg, 4.5], ["muted on surface", c.muted, c.surface, 4.5],
  ["main button", c.onPrimary, c.primary, 4.5], ["link on page", c.primary, c.bg, 4.5], ["link on surface", c.primary, c.surface, 4.5], ["active section", c.primary, c.primarySoft, 4.5], ["muted on quiet", c.muted, c.sunken, 4.5], ["muted on info", c.muted, c.primarySoft, 4.5],
  ...[c.heroTop, c.heroEnd].flatMap((bg): [string, string, string, number][] => [["title of a header", c.onHero, bg, 4.5], ["text of a header", c.onHeroMuted, bg, 4.5], ["path of the sun", c.sun, bg, 3]]),
  ["delete button", c.missed, c.surface, 4.5], ["button of a notice", c.missed, c.missedSoft, 4.5], ["add", "#12304A", c.coral, 4.5],
  ...Object.entries(statusColors(c)).map(([k, s]): [string, string, string, number] => [`status ${k}`, s.fg, s.bg, 4.5]),
  ["field outline", c.edge, c.surface, 3], ["field outline on page", c.edge, c.bg, 3], ["ring and bars", c.primary, c.sunken, 3], ["low stock bar", c.missed, c.sunken, 3], ["curve", c.primary, c.surface, 3],
];

for (const [id, theme] of [["TC-98", "light"], ["TC-99", "dark"]] as const) {
  test(`${id} every text and outline of the ${theme} mode has enough contrast (WCAG 2.2 AA)`, () => {
    for (const [name, fg, bg, min] of PAIRS(palettes[theme])) {
      const ratio = contrast(fg, bg);
      assert.ok(ratio >= min, `${name}: ${ratio.toFixed(2)}`);
    }
  });
}
