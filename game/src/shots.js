// BALD screenshot modes: ?shot=cover|race|garage|debrief render a fixed, seeded state at once.
import { createRace, placeKart, rank, results } from './race.js';
import { addFault, ledgerEffect } from './damage/12-parts-48-faults.js';

function scar(R, k, parts) {
  for (const p of parts) {
    const f = addFault(k.ledger, p);
    k.faults.push({ ...f, why: 'wall hit', lap: Math.max(1, Math.floor(k.dist / R.line.L) + 1) });
  }
  k.fxm = ledgerEffect(k.ledger);
}

function midRace(G, opts) {
  Object.assign(G, opts.garage);
  const R = createRace({ trackIndex: G.trackIndex, heatIndex: G.heatIndex, kartId: G.kartId, loadout: G.loadout, seed: 4242 });
  R.countdown = 0; R.t = opts.t;
  const L = R.line.L, base = L * opts.lap + R.line.pts[R.line.rows[0]].s + 70;
  // [offset from the player's distance, lateral, tread, bend, fault parts]
  opts.grid.forEach(([off, lat, tread, bend, parts], i) => {
    const k = R.karts[i];
    placeKart(R, k, base + off, lat);
    const sp = 285 + (i % 3) * 12;
    k.vx = Math.cos(k.a) * sp; k.vy = Math.sin(k.a) * sp; k.speed = sp;
    k.tread = tread; k.bend = bend; k.burned = Math.round((100 - tread) / 7); k.saved = i % 3;
    k.marks = [75, 50, 25, 8].filter((m) => tread < m).length;
    scar(R, k, parts);
  });
  for (const c of R.crates) if (c.idx === R.line.rows[0]) c.gone[5] = 2.5;
  rank(R);
  R.camA = R.player.a;
  return R;
}

export function applyShot(G, name) {
  G.frozen = true;
  if (name === 'garage') {
    Object.assign(G, { screen: 'garage', kartId: 3, loadout: [2, 6, 17, -1, 29, 32], cursor: { col: 3, row: 2 } });
    return;
  }
  if (name === 'race') {
    Object.assign(G, { trackIndex: 4, heatIndex: 0, kartId: 0, loadout: [-1, -1, -1, -1, -1, -1] });
    G.race = createRace({ trackIndex: 4, heatIndex: 0, kartId: 0, loadout: G.loadout, seed: 77 });
    G.race.countdown = 1.6;
    G.screen = 'race';
    return;
  }
  if (name === 'debrief') {
    const R = midRace(G, {
      garage: { trackIndex: 11, heatIndex: 4, kartId: 4, loadout: [1, -1, 17, 20, -1, -1] }, lap: 2.6, t: 142,
      grid: [[180, -20, 31, 0.1, [2, 7]], [40, 20, 66, -0.04, [4]], [-30, 30, 12, 0.28, [3, 3, 6, 8, 5]], [-90, -30, 54, 0, []],
        [-150, 10, 44, 0.12, [7, 2]], [110, -10, 71, -0.08, [2]], [-210, -15, 23, -0.2, [4, 6, 10]], [-260, 25, 38, 0.06, [8]]],
    });
    R.order.forEach((k, i) => { k.finished = true; k.time = 138.4 + i * 1.7 + (i > 3 ? 0.9 : 0); });
    rank(R);
    G.race = R; G.results = results(R); G.screen = 'debrief';
    return;
  }
  // cover (default): lap 2, P3, tread ~62%, bend showing, crate choice open
  const R = midRace(G, {
    garage: { trackIndex: 7, heatIndex: 2, kartId: 0, loadout: [-1, 6, -1, 18, -1, -1] }, lap: 1, t: 61.3,
    grid: [[210, -24, 71, 0, []], [96, 22, 48, 0.12, [7]], [-62, -30, 57, -0.05, [4]], [-118, 26, 80, 0, []],
      [-180, -8, 39, 0.22, [3, 6]], [0, -6, 62, 0.17, [2, 0]], [-250, 18, 66, 0, [8]], [-36, 40, 35, -0.1, [2, 2]]],
  });
  const P = R.player;
  P.item = 1; P.crate = { item: 2, ttl: 2.3 }; P.burned = 4; P.saved = 2;
  R.karts[0].boost = 0.6;
  const ahead = R.karts[1];
  R.hazards.push({ x: ahead.x - Math.cos(ahead.a) * 58, y: ahead.y - Math.sin(ahead.a) * 58, t: 9, owner: ahead, grace: 0 });
  R.fx.push({ type: 'smoke', x: R.karts[4].x - 14, y: R.karts[4].y, t: 0.5 });
  G.race = R; G.screen = 'race';
}
