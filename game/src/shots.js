// Deterministic screenshot states (?shot=cover|race|garage|debrief).
// Real renders of the game's own code, posed mid-action: the cover is the
// frame where the whole brief is in motion — track, rival karts alongside,
// an item row ahead, lap and position readable, finish line in shot.

import { WORLD, pointAt } from './race.js';
import { faultFor } from './damage/12-parts-48-faults.js';

function pose(state, kart, at, lane, speed, extra = {}) {
  const pos = pointAt(state.track, at, lane);
  kart.x = pos.x; kart.y = pos.y;
  kart.angle = Math.atan2(pos.p.ty, pos.p.tx) + (extra.angleOff || 0);
  kart.hint = ((Math.round(at) % WORLD.samples) + WORLD.samples) % WORLD.samples;
  kart.progress = kart.hint;
  kart.speed = speed;
  kart.vx = Math.cos(kart.angle) * speed; kart.vy = Math.sin(kart.angle) * speed;
  Object.assign(kart, extra);
  delete kart.angleOff;
}

export function applyShot(shot, state) {
  const p = state.player;
  state.countdown = 0;
  if (shot === 'cover') {
    // Lap 2, P3, mid-drift behind two rivals, item row + finish ahead.
    state.screen = 'race';
    pose(state, p, WORLD.samples - 82, -0.18, 470, { lap: 2, tyre: 0.62, bend: 0.012, drift: 1, steerVis: 0.8, item: 'HOT AIR' });
    const lanes = [0.35, -0.45, 0.1, 0.62, -0.68, 0.5, -0.05];
    state.karts.filter((k) => !k.isPlayer).forEach((k, i) => {
      pose(state, k, WORLD.samples - 82 + [44, 24, -30, -58, -86, 62, -118][i], lanes[i], 430 - i * 12,
        { lap: 2, tyre: 0.8 - i * 0.06, bend: i % 3 ? 0 : -0.01, steerVis: 0.4, boost: i === 0 ? 1 : 0 });
    });
    state.flash = 'BALD · LAP 2 — BURN THE BOOST OR SAVE THE TYRE?';
    state.flashAt = state.time;
    state.decision = { kind: 'item', at: state.time };
  } else if (shot === 'race') {
    // The grid itself: 8 karts, countdown done, first item row down the road.
    state.screen = 'race';
    state.karts.forEach((k, i) => {
      const row = Math.floor(i / 2), col = i % 2;
      pose(state, k, WORLD.samples - 34 - row * 14, col ? 0.42 : -0.42, 260,
        { lap: 1, tyre: 1, bend: 0, steerVis: 0, boost: i === 7 ? 0.8 : 0 });
    });
    p.tyre = 0.97;
    state.flash = 'GO — 3 LAPS, NO SPARE TYRES';
    state.flashAt = state.time;
  } else if (shot === 'garage') {
    state.screen = 'garage';
    state.garageKart = 7; // Last Set, the player's own kart
    state.garageRefit = 14; // a Rubber Care refit, lit on the wall
  } else if (shot === 'debrief') {
    state.screen = 'debrief';
    const tyres = [0.71, 0.58, 0.44, 0.39, 0.31, 0.26, 0.18, 0.12];
    state.karts.forEach((k, i) => {
      pose(state, k, 40 - i * 8, (i % 3 - 1) * 0.4, 0, { lap: 4, tyre: tyres[i], finished: 180 + i * 4 });
    });
    // Player crossed first, on bald tyres, steering bent from one wall.
    p.position = 1; p.tyre = 0.31; p.bend = 0.018;
    p.faults = [faultFor(4, 2)];
    state.order = [p, ...state.karts.filter((k) => !k.isPlayer)];
    state.order.forEach((k, i) => { k.position = i + 1; if (k !== p) k.tyre = tyres[i]; });
  }
  state.camera.x = p.x; state.camera.y = p.y;
  if (shot === 'race') { const c = pointAt(state.track, WORLD.samples - 52, 0); state.camera.x = c.x; state.camera.y = c.y; }
  state.camera.zoom = shot === 'race' ? 0.82 : 0.95;
}
