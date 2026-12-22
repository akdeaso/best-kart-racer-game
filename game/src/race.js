// BALD race engine: a seeded closed salt-pan circuit, 8 karts on a grid,
// drift-and-boost handling where boost burns irreplaceable tyre tread and
// every wall bends the steering for good. Items, laps, positions, finish.

import { kartStats, refitById } from './garage/8-karts-36-refits.js';
import { wallFault } from './damage/12-parts-48-faults.js';

export const WORLD = { samples: 720, halfWidth: 118 };

function mulberry(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Closed Catmull-Rom loop through seeded control points: every catalogue
// track is a different circuit, stretched and lobed by its modifiers.
export function buildTrack(track) {
  const rnd = mulberry(track.seed * 7919);
  const n = 11;
  const ctrl = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const r = 860 + Math.sin(a * Math.min(track.lobes, 6) + track.seed) * 135 + (rnd() - 0.5) * 130;
    ctrl.push({ x: Math.cos(a) * r * (0.82 + track.stretch * 0.24), y: Math.sin(a) * r * 0.86 });
  }
  const pts = [];
  for (let i = 0; i < WORLD.samples; i++) {
    const t = (i / WORLD.samples) * n;
    const i0 = Math.floor(t) % n, f = t - Math.floor(t);
    const p0 = ctrl[(i0 + n - 1) % n], p1 = ctrl[i0], p2 = ctrl[(i0 + 1) % n], p3 = ctrl[(i0 + 2) % n];
    const cr = (a, b, c, d) => 0.5 * ((2 * b) + (-a + c) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (-a + 3 * b - 3 * c + d) * f * f * f);
    pts.push({ x: cr(p0.x, p1.x, p2.x, p3.x), y: cr(p0.y, p1.y, p2.y, p3.y) });
  }
  let length = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    a.tx = b.x - a.x; a.ty = b.y - a.y;
    const d = Math.hypot(a.tx, a.ty) || 1;
    a.tx /= d; a.ty /= d; a.nx = -a.ty; a.ny = a.tx; a.s = length; length += d;
  }
  // Item rows and boost pads at fixed fractions, so a lap can be learned.
  const items = [];
  for (const frac of [0.14, 0.38, 0.62, 0.86, 0.95]) {
    for (const lane of [-0.55, 0, 0.55]) items.push({ at: Math.floor(frac * pts.length), lane, taken: 0 });
  }
  const pads = [0.27, 0.52, 0.76].map((frac) => ({ at: Math.floor(frac * pts.length), lane: frac === 0.52 ? 0.45 : -0.45 }));
  return { pts, length, items, pads, track };
}

export function pointAt(track, index, lane = 0) {
  const p = track.pts[((Math.round(index) % WORLD.samples) + WORLD.samples) % WORLD.samples];
  return { x: p.x + p.nx * lane * WORLD.halfWidth, y: p.y + p.ny * lane * WORLD.halfWidth, p };
}

// Nearest centreline sample near a hint index (karts never teleport).
export function nearest(track, x, y, hint) {
  let best = hint, bd = Infinity;
  for (let k = -40; k <= 40; k++) {
    const i = (((hint + k) % WORLD.samples) + WORLD.samples) % WORLD.samples;
    const p = track.pts[i];
    const d = (p.x - x) ** 2 + (p.y - y) ** 2;
    if (d < bd) { bd = d; best = i; }
  }
  const p = track.pts[best];
  const lateral = (x - p.x) * p.nx + (y - p.y) * p.ny;
  return { index: best, lateral, dist: Math.sqrt(bd) };
}

export function makeKart(def, slot, track, isPlayer, refitId) {
  const row = Math.floor(slot / 2), col = slot % 2;
  const at = pointAt(track, WORLD.samples - 26 - row * 17, col === 0 ? -0.42 : 0.42);
  return {
    def, slot, isPlayer, x: at.x, y: at.y,
    angle: Math.atan2(at.p.ty, at.p.tx), vx: 0, vy: 0, speed: 0,
    hint: WORLD.samples - 26 - row * 17, lap: 1, progress: -26 - row * 17,
    tyre: 1, bend: 0, faults: [], item: null, boost: 0, spin: 0, drift: 0,
    finished: 0, lapTime: 0, bestLap: 0, lane: col === 0 ? -0.42 : 0.42,
    stats: kartStats(def, refitById(refitId ?? slot * 5)),
    aiPhase: slot * 1.7, wallCooldown: 0,
  };
}

const ITEMS = ['HOT AIR', 'TAR CAKE', 'BRAKE DUST'];

export function stepRace(state, dt, input) {
  const { track, karts, heat } = state;
  state.time += dt;
  for (const k of karts) {
    k.wallCooldown = Math.max(0, k.wallCooldown - dt);
    k.boost = Math.max(0, k.boost - dt);
    if (k.finished) { k.speed *= 0.98; moveKart(state, k, dt); continue; }
    if (k.spin > 0) {
      k.spin -= dt; k.angle += dt * 9; k.speed *= 0.94; moveKart(state, k, dt); continue;
    }
    const grip = (0.45 + 0.55 * k.tyre) * k.stats.grip * track.track.grip;
    if (k.isPlayer) drivePlayer(state, k, dt, input, grip);
    else driveAi(state, k, dt, grip);
    // Tyre wear: speed and drift scrub tread; boost burns it outright.
    const scrub = (Math.abs(k.speed) / 520) * (k.drift ? 2.6 : 0.55) + (k.boost > 0 ? 5.2 : 0);
    k.tyre = Math.max(0.02, k.tyre - scrub * 0.0009 * k.stats.wear * heat.wear * dt * 10);
    moveKart(state, k, dt);
    updateProgress(state, k);
    pickups(state, k);
  }
  // Kart-on-kart: a nudge, never a pass-through.
  for (let i = 0; i < karts.length; i++) for (let j = i + 1; j < karts.length; j++) {
    const a = karts[i], b = karts[j];
    const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
    if (d > 0 && d < 44) {
      const push = (44 - d) / 2, ux = dx / d, uy = dy / d;
      a.x -= ux * push; a.y -= uy * push; b.x += ux * push; b.y += uy * push;
      const slower = a.speed < b.speed ? a : b;
      slower.speed *= 0.92;
    }
  }
  const sorted = [...karts].sort((a, b) => (b.lap * WORLD.samples + b.progress) - (a.lap * WORLD.samples + a.progress));
  sorted.forEach((k, i) => { k.position = i + 1; });
  state.order = sorted;
}

function drivePlayer(state, k, dt, input, grip) {
  const top = 545 * k.stats.speed * (k.boost > 0 ? 1.38 * k.stats.boost : 1);
  if (input.up) k.speed += 330 * dt * (1 - k.speed / (top * 1.15));
  else k.speed -= 90 * dt;
  if (input.down) k.speed -= 420 * dt;
  k.speed = Math.max(-120, Math.min(top, k.speed));
  const steer = (input.left ? -1 : 0) + (input.right ? 1 : 0);
  k.drift = input.drift && Math.abs(k.speed) > 180 ? 1 : 0;
  // The bend is permanent: the kart pulls to one side until the flag.
  const turn = steer * (k.drift ? 2.55 : 1.85) * grip + k.bend * 7;
  k.angle += turn * dt * Math.min(1, Math.abs(k.speed) / 220) * Math.sign(k.speed || 1);
  k.steerVis = steer;
  if (input.useItem && k.item) useItem(state, k);
}

function driveAi(state, k, dt, grip) {
  const look = pointAt(state.track, k.hint + 46 + k.speed * 0.07, k.lane * 0.7 + Math.sin(state.time * 0.3 + k.aiPhase) * 0.22);
  const want = Math.atan2(look.y - k.y, look.x - k.x);
  let diff = want - k.angle;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  k.angle += Math.max(-2.5, Math.min(2.5, diff * 3.6)) * Math.max(0.72, grip) * dt + k.bend * 5 * dt;
  k.steerVis = Math.max(-1, Math.min(1, diff * 2));
  const rubber = 1 + Math.max(-0.06, Math.min(0.09, (state.player.progress - k.progress) / 9000));
  // Brake for the corner the centreline is about to make, like a driver.
  const here = state.track.pts[k.hint], ahead = state.track.pts[(k.hint + 64) % WORLD.samples];
  const curve = Math.abs(Math.atan2(ahead.ty, ahead.tx) - Math.atan2(here.ty, here.tx));
  const corner = Math.min(curve, Math.PI * 2 - curve);
  const top = 485 * k.stats.speed * rubber * (k.boost > 0 ? 1.32 : 1) * (1 - Math.min(0.42, corner * 0.34));
  k.speed += (k.speed > top ? -340 : 300) * dt;
  k.speed = Math.max(120, Math.min(top, k.speed));
  k.drift = Math.abs(diff) > 0.5 && k.speed > 300 ? 1 : 0;
  if (k.item && Math.random() < dt * 0.25) useItem(state, k);
  if (Math.random() < dt * 0.012 && k.tyre > 0.45) { k.boost = 1.1; k.tyre = Math.max(0.02, k.tyre - 0.045); }
}

function moveKart(state, k, dt) {
  const fx = Math.cos(k.angle), fy = Math.sin(k.angle);
  // Velocity blends toward heading by grip: bald tyres slide wide.
  const grip = 0.35 + 0.65 * k.tyre;
  k.vx += (fx * k.speed - k.vx) * Math.min(1, dt * (k.drift ? 2.2 : 6 * grip));
  k.vy += (fy * k.speed - k.vy) * Math.min(1, dt * (k.drift ? 2.2 : 6 * grip));
  k.x += k.vx * dt; k.y += k.vy * dt;
  const near = nearest(state.track, k.x, k.y, k.hint);
  k.hint = near.index; k.lateral = near.lateral;
  if (Math.abs(near.lateral) > WORLD.halfWidth + 26) {
    // Salt shoulder: heavy drag, then the tyre-stack wall itself.
    k.speed *= 1 - dt * 1.6;
    if (Math.abs(near.lateral) > WORLD.halfWidth + 62) {
      const p = state.track.pts[near.index];
      const side = Math.sign(near.lateral);
      k.x = p.x + p.nx * side * (WORLD.halfWidth + 58);
      k.y = p.y + p.ny * side * (WORLD.halfWidth + 58);
      if (k.wallCooldown <= 0 && Math.abs(k.speed) > 90) {
        const fault = wallFault(Math.abs(k.speed), side);
        k.faults.push(fault);
        k.bend += side * fault.pull * k.stats.bend; // bent for good
        k.tyre = Math.max(0.02, k.tyre - 0.02);
        k.wallCooldown = 2.5;
        if (k.isPlayer) state.lastFault = fault.name;
      }
      k.speed *= 0.45;
      k.vx *= 0.4; k.vy *= 0.4;
    }
  }
}

function updateProgress(state, k) {
  const prev = k.progress;
  let p = k.hint;
  if (prev > WORLD.samples - 90 && p < 90) { // crossed the line forward
    k.lap += 1;
    if (k.lapTime > 0) k.bestLap = k.bestLap ? Math.min(k.bestLap, k.lapTime) : k.lapTime;
    k.lapTime = 0;
    if (k.lap > state.heat.laps && !k.finished) {
      k.finished = state.time;
      if (k.isPlayer) state.playerFinished = true;
    }
  }
  if (prev < 90 && p > WORLD.samples - 90) k.lap = Math.max(1, k.lap - 1);
  k.progress = p;
  k.lapTime += 1 / 60;
}

function pickups(state, k) {
  for (const it of state.track.items) {
    if (it.taken > state.time) continue;
    const pos = pointAt(state.track, it.at, it.lane);
    if (Math.hypot(pos.x - k.x, pos.y - k.y) < 46 && !k.item) {
      k.item = ITEMS[Math.floor(Math.random() * ITEMS.length * Math.min(1.2, k.stats.luck)) % ITEMS.length];
      it.taken = state.time + 9;
      if (k.isPlayer) state.decision = { kind: 'item', at: state.time };
    }
  }
  for (const pad of state.track.pads) {
    const pos = pointAt(state.track, pad.at, pad.lane);
    if (Math.hypot(pos.x - k.x, pos.y - k.y) < 52 && k.boost <= 0) {
      k.boost = 1.25;
      k.tyre = Math.max(0.02, k.tyre - 0.055 * k.stats.wear); // pads burn rubber too
      if (k.isPlayer) state.flash = 'BOOST PAD — TYRE BURNED';
    }
  }
  for (const slick of state.slicks) {
    if (slick.owner !== k && Math.hypot(slick.x - k.x, slick.y - k.y) < 40 && k.spin <= 0) {
      k.spin = 1.15; slick.dead = true;
      if (k.isPlayer) state.flash = 'TAR CAKE — SPUN ONCE';
    }
  }
  state.slicks = state.slicks.filter((s) => !s.dead && state.time - s.at < 26);
}

export function useItem(state, k) {
  const item = k.item; k.item = null;
  if (item === 'HOT AIR') {
    k.boost = 1.7;
    k.tyre = Math.max(0.02, k.tyre - 0.085 * k.stats.wear); // the dilemma, paid in tread
    if (k.isPlayer) state.flash = 'HOT AIR — 8% OF YOUR TYRES, GONE FOR GOOD';
  } else if (item === 'TAR CAKE') {
    state.slicks.push({ x: k.x - Math.cos(k.angle) * 52, y: k.y - Math.sin(k.angle) * 52, owner: k, at: state.time });
    if (k.isPlayer) state.flash = 'TAR CAKE DROPPED';
  } else {
    const ahead = state.order?.find((o) => o !== k && o.position === k.position - 1);
    if (ahead && ahead.spin <= 0) { ahead.spin = 1.0; if (k.isPlayer) state.flash = `BRAKE DUST — ${ahead.def.name.toUpperCase()} SPUN ONCE`; }
    else if (k.isPlayer) state.flash = 'BRAKE DUST — NOBODY AHEAD TO BLIND';
  }
}
