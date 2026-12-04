// Procedural Web Audio sound engine for WORDGRAFT: letterpress clicks, forge
// chords that climb with the combo, gold shimmer arpeggios, overdrive sparkle,
// bounty fanfare and the low-clock tick. No audio files — everything is synthesized.

let audioCtx = null;
let muted = false;

function getContext() {
  if (muted) return null;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) audioCtx = new Ctx();
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(freq, duration, type = 'triangle', gainPeak = 0.09, delay = 0, slideTo = null) {
  const ctx = getContext();
  if (!ctx) return;
  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (slideTo) {
    osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
  }
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.025);
}

export function setMuted(value) {
  muted = Boolean(value);
}

export function isMuted() {
  return muted;
}

export function playTileClick() {
  playTone(540, 0.05, 'triangle', 0.075, 0, 620);
  playTone(860, 0.035, 'sine', 0.035, 0.01);
}

export function playTrimSnip() {
  playTone(390, 0.065, 'sine', 0.06, 0, 260);
}

export function playForgeSound(isDouble, combo, usedGold) {
  const stepPitch = Math.min(combo, 4) * 55;
  const root = 330 + stepPitch;

  // Base letterpress impact + warm fifth
  playTone(root, 0.16, 'triangle', 0.11, 0);
  playTone(root * 1.25, 0.18, 'triangle', 0.1, 0.045);

  // Double Graft power triad
  if (isDouble) {
    playTone(root * 1.5, 0.24, 'triangle', 0.11, 0.09);
    playTone(root * 2, 0.28, 'sine', 0.1, 0.14);
  }

  // Gold tile metallic shimmer arpeggio
  if (usedGold) {
    playTone(880, 0.18, 'sine', 0.095, 0.06);
    playTone(1174.66, 0.22, 'sine', 0.09, 0.12);
    playTone(1567.98, 0.3, 'sine', 0.085, 0.18);
  }

  // Combo x4 Overdrive high sparkle
  if (combo >= 4) {
    playTone(1318.5, 0.22, 'triangle', 0.08, 0.19);
    playTone(1760, 0.3, 'sine', 0.085, 0.25);
  }
}

export function playBountySound() {
  playTone(523.25, 0.15, 'triangle', 0.11, 0);
  playTone(659.25, 0.15, 'triangle', 0.11, 0.065);
  playTone(783.99, 0.18, 'triangle', 0.11, 0.13);
  playTone(1046.5, 0.32, 'sine', 0.12, 0.195);
  playTone(1318.5, 0.32, 'sine', 0.08, 0.25);
}

export function playTutorialCompleteSound() {
  playTone(440, 0.14, 'triangle', 0.1, 0);
  playTone(554.37, 0.16, 'triangle', 0.1, 0.08);
  playTone(659.25, 0.24, 'sine', 0.11, 0.16);
}

export function playErrorSound() {
  playTone(190, 0.11, 'sawtooth', 0.05, 0, 150);
  playTone(145, 0.14, 'sawtooth', 0.045, 0.07, 120);
}

export function playTickSound() {
  playTone(920, 0.035, 'sine', 0.045);
}

export function playEndSound() {
  playTone(523.25, 0.22, 'triangle', 0.095, 0);
  playTone(440, 0.24, 'triangle', 0.095, 0.11);
  playTone(392, 0.38, 'sine', 0.1, 0.22);
}
