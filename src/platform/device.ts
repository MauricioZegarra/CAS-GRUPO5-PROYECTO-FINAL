// What the phone offers to the screens. Metro picks device.web.ts in the browser.
import * as DocumentPicker from "expo-document-picker";
import { File, Paths } from "expo-file-system";
import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import * as ImagePicker from "expo-image-picker";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import { decode } from "jpeg-js";
import { Share } from "react-native";
import { look8 } from "../knowledge/pills.ts";
import type { PillReading } from "../vision/pill.ts";
import { aroundBox, readPill } from "../vision/pill.ts";
import type { Picture } from "../vision/preprocess.ts";

export type ShareResult = "shared" | "copied" | "manual";
/** A file or a photo chosen by the person. The browser gives a blob and the phone an address of its own storage. */
export interface PickedFile { name: string; blob?: Blob; uri?: string }

/** Reading the text of a photo needs a WebAssembly engine that React Native does not run; on a phone use the installable web app. */
export const canScan: boolean = false;
export const canPhoto: boolean = true;
export const canPickFiles: boolean = true;
/** True when reminders only sound with the app open. */
export const remindersNeedOpenApp: boolean = false;
/** Address of the web version, for the links that the family opens. */
export const WEB_ORIGIN: string = "https://medifacil-teal.vercel.app";

export async function shareText(text: string): Promise<ShareResult> {
  try {
    await Share.share({ title: "MediFácil", message: text });
    return "shared";
  } catch {
    return "manual";
  }
}

/** Writes the file in the temporary folder and opens the share sheet, so the person chooses where to keep it. */
export async function saveFile(name: string, type: string, content: string): Promise<void> {
  const file = new File(Paths.cache, name);
  file.create({ overwrite: true });
  await file.write(content);
  await Sharing.shareAsync(file.uri, { mimeType: type, dialogTitle: name });
}

export async function pickFile(accept: string): Promise<PickedFile | null> {
  const result = await DocumentPicker.getDocumentAsync({ type: accept.split(",")[0], copyToCacheDirectory: true });
  return result.canceled ? null : { name: result.assets[0].name, uri: result.assets[0].uri };
}
export const readText = (file: PickedFile): Promise<string> => new File(file.uri!).text();

export async function takePhoto(): Promise<PickedFile | null> {
  const { granted } = await ImagePicker.requestCameraPermissionsAsync();
  const options: ImagePicker.ImagePickerOptions = { mediaTypes: ["images"], quality: 0.9 };
  // Without the camera, a photo of the gallery works the same.
  const result = await (granted ? ImagePicker.launchCameraAsync(options) : ImagePicker.launchImageLibraryAsync(options));
  return result.canceled ? null : { name: "photo.jpg", uri: result.assets[0].uri };
}
export async function readPhoto(_file: PickedFile, _onProgress: (percent: number) => void): Promise<string> {
  throw new Error("Not available on this device");
}

type Crop = { originX: number; originY: number; width: number; height: number };
/** Reduces a photo and gives its JPEG as text. The library also applies the rotation of the camera. */
async function jpegOf(uri: string, width: number, crop?: Crop): Promise<string> {
  const job = ImageManipulator.manipulate(uri);
  if (crop) job.crop(crop);
  const image = await job.resize({ width }).renderAsync();
  return (await image.saveAsync({ format: SaveFormat.JPEG, compress: 0.82, base64: true })).base64!;
}
async function pixelsOf(uri: string): Promise<Picture> {
  const bytes = Uint8Array.from(atob(await jpegOf(uri, 640)), (c) => c.charCodeAt(0));
  const { data, width, height } = decode(bytes, { useTArray: true });
  return { data: new Uint8ClampedArray(data.buffer as ArrayBuffer, data.byteOffset, data.length), width, height };
}
export const readPillPhoto = async (photo: PickedFile): Promise<PillReading> => readPill(await pixelsOf(photo.uri!));

/** The own photo of a medicine: small, and cut around the pill when it can be found. */
export async function ownPhoto(photo: PickedFile): Promise<{ picture: string; look?: number[] }> {
  const reading = await readPillPhoto(photo), whole = await ImageManipulator.manipulate(photo.uri!).renderAsync();
  const { x, y, size } = aroundBox(reading.ok ? reading.box : null, whole.width, whole.height);
  const picture = await jpegOf(photo.uri!, 260, { originX: x, originY: y, width: size, height: size });
  return { picture: `data:image/jpeg;base64,${picture}`, ...(reading.ok ? { look: look8(reading.look) } : {}) };
}

/** Opens the print screen of the phone, where the page can also be saved as PDF. */
export const printPage = (html: string): Promise<void> => Print.printAsync({ html });
/** The part after "#" of the address: only the web version has one. */
export const pageHash = (): string => "";
export const leaveHash = (): void => undefined;
