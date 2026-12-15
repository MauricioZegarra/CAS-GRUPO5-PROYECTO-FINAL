// The voice of the person turned into text by the browser. The recognition that runs inside the device is always tried first.
import type { Lang } from "../i18n/texts.ts";
import type { ListenOptions, VoiceMode, VoiceProblem } from "./voice.ts";

interface Recognition extends EventTarget {
  lang: string; interimResults: boolean; maxAlternatives: number; continuous: boolean; processLocally?: boolean; phrases?: unknown[];
  start(): void; stop(): void;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
}
interface Engine {
  new (): Recognition;
  available?: (o: { langs: string[]; processLocally: boolean }) => Promise<"available" | "downloadable" | "downloading" | "unavailable">;
}
const host = globalThis as unknown as { SpeechRecognition?: Engine; webkitSpeechRecognition?: Engine };
const engine = (): Engine | undefined => host.SpeechRecognition ?? host.webkitSpeechRecognition;

/** Same languages as the phone; written here because the other file imports the native module. */
const LOCALES: Record<Lang, string[]> = { es: ["es-PE", "es-419", "es-MX", "es-US", "es-ES"], en: ["en-US", "en-GB"] };
const LONGEST_MS = 20_000;

async function installed(lang: Lang): Promise<string | undefined> {
  const ask = engine()?.available;
  if (!ask) return undefined;
  for (const l of LOCALES[lang]) if ((await ask.call(engine(), { langs: [l], processLocally: true }).catch(() => "unavailable")) === "available") return l;
  return undefined;
}

/** There is something to listen with. It asks nothing to the engine: some browsers announce one that fails when it is asked. */
export const hasVoice = (): boolean => engine() !== undefined;

export async function voiceMode(lang: Lang): Promise<VoiceMode> {
  if (!engine()) return "none";
  return (await installed(lang)) ? "device" : "online";
}

const PROBLEM: Record<string, VoiceProblem> = { "not-allowed": "denied", "service-not-allowed": "denied", "no-speech": "silence", aborted: "silence" };

export async function listen({ lang, online, onPartial, onResult, onProblem }: ListenOptions): Promise<() => void> {
  const Recogniser = engine();
  const local = await installed(lang);
  if (!Recogniser || (!local && !online)) { onProblem("error"); return () => undefined; }
  const r = new Recogniser();
  r.lang = local ?? LOCALES[lang][0];
  r.interimResults = true;
  r.maxAlternatives = 5;
  r.continuous = false;
  if (local) r.processLocally = true;
  let versions: string[] = [], problem: VoiceProblem | null = null;
  const timer = setTimeout(() => r.stop(), LONGEST_MS);
  r.onresult = (e) => {
    const parts = Array.from(e.results);
    // Each part has its versions; the first is the most likely.
    const most = Math.max(...parts.map((p) => p.length));
    versions = Array.from({ length: most }, (_, i) => parts.map((p) => (p[i] ?? p[0]).transcript.trim()).join(" ").trim()).filter((v) => v !== "");
    if (versions.length > 0) onPartial(versions[0]);
  };
  r.onerror = (e) => { problem = PROBLEM[e.error] ?? "error"; };
  r.onend = () => {
    clearTimeout(timer);
    if (versions.length > 0) onResult(versions); else onProblem(problem ?? "silence");
  };
  try { r.start(); } catch { clearTimeout(timer); onProblem("error"); }
  return () => r.stop();
}
