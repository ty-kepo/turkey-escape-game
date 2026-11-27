# Gobble Getaway — a turkey escapes Thanksgiving dinner

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/ty-kepo/turkey-escape-game/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/ty-kepo/turkey-escape-game/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

An entry for the make.fun bounty [Make the best turkey escape game](https://make.fun/bounty/turkey-run-game-01).

Giblet the turkey has one morning to escape becoming Thanksgiving dinner. Outrun
the farmer through the farmyard, the barn and the kitchen — jump hay bales and
fences, dodge rolling pumpkins, duck under the farmer's thrown carving knives,
time your jump over the oven's fire, and hide in the hay when he gets too close.
Grab corn for points and golden feathers to make the farmer fall behind. Three
lives. Reach the back gate and you're free.

## How to play

Serve the game locally, then open it in a desktop browser:

```sh
node serve.ts
# open http://localhost:8080
```

No build step, no network: `game/` is plain static files.

| Key | Action |
| --- | --- |
| Space / ↑ / W | Jump (press again in the air to flap) |
| ↓ / S | Duck — and hide inside a haystack |
| → / D | Run faster |
| ← / A | Slow down |
| P / Esc | Pause |
| M | Mute |
| R / Enter / click | Start / play again |

## The escape

- **Stage 1 — The Farmyard (dawn):** hay bales, fences, mud. Learn the run.
- **Stage 2 — The Barn (midday):** rolling pumpkins and falling carving knives join in.
- **Stage 3 — The Kitchen (dusk):** the oven's fire bursts on a timer, and the farmer starts hurling knives. Time your jumps.
- **The farmer:** he chases from behind — the red FARMER meter shows how close he is. Every stumble and hit lets him close in; a golden feather makes him fall back. If he catches you, you lose a life and he falls back. Duck inside a haystack and he stops to search.
- **Score:** distance + corn (10) + golden feathers (50) + stage bonus (150) + escape bonus (500).

## Files

- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to `/output` and writes `dossier.json`.
- `serve.ts` — a tiny static server for local play.
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.
- `game/` — the game itself: `index.html` plus `src/` (config, random, input, audio, turkey, farmer, world, render, shots, main), one job per file.
- `screenshots/` — real renders of the game's own code: title, farmyard run, kitchen run, and the escape.
- `shots.json` — the four staged screenshot scenes (`?shot=start|play|kitchen|end&seed=7`).
