// What the phone offers to the screens. Metro picks device.web.ts in the browser.
import { Share } from "react-native";

export type ShareResult = "shared" | "copied" | "manual";
export interface PickedFile { name: string; blob: Blob }

/** Reading a photo needs a WebAssembly engine that React Native does not run; on a phone use the installable web app. */
export const canScan: boolean = false;
export const canPickFiles: boolean = false;
/** True when reminders only sound with the app open. */
export const remindersNeedOpenApp: boolean = false;

export async function shareText(text: string): Promise<ShareResult> {
  try {
    await Share.share({ title: "MediFácil", message: text });
    return "shared";
  } catch {
    return "manual";
  }
}

/** Opens the share sheet with the content, so the user chooses where to keep it. */
export async function saveFile(name: string, _type: string, content: string): Promise<void> {
  await Share.share({ title: name, message: content });
}

export const pickFile = async (_accept: string, _camera: boolean): Promise<PickedFile | null> => null;
export const readText = async (_file: PickedFile): Promise<string> => "";
export async function readPhoto(_file: PickedFile, _onProgress: (percent: number) => void): Promise<string> {
  throw new Error("Not available on this device");
}
