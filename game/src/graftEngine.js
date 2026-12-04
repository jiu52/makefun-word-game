// WORDGRAFT core: how a candidate word relates to the live word (swap/insert/trim),
// whether the supply tray can pay for the new letters, scoring, and a fast solver.
// v2: hints and the solver now prefer the 10,080-word common set, so nudges point
// at words a human would actually think of.

import { LETTER_POINTS, MAX_COMBO, MAX_EDITS, MAX_WORD_LEN, MIN_WORD_LEN } from './config.js';
import { COMMON_WORD_SET, WORD_SET } from './dictionary.js';

// All edit scripts turning `from` into `to` with at most maxEdits operations.
// With maxEdits <= 2 the search is tiny, so we enumerate exactly.
function collectAlignments(from, to, maxEdits = MAX_EDITS) {
  const results = [];
  const fLen = from.length;
  const tLen = to.length;
  if (Math.abs(fLen - tLen) > maxEdits) return results;

  const path = [];
  function walk(i, j, edits) {
    if (Math.abs((fLen - i) - (tLen - j)) + edits > maxEdits) return;
    if (i === fLen && j === tLen) {
      results.push(path.slice());
      return;
    }
    if (i < fLen && j < tLen && from[i] === to[j]) {
      path.push({ type: 'keep', ch: from[i], fromIdx: i, toIdx: j });
      walk(i + 1, j + 1, edits);
      path.pop();
      return; // Greedy match on equal neighbours keeps the script list short and unambiguous.
    }
    if (edits >= maxEdits) return;

    if (i < fLen && j < tLen) {
      path.push({ type: 'swap', fromCh: from[i], toCh: to[j], fromIdx: i, toIdx: j });
      walk(i + 1, j + 1, edits + 1);
      path.pop();
    }
    if (j < tLen) {
      path.push({ type: 'insert', toCh: to[j], toIdx: j });
      walk(i, j + 1, edits + 1);
      path.pop();
    }
    if (i < fLen) {
      path.push({ type: 'trim', fromCh: from[i], fromIdx: i });
      walk(i + 1, j, edits + 1);
      path.pop();
    }
  }

  walk(0, 0, 0);
  return results;
}

// Match the letters an edit script needs against the supply tray, preferring
// special (gold, then clock) tiles when several tiles carry the same letter.
function matchTrayTiles(ops, tray) {
  const available = tray.slice().sort((a, b) => {
    const rank = (s) => (s === 'gold' ? 2 : s === 'clock' ? 1 : 0);
    return rank(b.special) - rank(a.special);
  });
  const usedIds = [];
  const usedSpecials = [];
  const missing = [];
  const boundOps = [];

  for (const op of ops) {
    if (op.type === 'swap' || op.type === 'insert') {
      const idx = available.findIndex((t) => t.letter === op.toCh && !usedIds.includes(t.id));
      if (idx === -1) {
        missing.push(op.toCh);
        boundOps.push(op);
      } else {
        const tile = available[idx];
        usedIds.push(tile.id);
        if (tile.special) usedSpecials.push(tile.special);
        boundOps.push({ ...op, tileId: tile.id, special: tile.special });
      }
    } else {
      boundOps.push(op);
    }
  }

  return { ok: missing.length === 0, boundOps, usedIds, usedSpecials, missing };
}

// Short human label for a set of edits, e.g. "DOUBLE SWAP" or "TRIM + SWAP".
function labelEdits(ops) {
  const edits = ops.filter((o) => o.type !== 'keep');
  if (edits.length === 1) {
    const t = edits[0].type;
    if (t === 'swap') return 'SWAP';
    if (t === 'insert') return 'INSERT';
    return 'TRIM';
  }
  const counts = { swap: 0, insert: 0, trim: 0 };
  for (const e of edits) counts[e.type] += 1;
  if (counts.swap === 2) return 'DOUBLE SWAP';
  if (counts.insert === 2) return 'DOUBLE INSERT';
  if (counts.trim === 2) return 'DOUBLE TRIM';
  if (counts.swap === 1 && counts.insert === 1) return 'SWAP + INSERT';
  if (counts.swap === 1 && counts.trim === 1) return 'TRIM + SWAP';
  return 'TRIM + INSERT';
}

/**
 * Judge a candidate word against the live word, the supply tray and the words
 * already forged this round. Always explains itself so the UI can show a reason.
 */
export function analyzeGraft(currentWord, rawCandidate, tray, usedWords) {
  const from = String(currentWord || '').toUpperCase();
  const to = String(rawCandidate || '').trim().toUpperCase();

  if (!to) {
    return { valid: false, status: 'empty', reason: 'Click tiles or type a new word', word: '' };
  }
  if (!/^[A-Z]+$/.test(to)) {
    return { valid: false, status: 'chars', reason: 'Letters A-Z only', word: to };
  }
  if (to === from) {
    return { valid: false, status: 'same', reason: 'Change 1 or 2 letters from the live word', word: to };
  }
  if (to.length < MIN_WORD_LEN) {
    return { valid: false, status: 'short', reason: `Words must be at least ${MIN_WORD_LEN} letters`, word: to };
  }
  if (to.length > MAX_WORD_LEN) {
    return { valid: false, status: 'long', reason: `Words can be at most ${MAX_WORD_LEN} letters`, word: to };
  }

  const alignments = collectAlignments(from, to, MAX_EDITS);
  if (alignments.length === 0) {
    return {
      valid: false,
      status: 'distance',
      reason: `Max ${MAX_EDITS} letter edits per graft`,
      word: to,
    };
  }

  let bestMatch = null;
  let closestMissing = null;

  for (const ops of alignments) {
    const editCount = ops.filter((o) => o.type !== 'keep').length;
    if (editCount === 0 || editCount > MAX_EDITS) continue;
    const match = matchTrayTiles(ops, tray);
    if (match.ok) {
      // Prefer fewer edits, then special tiles spent.
      const specialWeight = match.usedSpecials.reduce((s, sp) => s + (sp === 'gold' ? 3 : 2), 0);
      const rankScore = -editCount * 100 + specialWeight;
      if (!bestMatch || rankScore > bestMatch.rankScore) {
        bestMatch = { ...match, editCount, rankScore };
      }
    } else if (!closestMissing || match.missing.length < closestMissing.missing.length) {
      closestMissing = { ...match, editCount };
    }
  }

  if (!bestMatch) {
    const need = closestMissing.missing.map((ch) => `'${ch}'`).join(' and ');
    return {
      valid: false,
      status: 'tray',
      reason: `Need ${need} from Supply Tray`,
      word: to,
      ops: closestMissing.boundOps,
      missing: closestMissing.missing,
    };
  }

  if (usedWords && usedWords.has(to)) {
    return {
      valid: false,
      status: 'repeat',
      reason: `Already forged "${to}" this round`,
      word: to,
      ops: bestMatch.boundOps,
    };
  }

  if (!WORD_SET.has(to)) {
    return {
      valid: false,
      status: 'dictionary',
      reason: `"${to}" is not in the lexicon`,
      word: to,
      ops: bestMatch.boundOps,
      usedTileIds: bestMatch.usedIds,
    };
  }

  // A double graft only counts when it actually spends a tray tile; a pure
  // double trim costs nothing and stays a normal graft.
  const isDoubleGraft = bestMatch.editCount === 2 && bestMatch.usedIds.length >= 1;
  return {
    valid: true,
    status: 'ok',
    reason: 'Ready to forge',
    word: to,
    ops: bestMatch.boundOps,
    editCount: bestMatch.editCount,
    editLabel: labelEdits(bestMatch.boundOps),
    isDoubleGraft,
    usedTileIds: bestMatch.usedIds,
    usedSpecials: bestMatch.usedSpecials,
  };
}

/**
 * Points, next combo and time bonus for a validated graft.
 * Clock is capped at 90 s: single graft +0s, double graft +2s, each Clock tile +3s.
 */
export function scoreGraft(analysis, currentCombo) {
  const nextCombo = analysis.isDoubleGraft
    ? Math.min(MAX_COMBO, currentCombo + 1)
    : analysis.usedTileIds.length > 0
      ? Math.min(MAX_COMBO, currentCombo + (analysis.word.length >= 6 ? 1 : 0))
      : currentCombo;

  const activeMultiplier = Math.max(1, nextCombo);
  const lengthBase = analysis.word.length * 18;
  let graftLetterBonus = 0;
  for (const op of analysis.ops) {
    if (op.type === 'swap' || op.type === 'insert') {
      graftLetterBonus += LETTER_POINTS[op.toCh] || 10;
    }
  }

  let rawPoints = lengthBase + graftLetterBonus;
  if (analysis.isDoubleGraft) rawPoints = Math.round(rawPoints * 1.5);
  const goldCount = analysis.usedSpecials.filter((s) => s === 'gold').length;
  if (goldCount > 0) rawPoints *= 2 * goldCount;

  const points = Math.round(rawPoints * activeMultiplier);

  let timeGain = 0;
  if (analysis.isDoubleGraft) timeGain += 2;
  const clockCount = analysis.usedSpecials.filter((s) => s === 'clock').length;
  timeGain += clockCount * 3;

  return {
    points,
    nextCombo: activeMultiplier,
    timeGain,
    goldCount,
    clockCount,
  };
}

/**
 * Enumerate valid 1-edit and 2-edit morphs reachable from `currentWord` using
 * only tiles in `tray`. Runs in ~1 ms via O(1) dictionary lookups.
 */
export function findValidGrafts(currentWord, tray, usedWords, limit = 40) {
  const from = currentWord.toUpperCase();
  const len = from.length;
  const uniqueTray = Array.from(new Set(tray.map((t) => t.letter)));
  const candidates = new Set();

  // 1-edit candidates: TRIM, SWAP, INSERT
  if (len - 1 >= MIN_WORD_LEN) {
    for (let i = 0; i < len; i += 1) {
      const w = from.slice(0, i) + from.slice(i + 1);
      if (WORD_SET.has(w) && w !== from && !usedWords.has(w)) candidates.add(w);
    }
  }
  for (let i = 0; i < len; i += 1) {
    for (const ch of uniqueTray) {
      if (ch === from[i]) continue;
      const w = from.slice(0, i) + ch + from.slice(i + 1);
      if (WORD_SET.has(w) && !usedWords.has(w)) candidates.add(w);
    }
  }
  if (len + 1 <= MAX_WORD_LEN) {
    for (let i = 0; i <= len; i += 1) {
      for (const ch of uniqueTray) {
        const w = from.slice(0, i) + ch + from.slice(i);
        if (WORD_SET.has(w) && !usedWords.has(w)) candidates.add(w);
      }
    }
  }

  // 2-edit candidates: DOUBLE SWAP, SWAP+INSERT, TRIM+SWAP, DOUBLE TRIM
  const letterCounts = new Map();
  for (const t of tray) letterCounts.set(t.letter, (letterCounts.get(t.letter) || 0) + 1);

  const canPair = (a, b) => (a === b ? (letterCounts.get(a) || 0) >= 2 : true);

  // Double swap
  for (let i = 0; i < len && candidates.size < limit * 2; i += 1) {
    for (let j = i + 1; j < len; j += 1) {
      for (const a of uniqueTray) {
        if (a === from[i]) continue;
        for (const b of uniqueTray) {
          if (b === from[j] || !canPair(a, b)) continue;
          const w = from.slice(0, i) + a + from.slice(i + 1, j) + b + from.slice(j + 1);
          if (WORD_SET.has(w) && !usedWords.has(w)) candidates.add(w);
        }
      }
    }
  }

  // Double trim (uses 0 tray tiles — the escape valve out of long 7-9 letter words)
  if (len - 2 >= MIN_WORD_LEN && candidates.size < limit * 2) {
    for (let i = 0; i < len; i += 1) {
      for (let j = i + 1; j < len; j += 1) {
        const w = from.slice(0, i) + from.slice(i + 1, j) + from.slice(j + 1);
        if (WORD_SET.has(w) && !usedWords.has(w)) candidates.add(w);
      }
    }
  }

  // Trim + Swap (uses 1 tray tile)
  if (len - 1 >= MIN_WORD_LEN && candidates.size < limit * 2) {
    for (let d = 0; d < len; d += 1) {
      const trimmed = from.slice(0, d) + from.slice(d + 1);
      for (let i = 0; i < trimmed.length; i += 1) {
        for (const ch of uniqueTray) {
          if (ch === trimmed[i]) continue;
          const w = trimmed.slice(0, i) + ch + trimmed.slice(i + 1);
          if (WORD_SET.has(w) && !usedWords.has(w)) candidates.add(w);
        }
      }
    }
  }

  // Swap + Insert (uses 2 tray tiles)
  if (len + 1 <= MAX_WORD_LEN && candidates.size < limit * 2) {
    for (let s = 0; s < len; s += 1) {
      for (const a of uniqueTray) {
        if (a === from[s]) continue;
        const swapped = from.slice(0, s) + a + from.slice(s + 1);
        for (let pos = 0; pos <= swapped.length; pos += 1) {
          for (const b of uniqueTray) {
            if (!canPair(a, b)) continue;
            const w = swapped.slice(0, pos) + b + swapped.slice(pos);
            if (WORD_SET.has(w) && !usedWords.has(w)) candidates.add(w);
          }
        }
      }
    }
  }

  const results = [];
  for (const w of candidates) {
    const analysis = analyzeGraft(from, w, tray, usedWords);
    if (analysis.valid) {
      results.push(analysis);
      if (results.length >= limit) break;
    }
  }
  return results;
}

/** Pick the most rewarding valid move — used by the Hint system and shot staging. */
export function pickBestGraft(currentWord, tray, usedWords, combo, activeBounty = null) {
  const validMoves = findValidGrafts(currentWord, tray, usedWords, 50);
  if (validMoves.length === 0) return null;

  let best = null;
  let bestUtility = -Infinity;

  for (const move of validMoves) {
    const scored = scoreGraft(move, combo);
    const enriched = { ...move, ...scored, combo: scored.nextCombo };
    let utility = scored.points + scored.timeGain * 35;
    if (COMMON_WORD_SET.has(move.word)) utility += 650;
    if (move.isDoubleGraft) utility += 120;
    if (move.usedSpecials.length > 0) utility += 160;
    if (activeBounty && activeBounty.check(enriched)) utility += 450;
    if (utility > bestUtility) {
      bestUtility = utility;
      best = enriched;
    }
  }
  return best;
}
