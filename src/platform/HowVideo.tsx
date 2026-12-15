// Help video on the phone. Metro picks HowVideo.web.tsx in the browser.
import { useVideoPlayer, VideoView } from "expo-video";
import React from "react";
import type { Lang } from "../i18n/texts.ts";

const SOURCE: Record<Lang, number> = { es: require("../../public/media/how-es.mp4"), en: require("../../public/media/how-en.mp4") };

export function HowVideo({ lang, label }: { lang: Lang; label: string }) {
  const player = useVideoPlayer(SOURCE[lang]);
  return <VideoView player={player} nativeControls accessibilityLabel={label} style={{ width: "100%", aspectRatio: 1, borderRadius: 18 }} />;
}
