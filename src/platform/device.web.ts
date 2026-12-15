// What the browser offers to the screens
import { look8 } from "../knowledge/pills.ts";
import type { PillReading } from "../vision/pill.ts";
import { aroundBox, readPill } from "../vision/pill.ts";
import { prepare } from "../vision/preprocess.ts";
import type { PickedFile, ShareResult } from "./device.ts";

export const canScan: boolean = typeof WebAssembly !== "undefined" && typeof Worker !== "undefined";
export const canPhoto: boolean = true;
export const canPickFiles: boolean = true;
export const remindersNeedOpenApp: boolean = true;
export const WEB_ORIGIN: string = globalThis.location?.origin ?? "";

/** Opens the share sheet; in a browser without it, copies the text to the clipboard (RF-08). */
export async function shareText(text: string): Promise<ShareResult> {
  try {
    await navigator.share({ title: "MediFácil", text });
    return "shared";
  } catch {
    try {
      await navigator.clipboard.writeText(text);
      return "copied";
    } catch {
      return "manual";
    }
  }
}

export async function saveFile(name: string, type: string, content: string): Promise<void> {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/** File chosen by the user, or null when the dialog was closed. */
function choose(accept: string, camera: boolean): Promise<PickedFile | null> {
  return new Promise((resolve) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = accept;
    if (camera) input.setAttribute("capture", "environment");
    input.addEventListener("change", () => resolve(input.files?.[0] ? { name: input.files[0].name, blob: input.files[0] } : null));
    input.addEventListener("cancel", () => resolve(null));
    input.click();
  });
}
export const pickFile = (accept: string): Promise<PickedFile | null> => choose(accept, false);
export const takePhoto = (): Promise<PickedFile | null> => choose("image/*", true);
export const readText = (file: PickedFile): Promise<string> => file.blob!.text();

interface Square { x: number; y: number; size: number }
/** Photo on a canvas, with its longest side of `side` pixels at most. `part` keeps only a square of it. */
async function draw(blob: Blob, side: number, part?: (width: number, height: number) => Square): Promise<CanvasRenderingContext2D> {
  const bitmap = await createImageBitmap(blob);
  const square = part?.(bitmap.width, bitmap.height), width = square?.size ?? bitmap.width, height = square?.size ?? bitmap.height;
  const scale = Math.min(1, side / Math.max(width, height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  const context = canvas.getContext("2d", { willReadFrequently: true })!;
  context.drawImage(bitmap, square?.x ?? 0, square?.y ?? 0, width, height, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return context;
}
const pixels = (context: CanvasRenderingContext2D) => context.getImageData(0, 0, context.canvas.width, context.canvas.height);

async function cleanCanvas(blob: Blob): Promise<HTMLCanvasElement> {
  const context = await draw(blob, Infinity), clean = prepare(pixels(context));
  context.canvas.width = clean.width;
  context.canvas.height = clean.height;
  context.putImageData(new ImageData(new Uint8ClampedArray(clean.data), clean.width, clean.height), 0, 0);
  return context.canvas;
}

/**
 * Text of a photo (RF-12). Engine, languages and worker are files of this same site (scripts/copy-ocr.mjs),
 * so the photo is never sent anywhere and it also works without internet after the first use.
 */
export async function readPhoto(file: PickedFile, onProgress: (percent: number) => void): Promise<string> {
  const { createWorker } = await import("tesseract.js");
  const worker = await createWorker(["spa", "eng"], 1, {
    workerPath: "/ocr/worker.min.js", corePath: "/ocr", langPath: "/ocr", workerBlobURL: false,
    logger: (m) => { if (m.status === "recognizing text") onProgress(Math.round(m.progress * 100)); },
  });
  try {
    return (await worker.recognize(await cleanCanvas(file.blob!))).data.text;
  } finally {
    await worker.terminate();
  }
}

export const readPillPhoto = async (photo: PickedFile): Promise<PillReading> => readPill(pixels(await draw(photo.blob!, 900)));

/** The own photo of a medicine: small, and cut around the pill when it can be found. */
export async function ownPhoto(photo: PickedFile): Promise<{ picture: string; look?: number[] }> {
  const reading = await readPillPhoto(photo);
  const { canvas } = await draw(photo.blob!, 260, (width, height) => aroundBox(reading.ok ? reading.box : null, width, height));
  return { picture: canvas.toDataURL("image/jpeg", 0.82), ...(reading.ok ? { look: look8(reading.look) } : {}) };
}

/** Opens the print screen of the browser, where the page can also be saved as PDF. The page lives in a hidden frame of this site. */
export function printPage(html: string): Promise<void> {
  return new Promise((resolve) => {
    const frame = document.createElement("iframe");
    frame.setAttribute("aria-hidden", "true");
    frame.title = "MediFácil";
    frame.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0";
    frame.addEventListener("load", () => {
      const page = frame.contentWindow!;
      page.addEventListener("afterprint", () => setTimeout(() => frame.remove(), 500));
      page.focus();
      page.print();
      resolve();
    });
    frame.srcdoc = html;
    document.body.append(frame);
  });
}

/** The part after "#" of the address: a day sent by the family travels there. */
export const pageHash = (): string => globalThis.location?.hash ?? "";
export const leaveHash = (): void => globalThis.history.replaceState(null, "", globalThis.location.pathname);
