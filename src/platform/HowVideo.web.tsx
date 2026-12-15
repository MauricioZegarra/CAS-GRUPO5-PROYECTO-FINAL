// Help video in the browser: downloaded only when the user plays it
import React from "react";
import type { Lang } from "../i18n/texts.ts";

export function HowVideo({ lang, label }: { lang: Lang; label: string }) {
  return (
    <video key={lang} controls playsInline preload="none" muted poster={`/media/how-${lang}.jpg`} src={`/media/how-${lang}.mp4`} aria-label={label} data-testid="how-video"
      style={{ width: "100%", aspectRatio: "1 / 1", borderRadius: 18, display: "block", background: "#005A55" }} />
  );
}
