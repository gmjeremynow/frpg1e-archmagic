/**
 * The archmage subclass (Archmagic: Gamemaster Sourcebook, Mayfair Games Role Aids, 1993, p.7-8).
 * Pure data and functions, no Foundry calls.
 */
export const KEY = "archmage";
export const MID = "frpg1e-archmagic";
export const SRC = "Archmagic p.7-8";

/** Experience as the magic-user: 3,000,001 for 18th level, then 375,000 a level (the book prints 3,000,000 / 3,375,000 / 3,750,000 ...). */
export const XP = [0, 2501, 5001, 10001, 22501, 40001, 60001, 90001, 135001, 250001, 375001, 750001, 1125001,
  1500001, 1875001, 2250001, 2625001, 3000001];
export const XP_STEP = 375000;
export const START = 18;

/** Archmage Spell Progression (p.8), 18th-35th; below 18th the magic-user table. */
const MU = {
  1: [1], 2: [2], 3: [2, 1], 4: [3, 2], 5: [4, 2, 1], 6: [4, 2, 2], 7: [4, 3, 2, 1], 8: [4, 3, 3, 2],
  9: [4, 3, 3, 2, 1], 10: [4, 4, 3, 2, 2], 11: [4, 4, 4, 3, 3], 12: [4, 4, 4, 4, 4, 1],
  13: [5, 5, 5, 4, 4, 2], 14: [5, 5, 5, 4, 4, 2, 1], 15: [5, 5, 5, 5, 5, 2, 1],
  16: [5, 5, 5, 5, 5, 3, 2, 1], 17: [5, 5, 5, 5, 5, 3, 3, 2]
};
const AM = {
  18: [5, 5, 5, 5, 5, 3, 3, 2, 1], 19: [5, 5, 5, 5, 5, 3, 3, 3, 1], 20: [5, 5, 5, 5, 5, 4, 3, 3, 2],
  21: [5, 5, 5, 5, 5, 4, 4, 4, 2], 22: [5, 5, 5, 5, 5, 5, 4, 4, 2], 23: [5, 5, 5, 5, 5, 5, 5, 5, 3],
  24: [5, 5, 5, 5, 5, 5, 5, 5, 4], 25: [5, 5, 5, 5, 5, 5, 5, 5, 5], 26: [6, 6, 6, 6, 5, 5, 5, 5, 5],
  27: [6, 6, 6, 6, 6, 6, 6, 5, 5], 28: [6, 6, 6, 6, 6, 6, 6, 6, 6], 29: [7, 7, 7, 7, 6, 6, 6, 6, 6],
  30: [7, 7, 7, 7, 7, 7, 7, 6, 6], 31: [8, 8, 8, 8, 7, 7, 7, 6, 6], 32: [8, 8, 8, 8, 7, 7, 7, 7, 7],
  33: [8, 8, 8, 8, 8, 8, 8, 7, 7], 34: [9, 9, 9, 9, 8, 8, 8, 8, 7], 35: [9, 9, 9, 9, 9, 9, 9, 9, 8]
};
export const SPELLS = { ...MU, ...AM };
export const MAX = 35;

/** Archmagic levels by the spell progression's "special" column (p.8): 10th at 21st, then one more every two levels. */
export const ARCH_BY_TABLE = [[21, 10], [23, 11], [25, 12], [27, 13], [29, 14], [31, 15]];
/** Archmagic Skill Requirement (p.41): the level needed to cast safely. */
export const ARCH_REQUIRED = { 10: 20, 11: 22, 12: 24, 13: 26, 14: 28, 15: 30 };
export const archByTable = L => ARCH_BY_TABLE.filter(([l]) => L >= l).map(([, s]) => s).pop() ?? 0;
export const archByCasting = L => Object.entries(ARCH_REQUIRED).filter(([, l]) => L >= l).map(([s]) => +s).pop() ?? 0;
/** First level spells usable at will: one at 21st, two at 24th, "etc." (read as one more every three levels). */
export const atWill = L => (L < 21 ? 0 : 1 + Math.floor((L - 21) / 3));

export const MINIMUMS = { int: 17, wis: 17, dex: 14, con: 14, str: 11 };
export const RACES = ["human", "elf", "half-elf"];
export const raceOK = r => { const s = String(r ?? "human") || "human"; return s === "human" || s.startsWith("elf") || s.startsWith("half-elf"); };

export function classDef() {
  return {
    label: "Archmage (Archmagic)", source: "Archmagic", src: "Archmagic",
    as: "magicuser", hitDie: 4, firstDice: 1, maxHD: 11, afterHP: 1, matrix: "magicuser", save: "magicuser",
    fighterCon: false, nonProf: -5, maxLevel: MAX,
    spells: [{ list: "magicuser", progression: KEY }],
    profSlots: [1, 3, 1, 2, 6],
    xp: XP, xpStep: XP_STEP
  };
}
export const ord = n => `${n}${[, "st", "nd", "rd"][n % 100 > 10 && n % 100 < 14 ? 0 : n % 10] ?? "th"}`;
