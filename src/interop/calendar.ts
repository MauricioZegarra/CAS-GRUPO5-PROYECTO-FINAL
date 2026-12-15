// Calendar file (RFC 5545) with an alarm for every remaining dose (RF-18). It is the way to be reminded with the
// browser closed: the alarms live in the calendar of the phone, without any server.
import type { Lang } from "../i18n/texts.ts";
import { formatAmount, texts } from "../i18n/texts.ts";
import type { Medication } from "../domain/medication.ts";
import type { Dose } from "../domain/scheduler.ts";

const stamp = (d: Date) => d.toISOString().replace(/[-:]|\.\d{3}/g, "");
const escape = (s: string) => s.replace(/[\;,]/g, "\\$&").replace(/\r?\n/g, "\\n");

/** Lines longer than 75 bytes continue on the next one after a space. Never splits a character. */
function fold(line: string): string {
  const out: string[] = [];
  let part = "", size = 0;
  for (const char of line) {
    const bytes = new TextEncoder().encode(char).length;
    if (size + bytes > (out.length ? 74 : 75)) { out.push(part); part = ""; size = 0; }
    part += char;
    size += bytes;
  }
  return [...out, part].join("\r\n ");
}

/** Doses that repeat at the same time on consecutive days, as one daily event: a short file that every calendar accepts. */
function dailyRuns(doses: Dose[]): { first: Dose; count: number }[] {
  const runs = new Map<string, { first: Dose; last: Date; count: number }[]>();
  for (const d of [...doses].sort((a, b) => a.time.getTime() - b.time.getTime())) {
    const clock = `${d.time.getUTCHours()}:${d.time.getUTCMinutes()}`;
    const list = runs.get(clock) ?? [];
    const run = list.at(-1);
    if (run && d.time.getTime() - run.last.getTime() === 24 * 3_600_000) { run.last = d.time; run.count++; } else list.push({ first: d, last: d.time, count: 1 });
    runs.set(clock, list);
  }
  return [...runs.values()].flat();
}

export function buildCalendar(meds: Medication[], doses: Dose[], now: Date, lang: Lang): string {
  const t = texts(lang);
  const events = meds.flatMap((m) => {
    const future = doses.filter((d) => d.medicationId === m.id && d.status === "pending" && d.time.getTime() > now.getTime());
    const title = escape(`${m.name}, ${formatAmount(m.doseAmount, m.doseUnit, lang)}`);
    return dailyRuns(future).flatMap(({ first, count }) => [
      "BEGIN:VEVENT", `UID:${first.id}@medifacil`, `DTSTAMP:${stamp(now)}`, `DTSTART:${stamp(first.time)}`, "DURATION:PT15M",
      ...(count > 1 ? [`RRULE:FREQ=DAILY;COUNT=${count}`] : []), `SUMMARY:${title}`, `DESCRIPTION:${escape(t.disclaimer)}`, "TRANSP:TRANSPARENT",
      "BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${title}`, "TRIGGER:PT0M", "END:VALARM", "END:VEVENT",
    ]);
  });
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//MediFacil//2.0//ES", "CALSCALE:GREGORIAN", ...events, "END:VCALENDAR"].map(fold).join("\r\n") + "\r\n";
}
