// Functional suitability, on the production build and the emulation of a Pixel 7. Expected values are written by hand, not read from the app.
import fs from "node:fs";
import type { Locator, Page } from "@playwright/test";
import { addMedicine, expect, firstStart, open, openSamples, openWith, rows, saved, START, test } from "./app.ts";

const download = async (page: Page, button: Locator) => {
  const [file] = await Promise.all([page.waitForEvent("download"), button.click()]);
  return { name: file.suggestedFilename(), text: fs.readFileSync(await file.path(), "utf8") };
};

test.describe("Register and take (RF-01, RF-02, RF-04, RF-06, RF-07)", () => {
  test("E2E-01 a first-time user registers a medicine answering one question per screen, with the usual plan ready", async ({ page }) => {
    await firstStart(page);
    let taps = 0;
    const tap = async (id: string) => { taps++; await page.getByTestId(id).click(); };
    await tap("intro-add");
    await page.keyboard.type("Aspirin 100 mg"); // the name already has the focus
    for (const title of ["What does it look like?", "How much do you take each time?", "When do you take it?", "For how long?", "Is everything right?"]) {
      await tap("next");
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(title);
    }
    await expect(page.getByTestId("summary-when")).toHaveText("At 8:00 AM");
    await tap("save");
    await expect(page.getByTestId("next-time")).toHaveText("8:00 AM");
    await expect(page.getByTestId("next-name")).toHaveText("Aspirin 100 mg");
    await expect(page.getByTestId("next-amount")).toHaveText("1 tablet");
    await expect(rows(page)).toHaveCount(1);
    test.info().annotations.push({ type: "taps", description: String(taps) });
    expect(taps, "RNF-01").toBeLessThanOrEqual(7);
  });

  test("E2E-02 a question with a wrong answer is explained, does not let go on and saves nothing", async ({ page }) => {
    await firstStart(page);
    await page.getByTestId("intro-add").click();
    await page.getByTestId("next").click();
    await expect(page.getByTestId("form-errors")).toContainText("Name must have at least 2 characters");
    await expect(page.getByTestId("field-name")).toBeVisible();
    await page.getByTestId("field-name").fill("Aspirin 100 mg");
    for (let i = 0; i < 3; i++) await page.getByTestId("next").click();
    await page.getByTestId("time-08:00").click(); // no hour left
    await page.getByTestId("next").click();
    await expect(page.getByTestId("form-errors")).toBeVisible();
    await page.getByTestId("time-13:00").click();
    await page.getByTestId("next").click();
    await page.getByTestId("field-stock").fill("many");
    await expect(page.getByTestId("field-stock")).toHaveAttribute("aria-invalid", "true");
    await page.getByTestId("next").click();
    await expect(page.getByTestId("form-errors")).toBeVisible();
    expect((await saved(page)).medications).toEqual([]);
  });

  test("E2E-03 one tap logs the dose and undo returns it to pending", async ({ page }) => {
    await openWith(page, "Amoxicillin 500 mg", { every: 8 });
    await page.getByTestId("take").click();
    await expect(page.getByTestId("undo-banner")).toContainText("Amoxicillin 500 mg: taken");
    await expect(page.getByTestId("today-count")).toHaveText("1/2");
    await expect(page.getByTestId("next-time")).toHaveText("4:00 PM");
    await page.getByTestId("undo").click();
    await expect(page.getByTestId("undo-banner")).toHaveCount(0);
    await expect(page.getByTestId("today-count")).toHaveText("0/2");
    await expect(page.getByTestId("next-time")).toHaveText("8:00 AM");
  });

  test("E2E-34 a dose skipped on purpose is not counted as taken", async ({ page }) => {
    await openWith(page, "Losartan 50 mg", { stock: "10" });
    await page.getByTestId("skip").click();
    await expect(page.getByTestId("undo-banner")).toContainText("skipped");
    const { doses, medications } = await saved(page);
    expect([doses.filter((d) => d.status === "skipped").length, doses.filter((d) => d.status === "taken").length, medications[0].stock]).toEqual([1, 0, 10]);
    await open(page, "progress");
    await expect(page.getByTestId("adherence-rate")).toHaveText("0 %");
  });

  test("E2E-04 a reminder can be postponed 10 minutes up to 3 times", async ({ page }) => {
    await openWith(page, "Metformin 850 mg");
    for (const expected of ["8:10 AM", "8:20 AM", "8:30 AM"]) {
      await page.getByTestId("snooze").click();
      await expect(page.getByTestId("next-time")).toHaveText(expected);
    }
    await expect(page.getByText("Postponed 3 of 3 times")).toBeVisible();
    await expect(page.getByTestId("snooze")).toHaveCount(0);
    await expect(page.getByTestId("take")).toBeVisible();
  });

  test("E2E-05 a dose not logged in 60 minutes is missed, and can still be corrected (DEF-12)", async ({ page }) => {
    await openWith(page, "Losartan 50 mg");
    await page.clock.fastForward("01:31:00"); // 09:01: the 08:00 dose is 61 minutes late
    await expect(rows(page).first()).toContainText("Missed");
    await open(page, "progress");
    await expect(page.getByTestId("adherence-rate")).toHaveText("0 %");
    await page.getByTestId("tab-today").click();
    await rows(page).first().getByRole("button", { name: "I did take it: Losartan 50 mg, 8:00 AM" }).click();
    await expect(rows(page).first()).toContainText("logged late");
    await open(page, "progress");
    await expect(page.getByTestId("adherence-rate")).toHaveText("100 %");
  });

  test("E2E-06 a medicine registered in the afternoon does not create missed doses (DEF-10)", async ({ page }) => {
    await firstStart(page, new Date("2026-11-16T15:00:00-05:00"));
    await page.getByTestId("intro-explore").click();
    await addMedicine(page, "Aspirin 100 mg", { every: 8 });
    await expect(rows(page)).toHaveCount(1);
    await expect(page.getByTestId("next-time")).toHaveText("4:00 PM");
    await open(page, "progress");
    await expect(page.getByTestId("no-data")).toBeVisible();
  });

  test("E2E-07 a dose of later asks before it is logged: no accidental double dose (DEF-11)", async ({ page }) => {
    await openWith(page, "Warfarin 5 mg", { every: 8 });
    await page.getByTestId("take").click();
    await page.getByTestId("take").click(); // now it shows the 4:00 PM dose, 8 h 30 min ahead
    await expect(page.getByTestId("confirm-early")).toContainText("This dose is for 4:00 PM");
    await page.getByTestId("confirm-early-no").click();
    await expect(page.getByTestId("today-count")).toHaveText("1/2");
    expect((await saved(page)).doses.filter((d) => d.status === "taken")).toHaveLength(1);
  });

  test("E2E-08 a quick double tap on save creates only one medicine (DEF-15)", async ({ page }) => {
    await firstStart(page);
    await page.getByTestId("intro-add").click();
    await page.getByTestId("field-name").fill("Aspirin 100 mg");
    for (let i = 0; i < 5; i++) await page.getByTestId("next").click();
    await page.getByTestId("save").dblclick();
    await expect(page.getByTestId("next-name")).toBeVisible();
    expect((await saved(page)).medications).toHaveLength(1);
  });
});

test.describe("Medicines (RF-12, RF-14, RF-16, RF-17, RF-21)", () => {
  test("E2E-09 the text of a prescription fills the form", async ({ page }) => {
    await firstStart(page);
    await page.getByTestId("intro-add").click();
    await page.getByTestId("copy-sig").click();
    await page.getByTestId("field-sig").fill("Amoxicillin 500 mg, 1 capsule every 12 hours for 10 days");
    await page.getByTestId("read-sig").click();
    for (const [row, value] of [["what", "Amoxicillin 500 mg"], ["amount", "1 capsule"], ["when", "Every 12 hours"], ["until", "Until Wednesday, November 25"]]) {
      await expect(page.getByTestId(`summary-${row}`)).toContainText(value);
    }
    await page.getByTestId("change-amount").click(); // each row returns to its question and comes back
    await page.getByTestId("amount-more").click();
    await page.getByTestId("next").click();
    await expect(page.getByTestId("summary-amount")).toContainText("2 capsules");
    await page.getByTestId("save").click();
    expect((await saved(page)).medications).toMatchObject([{ name: "Amoxicillin 500 mg", everyHours: 12, durationDays: 10 }]);
  });

  test("E2E-10 the photo of a box is read on the device, under the real content policy", async ({ page, context }) => {
    test.setTimeout(90_000);
    const box = await context.newPage();
    await box.setContent(`<body style="margin:0;background:#fff"><div style="width:900px;height:420px;font:700 84px Arial;padding:60px;box-sizing:border-box;color:#111">Metformin<br>850 mg<div style="font:400 40px Arial;margin-top:30px">30 tablets</div></div>`);
    const photo = await box.locator("div").first().screenshot();
    await box.close();
    await page.goto("/");
    await page.getByTestId("intro-add").click();
    const [chooser] = await Promise.all([page.waitForEvent("filechooser"), page.getByTestId("scan").click()]);
    await chooser.setFiles({ name: "box.png", mimeType: "image/png", buffer: photo });
    await expect(page.getByTestId("field-name")).toHaveValue("Metformin 850 mg", { timeout: 60_000 });
  });

  test("E2E-11 a photo without medicine changes nothing and says it", async ({ page }) => {
    test.setTimeout(90_000);
    await page.goto("/");
    await page.getByTestId("intro-add").click();
    const photo = await page.getByTestId("tab-bar").screenshot();
    const [chooser] = await Promise.all([page.waitForEvent("filechooser"), page.getByTestId("scan").click()]);
    await chooser.setFiles({ name: "other.png", mimeType: "image/png", buffer: photo });
    await expect(page.getByTestId("not-recognised")).toBeVisible({ timeout: 60_000 });
    await expect(page.getByTestId("field-name")).toHaveValue("");
  });

  test("E2E-12 a medicine is edited, its past is kept and its stock goes down with each dose", async ({ page }) => {
    await openWith(page, "Losartan 50 mg", { stock: "4" });
    await page.getByTestId("take").click();
    await page.getByTestId("tab-medicines").click();
    await expect(page.getByTestId("low-Losartan 50 mg")).toContainText("Only 3 tablets left, enough for 3 days");
    await page.getByTestId("med-Losartan 50 mg").click();
    await page.getByTestId("edit").click();
    await page.getByTestId("change-what").click();
    await page.getByTestId("field-name").fill("Losartan 100 mg");
    await page.getByTestId("next").click();
    await page.getByTestId("change-when").click();
    await page.getByTestId("time-19:00").click();
    await page.getByTestId("next").click();
    await expect(page.getByTestId("summary-when")).toHaveText("At 8:00 AM, 7:00 PM");
    await page.getByTestId("save").click();
    await expect(page.getByTestId("medicine-page")).toBeVisible();
    await page.getByTestId("refill").click();
    await page.getByTestId("field-refill").fill("30");
    await page.getByTestId("save-refill").click();
    await expect(page.getByTestId("stock")).toContainText("33 tablets");
    const data = await saved(page);
    expect(data.medications).toMatchObject([{ name: "Losartan 100 mg", stock: 33, times: ["08:00", "19:00"] }]);
    expect(data.doses.filter((d) => d.status === "taken")).toHaveLength(1);
  });

  test("E2E-13 removing a medicine asks first", async ({ page }) => {
    await openWith(page, "Ibuprofen 400 mg");
    await page.getByTestId("tab-medicines").click();
    await page.getByTestId("med-Ibuprofen 400 mg").click();
    await page.getByTestId("remove").click();
    await expect(page.getByTestId("confirm-remove")).toContainText("Remove Ibuprofen 400 mg and all its doses?");
    await page.getByTestId("confirm-remove-no").click();
    expect((await saved(page)).medications).toHaveLength(1);
    await page.getByTestId("remove").click();
    await page.getByTestId("confirm-remove-yes").click();
    await expect(page.getByTestId("no-medicines")).toBeVisible();
    expect(await saved(page)).toMatchObject({ medications: [], doses: [] });
  });

  test("E2E-14 two medicines whose label warns about each other are flagged with the sentence and its source", async ({ page }) => {
    await openWith(page, "Losartan 50 mg");
    await addMedicine(page, "Ibuprofen 400 mg");
    await open(page, "together");
    const finding = page.getByTestId("finding-label");
    await expect(finding).toContainText("official label of losartan mentions ibuprofen or its group");
    await finding.getByTestId("show-quote").click();
    await expect(finding.getByTestId("label-quote")).toContainText(/anti-inflammatory|NSAID/i);
    await expect(finding.getByTestId("label-source")).toContainText("U.S. National Library of Medicine");
    await addMedicine(page, "Ibuprofeno 200 mg");
    await open(page, "together");
    await expect(page.getByTestId("finding-duplicate")).toContainText("Two of your medicines contain ibuprofen");
  });

  test("E2E-15 a name outside the catalogue is never shown as safe", async ({ page }) => {
    await openWith(page, "Losartan 50 mg");
    await addMedicine(page, "Uña de gato");
    await open(page, "together");
    await expect(page.getByTestId("not-checked")).toContainText("Uña de gato");
  });

  test("E2E-16 the first own medicine replaces the samples (DEF-13)", async ({ page }) => {
    await openSamples(page);
    await addMedicine(page, "Aspirin 100 mg");
    await expect(page.getByTestId("sample-banner")).toHaveCount(0);
    expect((await saved(page)).medications.map((m) => m.name)).toEqual(["Aspirin 100 mg"]);
  });
});

test.describe("Progress, report and own data (RF-05, RF-08, RF-13, RF-15, RF-18, RF-19, RF-20)", () => {
  test("E2E-17 the report has the figures of the period and is copied where there is no share sheet", async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await openSamples(page);
    await open(page, "report");
    await page.getByTestId("toggle-report").click();
    const report = page.getByTestId("report-text");
    await expect(report).toContainText("SAMPLE DATA - NOT A REAL PATIENT");
    await expect(report).toContainText("Period: 09/11/2026 to 16/11/2026 (7 days)");
    await expect(report).toContainText("does not diagnose or prescribe");
    await page.evaluate(() => { Object.defineProperty(navigator, "share", { value: undefined, configurable: true }); });
    await page.getByTestId("share-report").click();
    await expect(page.getByTestId("share-result")).toContainText("Report copied");
    const copied = await page.evaluate(() => navigator.clipboard.readText());
    expect(copied.replaceAll("\r\n", "\n")).toBe(await report.textContent()); // Windows changes the line ends
  });

  test("E2E-18 the calendar shows each day and its doses, and the curve gives the same average as text", async ({ page }) => {
    await openSamples(page);
    await open(page, "progress");
    await expect(page.getByTestId("month-sheet").getByRole("button")).toHaveCount(28);
    await page.getByTestId("day-2026-11-15").click();
    await expect(page.getByTestId("day-detail")).toContainText("Sunday, November 15");
    await expect(page.getByTestId("curve")).toHaveAccessibleName(/^Daily adherence from October 20 to November 16\. Average .* \d+ percent\.$/);
  });

  test("E2E-19 the app estimates the dose at risk from the history and explains why", async ({ page }) => {
    await openSamples(page, new Date("2026-11-16T21:30:00-05:00"));
    await expect(page.getByTestId("next-name")).toHaveText("Atorvastatin 20 mg");
    await expect(page.getByTestId("risk-notice")).toContainText(/Estimated chance of missing it: \d+\s%\. You (have missed|often miss)/);
    await open(page, "progress");
    await expect(page.getByTestId("model-ready")).toContainText("only on this device");
  });

  test("E2E-20 the app does not estimate anything without enough history", async ({ page }) => {
    await openWith(page, "Aspirin 100 mg");
    await open(page, "progress");
    await expect(page.getByTestId("model-waiting")).toContainText("There are 0 so far");
  });

  test("E2E-21 the calendar file and the clinical file have the doses of the user", async ({ page }) => {
    await openWith(page, "Aspirin 100 mg", { days: 5 });
    await page.getByTestId("take").click();
    await open(page, "report");
    const fhir = await download(page, page.getByTestId("save-fhir"));
    const bundle = JSON.parse(fhir.text) as { resourceType: string; entry: { resource: { resourceType: string; status?: string } }[] };
    expect([fhir.name, bundle.resourceType]).toEqual(["medifacil-fhir.json", "Bundle"]);
    expect(bundle.entry.filter((e) => e.resource.resourceType === "MedicationAdministration" && e.resource.status === "completed")).toHaveLength(1);
    await open(page, "reminders");
    const ics = await download(page, page.getByTestId("save-calendar"));
    expect(ics.name).toBe("medifacil.ics");
    expect(ics.text).toMatch(/^BEGIN:VCALENDAR\r\n[\s\S]*BEGIN:VALARM[\s\S]*END:VCALENDAR\r\n$/);
  });

  test("E2E-22 a backup brings everything back after deleting the data; another file changes nothing", async ({ page }) => {
    await openWith(page, "Aspirin 100 mg");
    await page.getByTestId("take").click();
    const before = await saved(page);
    await open(page, "data");
    const backup = await download(page, page.getByTestId("backup"));
    await page.getByTestId("clear").click();
    await page.getByTestId("confirm-clear-yes").click();
    expect(await saved(page)).toEqual({ medications: [], doses: [] });
    const restore = async (content: string) => {
      const [chooser] = await Promise.all([page.waitForEvent("filechooser"), page.getByTestId("restore").click()]);
      await chooser.setFiles({ name: "backup.json", mimeType: "application/json", buffer: Buffer.from(content) });
    };
    await restore('{"app":"other"}');
    await expect(page.getByTestId("data-message")).toContainText("Nothing was changed");
    await restore(backup.text);
    await expect(page.getByTestId("data-message")).toContainText("Backup restored");
    expect(await saved(page)).toEqual(before);
  });
});

test.describe("Language, appearance and greeting (RF-09, RF-10, RF-11, RF-22)", () => {
  test("E2E-23 Spanish on every screen, also for data already saved, and the choice is kept", async ({ page }) => {
    await openSamples(page);
    await open(page, "look");
    await page.getByTestId("lang-es").click();
    await page.getByTestId("tab-today").click();
    await expect(page.getByTestId("take")).toHaveText("Ya la tomé");
    await expect(page.getByText("Lunes, 16 de noviembre")).toBeVisible();
    await page.getByTestId("tab-medicines").click();
    await expect(page.getByTestId("med-Losartán 50 mg")).toContainText("A las 8:00 a. m.");
    await page.reload();
    await expect(page.getByTestId("tab-health")).toHaveText("Salud");
    await expect(page.locator("html")).toHaveAttribute("lang", "es");
  });

  test("E2E-24 night mode and large text are kept after closing", async ({ page }) => {
    await openSamples(page);
    await open(page, "look");
    const size = () => page.getByRole("heading", { level: 1 }).evaluate((e) => parseFloat(getComputedStyle(e).fontSize));
    const normal = await size();
    await page.getByTestId("large-text").click();
    expect(await size()).toBeGreaterThanOrEqual(normal * 1.2);
    await page.getByTestId("theme-dark").click();
    await page.reload();
    await expect(page.locator("html")).toHaveCSS("color-scheme", "dark");
    await open(page, "look");
    await expect(page.getByTestId("theme-dark")).toBeChecked();
    await expect(page.getByTestId("large-text")).toBeChecked();
  });

  test("E2E-25 the introduction is shown only the first time and can be seen again", async ({ page }) => {
    await openSamples(page);
    await page.reload();
    await expect(page.getByTestId("tab-bar")).toBeVisible();
    await expect(page.getByTestId("intro")).toHaveCount(0);
    await open(page, "how");
    await page.getByTestId("view-intro").click();
    await expect(page.getByTestId("intro")).toBeVisible();
  });

  test("E2E-26 the greeting follows the hour and the name, and the name is not in the report", async ({ page }) => {
    await openSamples(page);
    await open(page, "look");
    await page.getByTestId("field-profile").fill("Rosa");
    await page.getByTestId("tab-today").click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Good morning, Rosa");
    await page.clock.fastForward("12:00:00");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Good evening, Rosa");
    await open(page, "report");
    await page.getByTestId("toggle-report").click();
    await expect(page.getByTestId("report-text")).not.toContainText("Rosa");
  });

  test("E2E-27 sounds play when a dose is logged, and not after turning them off", async ({ page }) => {
    await page.addInitScript(() => {
      const played: string[] = [];
      Object.assign(window, { played });
      HTMLMediaElement.prototype.play = function () { played.push(new URL(this.src).pathname); return Promise.resolve(); };
    });
    const played = () => page.evaluate(() => (window as unknown as { played: string[] }).played);
    await openWith(page, "Aspirin 100 mg", { every: 8 });
    await page.getByTestId("take").click();
    expect(await played()).toEqual(["/media/taken.wav"]);
    await page.getByTestId("undo").click();
    await open(page, "look");
    await page.getByTestId("sounds").click();
    await page.getByTestId("tab-today").click();
    await page.getByTestId("take").click();
    expect(await played()).toHaveLength(1);
  });

  test("E2E-28 the dose is read aloud only with a voice of the device", async ({ page }) => {
    await page.addInitScript(() => {
      const spoken: unknown[] = [];
      const voices = [{ lang: "en-US", localService: false, name: "cloud" }, { lang: "en-GB", localService: true, name: "device" }, { lang: "es-ES", localService: false, name: "nube" }];
      Object.assign(window, { spoken, SpeechSynthesisUtterance: class { constructor(public text: string) {} } });
      Object.defineProperty(window, "speechSynthesis", { value: { getVoices: () => voices, cancel: () => {}, speak: (m: { text: string; voice: { name: string } }) => spoken.push([m.voice.name, m.text]) } });
    });
    await openWith(page, "Aspirin 100 mg");
    await page.getByTestId("listen").click();
    expect(await page.evaluate(() => (window as unknown as { spoken: unknown[] }).spoken)).toEqual([["device", "At 8:00 AM: Aspirin 100 mg, 1 tablet."]]);
    await open(page, "look");
    await page.getByTestId("lang-es").click();
    await page.getByTestId("tab-today").click();
    await expect(page.getByTestId("take")).toBeVisible();
    await expect(page.getByTestId("listen")).toHaveCount(0); // the only Spanish voice would send the text to a server
  });

  test("E2E-29 finishing the day is celebrated, and with reduced motion there is no confetti", async ({ page }) => {
    await openWith(page, "Aspirin 100 mg");
    await page.getByTestId("take").click();
    await expect(page.getByTestId("confetti")).toBeAttached();
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.reload();
    await page.locator('[data-testid^="choose-"]').first().click();
    await page.getByTestId("undo-chosen").click();
    await page.getByTestId("take").click();
    await expect(page.getByTestId("undo-banner")).toBeVisible();
    await expect(page.getByTestId("confetti")).toHaveCount(0);
  });

  test("E2E-30 the help video of each language can be played", async ({ page, request }) => {
    await openSamples(page);
    for (const lang of ["es", "en"]) {
      await open(page, "look");
      await page.getByTestId(`lang-${lang}`).click();
      await open(page, "how");
      const source = await page.getByTestId("how-video").getAttribute("src");
      expect(source).toBe(`/media/how-${lang}.mp4`);
      const file = await request.get(source!);
      expect([file.status(), file.headers()["content-type"]]).toEqual([200, "video/mp4"]);
    }
  });
});

test.describe("Reminders (RF-03, RF-13)", () => {
  test("E2E-31 with permission, the reminder sounds at the time of the dose and not before", async ({ page }) => {
    await page.addInitScript(() => {
      const shown: unknown[] = [];
      Object.assign(window, { shown });
      Object.defineProperty(Notification, "permission", { get: () => "granted" }); // a browser without screen always answers "denied"
      ServiceWorkerRegistration.prototype.showNotification = (title: string, options?: NotificationOptions) => { shown.push([title, options?.body]); return Promise.resolve(); };
    });
    await openWith(page, "Aspirin 100 mg");
    const shown = () => page.evaluate(() => (window as unknown as { shown: unknown[] }).shown);
    await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
    await open(page, "reminders");
    await expect(page.getByTestId("access-state")).toHaveText("Reminders are on.");
    await page.clock.fastForward("00:29:00"); // 07:59
    expect(await shown()).toEqual([]);
    await page.clock.fastForward("00:01:05");
    await expect.poll(shown).toEqual([["Time for your medicine", expect.stringContaining("Aspirin 100 mg")]]);
  });

  test("E2E-32 a user who blocked the reminders is told, instead of trusting an alarm that will not sound", async ({ page }) => {
    await page.addInitScript(() => { Object.defineProperty(Notification, "permission", { get: () => "denied" }); });
    await openWith(page, "Aspirin 100 mg");
    await expect(page.getByTestId("silent-banner")).toContainText("This device blocks the reminders");
  });
});

test("E2E-33 everything is still there after the app is closed and opened again (RF-07)", async ({ page, context }) => {
  await openWith(page, "Vitamin D3", { every: 8 });
  await page.getByTestId("take").click();
  await page.close();
  const again = await context.newPage();
  await again.clock.install({ time: START });
  await again.goto("/");
  await expect(again.getByTestId("today-count")).toHaveText("1/2");
  await expect(rows(again).first()).toContainText("Taken");
});
