// WORDGRAFT hand-in (v3 rebuild, Node 22, standard library only).
//
// This entrypoint copies game/ and screenshots/ from beside this file into
// /output and writes /output/dossier.json with the vendored make.fun library
// (vendor/makefun-game.ts, copied unchanged from the kit). The dossier is
// what the blind-round judge reads: the game tree, the screenshots, and the
// source text in depth-first import order starting from game/index.html.
//
// Serve it locally with `node serve.ts`, then open http://localhost:8080.
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// v3 note: the dossier text cap is 160 KiB and the offline lexicon
// (game/src/dictionary.js, 448 KB) is far larger than that cap, so the
// import graph is arranged so the dictionary is reached LAST —
// game/src/main.js imports graftEngine last, game/src/roundState.js imports
// the dictionary last, and game/src/shots.js imports nothing at all. That
// way every core module (ui, roundState, shots, random, graftEngine, …)
// appears whole in the dossier before the dictionary is cut off by the cap.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's own caps (reference/gate.json): text_max_bytes shapes the
// dossier bytes; the others refuse an entry the scorer would refuse.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log(`WORDGRAFT dossier written to ${join(out, 'dossier.json')}`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`main.ts: no dossier.json written: ${err.message}`);
  process.exitCode = 1;
}
