// Emergency card as plain text for the QR code (RF-30): any camera shows it, without internet and without this app.
import type { EmergencyCard } from "../domain/journal.ts";
import type { Medication } from "../domain/medication.ts";
import type { Texts } from "../i18n/texts.ts";

/** A QR code with more text needs a better camera. The medicines are the part that can grow, so they are the part that is cut. */
export const CARD_MAX = 700;

export function cardText(card: EmergencyCard, meds: Pick<Medication, "name">[], t: Texts): string {
  const line = (label: string, value: string) => value === "" ? [] : [`${label}: ${value}`];
  const before = [t.card.heading, ...line(t.card.name, card.name), ...line(t.card.blood, card.blood), ...line(t.card.allergies, card.allergies), ...line(t.card.conditions, card.conditions)];
  const after = [...line(t.card.contact, [card.contact, card.phone].filter((x) => x !== "").join(" "))];
  const free = CARD_MAX - [...before, ...after].join("\n").length - t.card.meds.length - 8;
  let names = meds.map((m) => m.name).join(", ");
  if (names.length > free) names = `${names.slice(0, Math.max(0, free))}...`;
  return [...before, ...line(t.card.meds, names), ...after].join("\n");
}
