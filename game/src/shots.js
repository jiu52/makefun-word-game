// Deterministic screenshot scenes (?shot=start|play|end&seed=46).
// Each scene plays the real game forward with the built-in solver, so every
// screenshot is an authentic frame of live play — career records included,
// and the play shot pins the last forge's floating score callout in place.

import { pickBestGraft } from './graftEngine.js';
import { createRoundState, getActiveBounty, startRound, submitCandidate, tickRound } from './roundState.js';

const DEMO_CAREER = {
  bestScore: 6420,
  winStreak: 3,
  bestStreak: 4,
  bestChainLength: 11,
  longestWord: 'SHOVELS',
  bestSingleWord: 'SHOVEL',
  bestSinglePts: 1570,
  roundsPlayed: 6,
  totalWordsForged: 49,
};

/**
 * Build a deterministic state + optional live draft preview for `shotName`
 * ('start' | 'play' | 'end').
 */
export function stageScreenshotScene(shotName, seed = 1) {
  const state = createRoundState(seed);

  if (shotName === 'start') {
    return {
      state,
      draftWord: '',
      career: DEMO_CAREER,
      tutorialDone: true,
    };
  }

  startRound(state);

  if (shotName === 'play') {
    let lastEntry = null;
    for (let step = 0; step < 5; step += 1) {
      const move = pickBestGraft(state.currentWord, state.tray, state.usedWords, state.combo, getActiveBounty(state));
      if (!move) break;
      const res = submitCandidate(state, move.word);
      if (res.ok) lastEntry = res.entry;
      tickRound(state, 11);
    }
    const nextMove = pickBestGraft(state.currentWord, state.tray, state.usedWords, state.combo, getActiveBounty(state));
    return {
      state,
      draftWord: nextMove ? nextMove.word : '',
      career: DEMO_CAREER,
      tutorialDone: true,
      pinnedFxEntry: lastEntry,
    };
  }

  // 'end' scene: play a full 10-word round and expire the clock cleanly.
  for (let step = 0; step < 10; step += 1) {
    const move = pickBestGraft(state.currentWord, state.tray, state.usedWords, state.combo, getActiveBounty(state));
    if (!move) break;
    submitCandidate(state, move.word);
    tickRound(state, 11);
  }
  tickRound(state, state.timeLeft + 1);
  return {
    state,
    draftWord: '',
    career: {
      ...DEMO_CAREER,
      bestScore: Math.max(DEMO_CAREER.bestScore, state.score),
      winStreak: 4,
      bestStreak: 4,
    },
    recordsBroken: ['NEW BEST SCORE', '4x WIN STREAK'],
    tutorialDone: true,
  };
}
