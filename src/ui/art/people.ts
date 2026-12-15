// People of the app, drawn for it: Rosa, who takes her medicines, and Dr. Salas, who reads her report. Vector, so they are sharp
// on any screen, weigh a few KB and belong to the project. Each drawing is the content of an <svg> of the given size.

const SKIN = { light: "#F3BE98", lightShade: "#E5A37B", tan: "#D99A6C", tanShade: "#C4824F" };
const NAVY = "#12304A";

/** Waist-up, 300 x 340. The arm with the phone is a separate layer, so it can move. */
export const ROSA = `
  <ellipse cx="150" cy="44" rx="40" ry="34" fill="#C9D3DC"/>
  <path d="M122 34c14-12 42-13 56 0" stroke="#AEBBC7" stroke-width="4" fill="none" stroke-linecap="round"/>
  <path d="M119 48c16-10 46-10 62 1" stroke="#AEBBC7" stroke-width="4" fill="none" stroke-linecap="round"/>
  <path d="M76 128c-8-52 24-82 74-82s82 30 74 82c-2 22-10 36-20 42H96c-10-6-18-20-20-42Z" fill="#DCE4EA"/>
  <path d="M126 188h48v42c0 14-48 14-48 0Z" fill="${SKIN.lightShade}"/>
  <path d="M28 340c0-74 34-112 92-122l30 22 30-22c58 10 92 48 92 122Z" fill="#FF7A66"/>
  <path d="M116 219l34 25 34-25c-2 46-14 86-34 121-20-35-32-75-34-121Z" fill="#FFF4E8"/>
  <path d="M120 218c-18 34-20 84-12 122M180 218c18 34 20 84 12 122" stroke="#E85F4C" stroke-width="6" fill="none" stroke-linecap="round"/>
  <path d="M124 222c10 18 42 18 52 0" stroke="#FFD27A" stroke-width="7" stroke-dasharray=".1 10" stroke-linecap="round" fill="none"/>
  <ellipse cx="88" cy="140" rx="11" ry="15" fill="${SKIN.lightShade}"/><ellipse cx="212" cy="140" rx="11" ry="15" fill="${SKIN.lightShade}"/>
  <circle cx="88" cy="157" r="5" fill="#FFB84D"/><circle cx="212" cy="157" r="5" fill="#FFB84D"/>
  <path d="M92 122c0-40 24-60 58-60s58 20 58 60v20c0 40-28 62-58 62s-58-22-58-62Z" fill="${SKIN.light}"/>
  <path d="M86 128c2-44 26-72 66-72 38 0 60 26 62 70-12-6-24-22-30-38-18 22-56 34-98 40Z" fill="#DCE4EA"/>
  <path d="M104 106c24-6 50-16 70-34M122 112c22-6 42-16 58-30" stroke="#BECAD4" stroke-width="3.500" fill="none" stroke-linecap="round"/>
  <circle cx="112" cy="166" r="12" fill="#FF7A66" opacity=".32"/><circle cx="188" cy="166" r="12" fill="#FF7A66" opacity=".32"/>
  <path d="M108 122c8-6 18-6 25-1M167 121c8-5 18-5 25 1" stroke="#A9B6C2" stroke-width="5" fill="none" stroke-linecap="round"/>
  <path d="M113 145c5-8 15-8 20 0M167 145c5-8 15-8 20 0" stroke="${NAVY}" stroke-width="4.500" fill="none" stroke-linecap="round"/>
  <circle cx="123" cy="143" r="20" fill="#FFFFFF" fill-opacity=".28" stroke="${NAVY}" stroke-width="4"/><circle cx="177" cy="143" r="20" fill="#FFFFFF" fill-opacity=".28" stroke="${NAVY}" stroke-width="4"/>
  <path d="M143 140c4-4 10-4 14 0M103 139l-12-4M197 139l12-4" stroke="${NAVY}" stroke-width="4" fill="none" stroke-linecap="round"/>
  <path d="M150 148c-4 8-5 13 2 15" stroke="${SKIN.lightShade}" stroke-width="4" fill="none" stroke-linecap="round"/>
  <path d="M129 175c10 16 32 16 42 0Z" fill="#FFFFFF" stroke="#B5453A" stroke-width="4" stroke-linejoin="round"/>`;

/** Arm of Rosa holding the phone; same canvas as ROSA. */
export const ROSA_ARM = `
  <path d="M262 340c8-30 6-58-8-78-10-14-28-14-34 2-8 24-10 48-8 76Z" fill="#F26552"/>
  <path d="M216 268c-6-14 0-28 14-32l22-4c10 0 16 8 14 18l-6 26c-12 12-34 12-44-8Z" fill="${SKIN.light}"/>
  <rect x="196" y="158" width="62" height="104" rx="12" transform="rotate(9 227 210)" fill="${NAVY}"/>
  <rect x="201" y="164" width="52" height="92" rx="8" transform="rotate(9 227 210)" fill="#E6F7F5"/>
  <g transform="rotate(9 227 210)"><circle cx="227" cy="196" r="17" fill="#1B8A52"/><path d="M219 196l6 6 11-12" stroke="#FFFFFF" stroke-width="4.500" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
  <rect x="209" y="222" width="36" height="6" rx="3" fill="#8FCFC8"/><rect x="215" y="234" width="24" height="6" rx="3" fill="#BFE6E1"/></g>
  <path d="M250 236c8 0 12 4 12 9s-4 8-10 8M252 252c7 1 10 4 9 9s-5 7-11 6" stroke="${SKIN.lightShade}" stroke-width="10" fill="none" stroke-linecap="round"/>
  <path d="M250 235c8 0 12 4 12 9M252 251c7 1 10 4 9 9" stroke="${SKIN.light}" stroke-width="7" fill="none" stroke-linecap="round"/>`;

/** Waist-up, 300 x 340. */
export const DOCTOR = `
  <path d="M122 190h56v44c0 16-56 16-56 0Z" fill="${SKIN.tanShade}"/>
  <path d="M18 340c0-78 36-114 100-126l32 24 32-24c64 12 100 48 100 126Z" fill="#FFFFFF"/>
  <path d="M18 340c0-78 36-114 100-126l8 6C70 236 48 276 46 340Z" fill="#E3EEF2"/>
  <path d="M112 216l38 28 38-28c2 48-10 90-38 124-28-34-40-76-38-124Z" fill="#0F9088"/>
  <path d="M128 222l22 26 22-26 4 6-26 44-26-44Z" fill="#0B6F69"/>
  <path d="M114 213l-22 34 22 14-8 14 44 65M186 213l22 34-22 14 8 14-44 65" stroke="#C7D7DE" stroke-width="4" fill="#FFFFFF" stroke-linejoin="round"/>
  <path d="M104 226c-10 36-6 62 12 76M196 226c8 26 8 44 2 60" stroke="${NAVY}" stroke-width="6" fill="none" stroke-linecap="round"/>
  <circle cx="197" cy="296" r="13" fill="#8FA6B5" stroke="${NAVY}" stroke-width="5"/><circle cx="118" cy="304" r="5" fill="${NAVY}"/>
  <rect x="214" y="284" width="34" height="5" rx="2.500" fill="#C7D7DE"/><rect x="222" y="272" width="5" height="14" rx="2" fill="#FF7A66"/><rect x="231" y="274" width="5" height="12" rx="2" fill="#0F9088"/>
  <ellipse cx="86" cy="138" rx="11" ry="16" fill="${SKIN.tanShade}"/><ellipse cx="214" cy="138" rx="11" ry="16" fill="${SKIN.tanShade}"/>
  <path d="M90 108c0-38 24-58 60-58s60 20 60 58v36c0 40-30 64-60 64s-60-24-60-64Z" fill="${SKIN.tan}"/>
  <path d="M90 150c0 40 30 60 60 60s60-20 60-60c-6 10-14 12-24 8-12-5-24-5-36-5s-24 0-36 5c-10 4-18 2-24-8Z" fill="#3A2A25"/>
  <path d="M128 172c12 14 32 14 44 0Z" fill="#FFFFFF"/>
  <path d="M82 116c-8-46 16-84 62-86 22-12 64 0 72 32 6 20 4 38 2 54-8-8-12-20-13-32-26 8-70 8-96-8-8 10-14 24-27 40Z" fill="#3A2A25"/>
  <path d="M106 44c18-12 44-14 64-4" stroke="#5A443C" stroke-width="5" fill="none" stroke-linecap="round"/>
  <path d="M108 112c8-6 18-6 26-1M166 111c8-5 18-5 26 1" stroke="#3A2A25" stroke-width="6" fill="none" stroke-linecap="round"/>
  <ellipse cx="122" cy="130" rx="6" ry="7" fill="${NAVY}"/><ellipse cx="178" cy="130" rx="6" ry="7" fill="${NAVY}"/><circle cx="124" cy="127" r="2" fill="#FFFFFF"/><circle cx="180" cy="127" r="2" fill="#FFFFFF"/>
  <path d="M150 130c-4 9-6 14 2 16" stroke="${SKIN.tanShade}" stroke-width="4.500" fill="none" stroke-linecap="round"/>`;
