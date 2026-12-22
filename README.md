# BALD

[![make.fun bounty](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600)
[![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/akdeaso/best-kart-racer-game/rank.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600)
[![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/akdeaso/best-kart-racer-game/reward.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600)

An original kart racer for the browser, made for the make.fun bounty
[Make the best kart racer game](https://make.fun/bounty/best-kart-racer-game-20261222-1600).

**Every boost burns tyres you can never replace. Every wall bends your
steering for good.**

BALD is a noon salt-pan kart championship over **1,152 races — 24 tracks ×
6 heats × 8 karts**, generated and counted in
`game/src/missions/1152-races-24-tracks-6-heats.js`. The garage holds
**8 named karts and 36 named refits**
(`game/src/garage/8-karts-36-refits.js`), and the damage ledger knows
**12 parts × 4 grades = 48 faults** (`game/src/damage/12-parts-48-faults.js`).
There are no spare tyres anywhere in the game: a HOT AIR boost or a boost
pad pays for its speed in tread, grip falls as the rubber thins, and a wall
bends the steering so the kart pulls to one side until the flag. When an
item crate opens you choose live — **[1] burn it** or **[2] save rubber** —
and the debrief grades you on your position and on what is left of the kart.

![Lap 2, P3, item crate open: burn the boost or save the tyre](screenshots/1-cover.jpg)

| 8 karts on the grid, finish ahead | Garage: 8 karts, 36 refits | Debrief ledger and grade |
| --- | --- | --- |
| ![Grid start with item crates and the finish checker](screenshots/2-race.jpg) | ![Garage with the refit wall](screenshots/3-garage.jpg) | ![Debrief: tyre, bend and faults for all 8](screenshots/4-debrief.jpg) |

## Play

Open `game/index.html` in a desktop browser (or `node serve.ts` and open
the printed address). No network, no build step, no assets to load.

- **WASD / arrow keys** — drive · **Shift** — drift (scrubs tread)
- **Space / click** — use item: HOT AIR boost, TAR CAKE slick, BRAKE DUST
- **[1] / [2]** — burn the boost or save rubber, live, every crate
- **G** — garage (8 karts, 36 refits) · **R** — restart · **M** — mute
- **Hold mouse** — steer toward the pointer side and accelerate

3 laps, 8 karts, item rows and boost pads on every circuit, a lap counter,
live order, minimap, and a finish you can cross first — on tyres that only
ever get balder.

## Hand in

`mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts` copies `game/` and
`screenshots/` to `out/` and writes `out/dossier.json` with the kit's
vendored `vendor/makefun-game.ts`, unchanged.
