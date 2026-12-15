// One page for the appointment, to print or to save as PDF (RF-08): four weeks of doses, measurements and the questions of the person.
// Everything that a person wrote goes through `safe`, so a name can never become part of the page.
import { planText, readingText } from "../domain/describe.ts";
import type { Journal } from "../domain/journal.ts";
import { nextVisits, READING_KINDS, readingsOf } from "../domain/journal.ts";
import type { Medication } from "../domain/medication.ts";
import type { Dose } from "../domain/scheduler.ts";
import { DAY_MS } from "../domain/scheduler.ts";
import { adherenceAt, adherenceByMedication, dailyAdherence, summarize } from "../domain/tracking.ts";
import type { Lang, Texts } from "../i18n/texts.ts";
import { texts } from "../i18n/texts.ts";

const DAYS = 28;
const ESCAPE: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
export const safe = (text: string): string => text.replace(/[&<>"']/g, (c) => ESCAPE[c]);

interface Source { medications: Medication[]; doses: Dose[]; journal: Journal; now: Date; sample: boolean; lang: Lang }

/** One bar per day. The grey line is the day without doses. */
function chart(doses: Dose[], now: Date): string {
  const days = dailyAdherence(doses, now, DAYS);
  const bars = days.map((d, i) => d.rate === null ? `<rect x="${i * 20 + 2}" y="98" width="14" height="2" fill="#CFE2DF"/>` : `<rect x="${i * 20 + 2}" y="${100 - Math.max(2, d.rate)}" width="14" height="${Math.max(2, d.rate)}" fill="#00766F"/>`);
  return `<svg viewBox="0 0 560 120" width="100%" role="img"><line x1="0" x2="560" y1="100" y2="100" stroke="#64808A"/>${bars.join("")}${days.map((d, i) => i % 7 === 0 ? `<text x="${i * 20 + 2}" y="116" font-size="11" fill="#45606E">${d.day.getDate()}/${d.day.getMonth() + 1}</text>` : "").join("")}</svg>`;
}

function measures(journal: Journal, now: Date, t: Texts): string {
  const rows = READING_KINDS.flatMap((kind) => {
    const list = readingsOf(journal, kind).filter((r) => now.getTime() - r.at < DAYS * DAY_MS).sort((a, b) => a.value - b.value);
    return list.length === 0 ? [] : [`<tr><td>${t.health.kinds[kind]}</td><td>${t.print.range(list.length, readingText(list[0], t), readingText(list.at(-1)!, t))}</td></tr>`];
  });
  return rows.length === 0 ? "" : `<h2>${t.print.readings}</h2><table>${rows.join("")}</table>`;
}

export function reportPage({ medications, doses, journal, now, sample, lang }: Source): string {
  const t = texts(lang), recent = doses.filter((d) => now.getTime() - d.time.getTime() < DAYS * DAY_MS && d.time <= now);
  const s = summarize(recent, now), rates = new Map(adherenceByMedication(medications, recent, now).map((m) => [m.medicationId, m]));
  const date = (d: Date) => d.toLocaleDateString(t.locale, { day: "numeric", month: "long", year: "numeric" });
  const rows = medications.map((m) => {
    const r = rates.get(m.id);
    return `<tr><td>${safe(m.name)}</td><td>${safe(planText(m, t, lang))}</td><td>${r?.rate === null || r === undefined ? "-" : `${r.rate} % (${t.progress.medicine(r.taken, r.due)})`}</td></tr>`;
  });
  const questions = nextVisits(journal, now).flatMap((v) => v.questions).map((q) => `<li>${safe(q)}</li>`);
  return `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><title>${t.report.title}</title><style>
@page{margin:16mm}body{font:14px/1.5 Arial,Helvetica,sans-serif;color:#12304A;margin:0}h1{font-size:22px;margin:0 0 4px}h2{font-size:16px;margin:20px 0 6px;color:#00766F}
table{width:100%;border-collapse:collapse}td{padding:7px 8px;border-bottom:1px solid #CFE2DF;vertical-align:top}.sample{border:2px solid #B02E26;color:#B02E26;padding:8px;font-weight:bold}.small{color:#45606E;font-size:12px;margin-top:22px}
</style></head><body>${sample ? `<p class="sample">${t.report.sample}</p>` : ""}<h1>${t.report.title}</h1><p>${t.report.period(date(new Date(now.getTime() - DAYS * DAY_MS)), date(now), DAYS)}</p>
<h2>${t.progress.adherence}</h2><p>${t.report.overall(adherenceAt(recent, now), s.taken, s.skipped, s.missed)}</p>${chart(doses, now)}
<h2>${t.medicines.title}</h2><table>${rows.join("")}</table>${measures(journal, now, t)}${questions.length > 0 ? `<h2>${t.print.questions}</h2><ul>${questions.join("")}</ul>` : ""}
<p class="small">${t.report.disclaimer}</p></body></html>`;
}
