// Pictures of the box and date of the current label, asked to the own server on an explicit tap (RF-24). Only the name is sent.
// The answer comes from outside, so it is read field by field: anything with another form is left out.
export interface LiveLabel { title: string; date: string; url: string; pictures: string[] }

const LABEL_URL = /^https:\/\/dailymed\.nlm\.nih\.gov\/dailymed\/drugInfo\.cfm\?setid=[0-9a-f-]{36}$/;
const PICTURE_URL = /^\/api\/medicine\?label=[0-9a-f-]{36}&picture=[\w.%()+,&-]+$/;
const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null;

export function readLabels(answer: unknown, origin = ""): LiveLabel[] {
  if (!isRecord(answer) || !Array.isArray(answer.labels)) return [];
  return answer.labels.filter(isRecord).flatMap((l) => {
    const pictures = Array.isArray(l.pictures) ? l.pictures.filter((p): p is string => typeof p === "string" && PICTURE_URL.test(p)).map((p) => origin + p) : [];
    if (typeof l.title !== "string" || typeof l.date !== "string" || typeof l.url !== "string" || !LABEL_URL.test(l.url) || pictures.length === 0) return [];
    return [{ title: l.title.slice(0, 160), date: l.date.slice(0, 40), url: l.url, pictures }];
  });
}

/** Longest wait for an answer. A timer and not AbortSignal.timeout, which the engine of the phone does not have. */
const WAIT_MS = 20_000;

/** Throws when there is no internet or the source does not answer. */
export async function askLabels(name: string, origin: string, fetcher: typeof fetch = fetch): Promise<LiveLabel[]> {
  const control = new AbortController(), timer = setTimeout(() => control.abort(), WAIT_MS);
  try {
    const res = await fetcher(`${origin}/api/medicine`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name }), signal: control.signal });
    if (!res.ok) throw new Error(`labels: ${res.status}`);
    return readLabels(await res.json(), origin);
  } finally {
    clearTimeout(timer);
  }
}
