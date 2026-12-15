// Live query of official sources for one medicine (RF-24): pictures of its box and pills, and the date of its current label.
// It runs on the own server for two reasons: DailyMed does not answer to browsers of other sites, and this way the health service
// of another country never receives the address of the person. It keeps no record of what is asked.
// The same code answers on Vercel (api/medicine.mjs), in the local server and in the container (scripts/serve-dist.mjs).
const DAILYMED = "https://dailymed.nlm.nih.gov/dailymed";
const RXNAV = "https://rxnav.nlm.nih.gov/REST";
const LIMITS = { name: 60, labels: 4, pictures: 8, wait: 8000, bytes: 4_000_000 };
const SETID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
const PICTURE = /^[\w .()&,+-]{1,120}\.(jpe?g|png|gif)$/i;

const ask = (fetcher, url) => fetcher(url, { signal: AbortSignal.timeout(LIMITS.wait), headers: { "User-Agent": "MediFacil/2.0" }, redirect: "error" });

/** Official name in RxNorm: accepts a misspelled name or a brand. Null when nothing is similar. */
async function officialName(fetcher, name) {
  const res = await ask(fetcher, `${RXNAV}/approximateTerm.json?term=${encodeURIComponent(name)}&maxEntries=1`);
  if (!res.ok) throw new Error(`RxNav ${res.status}`);
  const [best] = (await res.json()).approximateGroup?.candidate ?? [];
  return best ? { rxcui: String(best.rxcui), name: String(best.name ?? name) } : null;
}

export async function findMedicine(name, fetcher = fetch) {
  const found = await officialName(fetcher, name);
  if (!found) return { found: null, labels: [] };
  const list = await ask(fetcher, `${DAILYMED}/services/v2/spls.json?drug_name=${encodeURIComponent(name)}&pagesize=${LIMITS.labels}`);
  if (!list.ok) throw new Error(`DailyMed ${list.status}`);
  const labels = ((await list.json()).data ?? []).filter((l) => SETID.test(l.setid)).slice(0, LIMITS.labels);
  const withPictures = await Promise.all(labels.map(async (l) => {
    const res = await ask(fetcher, `${DAILYMED}/services/v2/spls/${l.setid}/media.json`).catch(() => null);
    const media = res?.ok ? (await res.json()).data?.media ?? [] : [];
    return {
      title: String(l.title).slice(0, 160), date: String(l.published_date), url: `${DAILYMED}/drugInfo.cfm?setid=${l.setid}`,
      pictures: media.map((m) => String(m.name)).filter((n) => PICTURE.test(n)).slice(0, LIMITS.pictures).map((n) => `/api/medicine?label=${l.setid}&picture=${encodeURIComponent(n)}`),
    };
  }));
  return { found, labels: withPictures.filter((l) => l.pictures.length > 0) };
}

const json = (res, status, body) => {
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" });
  res.end(JSON.stringify(body));
};

/** One picture of a label. Only codes with the exact form of DailyMed are accepted, so this is never a door to other addresses. */
async function sendPicture(res, label, picture, fetcher) {
  if (!SETID.test(label) || !PICTURE.test(picture)) { json(res, 400, { error: "bad picture" }); return; }
  const from = await ask(fetcher, `${DAILYMED}/image.cfm?setid=${label}&name=${encodeURIComponent(picture)}`);
  const type = from.headers.get("content-type") ?? "";
  if (!from.ok || !/^image\/(jpeg|png|gif)/.test(type)) { json(res, 502, { error: "no picture" }); return; }
  const body = Buffer.from(await from.arrayBuffer());
  if (body.length > LIMITS.bytes) { json(res, 502, { error: "too big" }); return; }
  res.writeHead(200, { "Content-Type": type, "Content-Length": body.length, "Cache-Control": "public, max-age=86400", "X-Content-Type-Options": "nosniff" });
  res.end(body);
}

async function bodyOf(req) {
  if (req.body !== undefined) return typeof req.body === "string" ? req.body : JSON.stringify(req.body);
  let text = "";
  for await (const part of req) { text += part; if (text.length > 1000) throw new Error("too long"); }
  return text;
}

/** POST {"name": "losartan 50 mg"} searches; GET ?label=&picture= returns one picture. The name goes in the body, never in the address. */
export async function medicineHandler(req, res, fetcher = fetch) {
  try {
    if (req.method === "GET") {
      const query = new URL(req.url, "http://localhost").searchParams;
      await sendPicture(res, query.get("label") ?? "", query.get("picture") ?? "", fetcher);
      return;
    }
    if (req.method !== "POST") { json(res, 405, { error: "method" }); return; }
    let name;
    try { name = JSON.parse(await bodyOf(req)).name; } catch { json(res, 400, { error: "bad request" }); return; }
    if (typeof name !== "string" || !/^[\p{L}\d .,/%()-]{3,60}$/u.test(name.trim())) { json(res, 400, { error: "bad name" }); return; }
    json(res, 200, await findMedicine(name.trim(), fetcher));
  } catch {
    json(res, 502, { error: "source not available" });
  }
}
