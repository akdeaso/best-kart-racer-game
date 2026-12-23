// BALD race simulation: karts on a closed centreline, walls that bend steering for good,
// tread that only goes down, crates that ask you to spend it.
import { TRACKS, HEATS, centreline, mulberry32 } from './missions/1152-races-24-tracks-6-heats.js';
import { KARTS, REFITS, SLOTS, kartStats } from './garage/8-karts-36-refits.js';
import { newLedger, addFault, ledgerEffect, WALL_PARTS, TREAD_PARTS, RUN_PARTS } from './damage/12-parts-48-faults.js';

export const ITEMS = ['HOT AIR', 'TAR CAKE', 'BRAKE DUST'];
export const BURN = { boost: 4.4, drift: 1.5 }; // % tread per second while boosting / drifting
export const BOOST_TIME = 1.3, PAD_TIME = 0.75, CRATE_TTL = 3.2;
const KR = 10, TREAD_MARKS = [75, 50, 25, 8];
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

export const burnScale = (k) => (100 / k.st.budget) * (1 + k.st.boostBurn);
export const burnCost = (k, secs = BOOST_TIME) => BURN.boost * secs * burnScale(k);
export const shownLap = (R, k) => clamp(Math.floor(k.dist / R.line.L) + 1, 1, R.laps);

export function createRace(o) {
  const track = TRACKS[o.trackIndex], heat = HEATS[o.heatIndex], line = centreline(track);
  const rnd = mulberry32(o.seed ?? ((track.seed * 31 + o.heatIndex * 977 + o.kartId * 13) >>> 0));
  const others = KARTS.map((k) => k.id).filter((id) => id !== o.kartId);
  const R = { track, heat, line, karts: [], crates: [], hazards: [], fx: [], events: [], t: 0, countdown: 3.2, rnd, over: false, endT: 0, laps: track.laps, attract: !!o.attract };
  for (let slot = 0; slot < 8; slot++) {
    const me = slot === 5;
    const id = me ? o.kartId : others.shift();
    const loadout = me ? o.loadout : SLOTS.map((_, si) => (rnd() < 0.5 ? si * 6 + Math.floor(rnd() * 6) : -1));
    const st = kartStats(id, loadout);
    const k = {
      id, name: KARTS[id].name, colour: KARTS[id].colour, player: me && !R.attract, ai: !me || R.attract, st,
      x: 0, y: 0, a: 0, vx: 0, vy: 0, idx: 0, dist: 0, sPrev: 0, tread: st.startTread, bend: 0, ledger: newLedger(), fxm: ledgerEffect(newLedger()),
      faults: [], marks: 0, boost: 0, slow: 0, spin: 0, item: null, crate: null, finished: false, time: 0, place: slot + 1, slot,
      hitCd: 0, padCd: 0, drift: false, driftT: 0, burned: 0, saved: 0, hits: 0, itemT: 1 + rnd() * 2,
      lane: (slot % 2 ? 1 : -1) * (8 + rnd() * 22), skill: me && !R.attract ? 1 : heat.pace * (0.955 + rnd() * 0.04), mood: rnd(),
    };
    placeKart(R, k, -36 - Math.floor(slot / 2) * 44 - (slot % 2) * 14, slot % 2 ? 28 : -28);
    R.karts.push(k);
  }
  R.player = R.karts[5];
  const mix = heat.crateMix;
  for (const idx of line.rows) for (let c = 0; c < 4; c++) {
    const lat = (c - 1.5) * line.halfW * 0.48;
    const p = line.pts[idx];
    const u = rnd(), item = u < mix[0] ? 0 : u < mix[0] + mix[1] ? 1 : 2;
    R.crates.push({ idx, lat, x: p.x - p.ty * lat, y: p.y + p.tx * lat, item, gone: new Array(8).fill(0) });
  }
  R.pads = line.pads.map((pd) => { const p = line.pts[pd.idx]; return { ...pd, x: p.x - p.ty * pd.lat, y: p.y + p.tx * pd.lat, a: Math.atan2(p.ty, p.tx) }; });
  rank(R);
  return R;
}

// Put a kart at race distance `dist` and lateral offset `lat`, facing along the track.
export function placeKart(R, k, dist, lat) {
  const { pts, n, step, L } = R.line;
  const s = ((dist % L) + L) % L, i = Math.floor(s / step) % n, p = pts[i];
  k.idx = i; k.dist = dist; k.sPrev = s;
  k.x = p.x + p.tx * (s - p.s) - p.ty * lat;
  k.y = p.y + p.ty * (s - p.s) + p.tx * lat;
  k.a = Math.atan2(p.ty, p.tx);
}

function locate(line, k) {
  let best = k.idx, bd = Infinity;
  for (let d = -8; d <= 16; d++) {
    const i = (k.idx + d + line.n) % line.n, p = line.pts[i];
    const dd = (p.x - k.x) ** 2 + (p.y - k.y) ** 2;
    if (dd < bd) { bd = dd; best = i; }
  }
  k.idx = best;
  const p = line.pts[best], dx = k.x - p.x, dy = k.y - p.y;
  return { p, lat: -p.ty * dx + p.tx * dy, s: p.s + p.tx * dx + p.ty * dy };
}

export function rank(R) {
  R.order = [...R.karts].sort((a, b) => (a.finished && b.finished ? a.time - b.time : a.finished ? -1 : b.finished ? 1 : b.dist - a.dist));
  R.order.forEach((k, i) => { k.place = i + 1; });
}

function hurt(R, k, part, why) {
  const f = addFault(k.ledger, part);
  k.fxm = ledgerEffect(k.ledger);
  k.faults.push({ ...f, why, lap: shownLap(R, k) });
  if (k.player) R.events.push('fault');
}

function aiControl(R, k) {
  const { pts, n } = R.line;
  const f = k.vx * Math.cos(k.a) + k.vy * Math.sin(k.a);
  const ahead = pts[(k.idx + 7 + Math.floor(Math.abs(f) / 28)) % n];
  const far = pts[(k.idx + 26) % n], near = pts[k.idx];
  const curve = Math.abs(wrap(Math.atan2(far.ty, far.tx) - Math.atan2(near.ty, near.tx)));
  // Wilder drivers (high mood) swing wide and kiss the walls, so rivals bend and fault too.
  const lane = clamp(k.lane + Math.sin(R.t * 0.4 + k.mood * 6) * (10 + 26 * k.mood), -R.line.halfW * 1.05, R.line.halfW * 1.05);
  const tx = ahead.x - ahead.ty * lane, ty = ahead.y + ahead.tx * lane;
  const diff = wrap(Math.atan2(ty - k.y, tx - k.x) - k.a);
  const fast = f > k.st.top * 0.78;
  const c = { throttle: curve > 1.15 && fast ? 0.2 : 1, brake: curve > 1.5 && fast, steer: clamp(diff * 2.6, -1, 1), drift: false, use: false };
  c.drift = curve > 0.75 && f > 200 && k.tread > 22 + 30 * (1 - k.mood) && k.mood > 0.35;
  k.itemT -= 1 / 60;
  if (k.item !== null && k.itemT <= 0) {
    k.itemT = 0.8 + R.rnd() * 1.5;
    if (k.item === 0) c.use = k.tread > 18 && curve < 0.5;
    else if (k.item === 1) c.use = R.karts.some((o) => o !== k && k.dist - o.dist > 20 && k.dist - o.dist < 160);
    else c.use = R.karts.some((o) => o !== k && o.dist - k.dist > 30 && o.dist - k.dist < 650);
  }
  return c;
}

// The live dilemma: [1] burn it (boost now + pocket the item, pay tread) or [2] save rubber.
export function choose(R, k, burn) {
  if (!k.crate) return;
  if (burn) {
    k.boost = Math.max(k.boost, BOOST_TIME);
    if (k.item === null) k.item = k.crate.item;
    k.burned++;
    if (k.player) R.events.push('boost');
  } else {
    k.saved++;
    if (k.player) R.events.push('save');
  }
  k.crate = null;
}

export function useItem(R, k) {
  if (k.item === null || k.finished) return;
  const it = k.item;
  k.item = null;
  if (it === 0) { k.boost = Math.max(k.boost, BOOST_TIME); if (k.player) R.events.push('boost'); }
  else if (it === 1) {
    R.hazards.push({ x: k.x - Math.cos(k.a) * 30, y: k.y - Math.sin(k.a) * 30, t: 16, owner: k, grace: 0.8 });
    if (k.player) R.events.push('tar');
  } else {
    for (const o of R.karts) if (o !== k && o.dist - k.dist > 0 && o.dist - k.dist < 700 && !o.finished) {
      o.slow = Math.max(o.slow, 1.2);
      R.fx.push({ type: 'dust', x: o.x, y: o.y, t: 1.2 });
    }
    if (k.player) R.events.push('dust');
  }
}

function drive(R, k, c, dt) {
  const st = k.st, m = k.fxm, tf = k.tread / 100;
  const grip = (0.14 + 0.86 * Math.pow(tf, 0.6)) * st.grip * m.grip * R.track.surface.grip * (k.spin > 0 ? 0.3 : 1);
  const steerF = (0.18 + 0.82 * Math.pow(tf, 0.5)) * st.steer * m.steer;
  let top = st.top * m.top * k.skill * (k.boost > 0 ? 1.32 + st.boostPower : 1) * (k.slow > 0 ? 0.55 : 1);
  if (k.ai && !R.attract) top *= 1 + clamp((R.player.dist - k.dist) / 9000, -0.025, 0.035);
  const hx = Math.cos(k.a), hy = Math.sin(k.a), nx = -hy, ny = hx;
  let f = k.vx * hx + k.vy * hy, l = k.vx * nx + k.vy * ny;
  const acc = st.accel * m.accel * (k.boost > 0 ? 1.7 : 1);
  if (c.throttle > 0) f += acc * c.throttle * dt * clamp(1 - f / top, -2, 1);
  if (c.brake) f -= (f > 0 ? 560 : 160) * dt;
  f -= f * 0.32 * dt;
  if (f < -90) f = -90;
  const drifting = c.drift && f > 120 && Math.abs(c.steer) > 0.15;
  const sf = clamp(Math.abs(f) / 150, 0, 1) * Math.sign(f || 1);
  const pull = k.bend * 0.65;
  let steer = c.steer + pull + (k.spin > 0 ? Math.sin(R.t * 30) * 1.5 : 0);
  k.a += clamp(steer, -1.4, 1.4) * 2.5 * steerF * sf * (drifting ? 1.35 : 1) * dt;
  l *= Math.exp(-(drifting ? 2.4 : 9) * grip * dt);
  const w = R.track.weather;
  const gust = w.wind * (1 - w.gust + w.gust * Math.sin(R.t * 0.9 + k.id));
  k.vx = hx * f + nx * l + gust * dt * 0.6;
  k.vy = hy * f + ny * l;
  k.x += k.vx * dt;
  k.y += k.vy * dt;
  // Spending: boosts and drifts burn rubber that never comes back.
  const scale = burnScale(k);
  if (k.boost > 0) k.tread -= BURN.boost * scale * dt;
  if (drifting) { k.tread -= BURN.drift * (100 / st.budget) * dt; k.driftT += dt; if (R.rnd() < 0.5) R.fx.push({ type: 'smoke', x: k.x - hx * 12, y: k.y - hy * 12, t: 0.6 }); }
  else if (k.driftT > 0) { if (k.driftT > 0.9) k.boost = Math.max(k.boost, 0.4); k.driftT = 0; }
  k.drift = drifting;
  k.tread = Math.max(0, k.tread);
  while (k.marks < TREAD_MARKS.length && k.tread < TREAD_MARKS[k.marks]) {
    hurt(R, k, TREAD_PARTS[k.marks % 2], `tread under ${TREAD_MARKS[k.marks]}%`);
    k.marks++;
  }
  k.speed = f;
  for (const key of ['boost', 'slow', 'spin', 'hitCd', 'padCd']) if (k[key] > 0) k[key] -= dt;
}

function collide(R, k) {
  const line = R.line, loc = locate(line, k), p = loc.p;
  const lim = line.halfW + 6 - KR;
  if (Math.abs(loc.lat) > lim) {
    const side = Math.sign(loc.lat), nx = -p.ty * side, ny = p.tx * side, over = Math.abs(loc.lat) - lim;
    k.x -= nx * over; k.y -= ny * over;
    const vn = k.vx * nx + k.vy * ny;
    if (vn > 0) {
      k.vx -= nx * vn * 1.4; k.vy -= ny * vn * 1.4;
      k.vx *= 0.86; k.vy *= 0.86;
      if (vn > 40 && k.hitCd <= 0) {
        // The wall bends the steering toward that side, for the rest of the race.
        k.bend = clamp(k.bend + side * (0.03 + vn * 0.00026) * (1 - k.st.bendResist), -0.5, 0.5);
        k.hitCd = 0.5; k.hits++;
        hurt(R, k, WALL_PARTS[Math.floor(R.rnd() * WALL_PARTS.length)], 'wall hit');
        if (vn > 170) hurt(R, k, RUN_PARTS[Math.floor(R.rnd() * RUN_PARTS.length)], 'hard wall hit');
        if (k.player) R.events.push('wall');
      }
    }
  }
  let ds = loc.s - k.sPrev;
  if (ds < -line.L / 2) ds += line.L;
  if (ds > line.L / 2) ds -= line.L;
  k.dist += ds; k.sPrev = loc.s;
  for (const pd of R.pads) {
    if (k.padCd <= 0 && Math.abs(k.x - pd.x) < 24 && Math.abs(k.y - pd.y) < 24 && Math.hypot(k.x - pd.x, k.y - pd.y) < 24) {
      k.boost = Math.max(k.boost, PAD_TIME); k.padCd = 1;
      if (k.player) R.events.push('pad');
    }
  }
  for (const c of R.crates) {
    // crates are per kart: the pack ahead can't hoard them, so mid-pack still faces the burn/save choice
    if (c.gone[k.slot] > 0 || Math.abs(k.x - c.x) > 20 || Math.abs(k.y - c.y) > 20) continue;
    c.gone[k.slot] = 3;
    if (k.player) { if (!k.crate) { k.crate = { item: c.item, ttl: CRATE_TTL }; R.events.push('crate'); } }
    else if (!k.finished) {
      k.crate = { item: c.item };
      const keen = k.tread > 45 ? 0.85 : k.tread > 22 ? 0.45 : 0.08;
      choose(R, k, R.rnd() < keen + (k.place > 4 ? 0.1 : 0));
    }
  }
  for (let i = R.hazards.length - 1; i >= 0; i--) {
    const h = R.hazards[i];
    if ((h.owner === k && h.grace > 0) || Math.hypot(k.x - h.x, k.y - h.y) > 20) continue;
    k.slow = Math.max(k.slow, 0.9); k.spin = 0.5;
    R.hazards.splice(i, 1);
    if (k.player) R.events.push('tarhit');
  }
  if (!k.finished && k.dist >= R.laps * line.L) {
    k.finished = true; k.time = R.t;
    if (k.player) { R.endT = 3.5; R.events.push('finish'); }
  }
}

export function step(R, dt, input) {
  if (R.over) return;
  if (R.countdown > 0) {
    const before = Math.ceil(R.countdown);
    R.countdown -= dt;
    if (Math.ceil(R.countdown) !== before) R.events.push(R.countdown <= 0 ? 'go' : 'tick');
    return;
  }
  R.t += dt;
  for (const k of R.karts) {
    let c;
    if (k.ai || k.finished) c = aiControl(R, k);
    else c = input;
    if (k.finished) c.throttle = 0.35, c.use = false;
    if (c.use) useItem(R, k);
    drive(R, k, c, dt);
  }
  const ks = R.karts;
  for (let i = 0; i < ks.length; i++) for (let j = i + 1; j < ks.length; j++) {
    const a = ks[i], b = ks[j], dx = b.x - a.x, dy = b.y - a.y, d2 = dx * dx + dy * dy;
    if (d2 > 4 * KR * KR || d2 === 0) continue;
    const d = Math.sqrt(d2), nx = dx / d, ny = dy / d, push = (2 * KR - d) / 2;
    a.x -= nx * push; a.y -= ny * push; b.x += nx * push; b.y += ny * push;
    const rv = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
    if (rv < 0) { a.vx += nx * rv * 0.8; a.vy += ny * rv * 0.8; b.vx -= nx * rv * 0.8; b.vy -= ny * rv * 0.8; }
  }
  for (const k of ks) collide(R, k);
  rank(R);
  for (const c of R.crates) for (let i = 0; i < 8; i++) if (c.gone[i] > 0) c.gone[i] -= dt;
  for (const h of R.hazards) { h.t -= dt; h.grace -= dt; }
  R.hazards = R.hazards.filter((h) => h.t > 0);
  for (const f of R.fx) f.t -= dt;
  R.fx = R.fx.filter((f) => f.t > 0);
  const P = R.player;
  if (P.crate && P.crate.ttl !== undefined) { P.crate.ttl -= dt; if (P.crate.ttl <= 0) choose(R, P, false); }
  if (R.endT > 0) { R.endT -= dt; if (R.endT <= 0) R.over = true; }
  if (R.t > 330) R.over = true;
}

// Debrief: position AND what each kart has left. Unfinished karts get an estimated time.
export function results(R) {
  rank(R);
  return R.order.map((k) => {
    const time = k.finished ? k.time : R.t + Math.max(0, R.laps * R.line.L - k.dist) / 260;
    const score = (9 - k.place) * 9 + k.tread * 0.35 - Math.abs(k.bend) * 60 - k.faults.length * 2.5;
    // thresholds tuned so hoarding rubber in P4 is an A, not an S: you must place AND keep tyres
    const grade = score >= 86 ? 'S' : score >= 68 ? 'A' : score >= 50 ? 'B' : score >= 32 ? 'C' : 'D';
    return { place: k.place, name: k.name, colour: k.colour, player: k.player, time, finished: k.finished, tread: k.tread, bend: k.bend, faults: k.faults, burned: k.burned, saved: k.saved, hits: k.hits, score, grade };
  });
}

export const refitName = (id) => (REFITS[id] ? REFITS[id].name : '—');
