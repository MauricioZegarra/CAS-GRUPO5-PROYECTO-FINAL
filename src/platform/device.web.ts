// What the browser offers to the screens
import { prepare } from "../vision/preprocess.ts";
import type { PickedFile, ShareResult } from "./device.ts";

export const canScan = typeof WebAssembly !== "undefined" && typeof Worker !== "undefined";
export const canPickFiles: boolean = true;
export const remindersNeedOpenApp: boolean = true;

/** Opens the share sheet; in a browser without it, copies the report to the clipboard (RF-08). */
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
export function pickFile(accept: string, camera: boolean): Promise<PickedFile | null> {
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

export const readText = (file: PickedFile): Promise<string> => file.blob.text();

async function toCanvas(blob: Blob): Promise<HTMLCanvasElement> {
  const bitmap = await createImageBitmap(blob);
  const canvas = document.createElement("canvas");
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  const context = canvas.getContext("2d", { willReadFrequently: true })!;
  context.drawImage(bitmap, 0, 0);
  bitmap.close();
  const clean = prepare(context.getImageData(0, 0, canvas.width, canvas.height));
  canvas.width = clean.width;
  canvas.height = clean.height;
  context.putImageData(new ImageData(new Uint8ClampedArray(clean.data), clean.width, clean.height), 0, 0);
  return canvas;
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
    return (await worker.recognize(await toCanvas(file.blob))).data.text;
  } finally {
    await worker.terminate();
  }
}
