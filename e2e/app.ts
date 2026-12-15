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

/** From the introduction to Today with one own medicine: 1 tablet from 08:00, every 8 h, 7 days, unless other fields are given. */
export async function openWith(page: Page, name: string, fields: Record<string, string> = {}): Promise<void> {
  await firstStart(page);
  await page.getByTestId("intro-add").click();
  await fillMedicine(page, { name, ...fields });
}

export async function addMedicine(page: Page, fields: Record<string, string>): Promise<void> {
  await page.getByTestId("nav-add").click();
  await fillMedicine(page, fields);
}

async function fillMedicine(page: Page, fields: Record<string, string>): Promise<void> {
  for (const [key, value] of Object.entries(fields)) await page.getByTestId(`field-${key}`).fill(value);
  await page.getByTestId("save").click();
  await expect(page.getByTestId("medicine-form")).toHaveCount(0);
}

export const rows = (page: Page): Locator => page.locator('[data-testid^="row-"]');

interface Saved { medications: { name: string; stock?: number; color?: number }[]; doses: { status: string; time: string }[] }
export const saved = (page: Page): Promise<Saved> =>
  page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? '{"medications":[],"doses":[]}') as Saved, DATA);

export { expect };
