// Small typography rules for every text of the screens.

/** Keeps in one line what is read together ("850 mg", "8:00 a. m.") and does not repeat the point that closes "a. m.". */
export const neat = (text: string): string => text
  .replace(/(\d)\s(?=(?:mg|mcg|g|ml|mL|mmHg|kg|min|%|[ap]\. m\.|[AP]M)(?![\p{L}\d]))/gu, "$1\u00A0")
  .replace(/\b([ap])\. m\.(\.(?=\s|$))?/g, "$1.\u00A0m.");
