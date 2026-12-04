// Persistent local career records, win-streak tracking, tutorial flag, and
// the shareable chain formatter. All localStorage — nothing leaves the machine.

// A "win" is a round at Rank B (Journeyman) or better: 1800 points with the
// retuned tiers in config.js.
const CAREER_KEY = 'wordgraft_career_v2';
const TUTORIAL_KEY = 'wordgraft_tutorial_done_v1';
const WIN_SCORE_THRESHOLD = 1800;

function defaultCareer() {
  return {
    bestScore: 0,
    winStreak: 0,
    bestStreak: 0,
    bestChainLength: 0,
    bestChainPreview: '',
    longestWord: '',
    bestSingleWord: '',
    bestSinglePts: 0,
    roundsPlayed: 0,
    totalWordsForged: 0,
  };
}

/** Load career records safely from localStorage. */
export function loadCareer() {
  try {
    const raw = window.localStorage.getItem(CAREER_KEY);
    if (!raw) return defaultCareer();
    const parsed = JSON.parse(raw);
    return { ...defaultCareer(), ...parsed };
  } catch {
    return defaultCareer();
  }
}

/** Save career object safely to localStorage. */
function saveCareer(career) {
  try {
    window.localStorage.setItem(CAREER_KEY, JSON.stringify(career));
  } catch {
    // Ignore storage quota or private-mode restrictions.
  }
}

export function hasCompletedTutorial() {
  try {
    return window.localStorage.getItem(TUTORIAL_KEY) === '1';
  } catch {
    return false;
  }
}

export function markTutorialCompleted() {
  try {
    window.localStorage.setItem(TUTORIAL_KEY, '1');
  } catch {
    // Ignore storage restrictions.
  }
}

/**
 * Update persistent career milestones at the end of a timed round.
 * Returns the updated career profile and a list of newly broken record labels.
 */
export function recordRoundCareer(summary) {
  const career = loadCareer();
  const recordsBroken = [];

  career.roundsPlayed += 1;
  career.totalWordsForged += summary.wordsForged;

  if (summary.score > career.bestScore) {
    career.bestScore = summary.score;
    recordsBroken.push('NEW BEST SCORE');
  }

  if (summary.score >= WIN_SCORE_THRESHOLD) {
    career.winStreak += 1;
    if (career.winStreak > career.bestStreak) {
      career.bestStreak = career.winStreak;
      if (career.bestStreak >= 2) recordsBroken.push(`${career.bestStreak}x WIN STREAK`);
    }
  } else {
    career.winStreak = 0;
  }

  if (summary.wordsForged > career.bestChainLength) {
    career.bestChainLength = summary.wordsForged;
    const sample = summary.chain.map((c) => c.word);
    career.bestChainPreview =
      sample.length > 5
        ? `${sample.slice(0, 3).join(' → ')} → … → ${sample[sample.length - 1]}`
        : sample.join(' → ');
    if (summary.wordsForged >= 3) recordsBroken.push('BEST CHAIN');
  }

  if (summary.longestWord && summary.longestWord.length > (career.longestWord || '').length) {
    career.longestWord = summary.longestWord;
    if (summary.longestWord.length >= 6) recordsBroken.push('LONGEST WORD');
  }

  if (summary.bestMove && summary.bestMove.points > career.bestSinglePts) {
    career.bestSinglePts = summary.bestMove.points;
    career.bestSingleWord = summary.bestMove.word;
  }

  saveCareer(career);
  return { career, recordsBroken };
}

/** Compute the deterministic offline Daily Challenge seed & label from the local date. */
export function getDailySeedInfo(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return {
    seed: Number(`${y}${m}${d}`),
    label: `${y}-${m}-${d}`,
  };
}

/** Format a crisp shareable text card of the player's forged word chain & seed. */
export function formatShareableChain(state, summary) {
  const chainWords = summary.chain.map((c) => c.word).join(' → ');
  const tag = state.dailyLabel ? `Daily ${state.dailyLabel}` : `Seed #${state.seed}`;
  return [
    `WORDGRAFT · ${tag}`,
    `Rank ${summary.rankInfo.rank} (${summary.rankInfo.title}) · ${summary.score.toLocaleString('en-US')} pts · ${summary.wordsForged} words · Peak x${summary.bestCombo}`,
    chainWords,
  ].join('\n');
}
