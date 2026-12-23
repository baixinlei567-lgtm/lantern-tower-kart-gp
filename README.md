# Lantern Tower Kart GP · 燃灯塔卡丁大奖赛

[![make.fun](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600)
![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/baixinlei567-lgtm/lantern-tower-kart-gp/rank.svg)
![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/baixinlei567-lgtm/lantern-tower-kart-gp/reward.svg)

参赛单：https://make.fun/bounty/best-kart-racer-game-20261222-1600

A complete top-down arcade kart racer around the Randeng Fo Shelita
(Lantern Tower) and the Grand Canal in Tongzhou, Beijing. You and
five AI rivals — Dengdeng the tower spirit, A-Lei, the Canal Cat,
the Bell Keeper and the Night Ferry — race a hand-shaped circuit
with a canal straight, a fast sweeper, esses and a hairpin behind
the tower's 2,248 bronze bells.

绕通州燃灯佛舍利塔与大运河的俯视角卡丁车大奖赛：你和灯灯、阿磊、
运河猫、守铃人、夜渡 5 位 AI 对手同场竞速，漂移蓄力、踩加速带、
躲锥桶，3 圈定胜负。

![Racing](screenshots/2-race.jpg)

## Features

- **Real kart handling** — acceleration, braking, reverse, grip vs.
  slide physics, grass that bites, cone collisions, kart-to-kart bumps.
- **Drift mini-turbo** — hold Space through a corner to charge,
  release for a boost; skid marks, smoke and a charge meter included.
- **5 AI rivals** with distinct pace, curvature braking, racing-line
  wander, overtaking offsets and gentle rubber-banding.
- **Full race structure** — grid start, 3-2-1-GO lights, 1/3/5 laps,
  live position, lap / last / best timing, timing tower with gaps,
  final-lap banner, wrong-way warning, podium standings.
- **Boost pads**, a live minimap, speedometer, pause, mute, touch
  controls, and synthesized WebAudio engine / beeps / boost sounds.
- **Slipstream slingshot** — sit in a rival's wake to charge the
  draft meter; a full meter fires an automatic boost past them.
- **Lantern pickups** — eight glowing lanterns float off the racing
  line each lap; collect five to light the tower for a boost.
- **Sector timing & telemetry** — three timing sectors with split
  deltas vs your best, a bilingual commentary feed, and a results
  grade (S/A/B/C/D) from overtakes, drift score, clean laps,
  lanterns and top speed.
- **Three difficulties** (Rookie / Pro / Legend, `Q` in the menu,
  remembered between visits) scaling AI pace and rubber-banding.
- **Hand-drawn in code** — the octagonal tower plaza with bronze
  bells, the Grand Canal, grandstand crowd, lantern lamps and trees;
  zero external assets, runs offline.

## How to play

- `WASD` / arrow keys — drive and steer.
- `Space` / `Shift` + steer — drift; release for a mini-turbo.
- Cyan chevron pads boost you; grass and cones slow you down.
- `R` reset to track · `P` pause · `M` mute · `H` help · `Enter` start.
- Touch buttons appear on mobile.

![Drifting](screenshots/3-drift.jpg)

## Run it

Static files, no build step, no network:

```sh
node serve.ts          # then open http://localhost:8080
# or open game/index.html directly in desktop Chrome
```

Entry point for the bounty harness (Node 22.18+):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

This copies `game/` and `screenshots/` into `out/` and writes
`out/dossier.json` via `vendor/makefun-game.ts` (copied unchanged
from the kit). Running it twice produces byte-identical output.

## Tech

- Single self-contained `game/index.html` — Canvas 2D, no assets.
  The circuit is a closed Catmull-Rom spline; progress, laps and
  standings are measured along it, AI drive the spline with lateral
  offsets, the player is free physics with windowed nearest-point
  tracking.
- All sound is synthesized with WebAudio.
- Deterministic seeds: `?seed=N` changes scenery and AI variance;
  `?laps=1|3|5` picks the race length.
- Screenshot scenes for reproducible captures:
  `?shot=start|race|drift|finish` (combine with `?seed=`).
  `shots.json` is the recipe for the four screenshots in
  `screenshots/` (1280×800 JPEGs of the game's own rendering).

## License

MIT — see [LICENSE](LICENSE).

