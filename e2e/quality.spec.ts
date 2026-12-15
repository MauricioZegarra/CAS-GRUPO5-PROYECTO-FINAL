// Quality characteristics of ISO/IEC 25010 that are seen only in the running app: interaction capability, reliability, security, performance, flexibility.
import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { addMedicine, expect, firstStart, open, openSamples, openWith, rows, saved, START, test } from "./app.ts";

const TABS = ["today", "medicines", "health", "more"] as const;
const PAGES = ["together", "box", "pressure", "glucose", "weight", "progress", "visits", "finder", "notes", "card", "family", "report", "reminders", "look", "data", "how", "about"];
const WCAG = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

/** Problems found by axe, with the element, to read them in the report. */
async function problems(page: Page): Promise<string[]> {
  await page.clock.runFor(3000); // movements finished
  const { violations } = await new AxeBuilder({ page }).withTags(WCAG).analyze();
  return violations.flatMap((v) => v.nodes.map((n) => `${v.id}: ${n.html.slice(0, 160)}`));
}

/** Visits every section, every page, the assistant with an answer, and each question of a new medicine. */
async function everywhere(page: Page, check: (name: string) => Promise<void>): Promise<void> {
  const tap = (id: string) => page.getByTestId(id).click();
  for (const tab of TABS) { await tap(`tab-${tab}`); await check(tab); }
  for (const name of PAGES) { await open(page, name); await check(name); }
  await open(page, "visits"); await tap("add-visit"); await check("new appointment");
  await open(page, "notes"); await tap("add-note"); await check("new reminder");
  await open(page, "family"); await tap("family-qr"); await check("code of the family");
  await open(page, "finder"); await page.getByTestId("field-code").fill("93"); await check("pills found");
  await open(page, "box"); await tap("box-start"); await check("compartment");
  await tap("tab-medicines"); await page.locator('[data-testid^="med-"]').first().click(); await check("medicine");
  await tap("nav-medi"); await check("assistant");
  await page.getByTestId("medi-text").fill("120/80"); await tap("medi-send"); await check("answer");
  await tap("tab-medicines"); await tap("add-medicine");
  await tap("next"); await check("wizard: name with an error");
  await page.getByTestId("field-name").fill("Losartan 50 mg");
  for (const step of ["look", "amount", "when"]) { await tap("next"); await check(`wizard: ${step}`); }
  await tap("some-days"); await tap("other-time"); await check("wizard: another time");
  await tap("mode-hours"); await check("wizard: hours");
  await tap("mode-needed"); await check("wizard: when needed");
  await tap("mode-times"); await tap("next"); await tap("until-days"); await check("wizard: until");
  await tap("next"); await check("wizard: summary");
}

test.describe("Interaction capability: accessibility (RNF-05, WCAG 2.2 AA)", () => {
  for (const [id, look] of [["E2E-40", "day"], ["E2E-41", "night"], ["E2E-42", "large text"]] as const) {
    test(`${id} no accessibility problem on any screen: ${look}`, async ({ page }) => {
      test.setTimeout(180_000);
      await firstStart(page);
      expect(await problems(page), "introduction").toEqual([]);
      await page.getByTestId("intro-explore").click();
      await open(page, "look");
      if (look === "night") await page.getByTestId("theme-dark").click();
      if (look === "large text") await page.getByTestId("large-text").click();
      await everywhere(page, async (name) => expect.soft(await problems(page), name).toEqual([]));
    });
  }

  test("E2E-43 every control has a name and is at least 44 px high", async ({ page }) => {
    test.setTimeout(120_000);
    await openSamples(page);
    await everywhere(page, async (name) => {
      for (const control of await page.locator('[role="button"], [role="link"], [role="radio"], [role="switch"], input, textarea').all()) {
        await expect(control).toHaveAccessibleName(/\S/);
        const box = (await control.boundingBox())!;
        expect.soft(Math.round(Math.min(box.height, box.width)), `${name}: ${await control.getAttribute("data-testid")}`).toBeGreaterThanOrEqual(44);
      }
    });
  });

  test("E2E-44 the main task is done with the keyboard alone, and the focus is always visible", async ({ page }) => {
    await firstStart(page);
    const reach = async (id: string) => {
      for (let i = 0; i < 80; i++) {
        await page.keyboard.press("Tab");
        const focused = await page.evaluate(() => {
          const e = document.activeElement as HTMLElement;
          return { id: e.dataset.testid, outline: parseFloat(getComputedStyle(e).outlineWidth) };
        });
        if (focused.id !== id) continue;
        expect(focused.outline, `focus of ${id}`).toBeGreaterThanOrEqual(2);
        return;
      }
      throw new Error(`${id} was not reached with Tab`);
    };
    await reach("intro-add");
    await page.keyboard.press("Enter");
    await reach("field-name");
    await page.keyboard.type("Aspirin 100 mg");
    for (let i = 0; i < 5; i++) { await reach("next"); await page.keyboard.press("Enter"); }
    await reach("save");
    await page.keyboard.press("Enter");
    await reach("take");
    await page.keyboard.press("Enter");
    await expect(page.getByTestId("today-count")).toHaveText("1/1");
  });

  test("E2E-45 no side scrolling on a 320 px screen with large text (WCAG 1.4.10)", async ({ page }) => {
    test.setTimeout(120_000);
    await page.setViewportSize({ width: 320, height: 640 });
    await openSamples(page);
    await open(page, "look");
    await page.getByTestId("large-text").click();
    await everywhere(page, async (name) => {
      const outside = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('[role="main"] *')]
        .filter((e) => e.innerText && e.children.length === 0 && (e.getBoundingClientRect().right > innerWidth + 1 || e.getBoundingClientRect().left < -1)).map((e) => e.innerText.slice(0, 40)));
      expect.soft(outside, name).toEqual([]);
    });
    await page.getByTestId("tab-today").click();
    const oneLine = () => page.getByTestId("next-time").evaluate((e) => e.scrollHeight < 1.6 * parseFloat(getComputedStyle(e).lineHeight) && e.scrollWidth <= e.clientWidth + 1);
    expect(await oneLine(), "the hour stays in one line").toBe(true);
    await open(page, "look");
    await page.getByTestId("lang-es").click();
    await page.getByTestId("tab-today").click();
    for (const width of [320, 360, 390, 412]) {
      await page.setViewportSize({ width, height: 800 });
      expect(await oneLine(), `"a. m." beside the hour in Spanish, ${width} px`).toBe(true);
    }
  });
});

test.describe("Reliability", () => {
  test("E2E-46 without internet the app opens, logs a dose and keeps it", async ({ page, context }) => {
    await openWith(page, "Aspirin 100 mg");
    await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
    await expect.poll(() => page.evaluate(async () => (await caches.keys()).length)).toBeGreaterThan(0);
    await context.setOffline(true);
    await page.reload();
    await expect(page.getByTestId("next-name")).toHaveText("Aspirin 100 mg");
    await page.getByTestId("take").click();
    await page.reload();
    await expect(page.getByTestId("today-count")).toHaveText("1/1");
  });

  test("E2E-47 when the storage is full the user is told and the dose is not shown as logged (DEF-16)", async ({ page }) => {
    await openWith(page, "Aspirin 100 mg");
    await page.evaluate(() => { Storage.prototype.setItem = () => { throw new DOMException("full", "QuotaExceededError"); }; });
    await page.getByTestId("take").click();
    await expect(page.getByTestId("save-failed")).toBeVisible();
    await expect(page.getByTestId("today-count")).toHaveText("0/1");
  });

  test("E2E-48 damaged data does not stop the app from opening", async ({ page }) => {
    await page.addInitScript(() => { localStorage.setItem("medifacil-data-v1", "{broken"); localStorage.setItem("medifacil-preferences-v1", "[]"); });
    await firstStart(page);
    await page.getByTestId("intro-explore").click();
    await expect(rows(page).first()).toBeVisible();
  });
});

test.describe("Security", () => {
  test("E2E-49 the answer has the security headers of the real deployment", async ({ request }) => {
    const headers = (await request.get("/")).headers();
    const policy = headers["content-security-policy"];
    expect(policy).toContain("default-src 'self'");
    expect(policy).toContain("connect-src 'self'");
    expect(policy).toContain("object-src 'none'");
    expect(policy).toContain("frame-ancestors 'none'");
    expect(policy).not.toMatch(/script-src[^;]*'unsafe-(inline|eval)'/);
    expect([headers["x-content-type-options"], headers["referrer-policy"]]).toEqual(["nosniff", "no-referrer"]);
    for (const path of ["/../package.json", "/%2e%2e/package.json", "/..%5cpackage.json"]) expect((await request.get(path)).status(), path).not.toBe(200);
  });

  test("E2E-50 the browser refuses to send the data to another server, even if the code tried (RNF-04)", async ({ browser, baseURL }) => {
    const context = await browser.newContext(); // without the general watch: here the refused request is the expected result
    const page = await context.newPage();
    await page.goto(baseURL!);
    const sent = await page.evaluate(() => fetch("https://example.com/", { method: "POST", body: "data" }).then(() => "sent", () => "refused"));
    expect(sent).toBe("refused");
    await context.close();
  });

  test("E2E-51 a name with code is shown as text", async ({ page }) => {
    const name = '<img src=x onerror="window.hacked=1">';
    await openWith(page, name);
    await expect(page.getByTestId("next-name")).toHaveText(name);
    expect(await page.evaluate(() => "hacked" in window)).toBe(false);
  });
});

test.describe("Performance efficiency (RNF-03)", () => {
  test("E2E-52 the app opens and every action answers in 2 seconds or less", async ({ page }) => {
    const times: Record<string, number> = {};
    const measure = async (name: string, action: () => Promise<unknown>) => { const t = performance.now(); await action(); times[name] = Math.round(performance.now() - t); };
    await measure("first start", () => firstStart(page));
    await measure("samples", () => openFrom(page));
    for (const tab of TABS) await measure(tab, async () => { await page.getByTestId(`tab-${tab}`).click(); await expect(page.getByTestId(`tab-${tab}`)).toHaveAttribute("aria-current", "page"); });
    await page.getByTestId("tab-today").click();
    await measure("log a dose", async () => { await page.getByTestId("take").click(); await expect(page.getByTestId("undo-banner")).toBeVisible(); });
    test.info().annotations.push({ type: "milliseconds", description: JSON.stringify(times) });
    for (const [name, ms] of Object.entries(times)) expect(ms, name).toBeLessThanOrEqual(2000);
  });

  test("E2E-53 one year of history with eight medicines still answers in 2 seconds", async ({ page }) => {
    await page.addInitScript((start) => {
      if (localStorage.getItem("medifacil-data-v1")) return;
      const day = 86_400_000;
      const medications = Array.from({ length: 8 }, (_, i) => ({ id: `m${i}`, name: `Medicine ${i}`, doseAmount: 1, doseUnit: "tablet", firstDoseTime: "08:00", everyHours: 8, durationDays: 365 }));
      const doses = medications.flatMap((m) => Array.from({ length: 1095 }, (_, i) => {
        const time = start - 360 * day + i * (day / 3);
        return { id: `${m.id}-${i}`, medicationId: m.id, time: new Date(time).toISOString(), status: time < start && i % 7 !== 0 ? "taken" : "pending" };
      }));
      localStorage.setItem("medifacil-data-v1", JSON.stringify({ medications, doses }));
      localStorage.setItem("medifacil-preferences-v1", JSON.stringify({ lang: "en", introSeen: true }));
    }, START.getTime());
    await page.clock.install({ time: START });
    const opened = performance.now();
    await page.goto("/");
    await expect(page.getByTestId("take")).toBeVisible();
    const open = performance.now() - opened;
    const tapped = performance.now();
    await page.getByTestId("take").click();
    await expect(page.getByTestId("undo-banner")).toBeVisible();
    const log = performance.now() - tapped;
    test.info().annotations.push({ type: "milliseconds", description: JSON.stringify({ doses: 8760, open: Math.round(open), log: Math.round(log) }) });
    expect(open).toBeLessThanOrEqual(2000);
    expect(log).toBeLessThanOrEqual(2000);
  });
});

test.describe("Flexibility", () => {
  test("E2E-54 the same app on a desktop: side navigation, two columns and the same tasks", async ({ page }) => {
    test.setTimeout(180_000);
    await page.setViewportSize({ width: 1366, height: 860 });
    await openSamples(page);
    const [menu, card, list] = await Promise.all([page.getByTestId("tab-bar"), page.getByTestId("dose-panel"), rows(page).first()].map((e) => e.boundingBox()));
    expect(menu!.height).toBeGreaterThan(menu!.width);
    expect(card!.x).toBeGreaterThan(menu!.x + menu!.width);
    expect(list!.x, "the day beside the dose").toBeGreaterThan(card!.x + card!.width);
    await everywhere(page, async (name) => expect.soft(await problems(page), name).toEqual([]));
    await addMedicine(page, "Aspirin 100 mg");
    expect((await saved(page)).medications).toHaveLength(1);
  });

  test("E2E-55 it can be installed: complete manifest and icons", async ({ request }) => {
    const manifest = await (await request.get("/manifest.webmanifest")).json() as { name: string; start_url: string; display: string; icons: { src: string; sizes: string; purpose?: string }[] };
    expect(manifest).toMatchObject({ name: "MediFácil", start_url: "/", display: "standalone" });
    expect(manifest.icons.some((i) => i.purpose === "maskable")).toBe(true);
    for (const icon of manifest.icons) {
      const png = await (await request.get(icon.src)).body();
      expect(`${png.readUInt32BE(16)}x${png.readUInt32BE(20)}`).toBe(icon.sizes);
    }
  });

  test("E2E-56 the first visit downloads less than 1 MB", async ({ page }) => {
    const bytes: Promise<number>[] = [];
    page.on("requestfinished", (r) => bytes.push(r.sizes().then((z) => z.responseBodySize)));
    await firstStart(page);
    // As sent by the server, compressed. The reading engine, the video and the photos of pills come only when they are used.
    const kb = (await Promise.all(bytes)).reduce((sum, n) => sum + n, 0) / 1000;
    test.info().annotations.push({ type: "kilobytes", description: String(Math.round(kb)) });
    expect(kb).toBeGreaterThan(200); // the measure itself works
    expect(kb).toBeLessThan(1000);
  });

  test("E2E-57 the quality dashboard opens beside the installed app, readable and without findings (DEF-28)", async ({ page }) => {
    await firstStart(page);
    await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
    await page.reload(); // from here the service worker answers every page
    await page.goto("/calidad/");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Tablero de calidad de MediFácil");
    expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });
});

test("E2E-85 nothing moves by itself for more than five seconds (WCAG 2.2.2)", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  const art = page.getByTestId("intro");
  await expect(art).toBeVisible();
  const first = await art.screenshot();
  await page.waitForTimeout(1500);
  expect((await art.screenshot()).equals(first), "the drawing greets when it appears").toBe(false);
  await page.waitForTimeout(4000);
  const still = await art.screenshot();
  await page.waitForTimeout(1200);
  expect((await art.screenshot()).equals(still)).toBe(true);
});

async function openFrom(page: Page): Promise<void> {
  await page.getByTestId("intro-explore").click();
  await expect(page.getByTestId("dose-panel")).toBeVisible();
}
