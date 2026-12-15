// Sound, vibration and voice in the browser
import type { Lang } from "../i18n/texts.ts";
import type { Sound } from "./feedback.ts";

const players: Partial<Record<Sound, HTMLAudioElement>> = {};

/** Plays a short sound. Browsers refuse it before the first touch: then the app only stays silent. */
export function play(sound: Sound): void {
  const player = (players[sound] ??= new Audio(`/media/${sound}.wav`));
  player.currentTime = 0;
  player.play().catch(() => undefined);
}

export const buzz = (): void => { navigator.vibrate?.(40); };

/** Only voices of the device: some browsers offer voices that send the text to a server, and medicine names never leave the device. */
const voiceFor = (lang: Lang) => globalThis.speechSynthesis?.getVoices().find((v) => v.localService && v.lang.toLowerCase().startsWith(lang));

/** Tells whether the device has a voice for the language, now and when the list of voices arrives. */
export function watchVoice(lang: Lang, onChange: (available: boolean) => void): () => void {
  const synthesis = globalThis.speechSynthesis;
  if (!synthesis) return () => undefined;
  const check = () => onChange(voiceFor(lang) !== undefined);
  check();
  synthesis.addEventListener?.("voiceschanged", check);
  return () => synthesis.removeEventListener?.("voiceschanged", check);
}

export function speak(text: string, lang: Lang): void {
  const voice = voiceFor(lang);
  if (!voice) return;
  const message = new SpeechSynthesisUtterance(text);
  message.voice = voice;
  message.lang = voice.lang;
  message.rate = 0.92;
  speechSynthesis.cancel();
  speechSynthesis.speak(message);
}
