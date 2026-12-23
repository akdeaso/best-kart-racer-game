# BALD

[![make.fun bounty](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600)
[![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/akdeaso/best-kart-racer-game/rank.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600)
[![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/akdeaso/best-kart-racer-game/reward.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600)

**Every boost burns tyres you can never replace, every wall bends your steering for good:
1,152 races, 24 tracks, 8 karts, 36 refits, 48 faults.**

A noon kart championship on a white salt pan. Eight coloured karts, three laps, and one set of
tyres for the whole race. There are no spares and no repairs.

## The dilemma

- **Tyre tread (100% → 0%)** is a finite resource shown at the top left at all times. Item boosts,
  boost pads and drifting burn it permanently. Grip and steering fade as the tread thins; at 0%
  the kart barely turns. Your tyres also turn glossy grey on track as they go bald.
- **Steering bend.** Every wall hit bends the steering toward that wall, and the kart keeps
  pulling to that side until the finish. The bend gauge shows the damage in degrees.
- **Crates.** Driving through one opens a live choice on screen:
  **[1] BURN IT** gives you a boost now and pockets the crate's item, at a tread cost shown in the
  prompt. **[2] SAVE RUBBER** leaves your tyres alone. If you don't choose, the prompt times out
  as a save.
- **Items** (SPACE or click to use): **HOT AIR** is another boost, which burns more tread.
  **TAR CAKE** drops a slick behind you. **BRAKE DUST** slows every rival up to 700 units ahead.
- **Faults.** Wall hits and tread crossing 75/50/25/8% add faults from a 48-entry ledger
  (12 parts × 4 grades). Each fault cuts grip, steering, top speed or acceleration.
- **Debrief** grades all 8 karts on finishing position *and* remaining tread, bend and faults.
  Burning everything can win the race and still earn a D.

Seven AI karts race the same rules: they burn their own tread on boosts and drifts, scrape walls,
pick up faults, and decide at each crate whether to burn it or save rubber. Rubber-banding is
capped at ±3.5% top speed.

## Controls

| Key | Action |
| --- | --- |
| W / ↑, S / ↓ | accelerate, brake/reverse |
| A D / ← → | steer |
| Shift | drift (burns tread; a long drift ends in a short boost) |
| Space / click | use held item |
| 1 / 2 | crate: burn it / save rubber |
| hold mouse | steer toward the pointer and accelerate |
| G | garage (karts and refits) |
| R | restart race |
| M | mute |
| title: ← → / ↑ ↓ | choose track / heat; Enter starts |
| debrief: N | next heat |

## Counted content (each module asserts its own counts)

- `game/src/missions/1152-races-24-tracks-6-heats.js`: 24 named tracks. Each one has a
  surface, weather, length and lap count, a closed control-point loop generated from its seed, and
  its crate-row and boost-pad counts. The loop becomes the Catmull-Rom centreline that the
  physics and renderer use. With 6 heats and 8 karts that makes a calendar of
  24 × 6 × 8 = **1,152 races**, checked by an assertion.
- `game/src/garage/8-karts-36-refits.js`: **8 karts** with distinct top speed, acceleration,
  grip, steering, tread budget and colour, plus **36 refits** (6 slots × 6). Every refit changes
  stats and costs starting tread, so fitting one is itself a spend.
- `game/src/damage/12-parts-48-faults.js`: **12 parts × 4 grades = 48 named faults**, each with
  a handling effect.

## Files

- `game/index.html`, `game/src/main.js` (screens, input, loop), `race.js` (simulation),
  `render.js` (canvas world and HUD), `sound.js` (WebAudio bleeps), `shots.js` (screenshot modes)
- Screenshot modes: `?shot=cover`, `?shot=race`, `?shot=garage`, `?shot=debrief`
- No libraries, fonts, images or network requests.

## Play locally

```sh
node serve.ts          # http://localhost:8080
```

## Hand-in

```sh
MAKEFUN_OUTPUT_DIR=/output node main.ts
```

This copies `game/` and `screenshots/` into the output directory and writes `dossier.json` with
make.fun's `buildDossier` (`vendor/makefun-game.ts`, unchanged).

MIT licensed.
