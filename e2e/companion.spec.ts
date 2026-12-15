// What goes beyond the reminder: the assistant, the diary, the family, the pillbox and the photos of pills (RF-24 to RF-34).
import fs from "node:fs";
import jsQR from "jsqr";
import type { Page } from "@playwright/test";
import { addMedicine, expect, firstStart, journal, open, openSamples, openWith, rows, saved, tell, test } from "./app.ts";

interface FakeVoice { mode: "available" | "downloadable"; hears?: string[]; fails?: string }
/** A speech engine as the browser describes it: several versions of one sentence, or an error. */
const withVoice = (page: Page, fake: FakeVoice) => page.addInitScript((f) => {
  const started: { lang: string; local: boolean }[] = [];
  class Engine extends EventTarget {
    static available = () => Promise.resolve(f.mode);
    lang = ""; processLocally = false;
    onresult?: (e: unknown) => void; onerror?: (e: unknown) => void; onend?: () => void;
    start() {
      started.push({ lang: this.lang, local: this.processLocally });
      setTimeout(() => {
        if (f.hears) this.onresult?.({ results: [Object.assign(f.hears.map((transcript) => ({ transcript })), { isFinal: true })] });
        if (f.fails) this.onerror?.({ error: f.fails });
        this.onend?.();
      }, 50);
    }
    stop() { /* it already ended */ }
  }
  Object.assign(window, { SpeechRecognition: Engine, webkitSpeechRecognition: undefined, started });
}, fake);
const started = (page: Page) => page.evaluate(() => (window as unknown as { started: { lang: string; local: boolean }[] }).started);

/** What a camera reads in the QR code of the screen. */
async function scan(page: Page): Promise<string | undefined> {
  const shot = (await page.getByTestId("qr").screenshot()).toString("base64");
  const { data, width, height } = await page.evaluate(async (b64) => {
    const bitmap = await createImageBitmap(new Blob([Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))]));
    const canvas = new OffscreenCanvas(bitmap.width, bitmap.height), context = canvas.getContext("2d")!;
    context.drawImage(bitmap, 0, 0);
    return { data: [...context.getImageData(0, 0, bitmap.width, bitmap.height).data], width: bitmap.width, height: bitmap.height };
  }, shot);
  return jsQR(Uint8ClampedArray.from(data), width, height)?.data;
}

test.describe("Medi, the assistant (RF-32)", () => {
  test("E2E-58 one sentence registers a medicine in 3 taps, and only after the yes", async ({ page }) => {
    await openSamples(page);
    let taps = 0;
    const tap = async (id: string) => { taps++; await page.getByTestId(id).click(); };
    await tap("nav-medi");
    await page.getByTestId("medi-text").fill("Remind me to take amoxicillin 500 mg every 8 hours for 7 days");
    await tap("medi-send");
    await expect(page.getByTestId("medi-answer")).toContainText("Do I add Amoxicillin 500 mg? 1 tablet. Every 8 hours, 8:00 AM. Until Monday, November 23.");
    expect((await saved(page)).medications.map((m) => m.name), "nothing before the yes").not.toContain("Amoxicillin 500 mg");
    await tap("medi-yes");
    await expect(page.getByTestId("medi-done")).toBeVisible();
    expect((await saved(page)).medications).toMatchObject([{ name: "Amoxicillin 500 mg", everyHours: 8, durationDays: 7 }]);
    test.info().annotations.push({ type: "taps", description: String(taps) });
    expect(taps, "RNF-01").toBeLessThanOrEqual(3);
  });

  test("E2E-59 the voice is recognised on the device and, of several versions, the one that makes sense is used", async ({ page }) => {
    await withVoice(page, { mode: "available", hears: ["I took my low Sultan", "I took my losartan"] });
    await openWith(page, "Losartan 50 mg");
    await page.getByTestId("nav-medi").click();
    await page.getByTestId("listen-button").click();
    await expect(page.getByTestId("medi-heard")).toContainText("I took my losartan");
    await expect(page.getByTestId("medi-answer")).toContainText("Losartan 50 mg, the 8:00 AM dose");
    expect(await started(page)).toEqual([{ lang: "en-US", local: true }]);
    await page.getByTestId("medi-yes").click();
    await expect(page.getByTestId("medi-done")).toBeVisible();
    expect((await saved(page)).doses.filter((d) => d.status === "taken")).toHaveLength(1);
  });

  test("E2E-60 the service of the browser is used only after accepting it; typing is always possible", async ({ page }) => {
    await withVoice(page, { mode: "downloadable", hears: ["What do I take now?"] });
    await openWith(page, "Losartan 50 mg");
    await page.getByTestId("nav-medi").click();
    await page.getByTestId("listen-button").click();
    await expect(page.getByTestId("voice-consent")).toContainText("over the internet");
    await page.getByTestId("voice-reject").click();
    expect(await started(page), "nothing listens without permission").toEqual([]);
    await expect(await tell(page, "What do I take now?")).toContainText("Next is Losartan 50 mg, 1 tablet");
    await page.getByTestId("listen-button").click();
    await page.getByTestId("voice-accept").click();
    await expect.poll(() => started(page)).toEqual([{ lang: "en-US", local: false }]);
    await expect(page.getByTestId("medi-answer")).toContainText("Next is Losartan 50 mg");
  });

  for (const [id, fails, shown] of [["E2E-61", "not-allowed", "voice-denied"], ["E2E-62", "no-speech", "voice-silence"], ["E2E-63", "network", "voice-error"]] as const) {
    test(`${id} a failure of the voice is explained and nothing is lost: ${fails}`, async ({ page }) => {
      await withVoice(page, { mode: "available", fails });
      await openWith(page, "Losartan 50 mg");
      await page.getByTestId("nav-medi").click();
      await page.getByTestId("listen-button").click();
      await expect(page.getByTestId(shown)).toBeVisible();
      await expect(await tell(page, "I took my losartan")).toContainText("Losartan 50 mg");
    });
  }

  test("E2E-64 Medi opens also where the engine of the browser is broken (DEF-33)", async ({ page }) => {
    await page.addInitScript(() => {
      const broken = Object.assign(() => undefined, { available: () => { throw new Error("broken engine"); } });
      Object.assign(window, { SpeechRecognition: broken, webkitSpeechRecognition: broken });
    });
    await openWith(page, "Losartan 50 mg");
    await expect(await tell(page, "What do I take now?")).toContainText("Next is Losartan 50 mg");
  });

  test("E2E-65 an emergency is answered with the numbers to call, never with a form", async ({ page }) => {
    await openWith(page, "Losartan 50 mg");
    await expect(await tell(page, "I have chest pain and I cannot breathe")).toContainText("Call 106 (SAMU)");
    await expect(page.getByTestId("call-106")).toBeVisible();
    await expect(page.getByTestId("medi-yes")).toHaveCount(0);
  });

  test("E2E-66 a sentence that is not understood changes nothing and offers what it could be", async ({ page }) => {
    await openWith(page, "Losartan 50 mg");
    const before = [await saved(page), await journal(page)];
    await expect(await tell(page, "the thing of yesterday, like always")).toContainText("Did you mean");
    await expect(page.locator('[data-testid^="guess-"]').first()).toBeVisible();
    await expect(page.getByTestId("medi-yes")).toHaveCount(0);
    expect([await saved(page), await journal(page)]).toEqual(before);
  });

  test("E2E-67 what another person took is not logged as a dose of the user (DEF-31)", async ({ page }) => {
    await openWith(page, "Losartan 50 mg");
    await tell(page, "My neighbour took her losartan");
    await expect(page.getByTestId("medi-yes")).toHaveCount(0);
  });

  test("E2E-68 a missing datum is asked, and \"no\" saves nothing", async ({ page }) => {
    await openWith(page, "Losartan 50 mg");
    await expect(await tell(page, "My blood pressure is 130")).toContainText("And the low number?");
    await expect(await tell(page, "85")).toContainText("Do I write down Blood pressure 130/85 mmHg?");
    await page.getByTestId("medi-no").click();
    await expect(page.getByTestId("medi-cancelled")).toBeVisible();
    expect((await journal(page)).readings).toEqual([]);
    await tell(page, "My blood pressure is 130 over 85");
    await page.getByTestId("medi-yes").click();
    await expect(page.getByTestId("medi-done")).toBeVisible();
    expect((await journal(page)).readings).toMatchObject([{ kind: "pressure", value: 130, lower: 85 }]);
  });

  test("E2E-69 the same in Spanish", async ({ page }) => {
    await firstStart(page);
    await page.getByTestId("intro-es").click();
    await page.getByTestId("intro-explore").click();
    await expect(await tell(page, "Recuérdame tomar enalapril de 10 miligramos a las ocho de la mañana y a las ocho de la noche")).toContainText("Enalapril 10 mg");
    await page.getByTestId("medi-yes").click();
    await expect(page.getByTestId("medi-done")).toHaveText("Listo, quedó guardado.");
    expect((await saved(page)).medications).toMatchObject([{ times: ["08:00", "20:00"] }]);
  });
});

test.describe("Flexible schedules (RF-26, RF-27)", () => {
  test("E2E-70 a medicine of some days of the week appears only on those days", async ({ page }) => {
    await firstStart(page); // Monday
    await page.getByTestId("intro-add").click();
    await page.getByTestId("field-name").fill("Methotrexate 2.5 mg");
    for (let i = 0; i < 3; i++) await page.getByTestId("next").click();
    await page.getByTestId("some-days").click();
    for (const day of [1, 5]) await page.getByTestId(`day-${day}`).click(); // Monday and Friday off: only Wednesday is left
    await page.getByTestId("next").click();
    await page.getByTestId("next").click();
    await expect(page.getByTestId("summary-when")).toContainText("Wed");
    await page.getByTestId("save").click();
    await expect(rows(page)).toHaveCount(0);
    await expect(page.getByTestId("next-label")).toHaveCount(1);
    await page.clock.fastForward("48:00:00");
    await expect(rows(page)).toHaveCount(1);
  });

  test("E2E-71 a medicine of when it is needed respects the hours between doses and the limit of the day", async ({ page }) => {
    await openWith(page, "Ibuprofen 400 mg", { needed: true });
    await expect(page.getByTestId("need")).toContainText("You can take 3 more today");
    await page.getByTestId("need-Ibuprofen 400 mg").click();
    await expect(page.getByTestId("need")).toContainText("Wait until 3:30 PM");
    await expect(page.getByTestId("need-Ibuprofen 400 mg")).toHaveCount(0);
    await page.clock.fastForward("08:00:30");
    await expect(page.getByTestId("need")).toContainText("You can take 2 more today");
    expect((await saved(page)).doses).toHaveLength(1);
  });
});

test.describe("Diary (RF-28, RF-29, RF-31)", () => {
  test("E2E-72 a measurement is compared with published limits and an impossible one is refused", async ({ page }) => {
    await openWith(page, "Losartan 50 mg");
    await open(page, "pressure");
    const write = async (high: string, low: string) => { await page.getByTestId("field-value").fill(high); await page.getByTestId("field-lower").fill(low); await page.getByTestId("save-reading").click(); };
    await write("1300", "85");
    await expect(page.getByTestId("reading-bad")).toBeVisible();
    await write("80", "120"); // the low number above the high one
    await expect(page.getByTestId("reading-bad")).toBeVisible();
    await write("185", "121");
    await expect(page.getByTestId("level-urgent")).toContainText("seek medical help now");
    await page.clock.fastForward("01:00:00");
    await write("128", "82");
    await expect(page.getByTestId("level-usual")).toBeVisible();
    await expect(page.getByTestId("readings-chart")).toHaveAccessibleName("Blood pressure: 2 measurements. The last one, 128/82 mmHg.");
    expect((await journal(page)).readings).toHaveLength(2);
  });

  test("E2E-73 an appointment keeps its questions, and both go to the report for the doctor", async ({ page }) => {
    await openWith(page, "Losartan 50 mg");
    await open(page, "visits");
    await page.getByTestId("add-visit").click();
    await page.getByTestId("field-doctor").fill("Dr. Ramos");
    await page.getByTestId("pick-day-11-18").click();
    await page.getByTestId("save-visit").click();
    await page.getByTestId("field-question").fill("Can I stop the tablets?");
    await page.getByTestId("add-question").click();
    await expect(page.getByTestId("visit")).toContainText("Can I stop the tablets?");
    const [visit] = (await journal(page)).visits;
    expect(visit).toMatchObject({ doctor: "Dr. Ramos", questions: ["Can I stop the tablets?"] });
    expect(new Date(visit.at).getDate()).toBe(18);
    await page.evaluate(() => { const sent: string[] = []; Object.assign(window, { sent, print: () => undefined }); });
    await open(page, "report");
    const printed = page.waitForEvent("framenavigated", { timeout: 5000 }).catch(() => null);
    await page.getByTestId("print-report").click();
    await printed;
    await expect.poll(async () => (await Promise.all([...page.context().pages().flatMap((p) => p.frames())].map((f) => f.content().catch(() => "")))).join("")).toContain("Can I stop the tablets?");
  });

  test("E2E-74 an own reminder appears in Today until it is done", async ({ page }) => {
    await openWith(page, "Losartan 50 mg");
    await tell(page, "Remind me to call my daughter at 5 pm");
    await page.getByTestId("medi-yes").click();
    await page.getByTestId("tab-today").click();
    await expect(page.getByTestId("also-today")).toContainText(/call my daughter/i);
    await page.getByTestId("also-today").getByTestId("note-done").click();
    await expect(page.getByTestId("also-today")).toHaveCount(0);
  });

  test("E2E-75 how the person feels is saved with its symptoms", async ({ page }) => {
    await openWith(page, "Losartan 50 mg");
    await page.getByTestId("tab-health").click();
    await page.getByTestId("feel-2").click();
    await page.getByTestId("symptom-dizzy").click();
    await page.getByTestId("save-feeling").click();
    await expect(page.getByTestId("feeling-saved")).toBeVisible();
    expect((await journal(page)).feelings).toMatchObject([{ level: 2, symptoms: ["dizzy"] }]);
  });
});

test.describe("People (RF-30, RF-34)", () => {
  test("E2E-76 the emergency card is read by any camera, without internet and without the app", async ({ page, context }) => {
    await openWith(page, "Losartan 50 mg");
    await open(page, "card");
    for (const [key, value] of [["name", "Rosa Quispe"], ["allergies", "Penicillin"], ["contact", "Ana"], ["phone", "999 888 777"]]) await page.getByTestId(`card-${key}`).fill(value);
    await page.getByTestId("blood-O+").click();
    await context.setOffline(true);
    await page.getByTestId("save-card").click();
    await expect(page.getByTestId("card-view")).toContainText("Penicillin");
    const read = await scan(page);
    for (const part of ["EMERGENCY", "Rosa Quispe", "O+", "Penicillin", "Losartan 50 mg", "999 888 777"]) expect(read).toContain(part);
  });

  test("E2E-77 the family opens the link and sees the day; no server receives it", async ({ page, context }) => {
    await openWith(page, "Losartan 50 mg", { every: 12 });
    await page.getByTestId("take").click();
    await open(page, "family");
    await page.getByTestId("family-qr").click();
    const link = (await scan(page))!;
    expect(new URL(link).search + new URL(link).pathname, "the data goes only after the #").toBe("/");
    const asked: string[] = [];
    context.on("request", (r) => asked.push(r.url()));
    const family = await context.newPage();
    await family.goto(link);
    await expect(family.getByTestId("family-view")).toContainText("Losartan 50 mg");
    await expect(family.getByTestId("family-view")).toContainText("Taken");
    expect(asked.filter((u) => u.includes("familia"))).toEqual([]);
    await family.getByTestId("leave-family").click();
    await expect(family.getByTestId("tab-bar")).toBeVisible();
  });

  test("E2E-78 a damaged link opens the app, without errors", async ({ page }) => {
    await page.goto("/#familia=e30x%%%");
    await expect(page.getByTestId("intro")).toBeVisible();
  });
});

test.describe("Pillbox and photos (RF-24, RF-25, RF-33)", () => {
  test("E2E-79 the pillbox counts the week and is filled one compartment at a time", async ({ page }) => {
    await openWith(page, "Losartan 50 mg", { every: 12, stock: "5" });
    await open(page, "box");
    await expect(page.getByTestId("box")).toContainText("14 of Losartan 50 mg");
    await expect(page.getByTestId("box")).toContainText("You are 9 short");
    await page.getByTestId("box-start").click();
    for (let i = 0; i < 14; i++) { await expect(page.getByTestId("box-units")).toHaveText("1 tablet"); await page.getByTestId("box-next").click(); }
    await expect(page.getByTestId("box-done")).toBeVisible();
  });

  test("E2E-80 the official photo chosen for a medicine is the one seen at the time of the dose", async ({ page }) => {
    await firstStart(page);
    await page.getByTestId("intro-add").click();
    await page.getByTestId("field-name").fill("Losartan 50 mg");
    await page.getByTestId("next").click();
    const photo = page.locator('[data-testid^="pill-"]').first();
    await expect(photo).toHaveAccessibleName(/^50 mg, Code /);
    const id = (await photo.getAttribute("data-testid"))!.slice(5);
    await photo.click();
    for (let i = 0; i < 4; i++) await page.getByTestId("next").click();
    await page.getByTestId("save").click();
    const picture = page.getByTestId("dose-panel").locator(`img[src*="${id}"]`).first();
    await expect(picture).toBeAttached();
    expect(await picture.evaluate((e: HTMLImageElement) => e.naturalWidth)).toBeGreaterThan(50);
  });

  test("E2E-81 the code of a loose pill finds it in the official list, with the warning", async ({ page }) => {
    await openSamples(page);
    await open(page, "finder");
    await page.getByTestId("field-code").fill("93 7365");
    await expect(page.getByTestId("match").first()).toContainText("Losartan 50 mg");
    await expect(page.getByTestId("finder-warning")).toContainText("confirm it with your pharmacist");
    await page.getByTestId("field-code").fill("ZZZZ999");
    await expect(page.getByTestId("finder-none")).toBeVisible();
  });

  test("E2E-82 the photo of a pill is measured on the device and compared with the medicines of the person", async ({ page }) => {
    await openSamples(page);
    const pill = fs.readFileSync("public/pills/00093736556.webp").toString("base64");
    /** The picture of the list has both faces; a person photographs one. */
    const table = async (pictures: number) => {
      const draw = await page.context().newPage();
      await draw.setContent(`<body style="margin:0;background:#8a6a4c;height:700px;display:flex;gap:120px;align-items:center;justify-content:center">${`<div style="width:300px;height:300px;background:url(data:image/webp;base64,${pill}) left/600px 300px"></div>`.repeat(pictures)}</body>`);
      const shot = await draw.screenshot();
      await draw.close();
      return shot;
    };
    const one = await table(1), two = await table(2), none = await table(0);
    await open(page, "finder");
    const shoot = async (buffer: Buffer) => { const [chooser] = await Promise.all([page.waitForEvent("filechooser"), page.getByTestId("find-pill").click()]); await chooser.setFiles({ name: "pill.png", mimeType: "image/png", buffer }); };
    await shoot(none);
    await expect(page.getByTestId("pill-notFound")).toBeVisible();
    await shoot(two);
    await expect(page.locator('[data-testid="pill-several"], [data-testid="pill-cut"]')).toBeVisible();
    await shoot(one);
    await expect(page.getByTestId("finder-mine")).toBeVisible();
    await expect(page.getByTestId("finder-mine")).toContainText(/Losartan 50\smg\s*The most alike/);
    await expect(page.getByTestId("finder-warning")).toBeVisible();
  });

  test("E2E-83 the box and its current label are asked only on a tap, and only the name is sent", async ({ page }) => {
    const sent: (string | null)[] = [];
    let answer: "ok" | "down" = "down";
    await page.route("**/api/medicine", async (route) => {
      sent.push(route.request().postData());
      if (answer === "down") await route.abort("internetdisconnected");
      else await route.fulfill({ json: { labels: [{ title: "Losartan Potassium Tablets, USP", date: "March 4, 2026", url: "https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=11111111-2222-3333-4444-555555555555", pictures: ["/favicon.ico"] }] } });
    });
    await openWith(page, "Losartan 50 mg");
    await page.getByTestId("tab-medicines").click();
    await page.getByTestId("med-Losartan 50 mg").click();
    await expect(page.getByTestId("box-card")).toContainText("Only the name of the medicine is sent");
    expect(sent).toEqual([]);
    await page.getByTestId("ask-box").click();
    await expect(page.getByTestId("box-failed")).toBeVisible();
    answer = "ok";
    await page.getByTestId("ask-box").click();
    await expect(page.getByTestId("box-none"), "a picture from another address is left out").toBeVisible();
    expect(sent).toEqual(['{"name":"Losartan 50 mg"}', '{"name":"Losartan 50 mg"}']);
  });

  test("E2E-84 a second medicine gets another colour, to tell them apart", async ({ page }) => {
    await openWith(page, "Losartan 50 mg");
    await addMedicine(page, "Metformin 850 mg");
    const colors = (await saved(page)).medications.map((m) => m.color);
    expect(new Set(colors).size).toBe(2);
  });
});
