// Objects of the app: each form of medicine, leaves, the plant that grows with the complete days and the pill box.
// Strings of SVG content, shared by the screens, the icons of the stores and the videos.

/** Two tones of one medicine: the same on every screen, so it is recognised before reading its name. */
export interface Tint { main: string; soft: string; deep: string }

export type MedicineForm = "tablet" | "capsule" | "syrup" | "drops" | "inhaler" | "sachet" | "spoon";

const shadow = `<ellipse cx="50" cy="88" rx="30" ry="5" fill="#12304A" opacity=".12"/>`;
const shine = (d: string, w = 4) => `<path d="${d}" stroke="#FFFFFF" stroke-width="${w}" stroke-linecap="round" fill="none" opacity=".75"/>`;

/** 100 x 100. */
const DRAW: Record<MedicineForm, (t: Tint) => string> = {
  tablet: (t) => `${shadow}
    <g transform="rotate(-18 50 50)"><path d="M16 50a34 26 0 0 0 68 0v8a34 26 0 0 1-68 0Z" fill="${t.deep}"/><ellipse cx="50" cy="50" rx="34" ry="26" fill="${t.main}"/>
    <ellipse cx="50" cy="49" rx="27" ry="19.500" fill="#FFFFFF" opacity=".22"/><path d="M50 31v36" stroke="${t.deep}" stroke-width="4" stroke-linecap="round"/>${shine("M24 43c3-6 8-10 14-12")}</g>`,
  capsule: (t) => `${shadow}
    <g transform="rotate(-38 50 50)"><path d="M50 30H32a20 20 0 0 0 0 40h18Z" fill="${t.main}"/><path d="M50 30h18a20 20 0 0 1 0 40H50Z" fill="#FFFFFF"/>
    <path d="M50 70h18a20 20 0 0 0 17-9.500c-5 4-10 5.500-17 5.500H32c-7 0-12-1.500-17-5.500A20 20 0 0 0 32 70Z" fill="${t.deep}" opacity=".35"/><path d="M50 30v40" stroke="${t.deep}" stroke-width="2.500"/>
    <rect x="12" y="30" width="76" height="40" rx="20" fill="none" stroke="${t.deep}" stroke-width="2.500"/>${shine("M24 41c3-3 6-4 10-4h8")}</g>`,
  syrup: (t) => `${shadow}
    <rect x="38" y="10" width="24" height="14" rx="4" fill="${t.deep}"/><path d="M42 24h16v8c10 4 14 10 14 18v28a8 8 0 0 1-8 8H36a8 8 0 0 1-8-8V50c0-8 4-14 14-18Z" fill="${t.main}"/>
    <rect x="28" y="50" width="44" height="24" fill="#FFFFFF"/><path d="M50 55v14M43 62h14" stroke="${t.deep}" stroke-width="5" stroke-linecap="round"/>${shine("M35 47c1-4 3-7 7-9")}`,
  drops: (t) => `${shadow}
    <path d="M50 12c14 20 24 32 24 46a24 24 0 0 1-48 0c0-14 10-26 24-46Z" fill="${t.main}"/><path d="M50 82a24 24 0 0 0 24-24c0-5-1-9-3-13 1 18-10 30-29 35 2 1 5 2 8 2Z" fill="${t.deep}" opacity=".4"/>${shine("M35 58c0 8 4 12 10 14", 5)}`,
  inhaler: (t) => `${shadow}
    <rect x="40" y="10" width="26" height="30" rx="6" fill="#DCE8EC"/><rect x="40" y="10" width="26" height="9" rx="4" fill="#B9CCD4"/>
    <path d="M34 30h38v34a8 8 0 0 1-8 8H50v10a5 5 0 0 1-5 5H23a5 5 0 0 1-5-5V70a6 6 0 0 1 6-6h10Z" fill="${t.main}"/><path d="M18 78h32v4a5 5 0 0 1-5 5H23a5 5 0 0 1-5-5Z" fill="${t.deep}"/>${shine("M41 38v16")}`,
  sachet: (t) => `${shadow}
    <path d="M24 16h52v70H24Z" fill="${t.main}"/><path d="M24 16h52v9H24Z" fill="${t.deep}"/><path d="M28 20.500h44" stroke="#FFFFFF" stroke-width="2" stroke-dasharray="4 4"/>
    <circle cx="50" cy="54" r="17" fill="#FFFFFF"/><path d="M50 45v18M41 54h18" stroke="${t.deep}" stroke-width="5" stroke-linecap="round"/>${shine("M30 32v12")}`,
  spoon: (t) => `${shadow}
    <path d="M60 46l26-30" stroke="#B9CCD4" stroke-width="8" stroke-linecap="round"/><ellipse cx="42" cy="60" rx="28" ry="19" transform="rotate(-24 42 60)" fill="#DCE8EC"/>
    <ellipse cx="42" cy="58" rx="22" ry="13" transform="rotate(-24 42 58)" fill="${t.main}"/>${shine("M28 60c3-5 8-8 13-9")}`,
};
export const medicineArt = (form: MedicineForm, tint: Tint) => DRAW[form](tint);

const FORM_OF: [RegExp, MedicineForm][] = [
  [/caps|cáps/, "capsule"], [/^(ml|cc|mililitr|millilit)/, "syrup"], [/gota|drop/, "drops"], [/inhala|puff/, "inhaler"], [/sobre|sachet/, "sachet"], [/cuchar|spoon/, "spoon"],
];
/** Drawing that fits the unit written by the user; a tablet for any other. */
export const formOfUnit = (unit: string): MedicineForm => FORM_OF.find(([re]) => re.test(unit.trim().toLowerCase()))?.[1] ?? "tablet";

/** One branch with leaves, 160 x 240, growing from the bottom centre. */
export const branch = (leaf: string, stem: string) => `
  <path d="M80 240C82 170 84 110 96 30" stroke="${stem}" stroke-width="5" fill="none" stroke-linecap="round"/>
  ${[[86, 190, -62, 1], [85, 168, 48, 1], [87, 138, -58, 0.95], [88, 114, 46, 0.9], [91, 84, -50, 0.8], [93, 62, 42, 0.75], [96, 34, 6, 0.8]].map(([x, y, r, k]) => `
  <g transform="translate(${x} ${y}) rotate(${r}) scale(${k})"><path d="M0 0c-20-18-22-46 0-72 22 26 20 54 0 72Z" fill="${leaf}"/><path d="M0-4v-54" stroke="${stem}" stroke-width="2.500" stroke-linecap="round" opacity=".7"/></g>`).join("")}`;

/** Steps of the plant, by complete days in a row. */
export const PLANT_STEPS = [0, 1, 3, 7, 14] as const;
export const plantStep = (days: number) => PLANT_STEPS.filter((d) => d <= days).length - 1;

const pot = `<ellipse cx="100" cy="190" rx="52" ry="7" fill="#12304A" opacity=".12"/><path d="M62 134h76l-9 48a9 9 0 0 1-9 7H80a9 9 0 0 1-9-7Z" fill="#FF7A66"/><path d="M124 148l-6 41h2a9 9 0 0 0 9-7l7-34Z" fill="#E85F4C"/>
  <rect x="55" y="122" width="90" height="18" rx="7" fill="#FF947F"/><ellipse cx="100" cy="123" rx="38" ry="6" fill="#5B3A2E"/>`;
const leafPair = (y: number, k: number) => `<g transform="translate(100 ${y}) scale(${k})"><path d="M0 0C-12-26-42-30-58-18-48 4-20 10 0 0Z" fill="#2FA67A"/><path d="M0 0C12-28 42-34 60-24 50 0 22 8 0 0Z" fill="#45BF8F"/><path d="M-4-2c-14-10-28-14-44-14M4-3c14-12 28-16 46-19" stroke="#1B7F5A" stroke-width="2.500" fill="none" stroke-linecap="round"/></g>`;
const flower = (x: number, y: number, k: number, petal: string) => `<g transform="translate(${x} ${y}) scale(${k})">${[0, 72, 144, 216, 288].map((r) => `<ellipse cx="0" cy="-15" rx="10" ry="14" transform="rotate(${r})" fill="${petal}"/>`).join("")}<circle r="9" fill="#FFB84D"/></g>`;

/** 200 x 200: seed, sprout, young plant, first flower and three flowers. */
export function plant(step: number): string {
  if (step <= 0) return `${pot}<ellipse cx="100" cy="117" rx="11" ry="8" fill="#8A5A44"/>${shine("M94 114c2-2 5-3 8-2", 2.5)}`;
  const top = [0, 92, 66, 52, 46][step];
  const stem = `<path d="M100 122C98 ${top + 30} 101 ${top + 14} 100 ${top}" stroke="#1B7F5A" stroke-width="6" fill="none" stroke-linecap="round"/>`;
  return [
    pot, stem, leafPair(step === 1 ? top + 2 : 108, step === 1 ? 0.55 : 0.8),
    step >= 2 ? leafPair(top + 14, step === 2 ? 0.7 : 0.62) : "",
    step >= 3 ? flower(100, top - 6, 1.1, "#FF9AA8") : "",
    step >= 4 ? `<path d="M100 92c-14-6-24-14-30-28M100 84c12-4 24-14 30-30" stroke="#1B7F5A" stroke-width="4.500" fill="none" stroke-linecap="round"/>${flower(68, 58, 0.8, "#FFC3B0")}${flower(132, 48, 0.85, "#B8A5F0")}` : "",
  ].join("");
}

/** Weekly pill box with seven lids, one of them open, 320 x 200. */
export const PILLBOX = `
  <ellipse cx="160" cy="186" rx="140" ry="9" fill="#12304A" opacity=".12"/>
  <rect x="16" y="92" width="288" height="88" rx="18" fill="#0B6F69"/><rect x="16" y="84" width="288" height="84" rx="18" fill="#12A096"/>
  ${[0, 1, 2, 3, 4, 5, 6].map((i) => i === 2 ? `<rect x="${26 + i * 39}" y="98" width="34" height="56" rx="9" fill="#0A5F5A"/><circle cx="${43 + i * 39}" cy="120" r="9" fill="#FFB84D"/><rect x="${33 + i * 39}" y="132" width="20" height="11" rx="5.500" fill="#FF7A66"/>
    <path d="M${26 + i * 39} 96l-5-44a9 9 0 0 1 8-9l22-2a9 9 0 0 1 9 8l0 47Z" fill="#BFEDE8" stroke="#12A096" stroke-width="3"/>`
    : `<rect x="${26 + i * 39}" y="98" width="34" height="56" rx="9" fill="#D9F5F2"/><path d="M${33 + i * 39} 106h14" stroke="#FFFFFF" stroke-width="5" stroke-linecap="round"/>${i < 2 ? `<path d="M${36 + i * 39} 127l5 5 9-10" stroke="#1B8A52" stroke-width="4.500" fill="none" stroke-linecap="round" stroke-linejoin="round"/>` : `<circle cx="${43 + i * 39}" cy="127" r="6" fill="#8FCFC8"/>`}`).join("")}`;

/** Brand: a capsule that is also a check mark, 100 x 100. */
export const MARK = `
  <path d="M22 50l19 19" stroke="#FF7A66" stroke-width="25" stroke-linecap="round"/><path d="M41 69l38-40" stroke="#FFFFFF" stroke-width="25" stroke-linecap="round"/>
  <path d="M46 56L74 27" stroke="#CFEFEC" stroke-width="5" stroke-linecap="round"/><path d="M22 44l9 9" stroke="#FFB3A5" stroke-width="5" stroke-linecap="round"/>`;
