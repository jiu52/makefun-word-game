# WORDGRAFT — Letterpress Word Evolution

[![make.fun](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/jiu52/makefun-word-game/rank.svg)
![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/jiu52/makefun-word-game/reward.svg)

Entry for the make.fun bounty [Build a Word Game People Want to Play](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01) — a small, complete, original word game that runs in desktop Chrome from static files, with no install and no network.

## The game

Mutate one living word into a chain, 1 or 2 letter edits at a time, in 90-second rounds:

- **SWAP** a letter, **INSERT** into any `+` slot, or **TRIM** a letter, using the 7-tile Supply Tray.
- **Double Grafts** (2 edits in one word) score 1.5×, grow the combo up to ×4 OVERDRIVE, and add +2s.
- **★ Gold tiles** double a word's points; **⏱ Clock tiles** add +3s; rotating **Forge Bounties** pay +250 pts and +4s. The clock caps at 90 s.
- **Guided tutorial** (first visit): hands-on STONE → STOVE → SHOVEL with a paused clock and a pulsing spotlight on the next tile to click.
- **First-letter nudge hints** (3 per round): edit type + starting letter + masked length — never the answer.
- **Career records** kept in localStorage (best score, win streak at Rank B+, best chain, longest word) with NEW BEST badges on the end screen.
- **Daily Challenge** (date-seeded seed), **Copy Word Chain** share text, and **Replay Seed** on the end screen.
- **Reroll Tray** (-3s), and a tray that is guaranteed to always have legal moves — no dead ends.
- **Dossier fix (v3):** the import graph is ordered so the 448 KB offline lexicon is reached last, so all 11 core modules appear whole in the judge's dossier outline instead of being cut off by the 160 KiB text cap.
- Offline lexicon of ~39,200 everyday English words (10,080 high-frequency), built in; keyboard and mouse/touch play; procedural Web Audio sounds, no audio files.

## Play it

```sh
node serve.ts
# open http://localhost:8080
```

Or open `game/index.html` through any static server. Screenshots are staged deterministically with `?shot=start|play|end&seed=46` (see `shots.json`).

## Files

- `game/` — the game itself: `index.html`, `styles.css`, and `src/` (`config`, `random`, `dictionary`, `graftEngine`, `roundState`, `audio`, `ui`, `main`, `shots`, `career`).
- `main.ts` — hand-in program: copies `game/` and `screenshots/` to `/output` and writes `dossier.json` with `buildDossier` from `vendor/makefun-game.ts`.
- `serve.ts` — tiny static dev server (`node serve.ts`, port 8080).
- `shots.json` — the three 1280×720 screenshots in `screenshots/`.
- `vendor/makefun-game.ts` — the dossier library, copied unchanged from the bounty kit.

## License

MIT — see `LICENSE`.
