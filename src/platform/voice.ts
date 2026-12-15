// The voice of the person turned into text by the phone. Metro picks voice.web.ts in the browser.
import { ExpoSpeechRecognitionModule as Engine } from "expo-speech-recognition";
import type { Lang } from "../i18n/texts.ts";

/** device: the audio never leaves it. online: the maker of the phone or browser receives it. none: only typing. */
export type VoiceMode = "device" | "online" | "none";
export type VoiceProblem = "denied" | "silence" | "error";
export interface Listener {
  /** What is being heard, before it is final. */
  onPartial: (text: string) => void;
  /** Versions of the final text, the most likely first. */
  onResult: (versions: string[]) => void;
  onProblem: (problem: VoiceProblem) => void;
}
export interface ListenOptions extends Listener { lang: Lang; online: boolean; /** Names of the medicines of the person, so the engine recognises them. */ hints: string[] }

export const VOICE_LOCALE: Record<Lang, string[]> = { es: ["es-PE", "es-419", "es-MX", "es-US", "es-ES"], en: ["en-US", "en-GB"] };
const LONGEST_MS = 20_000;

/** Language pack installed in the phone, if there is one. */
async function installed(lang: Lang): Promise<string | undefined> {
  if (!Engine.supportsOnDeviceRecognition()) return undefined;
  const { installedLocales } = await Engine.getSupportedLocales({});
  return VOICE_LOCALE[lang].find((l) => installedLocales.includes(l));
}

/** There is something to listen with. */
export const hasVoice = (): boolean => { try { return Engine.isRecognitionAvailable(); } catch { return false; } };

export async function voiceMode(lang: Lang): Promise<VoiceMode> {
  try {
    if (await installed(lang)) return "device";
    return Engine.isRecognitionAvailable() ? "online" : "none";
  } catch { return "none"; }
}

/** Listens once. Returns how to stop; the result arrives after stopping or after a silence. */
export async function listen({ lang, online, hints, onPartial, onResult, onProblem }: ListenOptions): Promise<() => void> {
  if (!(await Engine.requestPermissionsAsync()).granted) { onProblem("denied"); return () => undefined; }
  const local = await installed(lang).catch(() => undefined);
  let versions: string[] = [], problem: VoiceProblem | null = null;
  const timer = setTimeout(() => Engine.stop(), LONGEST_MS);
  const subscriptions = [
    Engine.addListener("result", (e) => {
      const texts = e.results.map((r) => r.transcript).filter((x) => x.trim() !== "");
      if (texts.length > 0) { versions = texts; onPartial(texts[0]); }
    }),
    Engine.addListener("error", (e) => { problem = e.error === "not-allowed" ? "denied" : e.error === "no-speech" || e.error === "aborted" ? "silence" : "error"; }),
    Engine.addListener("end", () => {
      clearTimeout(timer);
      subscriptions.forEach((s) => s.remove());
      if (versions.length > 0) onResult(versions); else onProblem(problem ?? "silence");
    }),
  ];
  Engine.start({ lang: local ?? VOICE_LOCALE[lang][0], interimResults: true, maxAlternatives: 5, continuous: false, requiresOnDeviceRecognition: local !== undefined || !online, contextualStrings: hints });
  return () => Engine.stop();
}
