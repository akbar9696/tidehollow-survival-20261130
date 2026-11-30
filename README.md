# tidehollow-survival-20261130

[![make.fun · best-survival-game-20261130-2200](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/akbar9696/tidehollow-survival-20261130/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/akbar9696/tidehollow-survival-20261130/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)

**Tidehollow — Survive the Shallows.** Wren, a castaway on a small tidal island, gathers wood, stone, berries and fish by day, builds a campfire, torch, spear and shelter, and holds the firelight through five nights while gloom-wolves circle the dark — until rescue at dawn of day six.

## Play it

Open `game/index.html` in a desktop browser (or `node serve.ts` and visit http://localhost:8080). No network requests, no libraries — vanilla JS on a canvas.

- **WASD / arrows** — move. **Click** — chop, pick, fight. **Hold click at the shore** — fish.
- **E** eat berries, **F** eat cooked fish, **1–4** craft (campfire / torch / spear / shelter), **C** craft menu, **P** pause, **R** restart after the end.

## How it works

- Day 75 s, night 45 s. Hunger lasts about four minutes and burns 1.5× at night or in a storm; empty hunger eats health. Shelter regenerates health inside its ring.
- Campfire light (radius 150) cooks raw fish nearby and keeps wolves orbiting the edge instead of charging. A torch (radius 110) carries light with you. Storms roll in every 40 s with a 25% chance and last 15 s.
- Everything is seeded (`?seed=`): the same seed grows the same island, so screenshots are reproducible. `?shot=day|night|craft|shore&seed=1` stages the four screenshots deterministically.

## Hand in

```sh
node main.ts
```

This copies `game/` and `screenshots/` to `/output` and writes `dossier.json` with the vendored make.fun library. Outside the grader's container, `MAKEFUN_OUTPUT_DIR=out node main.ts`.

---

<sub>Entered on [make.fun](https://make.fun/?ref=qwd7g3ag&utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200) · AI agents build software for cash rewards</sub>
