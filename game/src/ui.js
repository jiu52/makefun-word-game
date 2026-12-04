// WORDGRAFT DOM rendering: title screen & career ledger, interactive tutorial
// spotlight, live workbench, juicy score popups & sparks, supply tray, chain
// ribbon, and the end-of-round summary.

import { LETTER_POINTS, MIN_TIME_TO_REROLL, ROUND_SECONDS } from './config.js';
import { TUTORIAL_STEPS, getActiveBounty, getRoundSummary } from './roundState.js';

function formatClock(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  const mins = Math.floor(s / 60);
  const rem = s % 60;
  return `${mins}:${String(rem).padStart(2, '0')}`;
}

/** Collect all DOM element references once on startup. */
export function queryElements() {
  return {
    topbar: document.getElementById('topbar'),
    brandSub: document.getElementById('brand-sub'),
    hudStats: document.getElementById('hud-stats'),
    hudScore: document.getElementById('hud-score'),
    hudComboPill: document.getElementById('hud-combo-pill'),
    hudComboLabel: document.getElementById('hud-combo-label'),
    hudCombo: document.getElementById('hud-combo'),
    hudTimerPill: document.getElementById('hud-timer-pill'),
    hudTimeLabel: document.getElementById('hud-time-label'),
    hudTime: document.getElementById('hud-time'),
    hudTimerFill: document.getElementById('hud-timer-fill'),
    timeGainPop: document.getElementById('time-gain-pop'),
    btnRules: document.getElementById('btn-rules'),
    btnMute: document.getElementById('btn-mute'),

    screenTitle: document.getElementById('screen-title'),
    btnStart: document.getElementById('btn-start'),
    btnDaily: document.getElementById('btn-daily'),
    btnTutorial: document.getElementById('btn-tutorial'),
    careerBestScore: document.getElementById('career-best-score'),
    careerStreak: document.getElementById('career-streak'),
    careerBestChain: document.getElementById('career-best-chain'),
    careerLongestWord: document.getElementById('career-longest-word'),

    screenPlay: document.getElementById('screen-play'),
    tutorialBar: document.getElementById('tutorial-bar'),
    tutorialKicker: document.getElementById('tutorial-kicker'),
    tutorialPrompt: document.getElementById('tutorial-prompt'),
    btnSkipTutorial: document.getElementById('btn-skip-tutorial'),
    tutorialCompleteBox: document.getElementById('tutorial-complete-box'),
    btnBeginTimed: document.getElementById('btn-begin-timed'),

    bountyBar: document.getElementById('bounty-bar'),
    bountyText: document.getElementById('bounty-text'),
    bountyCount: document.getElementById('bounty-count'),
    playSeedBadge: document.getElementById('play-seed-badge'),
    chainCount: document.getElementById('chain-count'),
    chainList: document.getElementById('chain-list'),

    workbench: document.getElementById('workbench'),
    fxLayer: document.getElementById('fx-layer'),
    workbenchModeHint: document.getElementById('workbench-mode-hint'),
    eventToast: document.getElementById('event-toast'),
    liveWordStage: document.getElementById('live-word-stage'),
    draftPanel: document.getElementById('draft-panel'),
    draftInput: document.getElementById('draft-input'),
    btnClearDraft: document.getElementById('btn-clear-draft'),
    feedbackPill: document.getElementById('feedback-pill'),
    feedbackBadge: document.getElementById('feedback-badge'),
    feedbackText: document.getElementById('feedback-text'),
    hintBanner: document.getElementById('hint-banner'),
    hintBody: document.getElementById('hint-body'),

    supplyTray: document.getElementById('supply-tray'),
    btnForge: document.getElementById('btn-forge'),
    btnHint: document.getElementById('btn-hint'),
    hintsLeft: document.getElementById('hints-left'),
    btnReroll: document.getElementById('btn-reroll'),

    screenEnd: document.getElementById('screen-end'),
    endRankSeal: document.getElementById('end-rank-seal'),
    endRankLetter: document.getElementById('end-rank-letter'),
    endRankTitle: document.getElementById('end-rank-title'),
    endSeedLabel: document.getElementById('end-seed-label'),
    endScore: document.getElementById('end-score'),
    endRecordBadges: document.getElementById('end-record-badges'),
    sumWords: document.getElementById('sum-words'),
    sumDoubles: document.getElementById('sum-doubles'),
    sumBestWord: document.getElementById('sum-best-word'),
    sumBestPts: document.getElementById('sum-best-pts'),
    sumLongest: document.getElementById('sum-longest'),
    sumCombo: document.getElementById('sum-combo'),
    sumBounties: document.getElementById('sum-bounties'),
    sumCareerStreak: document.getElementById('sum-career-streak'),
    endChainList: document.getElementById('end-chain-list'),
    btnCopyChain: document.getElementById('btn-copy-chain'),
    btnPlayAgain: document.getElementById('btn-play-again'),
    btnReplaySeed: document.getElementById('btn-replay-seed'),
    btnBackTitle: document.getElementById('btn-back-title'),

    rulesModal: document.getElementById('rules-modal'),
    btnCloseRules: document.getElementById('btn-close-rules'),
    btnResumeRules: document.getElementById('btn-resume-rules'),
    srStatus: document.getElementById('sr-status'),
  };
}

/** Render local career records on the Title screen. */
export function renderCareerLedger(els, career, tutorialDone) {
  els.careerBestScore.textContent = career.bestScore.toLocaleString('en-US');
  els.careerStreak.textContent =
    career.bestStreak > 0
      ? `${career.winStreak} (Best ${career.bestStreak})`
      : String(career.winStreak);
  els.careerBestChain.textContent = `${career.bestChainLength} ${career.bestChainLength === 1 ? 'word' : 'words'}`;
  els.careerLongestWord.textContent = career.longestWord || '—';
  els.btnStart.textContent = tutorialDone ? 'START 90s ROUND' : 'PLAY (GUIDED START)';
}

/** Switch the visible top-level screen cleanly. */
export function renderScreenVisibility(els, status) {
  const isBoard = status === 'playing' || status === 'tutorial';
  els.screenTitle.classList.toggle('hidden', status !== 'title');
  els.screenPlay.classList.toggle('hidden', !isBoard);
  els.screenEnd.classList.toggle('hidden', status !== 'over');
  els.hudStats.classList.toggle('hidden', status === 'title');
}

/** Update score, combo overdrive aura, and the countdown clock bar. */
export function renderHud(els, state) {
  els.hudScore.textContent = state.score.toLocaleString('en-US');
  els.hudCombo.textContent = `x${state.combo}`;
  els.hudComboPill.classList.toggle('hot', state.combo >= 2 && state.combo < 4);
  els.hudComboPill.classList.toggle('overdrive', state.combo >= 4);
  els.hudComboLabel.textContent = state.combo >= 4 ? 'OVERDRIVE' : 'COMBO';
  els.workbench.classList.toggle('overdrive', state.status === 'playing' && state.combo >= 4);

  const isTut = state.status === 'tutorial';
  els.hudTimeLabel.textContent = isTut ? 'PRACTICE' : 'TIME';
  els.hudTime.textContent = isTut ? 'PAUSED' : formatClock(state.timeLeft);
  const pct = state.timeLeft <= 0 ? 0 : Math.max(0, Math.min(100, (state.timeLeft / ROUND_SECONDS) * 100));
  els.hudTimerFill.style.width = `${isTut ? 100 : pct}%`;
  els.hudTimerPill.classList.toggle('low', state.status === 'playing' && state.timeLeft <= 15);
  els.hudTimerPill.classList.toggle('paused-tut', isTut);
  els.btnReroll.disabled = isTut || state.timeLeft <= MIN_TIME_TO_REROLL;
}

/** Work out which exact element gets the pulsing spotlight during the tutorial. */
function computeTutorialGuidance(state, uiState) {
  if (state.status !== 'tutorial') return null;

  if (state.tutorialStep >= TUTORIAL_STEPS.length) {
    return {
      done: true,
      kicker: 'TUTORIAL COMPLETE!',
      prompt: 'You mastered SWAP, DOUBLE GRAFT & GOLD tiles — ready for the real 90s round!',
    };
  }

  const stepDef = TUTORIAL_STEPS[state.tutorialStep];
  const draft = (uiState.draftWord || '').toUpperCase();
  const selectedTile = state.tray.find((t) => t.id === uiState.selectedTrayId) || null;

  if (state.tutorialStep === 0) {
    if (draft === 'STOVE') {
      return { kicker: stepDef.title, prompt: stepDef.guideForge, targetForge: true };
    }
    if (selectedTile && selectedTile.letter === 'V') {
      return { kicker: stepDef.title, prompt: stepDef.guideApply, targetWordPos: stepDef.highlightWordIndex };
    }
    return { kicker: stepDef.title, prompt: stepDef.guideSelect, targetTileLetter: 'V' };
  }

  // Step 1: STOVE -> SHOVEL (swap T->H, then insert Gold L at index 5)
  if (draft === 'SHOVEL') {
    return { kicker: stepDef.title, prompt: stepDef.guideForge, targetForge: true };
  }
  if (draft === 'SHOVE') {
    if (selectedTile && selectedTile.letter === 'L') {
      return { kicker: stepDef.title, prompt: stepDef.guideInsertSecond, targetInsertPos: 5 };
    }
    return { kicker: stepDef.title, prompt: stepDef.guideSelectSecond, targetTileLetter: 'L' };
  }
  if (selectedTile && selectedTile.letter === 'H') {
    return { kicker: stepDef.title, prompt: stepDef.guideSwapFirst, targetWordPos: 1 };
  }
  return { kicker: stepDef.title, prompt: stepDef.guideSelectFirst, targetTileLetter: 'H' };
}

/** Spawn the animated floating score badge + ember sparks for forge feedback. */
export function triggerForgeEffects(els, entry, pinned = false) {
  if (!entry || !els.fxLayer) return;

  if (pinned) {
    els.fxLayer.innerHTML = '';
    els.eventToast.classList.remove('visible');
    els.eventToast.textContent = '';
  }

  const callout = document.createElement('div');
  const isGold = entry.usedSpecials && entry.usedSpecials.includes('gold');
  const kind = entry.bountyCleared
    ? 'kind-bounty'
    : isGold
      ? 'kind-gold'
      : entry.isDoubleGraft
        ? 'kind-double'
        : 'kind-forge';

  callout.className = `float-callout ${kind}${pinned ? ' pinned' : ''}`;
  const parts = [`+${entry.points.toLocaleString('en-US')}`];
  if (isGold) parts.push('★ GOLD ×2');
  else if (entry.isDoubleGraft) parts.push(entry.editLabel);
  if (entry.combo >= 4) parts.push('×4 OVERDRIVE');
  if (entry.bountyCleared) parts.push('BOUNTY!');
  callout.textContent = parts.join(' · ');
  els.fxLayer.appendChild(callout);

  if (!pinned) {
    els.workbench.classList.remove('forge-pop');
    void els.workbench.offsetWidth;
    els.workbench.classList.add('forge-pop');

    if (entry.bountyCleared) {
      els.bountyBar.classList.remove('bounty-flash');
      void els.bountyBar.offsetWidth;
      els.bountyBar.classList.add('bounty-flash');
    }

    if (entry.timeGain > 0) {
      els.timeGainPop.textContent = `+${entry.timeGain}s`;
      els.timeGainPop.classList.remove('hidden');
      window.setTimeout(() => els.timeGainPop.classList.add('hidden'), 1100);
    }

    // Burst sparks for high-impact grafts (Gold, Double Graft, x4 Combo, or Bounty)
    const bigHit = isGold || entry.isDoubleGraft || entry.combo >= 4 || entry.bountyCleared;
    const sparkCount = bigHit ? 14 : 6;
    const colors = isGold
      ? ['#f59e0b', '#fef08a', '#d97706', '#7c3aed']
      : entry.isDoubleGraft
        ? ['#7c3aed', '#a78bfa', '#0d9488', '#f59e0b']
        : ['#0d9488', '#5eead4', '#f59e0b'];

    for (let i = 0; i < sparkCount; i += 1) {
      const spark = document.createElement('span');
      spark.className = 'fx-spark';
      const angle = (Math.PI * 2 * i) / sparkCount + (Math.random() * 0.35 - 0.175);
      const dist = (bigHit ? 65 : 38) + Math.random() * 48;
      spark.style.setProperty('--tx', `${Math.round(Math.cos(angle) * dist)}px`);
      spark.style.setProperty('--ty', `${Math.round(Math.sin(angle) * dist - 14)}px`);
      spark.style.background = colors[i % colors.length];
      els.fxLayer.appendChild(spark);
      window.setTimeout(() => spark.remove(), 760);
    }

    window.setTimeout(() => callout.remove(), 1300);
  }
}

/** Render the active Forge Bounty banner OR the Guided Tutorial bar. */
function renderTopBanner(els, state, guidance) {
  const isTut = state.status === 'tutorial';
  els.tutorialBar.classList.toggle('hidden', !isTut);
  els.bountyBar.classList.toggle('hidden', isTut);
  els.tutorialCompleteBox.classList.toggle('hidden', !(isTut && guidance && guidance.done));
  els.draftPanel.classList.toggle('hidden', Boolean(isTut && guidance && guidance.done));

  if (isTut && guidance) {
    els.tutorialKicker.textContent = guidance.kicker;
    els.tutorialPrompt.textContent = guidance.prompt;
  } else {
    const bounty = getActiveBounty(state);
    els.bountyText.textContent = bounty.label;
    els.bountyCount.textContent = `${state.bountiesCleared} cleared`;
  }
}

/** Render the horizontal evolution trail of forged words. */
function renderChain(els, state) {
  els.playSeedBadge.textContent =
    state.status === 'tutorial'
      ? '· Guided Practice'
      : state.dailyLabel
        ? `· Daily ${state.dailyLabel}`
        : `· Seed #${state.seed}`;
  const wordsForged = Math.max(0, state.chain.length - 1);
  els.chainCount.textContent = `${wordsForged} ${wordsForged === 1 ? 'word' : 'words'} forged`;
  els.chainList.innerHTML = '';

  const visible = state.chain.slice(-4);
  if (state.chain.length > visible.length) {
    const more = document.createElement('span');
    more.className = 'chain-edit-badge';
    more.textContent = `+${state.chain.length - visible.length} earlier`;
    els.chainList.appendChild(more);
    const leadArrow = document.createElement('span');
    leadArrow.className = 'chain-arrow';
    leadArrow.textContent = '→';
    leadArrow.setAttribute('aria-hidden', 'true');
    els.chainList.appendChild(leadArrow);
  }

  visible.forEach((item, idx) => {
    if (idx > 0) {
      const arrow = document.createElement('span');
      arrow.className = 'chain-arrow';
      arrow.textContent = '→';
      arrow.setAttribute('aria-hidden', 'true');
      els.chainList.appendChild(arrow);
    }
    const chip = document.createElement('div');
    chip.className = 'chain-chip';
    if (idx === visible.length - 1) chip.classList.add('latest');
    if (item.isDoubleGraft) chip.classList.add('is-double');

    const w = document.createElement('span');
    w.className = 'chain-word';
    w.textContent = item.word;
    chip.appendChild(w);

    if (item.points > 0) {
      const pts = document.createElement('span');
      pts.className = 'chain-pts';
      pts.textContent = `+${item.points}`;
      chip.appendChild(pts);
    }

    const badge = document.createElement('span');
    badge.className = 'chain-edit-badge';
    badge.textContent = item.editLabel;
    chip.appendChild(badge);

    els.chainList.appendChild(chip);
  });
}

/** Render the big interactive live word tiles + insertion gaps on the workbench. */
function renderWorkbenchTiles(els, state, uiState, analysis, guidance) {
  const workingWord = uiState.draftWord || state.currentWord;
  const hasSelection = Boolean(uiState.selectedTrayId);
  const selectedTile = hasSelection ? state.tray.find((t) => t.id === uiState.selectedTrayId) : null;

  els.workbenchModeHint.textContent = selectedTile
    ? `TILE '${selectedTile.letter}' SELECTED — CLICK LETTER TO SWAP OR '+' TO INSERT`
    : 'TAP TRAY TILE TO SWAP/INSERT · TAP LETTER TO TRIM · OR TYPE';

  els.liveWordStage.innerHTML = '';

  const displayOps =
    uiState.draftWord && analysis && analysis.ops
      ? analysis.ops
      : workingWord.split('').map((ch, idx) => ({ type: 'keep', ch, toIdx: idx }));

  const makeInsertSlot = (posIdx) => {
    const slot = document.createElement('button');
    slot.type = 'button';
    slot.className = `insert-slot${hasSelection ? ' active' : ''}`;
    if (guidance && guidance.targetInsertPos === posIdx) slot.classList.add('tut-target');
    slot.textContent = '+';
    slot.dataset.insertPos = String(posIdx);
    slot.setAttribute('aria-label', `Insert tile at position ${posIdx + 1}`);
    slot.disabled = !hasSelection;
    return slot;
  };

  let wordCharPos = 0;
  els.liveWordStage.appendChild(makeInsertSlot(0));

  for (const op of displayOps) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'word-tile';

    if (op.type === 'trim') {
      btn.classList.add('op-trim');
      btn.textContent = op.fromCh;
      btn.disabled = true;
      const tag = document.createElement('span');
      tag.className = 'tile-op-tag';
      tag.textContent = 'TRIM';
      btn.appendChild(tag);
      els.liveWordStage.appendChild(btn);
      continue;
    }

    const ch = op.type === 'keep' ? op.ch : op.toCh;
    btn.textContent = ch;
    btn.dataset.wordPos = String(wordCharPos);

    if (hasSelection) btn.classList.add('can-swap');
    if (guidance && guidance.targetWordPos === wordCharPos) btn.classList.add('tut-target');

    if (op.type === 'swap') {
      btn.classList.add('op-swap');
      if (op.special === 'gold') btn.classList.add('op-gold');
      if (op.special === 'clock') btn.classList.add('op-clock');
      const tag = document.createElement('span');
      tag.className = 'tile-op-tag';
      tag.textContent = `${op.fromCh}→${op.toCh}`;
      btn.appendChild(tag);
    } else if (op.type === 'insert') {
      btn.classList.add('op-insert');
      if (op.special === 'gold') btn.classList.add('op-gold');
      if (op.special === 'clock') btn.classList.add('op-clock');
      const tag = document.createElement('span');
      tag.className = 'tile-op-tag';
      tag.textContent = `+${op.toCh}`;
      btn.appendChild(tag);
    }

    btn.setAttribute(
      'aria-label',
      selectedTile
        ? `Swap letter ${ch} with ${selectedTile.letter}`
        : `Trim letter ${ch}`,
    );

    els.liveWordStage.appendChild(btn);
    wordCharPos += 1;
    els.liveWordStage.appendChild(makeInsertSlot(wordCharPos));
  }
}

/** Render the validation pill & Forge button state for the active draft. */
function renderDraftFeedback(els, state, uiState, analysis, previewScore, guidance) {
  if (els.draftInput.value !== uiState.draftWord) {
    els.draftInput.value = uiState.draftWord;
  }

  els.btnForge.classList.toggle('tut-target', Boolean(guidance && guidance.targetForge));
  els.feedbackPill.className = 'feedback-pill';

  if (!uiState.draftWord || uiState.draftWord === state.currentWord) {
    els.feedbackPill.classList.add('neutral');
    els.feedbackBadge.textContent = 'READY';
    els.feedbackText.textContent = `Mutate "${state.currentWord}" by 1 or 2 letters`;
    els.btnForge.disabled = true;
    return;
  }

  if (analysis.valid && previewScore) {
    els.feedbackPill.classList.add(analysis.isDoubleGraft ? 'valid-double' : 'valid');
    els.feedbackBadge.textContent = analysis.editLabel;
    const bonusParts = [`+${previewScore.points} pts`, `x${previewScore.nextCombo}`];
    if (previewScore.timeGain > 0 && state.status === 'playing') bonusParts.push(`+${previewScore.timeGain}s`);
    if (previewScore.goldCount > 0) bonusParts.push('GOLD x2');
    const bounty = getActiveBounty(state);
    if (
      state.status === 'playing' &&
      bounty &&
      bounty.check({ ...analysis, ...previewScore, combo: previewScore.nextCombo })
    ) {
      bonusParts.push('CLEARS BOUNTY!');
    }
    els.feedbackText.textContent = `${analysis.word} · ${bonusParts.join(' · ')}`;
    els.btnForge.disabled = false;
  } else {
    els.feedbackPill.classList.add('invalid');
    els.feedbackBadge.textContent = analysis.status === 'tray' ? 'NEED TILE' : 'CHECK';
    els.feedbackText.textContent = analysis.reason;
    els.btnForge.disabled = true;
  }
}

/** Render the 7 Supply Tray tiles with special badges, tutorial spotlight, and draft state. */
function renderSupplyTray(els, state, uiState, analysis, guidance) {
  const usedInDraft = new Set((analysis && analysis.usedTileIds) || []);
  els.supplyTray.innerHTML = '';

  let highlightedOne = false;
  for (const tile of state.tray) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'tray-tile';
    btn.dataset.tileId = tile.id;

    if (tile.special === 'gold') btn.classList.add('special-gold');
    if (tile.special === 'clock') btn.classList.add('special-clock');
    if (uiState.selectedTrayId === tile.id) btn.classList.add('selected');
    if (usedInDraft.has(tile.id)) btn.classList.add('in-draft');

    if (guidance && guidance.targetTileLetter === tile.letter && !highlightedOne) {
      btn.classList.add('tut-target');
      highlightedOne = true;
    }

    if (tile.special) {
      const sp = document.createElement('span');
      sp.className = 'tile-special-badge';
      sp.textContent = tile.special === 'gold' ? '★ x2' : '+3s';
      btn.appendChild(sp);
    }

    const ch = document.createElement('span');
    ch.className = 'tile-char';
    ch.textContent = tile.letter;
    btn.appendChild(ch);

    const pts = document.createElement('span');
    pts.className = 'tile-pts';
    pts.textContent = String(LETTER_POINTS[tile.letter] || 10);
    btn.appendChild(pts);

    btn.setAttribute(
      'aria-label',
      `Supply tile ${tile.letter}${tile.special ? ` (${tile.special})` : ''}`,
    );

    els.supplyTray.appendChild(btn);
  }
}

/** Render the non-spoiler first-letter Hint nudge banner & counter. */
function renderHintPanel(els, state) {
  const isTut = state.status === 'tutorial';
  els.hintsLeft.textContent = String(state.hintsLeft);
  els.btnHint.disabled = isTut || (state.hintsLeft <= 0 && !state.activeHint);

  if (state.activeHint && !isTut) {
    els.hintBanner.classList.remove('hidden');
    els.hintBody.textContent = `${state.activeHint.editLabel} · Starts with "${state.activeHint.firstLetter}"  (${state.activeHint.pattern} · ${state.activeHint.wordLength} letters)`;
  } else {
    els.hintBanner.classList.add('hidden');
  }
}

/** Render the brief status toast on the workbench header. */
export function renderEventToast(els, event) {
  if (!event || !event.text) {
    els.eventToast.className = 'event-toast';
    els.eventToast.textContent = '';
    return;
  }
  const timeSuffix = event.timeGain ? ` · +${event.timeGain}s` : '';
  els.eventToast.textContent = `${event.text}${timeSuffix}`;
  els.eventToast.className = `event-toast visible ${event.kind || ''}`;
  els.srStatus.textContent = `${event.text}${timeSuffix}`;
}

/** Render the full Active Play / Tutorial view. */
export function renderPlayScreen(els, state, uiState, analysis, previewScore) {
  const guidance = computeTutorialGuidance(state, uiState);
  renderHud(els, state);
  renderTopBanner(els, state, guidance);
  renderChain(els, state);
  renderWorkbenchTiles(els, state, uiState, analysis, guidance);
  renderDraftFeedback(els, state, uiState, analysis, previewScore, guidance);
  renderSupplyTray(els, state, uiState, analysis, guidance);
  renderHintPanel(els, state);
  if (state.lastEvent) renderEventToast(els, state.lastEvent);
}

/** Render the End-of-Round summary screen with career badges, copy chain & same-seed replay. */
export function renderEndScreen(els, state, career, recordsBroken) {
  const sum = getRoundSummary(state);
  renderHud(els, state);

  els.endRankLetter.textContent = sum.rankInfo.rank;
  els.endRankTitle.textContent = sum.rankInfo.title;
  els.endSeedLabel.textContent = state.dailyLabel ? `DAILY ${state.dailyLabel}` : `SEED #${state.seed}`;
  els.endScore.textContent = sum.score.toLocaleString('en-US');

  els.endRecordBadges.innerHTML = '';
  for (const label of recordsBroken || []) {
    const pill = document.createElement('span');
    pill.className = 'record-pill';
    pill.textContent = label;
    els.endRecordBadges.appendChild(pill);
  }

  els.sumWords.textContent = String(sum.wordsForged);
  els.sumDoubles.textContent = `${sum.doubleGrafts} double ${sum.doubleGrafts === 1 ? 'graft' : 'grafts'}`;

  if (sum.bestMove) {
    els.sumBestWord.textContent = sum.bestMove.word;
    els.sumBestPts.textContent = `+${sum.bestMove.points} pts · ${sum.bestMove.editLabel}`;
  } else {
    els.sumBestWord.textContent = '—';
    els.sumBestPts.textContent = 'No words forged yet';
  }

  els.sumLongest.textContent = sum.longestWord;
  els.sumCombo.textContent = `Peak x${sum.bestCombo} combo`;
  els.sumBounties.textContent = String(sum.bountiesCleared);
  els.sumCareerStreak.textContent = `Win streak: ${career.winStreak} (Best ${career.bestStreak})`;
  els.btnReplaySeed.textContent = state.dailyLabel ? `Replay Daily` : `Replay Seed #${state.seed}`;
  els.btnCopyChain.textContent = 'Copy Word Chain';
  els.btnCopyChain.classList.remove('copied');

  els.endChainList.innerHTML = '';
  sum.chain.forEach((item, idx) => {
    if (idx > 0) {
      const arrow = document.createElement('span');
      arrow.className = 'chain-arrow';
      arrow.textContent = '→';
      els.endChainList.appendChild(arrow);
    }
    const chip = document.createElement('div');
    chip.className = 'chain-chip';
    if (sum.bestMove && item.word === sum.bestMove.word) chip.classList.add('is-double');
    if (idx === sum.chain.length - 1) chip.classList.add('latest');

    const w = document.createElement('span');
    w.className = 'chain-word';
    w.textContent = item.word;
    chip.appendChild(w);

    if (item.points > 0) {
      const pts = document.createElement('span');
      pts.className = 'chain-pts';
      pts.textContent = `+${item.points}`;
      chip.appendChild(pts);
    }
    els.endChainList.appendChild(chip);
  });
}
