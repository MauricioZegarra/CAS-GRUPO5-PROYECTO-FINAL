// Adherence as an HL7 FHIR R4 document bundle (RF-19), so a clinical system can read it without retyping.
// The patient is not identified: the app does not know who uses it.
import type { Medication } from "../domain/medication.ts";
import type { Dose } from "../domain/scheduler.ts";
import { logTiming } from "../domain/scheduler.ts";
import { adherenceAt, summarize, viewStatus } from "../domain/tracking.ts";
import { findIngredients } from "../knowledge/interactions.ts";

const PATIENT = { display: "Not identified by MediFácil" };
const RXNORM = "http://www.nlm.nih.gov/research/umls/rxnorm";

function concept(m: Medication) {
  const coding = findIngredients(m.name).map((i) => ({ system: RXNORM, code: i.rxcui, display: i.en }));
  return { ...(coding.length ? { coding } : {}), text: m.name };
}
const quantity = (m: Medication) => ({ value: m.doseAmount, unit: m.doseUnit });

function statement(m: Medication, doses: Dose[], now: Date) {
  const s = summarize(doses, now);
  const rate = adherenceAt(doses, now);
  const times = doses.map((d) => d.time.getTime());
  return {
    resourceType: "MedicationStatement", id: `statement-${m.id}`, status: s.pending > 0 ? "active" : "completed",
    medicationCodeableConcept: concept(m), subject: PATIENT, dateAsserted: now.toISOString(),
    ...(times.length ? { effectivePeriod: { start: new Date(Math.min(...times)).toISOString(), end: new Date(Math.max(...times)).toISOString() } } : {}),
    note: [{ text: rate === null ? "No dose was due yet." : `Adherence ${rate}% (taken ${s.taken}, skipped ${s.skipped}, missed ${s.missed}). Data entered by the patient.` }],
    dosage: [{ timing: { repeat: { frequency: 1, period: m.everyHours, periodUnit: "h" } }, doseAndRate: [{ doseQuantity: quantity(m) }] }],
  };
}

const STATUS = { taken: "completed", skipped: "not-done", missed: "not-done" } as const;
function administration(m: Medication, d: Dose, now: Date) {
  const status = viewStatus(d, now) as keyof typeof STATUS;
  // A dose logged from memory has no known real time: the scheduled time is given, and the note says so.
  const fromMemory = d.loggedAt !== undefined && logTiming(d, d.loggedAt) !== "onTime";
  return {
    resourceType: "MedicationAdministration", id: `dose-${d.id}`, status: STATUS[status],
    ...(status === "taken" ? {} : { statusReason: [{ text: status === "skipped" ? "Skipped by the patient" : "Not logged by the patient" }] }),
    medicationCodeableConcept: concept(m), subject: PATIENT, effectiveDateTime: (fromMemory ? d.time : d.loggedAt ?? d.time).toISOString(),
    ...(fromMemory ? { note: [{ text: `Scheduled time. Logged by the patient at ${d.loggedAt!.toISOString()}.` }] } : {}),
    dosage: { dose: quantity(m) },
  };
}

/** One statement per medicine and one administration per due dose. */
export function buildFhirBundle(meds: Medication[], doses: Dose[], now: Date) {
  const resources = meds.flatMap((m) => {
    const own = doses.filter((d) => d.medicationId === m.id);
    return [statement(m, own, now), ...own.filter((d) => viewStatus(d, now) !== "pending").map((d) => administration(m, d, now))];
  });
  return { resourceType: "Bundle", type: "collection", timestamp: now.toISOString(), entry: resources.map((resource) => ({ resource })) };
}
