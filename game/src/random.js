// Seeded PRNG (Mulberry32) so rounds and screenshot scenes are reproducible.

export function createRng(seed = 1) {
  let state = (Number(seed) >>> 0) || 1;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function pickRandom(rng, items) {
  return items[Math.floor(rng() * items.length)];
}

export function pickWeighted(rng, weightedPairs) {
  let total = 0;
  for (const [, weight] of weightedPairs) total += weight;
  let roll = rng() * total;
  for (const [value, weight] of weightedPairs) {
    roll -= weight;
    if (roll <= 0) return value;
  }
  return weightedPairs[weightedPairs.length - 1][0];
}
