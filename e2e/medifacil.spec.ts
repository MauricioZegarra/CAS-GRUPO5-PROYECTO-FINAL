// MediFácil - End-to-end tests on the production web build (Pixel 7 emulation, Chromium).
// Each test starts with an empty, isolated browser context and a fixed clock:
// Monday 16 Nov 2026, 07:30 in Lima. Oracles are written next to each step.
import { expect, test } from "@playwright/test";
import type { Locator, Page } from "@playwright/test";

const START = new Date("2026-11-16T07:30:00-05:00");

/** Counts every tap the user makes, to measure RNF-01 (main task in 3 taps or fewer). */
class Taps {
  count = 0;
  async on(target: Locator) { this.count++; await target.click(); }
}

/** First start: loading screen and then the introduction. */
async function start(page: Page) {
  await page.clock.install({ time: START });
  await page.goto("/");
  await expect(page.getByTestId("intro")).toBeVisible();
}

/** Opens the app and goes from the introduction to the Today screen. */
async function open(page: Page) {
  await start(page);
  await page.getByTestId("intro-explore").click();
  await expect(page.getByTestId("tab-bar")).toBeVisible();
}

/** Registers a medicine from the Add tab with the given name and default values (1 tablet, 08:00, every 8 h, 7 days). */
async function addMedicine(page: Page, name: string) {
  await page.getByTestId("tab-add").click();
  await page.getByTestId("field-name").fill(name);
  await page.getByTestId("save").click();
  await expect(page.getByTestId("next-name")).toBeVisible();
}

test.describe("Register a medicine (RF-01, RF-02)", () => {
  test("E2E-01 a first-time user registers a medicine in 3 taps and sees its schedule", async ({ page }) => {
    await start(page);
    const taps = new Taps();
    await taps.on(page.getByTestId("intro-add"));
    await taps.on(page.getByTestId("field-name"));
    await page.keyboard.type("Aspirin 100 mg");
    await taps.on(page.getByTestId("save"));

    await expect(page.getByTestId("next-time")).toHaveText("08:00");
    await expect(page.getByTestId("next-name")).toHaveText("Aspirin 100 mg");
    // 1 tablet every 8 h from 08:00 -> 08:00 and 16:00 today
    await expect(page.locator('[data-testid^="today-row-"]')).toHaveCount(2);
    expect(taps.count, "RNF-01 taps to register").toBeLessThanOrEqual(3);
    test.info().annotations.push({ type: "taps-register", description: String(taps.count) });
  });

  test("E2E-02 invalid input is explained and nothing is saved", async ({ page }) => {
    await open(page);
    await page.getByTestId("tab-add").click();
    await page.getByTestId("field-name").fill("");
    await page.getByTestId("field-everyHours").fill("25");
    await page.getByTestId("save").click();
    const errors = page.getByTestId("form-errors");
    await expect(errors).toContainText("Name must have at least 2 characters");
    await expect(errors).toContainText("Frequency must be between 1 and 24 hours");
    await expect(page.getByTestId("add-form")).toBeVisible();

    await page.getByTestId("tab-history").click();
    await expect(page.getByText("No medicines yet.")).toBeVisible();
  });
});

test.describe("Log, postpone and undo a dose (RF-04, RF-06, RF-07)", () => {
  test("E2E-03 one tap logs the dose and UNDO returns it to pending", async ({ page }) => {
    await open(page);
    await addMedicine(page, "Amoxicillin 500 mg");
    const taps = new Taps();
    await taps.on(page.getByTestId("take"));
    expect(taps.count, "RNF-01 taps to log a dose").toBe(1);

    await expect(page.getByTestId("undo-banner")).toContainText("Amoxicillin 500 mg marked as taken.");
    await expect(page.locator('[data-testid^="today-row-"]').first()).toContainText("Taken");
    await expect(page.getByTestId("next-time")).toHaveText("16:00");

    await page.getByTestId("undo").click();
    await expect(page.getByTestId("undo-banner")).toHaveCount(0);
    await expect(page.locator('[data-testid^="today-row-"]').first()).toContainText("Pending");
    await expect(page.getByTestId("next-time")).toHaveText("08:00");
  });

  test("E2E-04 a reminder can be postponed 10 minutes up to 3 times", async ({ page }) => {
    await open(page);
    await addMedicine(page, "Metformin 850 mg");
    for (const expected of ["08:10", "08:20", "08:30"]) {
      await page.getByTestId("snooze").click();
      await expect(page.getByTestId("next-time")).toHaveText(expected);
    }
    await expect(page.getByText("Postponed 3 of 3 times")).toBeVisible();
    await expect(page.getByTestId("snooze")).toHaveCount(0);
    await expect(page.getByTestId("take")).toBeVisible();
  });

  test("E2E-05 a dose not logged within 60 minutes is shown as missed and lowers adherence", async ({ page }) => {
    await open(page);
    await addMedicine(page, "Losartan 50 mg");
    await page.clock.fastForward("01:31:00"); // 09:01, the 08:00 dose is 61 min late
    await expect(page.locator('[data-testid^="today-row-"]').first()).toContainText("Missed");
    await expect(page.getByTestId("next-time")).toHaveText("16:00");
    await page.getByTestId("tab-history").click();
    await expect(page.getByTestId("adherence-rate")).toHaveText("0%");
    await expect(page.getByTestId("count-missed")).toContainText("1");
  });
});

test.describe("History, report and medicine management (RF-05, RF-07, RF-08)", () => {
  test("E2E-06 removing a medicine asks for confirmation first", async ({ page }) => {
    await open(page);
    await addMedicine(page, "Ibuprofen 400 mg");
    await page.getByTestId("tab-history").click();
    await page.getByTestId("remove-Ibuprofen 400 mg").click();
    await expect(page.getByTestId("confirm-remove")).toContainText("Remove Ibuprofen 400 mg and all its doses?");
    await page.getByTestId("cancel-remove").click();
    await expect(page.getByTestId("med-Ibuprofen 400 mg")).toBeVisible();

    await page.getByTestId("remove-Ibuprofen 400 mg").click();
    await page.getByTestId("confirm-remove-yes").click();
    await expect(page.getByTestId("med-Ibuprofen 400 mg")).toHaveCount(0);
    await expect(page.getByText("No medicines yet.")).toBeVisible();
  });

  test("E2E-07 the doctor report shows adherence per medicine and can be copied", async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await open(page);
    await page.getByTestId("load-samples").click();
    await page.getByTestId("tab-history").click();
    await expect(page.getByTestId("med-Losartan 50 mg")).toBeVisible();

    await page.getByTestId("toggle-report").click();
    const report = page.getByTestId("report-text");
    await expect(report).toContainText("MediFácil - Medication adherence report");
    await expect(report).toContainText("Period: 09/11/2026 to 16/11/2026 (7 days)");
    await expect(report).toContainText("- Losartan 50 mg:");
    await expect(report).toContainText("does not diagnose or prescribe");

    await page.getByTestId("share-report").click();
    await expect(page.getByTestId("share-note")).toBeVisible();
    const copied = await page.evaluate(() => navigator.clipboard.readText());
    expect(copied).toContain("Overall adherence:");
  });
});

test.describe("Non-functional requirements (RNF-01, RNF-03, RNF-04, reliability, accessibility)", () => {
  test("E2E-08 health data stays on the device: no request leaves localhost (RNF-04)", async ({ page }) => {
    const external: string[] = [];
    page.on("request", (r) => { if (!/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?\//.test(r.url())) external.push(r.url()); });
    await open(page);
    await page.getByTestId("load-samples").click();
    await addMedicine(page, "Aspirin 100 mg");
    await page.getByTestId("take").click();
    await page.getByTestId("tab-history").click();
    await page.getByTestId("toggle-report").click();

    expect(external, "requests to other hosts").toEqual([]);
    const stored = await page.evaluate(() => localStorage.getItem("medifacil-data-v1") ?? "");
    expect(stored).toContain("Aspirin 100 mg");
    test.info().annotations.push({ type: "external-requests", description: String(external.length) });
  });

  test("E2E-09 each screen answers in 2 s or less (RNF-03)", async ({ page }) => {
    const t0 = Date.now();
    await start(page); // includes the loading screen: time until the user can act
    const loadMs = Date.now() - t0;
    await page.getByTestId("intro-explore").click();
    await page.getByTestId("load-samples").click();

    const timings: Record<string, number> = { load: loadMs };
    const measure = async (name: string, action: () => Promise<void>, ready: Locator) => {
      const start = Date.now();
      await action();
      await expect(ready).toBeVisible();
      timings[name] = Date.now() - start;
    };
    await measure("log-dose", () => page.getByTestId("take").click(), page.getByTestId("undo-banner"));
    await measure("open-add", () => page.getByTestId("tab-add").click(), page.getByTestId("add-form"));
    await measure("open-history", () => page.getByTestId("tab-history").click(), page.getByTestId("adherence-card"));
    await measure("open-today", () => page.getByTestId("tab-today").click(), page.getByTestId("next-dose"));

    for (const [name, ms] of Object.entries(timings)) {
      expect(ms, `${name} time`).toBeLessThanOrEqual(2000);
      test.info().annotations.push({ type: `ms-${name}`, description: String(ms) });
    }
  });

  test("E2E-10 saved data is still there after the app is closed and opened again", async ({ page, context }) => {
    await open(page);
    await addMedicine(page, "Vitamin D3");
    await page.getByTestId("take").click();
    await page.close();

    const again = await context.newPage();
    await again.clock.install({ time: START });
    await again.goto("/");
    // the introduction is not shown again
    await expect(again.getByTestId("next-name")).toHaveText("Vitamin D3");
    await expect(again.locator('[data-testid^="today-row-"]').first()).toContainText("Taken");
  });

  test("E2E-11 every button has a name and a touch target of at least 44 px", async ({ page }) => {
    await open(page);
    await page.getByTestId("load-samples").click();
    for (const tab of ["tab-today", "tab-add", "tab-history"]) {
      await page.getByTestId(tab).click();
      const buttons = page.getByRole("button");
      const n = await buttons.count();
      expect(n).toBeGreaterThan(0);
      for (let i = 0; i < n; i++) {
        const b = buttons.nth(i);
        if (!(await b.isVisible())) continue;
        await expect(b).toHaveAccessibleName(/\S/);
        const box = await b.boundingBox();
        expect(box!.height, `height of "${await b.getAttribute("aria-label")}"`).toBeGreaterThanOrEqual(44);
      }
    }
  });
});

test.describe("Languages, day/night mode and start of the app (RF-09, RF-10, RF-11)", () => {
  test("E2E-12 one tap changes every screen to Spanish and the choice is kept", async ({ page }) => {
    await open(page);
    await page.getByTestId("load-samples").click();
    await page.getByTestId("take").click();
    await expect(page.getByTestId("undo-banner")).toContainText("marked as taken");
    await page.getByTestId("toggle-language").click();

    await expect(page.getByTestId("undo-banner")).toContainText("dosis tomada");
    await expect(page.getByRole("button", { name: "YA LA TOMÉ" })).toBeVisible();
    await expect(page.getByTestId("tab-today")).toHaveText("Hoy");
    await expect(page.getByText("Lunes, 16 de noviembre")).toBeVisible();

    await page.getByTestId("tab-add").click();
    await page.getByTestId("save").click();
    await expect(page.getByTestId("form-errors")).toContainText("El nombre debe tener al menos 2 caracteres");
    await expect(page.getByTestId("field-doseUnit")).toHaveValue("tableta");

    await page.getByTestId("tab-history").click();
    await expect(page.getByTestId("med-Losartán 50 mg")).toContainText("cada 24 h • 30 días");
    await page.getByTestId("toggle-report").click();
    await expect(page.getByTestId("report-text")).toContainText("Reporte de adherencia a la medicación");

    await page.reload();
    await expect(page.getByTestId("tab-history")).toHaveText("Historial");
    await expect(page.locator("html")).toHaveAttribute("lang", "es");
  });

  test("E2E-13 night mode darkens every screen and the choice is kept", async ({ page }) => {
    /** Brightness (0-255) of the real pixels of the screen: average of a small screenshot. */
    const brightness = async () => {
      const png = (await page.screenshot()).toString("base64");
      return page.evaluate(async (data) => {
        const img = new Image();
        img.src = `data:image/png;base64,${data}`;
        await img.decode();
        const canvas = Object.assign(document.createElement("canvas"), { width: 40, height: 80 });
        const ctx = canvas.getContext("2d")!;
        ctx.drawImage(img, 0, 0, 40, 80);
        const px = ctx.getImageData(0, 0, 40, 80).data;
        let sum = 0;
        for (let i = 0; i < px.length; i += 4) sum += (px[i] + px[i + 1] + px[i + 2]) / 3;
        return sum / (px.length / 4);
      }, png);
    };
    await open(page);
    await page.getByTestId("load-samples").click();
    for (const tab of ["tab-today", "tab-add", "tab-history"]) {
      await page.getByTestId(tab).click();
      expect(await brightness(), `${tab} by day`).toBeGreaterThan(150);
      await page.getByTestId("toggle-theme").click();
      await expect(page.getByRole("button", { name: "Change to day mode" })).toBeVisible();
      expect(await brightness(), `${tab} by night`).toBeLessThan(80);
      if (tab !== "tab-history") await page.getByTestId("toggle-theme").click();
    }
    await page.reload();
    await expect(page.getByRole("button", { name: "Change to day mode" })).toBeVisible();
  });

  test("E2E-14 the app starts with the loading screen and the introduction, only the first time", async ({ page }) => {
    await page.clock.install({ time: START });
    await page.goto("/");
    await expect(page.getByTestId("splash")).toBeVisible();
    await expect(page.getByTestId("intro")).toBeVisible();
    await expect(page.getByTestId("splash")).toHaveCount(0);

    await page.getByTestId("choose-es").click();
    await expect(page.getByTestId("intro-explore")).toHaveText("Explorar la app");
    await page.getByTestId("choose-dark").click();
    await expect(page.getByTestId("choose-dark")).toBeChecked();
    await page.getByTestId("intro-explore").click();
    await expect(page.getByTestId("welcome")).toBeVisible();

    await page.reload();
    await expect(page.getByTestId("welcome")).toBeVisible();
    await expect(page.getByTestId("intro")).toHaveCount(0);

    await page.getByTestId("tab-history").click();
    await page.getByTestId("show-intro").click();
    await expect(page.getByTestId("intro")).toBeVisible();
  });
});
