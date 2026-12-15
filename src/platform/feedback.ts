// Sound, vibration and voice of the phone. Metro picks feedback.web.ts in the browser.
import type { AudioPlayer } from "expo-audio";
import { createAudioPlayer } from "expo-audio";
import * as Haptics from "expo-haptics";
import * as Speech from "expo-speech";
import type { Lang } from "../i18n/texts.ts";

export type Sound = "taken" | "complete" | "reminder";
const SOURCES: Record<Sound, number> = {
  taken: require("../../public/media/taken.wav"), complete: require("../../public/media/complete.wav"), reminder: require("../../public/media/reminder.wav"),
};
const players: Partial<Record<Sound, AudioPlayer>> = {};

/** Plays a short sound. A device that refuses it only stays silent. */
export function play(sound: Sound): void {
  try {
    const player = (players[sound] ??= createAudioPlayer(SOURCES[sound]));
    void player.seekTo(0);
    player.play();
  } catch { /* the screen already says what happened */ }
}

export const buzz = (): void => { void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined); };

const LOCALE: Record<Lang, string> = { es: "es", en: "en" };

/** Tells whether the device has a voice for the language, now and when that changes. */
export function watchVoice(lang: Lang, onChange: (available: boolean) => void): () => void {
  let active = true;
  void Speech.getAvailableVoicesAsync().then((voices) => { if (active) onChange(voices.some((v) => v.language.startsWith(LOCALE[lang]))); }, () => undefined);
  return () => { active = false; };
}

export function speak(text: string, lang: Lang): void {
  void Speech.stop().then(() => Speech.speak(text, { language: LOCALE[lang], rate: 0.92 }));
}
