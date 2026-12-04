// WORDGRAFT tuning: round length, tray, scoring, letter values and Forge Bounties.
// v2: the clock is capped at 90 s — a single graft adds +0s, a double graft +2s,
// a Clock tile +3s, a cleared bounty +4s. Rank tiers are retuned so the solver's
// ~13k-point optimal rounds still have to work for an S (S at 6000, not 3200).

export const ROUND_SECONDS = 90;
export const MAX_TIME_SECONDS = 90;
export const TRAY_SIZE = 7;
export const MAX_EDITS = 2;
export const MIN_WORD_LEN = 3;
export const MAX_WORD_LEN = 9;
export const MAX_HINTS = 3;
export const REROLL_TIME_COST = 3;
export const MIN_TIME_TO_REROLL = 7;
export const MAX_COMBO = 4;

// Scrabble-style point values per letter, used for tile badges and scoring.
export const LETTER_POINTS = {
  A: 10, E: 10, I: 10, O: 10, R: 10, S: 10, T: 10, N: 10, L: 10,
  D: 15, G: 15, U: 15, C: 15, M: 15, P: 15,
  B: 20, F: 20, H: 20, V: 20, W: 20, Y: 20,
  K: 25,
  J: 35, X: 35,
  Q: 40, Z: 40,
};

// Weighted draw table for new supply tiles (common letters show up more often).
export const LETTER_WEIGHTS = [
  ['E', 11], ['A', 9], ['R', 9], ['S', 9], ['T', 9], ['O', 8], ['N', 8], ['I', 8], ['L', 7],
  ['D', 6], ['C', 5], ['P', 5], ['M', 5], ['H', 5], ['U', 4], ['G', 4], ['B', 4], ['F', 3],
  ['W', 3], ['Y', 3], ['K', 3], ['V', 2], ['X', 1], ['J', 1], ['Z', 1],
];

// Retuned in the v1 rebuild: the solver hits S every round at the old tiers,
// so S moved 3200 -> 6000, A 2000 -> 3500, B 1100 -> 1800, C 500 -> 800.
export const RANK_TIERS = [
  { rank: 'S', title: 'Master Wordsmith', minScore: 6000, color: '#b45309' },
  { rank: 'A', title: 'Guild Artisan', minScore: 3500, color: '#0f766e' },
  { rank: 'B', title: 'Journeyman', minScore: 1800, color: '#1d4ed8' },
  { rank: 'C', title: 'Apprentice', minScore: 800, color: '#6d28d9' },
  { rank: 'D', title: 'Novice Setter', minScore: 0, color: '#475569' },
];

export const BOUNTY_BONUS_POINTS = 250;
export const BOUNTY_BONUS_SECONDS = 4;

// Rotating single-goal bounties shown in the top banner; clearing one pays +250 pts and +4s.
export const BOUNTY_TEMPLATES = [
  { id: 'len6', label: 'Forge a 6+ letter word', badge: '6+ LETTERS', check: (m) => m.word.length >= 6 },
  { id: 'double', label: 'Land a Double Graft (2 edits)', badge: '2 EDITS', check: (m) => m.isDoubleGraft },
  { id: 'special', label: 'Graft a Gold or Clock tile', badge: 'SPECIAL TILE', check: (m) => m.usedSpecials.length > 0 },
  { id: 'insert', label: 'Insert a letter to grow the word', badge: 'INSERT', check: (m) => m.ops.some((o) => o.type === 'insert') },
  { id: 'combo3', label: 'Reach a x3 Combo streak', badge: 'x3 COMBO', check: (m) => m.combo >= 3 },
  { id: 'ends_rse', label: 'Forge a word ending in R, S, or E', badge: 'END R/S/E', check: (m) => /[RSE]$/.test(m.word) },
  { id: 'trim', label: 'Trim a letter cleanly', badge: 'TRIM', check: (m) => m.ops.some((o) => o.type === 'trim') },
  { id: 'len7', label: 'Forge a 7+ letter word', badge: '7+ LETTERS', check: (m) => m.word.length >= 7 },
];

export function getRankForScore(score) {
  for (const tier of RANK_TIERS) {
    if (score >= tier.minScore) return tier;
  }
  return RANK_TIERS[RANK_TIERS.length - 1];
}
