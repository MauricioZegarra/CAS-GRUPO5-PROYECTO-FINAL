// Steps shared by the end-to-end tests. Clock: Monday 16 November 2026, 07:30 in Lima.
import { expect, test as base } from "@playwright/test";
import type { Locator, Page } from "@playwright/test";

export const START = new Date("2026-11-16T07:30:00-05:00");
const DATA = "medifacil-data-v1";

/**
 * Every test also fails with an error in the console, a file that does not exist or a request to another server:
 * the app promises that the data never leaves the device (RNF-04).
 */
export const test = base.extend<{ watch: void }>({
  watch: [async ({ context, baseURL }, use) => {
    const problems: string[] = [];
    const own = (url: string) => /^(blob|data):/.test(url) || new URL(url).origin === new URL(baseURL!).origin;
    context.on("request", (r) => { if (!own(r.url())) problems.push(`request to ${r.url()}`); });
    context.on("response", (r) => { if (r.status() >= 400) problems.push(`${r.status()} ${r.url()}`); });
    context.on("weberror", (e) => problems.push(`exception: ${e.error().message}`));
    context.on("console", (m) => { if (m.type() === "error" && !m.text().includes("ERR_INTERNET_DISCONNECTED")) problems.push(`console: ${m.text()}`); });
    await use();
    expect(problems).toEqual([]);
  }, { auto: true }],
});

export async function firstStart(page: Page, at = START): Promise<void> {
  await page.clock.install({ time: at });
  await page.goto("/");
  await expect(page.getByTestId("intro")).toBeVisible();
}

/** From the introduction to Today with the sample medicines. */
export async function openSamples(page: Page, at = START): Promise<void> {
  await firstStart(page, at);
  await page.getByTestId("intro-explore").click();
  await expect(page.getByTestId("sample-banner")).toBeVisible();
}

/** Answers of the wizard that differ from the usual plan: 1 tablet at 8:00 AM, every day, with no end. */
export interface Plan {
  /** Every so many hours from 8:00 AM, instead of fixed times. */
  every?: 4 | 6 | 8 | 12 | 24;
  /** Moments of the day, as on screen: "08:00", "13:00"... */
  times?: string[];
  /** Only when it is needed. */
  needed?: boolean;
  days?: 5 | 7 | 10 | 14 | 30;
  stock?: string;
}

/** From the introduction to Today with one own medicine. */
export async function openWith(page: Page, name: string, plan?: Plan): Promise<void> {
  await firstStart(page);
  await page.getByTestId("intro-add").click();
  await fillMedicine(page, name, plan);
}

export async function addMedicine(page: Page, name: string, plan?: Plan): Promise<void> {
  await page.getByTestId("tab-medicines").click();
  await page.getByTestId("add-medicine").click();
  await fillMedicine(page, name, plan);
}

/** The five questions and the summary. */
async function fillMedicine(page: Page, name: string, { every, times, needed, days, stock }: Plan = {}): Promise<void> {
  const tap = (id: string) => page.getByTestId(id).click();
  await page.getByTestId("field-name").fill(name);
  for (let i = 0; i < 3; i++) await tap("next"); // what it is, how it looks, how much
  if (needed) await tap("mode-needed");
  if (every) { await tap("mode-hours"); await tap(`every-${every}`); }
  if (times) { await tap("time-08:00"); for (const time of times) await tap(`time-${time}`); }
  await tap("next");
  if (days) { await tap("until-days"); await tap(`days-${days}`); }
  if (stock) await page.getByTestId("field-stock").fill(stock);
  await tap("next");
  await tap("save");
  await expect(page.getByTestId("medicine-form")).toHaveCount(0);
}

/** Pages that open from each section. */
const FROM: Record<string, string> = { progress: "health", visits: "health", pressure: "health", glucose: "health", weight: "health", together: "medicines", box: "medicines" };

/** Opens a page from its section, as a person would. */
export async function open(page: Page, name: string): Promise<void> {
  await page.getByTestId(`tab-${FROM[name] ?? "more"}`).click();
  await page.getByTestId(`open-${name}`).click();
  await expect(page.getByTestId("back")).toBeVisible();
}

/** Writes a sentence to Medi and reads what it answers. */
export async function tell(page: Page, sentence: string): Promise<Locator> {
  if (await page.getByTestId("medi").count() === 0) await page.getByTestId("nav-medi").click();
  await page.getByTestId("medi-text").fill(sentence);
  await page.getByTestId("medi-send").click();
  await expect(page.getByTestId("medi-heard")).toContainText(sentence);
  return page.getByTestId("medi-answer");
}

export const rows = (page: Page): Locator => page.locator('[data-testid^="row-"]');

interface Saved {
  medications: { name: string; stock?: number; color?: number; photo?: string; times?: string[]; ongoing?: boolean; everyHours?: number; durationDays?: number; asNeeded?: { minHours: number; maxPerDay: number } }[];
  doses: { status: string; time: string }[];
}
export const saved = (page: Page): Promise<Saved> =>
  page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? '{"medications":[],"doses":[]}') as Saved, DATA);

/** Measurements, appointments, reminders and emergency card. */
interface SavedJournal { readings: { kind: string; value: number; lower?: number }[]; feelings: { level: number; symptoms: string[] }[]; visits: { at: number; doctor: string; place: string; questions: string[] }[]; notes: { at: number; text: string; daily?: boolean }[]; card: Record<string, string> }
export const journal = (page: Page): Promise<SavedJournal> =>
  page.evaluate(() => JSON.parse(localStorage.getItem("medifacil-journal-v1") ?? '{"readings":[],"feelings":[],"visits":[],"notes":[],"card":{}}') as SavedJournal);

export { expect };
