// BALD rendering: noon salt pan, chase camera that turns with you, HUD that keeps the
// spend in view: tread bar, steering-bend gauge, faults, crate choice.
import { ITEMS, burnCost, shownLap, CRATE_TTL } from './race.js';
import { TRACKS, HEATS, raceNo } from './missions/1152-races-24-tracks-6-heats.js';
import { KARTS, REFITS, SLOTS, kartStats, refitText } from './garage/8-karts-36-refits.js';

export const W = 1280, H = 720;
const INK = '#1d1b18', SALT = '#f3f0e8', RED = '#d23a2a';
export const COUNTERS = '1,152 races · 24 tracks · 8 karts · 36 refits · 48 faults';
let saltPattern = null;

function salt(ctx) {
  if (saltPattern) return saltPattern;
  const c = document.createElement('canvas');
  c.width = c.height = 384;
  const g = c.getContext('2d');
  g.fillStyle = SALT; g.fillRect(0, 0, 384, 384);
  // polygon crust: jittered hex cells, the salt-flat crack network
  let seed = 7;
  const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  g.strokeStyle = '#dcd6c8'; g.lineWidth = 1.6;
  for (let row = -1; row < 6; row++) for (let col = -1; col < 6; col++) {
    const cx = col * 76 + (row % 2) * 38, cy = row * 66;
    g.beginPath();
    for (let v = 0; v < 6; v++) {
      const a = (v / 6) * Math.PI * 2 + 0.5, rr = 40 + r() * 6;
      const x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr;
      v ? g.lineTo(x, y) : g.moveTo(x, y);
    }
    g.closePath(); g.stroke();
  }
  for (let i = 0; i < 500; i++) { g.fillStyle = r() < 0.5 ? '#e7e2d6' : '#fbfaf6'; g.fillRect(r() * 384, r() * 384, 2, 2); }
  return (saltPattern = ctx.createPattern(c, 'repeat'));
}

function trackPath(line) {
  if (line.path) return line.path;
  const p = new Path2D();
  line.pts.forEach((q, i) => (i ? p.lineTo(q.x, q.y) : p.moveTo(q.x, q.y)));
  p.closePath();
  return (line.path = p);
}

function panel(ctx, x, y, w, h, fill = 'rgba(29,27,24,0.82)') {
  ctx.fillStyle = fill;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 8); ctx.fill();
}

function text(ctx, s, x, y, size, colour = SALT, align = 'left', weight = 700) {
  ctx.font = `${weight} ${size}px ui-monospace, Menlo, Consolas, monospace`;
  ctx.fillStyle = colour; ctx.textAlign = align; ctx.textBaseline = 'alphabetic';
  ctx.fillText(s, x, y);
}

function treadColour(t) { return t > 55 ? '#3aa655' : t > 28 ? '#e0a100' : RED; }

function drawKart(ctx, k) {
  ctx.save();
  ctx.translate(k.x, k.y); ctx.rotate(k.a);
  ctx.fillStyle = 'rgba(70,60,45,0.25)';
  ctx.beginPath(); ctx.ellipse(1.5, 2.5, 17, 11, 0, 0, 7); ctx.fill();
  if (k.boost > 0) {
    ctx.fillStyle = '#ff9a1f';
    ctx.beginPath(); ctx.moveTo(-13, -5); ctx.lineTo(-26 - Math.random() * 8, 0); ctx.lineTo(-13, 5); ctx.fill();
    ctx.fillStyle = '#ffe08a';
    ctx.beginPath(); ctx.moveTo(-13, -2.5); ctx.lineTo(-20, 0); ctx.lineTo(-13, 2.5); ctx.fill();
  }
  // tyres go glossy grey as they go bald
  ctx.fillStyle = k.tread > 40 ? '#151515' : k.tread > 15 ? '#4b4b4b' : '#8a8a8a';
  for (const [x, y] of [[8, -9], [8, 9], [-8, -9.5], [-8, 9.5]]) ctx.fillRect(x - 4.5, y - 3, 9, 6);
  ctx.fillStyle = k.colour;
  ctx.beginPath(); ctx.roundRect(-13, -7, 24, 14, 4); ctx.fill();
  ctx.beginPath(); ctx.moveTo(10, -5); ctx.lineTo(16, 0); ctx.lineTo(10, 5); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.fillRect(-12, -1.2, 26, 2.4);
  ctx.fillStyle = k.player ? '#ffffff' : '#ece6d8';
  ctx.beginPath(); ctx.arc(-3, 0, 4.6, 0, 7); ctx.fill();
  ctx.fillStyle = INK; ctx.fillRect(-1, -3, 2.2, 6);
  ctx.restore();
}

export function drawWorld(ctx, R, focus = R.player) {
  const p = focus, line = R.line;
  if (R.camA === undefined) R.camA = p.a;
  R.camA += Math.atan2(Math.sin(p.a - R.camA), Math.cos(p.a - R.camA)) * 0.12;
  ctx.save();
  ctx.fillStyle = SALT; ctx.fillRect(0, 0, W, H);
  // closer camera, kart low on screen: karts read at a glance and ~400 units of road show ahead
  ctx.translate(W / 2, H * 0.7); ctx.scale(1.24, 1.24);
  ctx.rotate(-R.camA - Math.PI / 2); ctx.translate(-p.x, -p.y);
  ctx.fillStyle = salt(ctx); ctx.fillRect(p.x - 1500, p.y - 1500, 3000, 3000);
  const path = trackPath(line), hw = line.halfW;
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#2c2a2e'; ctx.lineWidth = 2 * (hw + 15); ctx.stroke(path);
  ctx.setLineDash([9, 5]); ctx.strokeStyle = '#4a474f'; ctx.stroke(path);
  ctx.setLineDash([]); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2 * (hw + 6); ctx.stroke(path);
  ctx.setLineDash([24, 24]); ctx.strokeStyle = RED; ctx.stroke(path);
  ctx.setLineDash([]); ctx.strokeStyle = '#d2cab8'; ctx.lineWidth = 2 * hw; ctx.stroke(path);
  ctx.strokeStyle = 'rgba(80,68,52,0.10)'; ctx.lineWidth = 40; ctx.stroke(path);
  // start / finish checker
  const s0 = line.pts[0], ang = Math.atan2(s0.ty, s0.tx);
  ctx.save(); ctx.translate(s0.x, s0.y); ctx.rotate(ang);
  for (let i = 0; i < Math.ceil((2 * hw) / 10); i++) for (let j = 0; j < 2; j++) {
    ctx.fillStyle = (i + j) % 2 ? INK : '#ffffff'; ctx.fillRect(-10 + j * 10, -hw + i * 10, 10, Math.min(10, hw - (-hw + i * 10)));
  }
  ctx.restore();
  for (const pd of R.pads) {
    ctx.save(); ctx.translate(pd.x, pd.y); ctx.rotate(pd.a);
    ctx.fillStyle = '#f28a1d'; ctx.fillRect(-20, -18, 40, 36);
    ctx.strokeStyle = '#fff4dc'; ctx.lineWidth = 4;
    for (const x of [-10, 2]) { ctx.beginPath(); ctx.moveTo(x, -11); ctx.lineTo(x + 9, 0); ctx.lineTo(x, 11); ctx.stroke(); }
    ctx.restore();
  }
  for (const c of R.crates) {
    const p2 = line.pts[c.idx];
    ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(Math.atan2(p2.ty, p2.tx) + 0.785);
    ctx.globalAlpha = c.gone[focus.slot] > 0 ? 0.18 : 1;
    ctx.fillStyle = 'rgba(70,60,45,0.25)'; ctx.fillRect(-7, -5, 16, 16);
    ctx.fillStyle = '#b5793a'; ctx.fillRect(-9, -9, 18, 18);
    ctx.strokeStyle = '#6f4720'; ctx.lineWidth = 2; ctx.strokeRect(-9, -9, 18, 18);
    ctx.beginPath(); ctx.moveTo(-9, -9); ctx.lineTo(9, 9); ctx.stroke();
    ctx.restore();
  }
  for (const h of R.hazards) {
    ctx.fillStyle = '#121010'; ctx.beginPath(); ctx.ellipse(h.x, h.y, 19, 14, h.x, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.beginPath(); ctx.ellipse(h.x - 5, h.y - 4, 5, 2.5, 0.4, 0, 7); ctx.fill();
  }
  for (const f of R.fx) {
    ctx.fillStyle = f.type === 'dust' ? `rgba(120,96,70,${f.t * 0.4})` : `rgba(235,232,225,${f.t})`;
    ctx.beginPath(); ctx.arc(f.x, f.y, f.type === 'dust' ? 34 - f.t * 10 : 9 + (0.6 - f.t) * 14, 0, 7); ctx.fill();
  }
  for (const k of R.karts) if (k !== p) drawKart(ctx, k);
  drawKart(ctx, p);
  const m = ctx.getTransform();
  ctx.restore();
  for (const k of R.karts) {
    if (k === p) continue;
    const q = m.transformPoint(new DOMPoint(k.x, k.y));
    if (q.x < 0 || q.x > W || q.y < 0 || q.y > H) continue;
    panel(ctx, q.x - 15, q.y - 40, 30, 17, 'rgba(29,27,24,0.7)');
    text(ctx, 'P' + k.place, q.x, q.y - 27, 12, '#fff', 'center');
  }
  const haze = ctx.createLinearGradient(0, 0, 0, 160);
  haze.addColorStop(0, 'rgba(255,253,240,0.75)'); haze.addColorStop(1, 'rgba(255,253,240,0)');
  ctx.fillStyle = haze; ctx.fillRect(0, 0, W, 160);
}

function minimap(ctx, R, x, y, size) {
  const line = R.line;
  if (!line.mm) {
    let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity;
    for (const q of line.pts) { a = Math.min(a, q.x); b = Math.min(b, q.y); c = Math.max(c, q.x); d = Math.max(d, q.y); }
    line.mm = { a, b, sc: (size - 24) / Math.max(c - a, d - b), ox: (size - 24 - (c - a) * ((size - 24) / Math.max(c - a, d - b))) / 2, oy: (size - 24 - (d - b) * ((size - 24) / Math.max(c - a, d - b))) / 2 };
  }
  const mm = line.mm, tx = (q) => x + 12 + mm.ox + (q.x - mm.a) * mm.sc, ty = (q) => y + 12 + mm.oy + (q.y - mm.b) * mm.sc;
  panel(ctx, x, y, size, size);
  ctx.strokeStyle = '#d2cab8'; ctx.lineWidth = 5; ctx.beginPath();
  line.pts.forEach((q, i) => (i ? ctx.lineTo(tx(q), ty(q)) : ctx.moveTo(tx(q), ty(q))));
  ctx.closePath(); ctx.stroke();
  ctx.fillStyle = '#b5793a';
  for (const i of line.rows) ctx.fillRect(tx(line.pts[i]) - 2, ty(line.pts[i]) - 2, 4, 4);
  ctx.fillStyle = '#f28a1d';
  for (const pd of R.pads) ctx.fillRect(tx(pd) - 2, ty(pd) - 2, 4, 4);
  ctx.fillStyle = '#fff'; ctx.fillRect(tx(line.pts[0]) - 5, ty(line.pts[0]) - 1.5, 10, 3);
  for (const k of [...R.karts].reverse()) {
    ctx.fillStyle = k.colour; ctx.beginPath(); ctx.arc(tx(k), ty(k), k === R.player ? 6 : 4, 0, 7); ctx.fill();
    if (k === R.player) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke(); }
  }
}

export function drawHUD(ctx, G) {
  const R = G.race, P = R.player;
  // tread: the resource you never get back
  panel(ctx, 16, 16, 330, 92);
  text(ctx, 'TYRE TREAD', 30, 40, 14, '#cfc8b8');
  text(ctx, 'NO SPARES', 332, 40, 11, '#f0a08f', 'right');
  ctx.fillStyle = '#3a3733'; ctx.fillRect(30, 50, 302, 26);
  ctx.fillStyle = treadColour(P.tread); ctx.fillRect(30, 50, 302 * (P.tread / 100), 26);
  ctx.fillStyle = 'rgba(29,27,24,0.5)'; for (let i = 1; i < 10; i++) ctx.fillRect(30 + i * 30.2, 50, 2, 26);
  text(ctx, `${P.tread.toFixed(1)}%`, 36, 70, 18, '#fff');
  text(ctx, `grip ${Math.round((0.14 + 0.86 * Math.pow(P.tread / 100, 0.6)) * 100)}%`, 326, 70, 13, '#fff', 'right');
  text(ctx, `burned ${P.burned} · saved ${P.saved}`, 30, 98, 12, '#cfc8b8');
  // bend: every wall hit leaves a permanent pull
  panel(ctx, 356, 16, 244, 92);
  text(ctx, 'STEER BEND', 370, 40, 14, '#cfc8b8');
  const cx = 470, cy = 96, deg = P.bend * 60;
  ctx.strokeStyle = '#3a3733'; ctx.lineWidth = 10; ctx.beginPath(); ctx.arc(cx, cy, 44, Math.PI * 1.2, Math.PI * 1.8); ctx.stroke();
  ctx.strokeStyle = Math.abs(deg) > 12 ? RED : '#e0a100';
  ctx.beginPath(); ctx.arc(cx, cy, 44, Math.PI * 1.5, Math.PI * 1.5 + P.bend * 1.2, P.bend < 0); ctx.stroke();
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.sin(P.bend * 1.2) * 40, cy - Math.cos(P.bend * 1.2) * 40); ctx.stroke();
  text(ctx, `${deg >= 0 ? '+' : ''}${deg.toFixed(1)}° ${Math.abs(deg) < 0.05 ? '' : deg > 0 ? 'R' : 'L'}`, 586, 40, 14, '#fff', 'right');
  text(ctx, `faults ${P.faults.length}/48`, 586, 58, 11, P.faults.length ? '#f0a08f' : '#cfc8b8', 'right');
  text(ctx, P.faults.length ? P.faults[P.faults.length - 1].name : 'pulls toward walls you hit', 370, 100, 11, P.faults.length ? '#f0a08f' : '#cfc8b8', 'left', 500);
  // where you are: track, heat, conditions (top centre, clear of the footer counters)
  text(ctx, `${R.track.name} · ${R.heat.name}`, 822, 40, 15, INK, 'center', 800);
  text(ctx, `${R.track.length} · ${R.track.surface.name} · ${R.track.weather.name}`, 822, 60, 12, '#5e574b', 'center', 600);
  // position & lap
  panel(ctx, W - 236, 16, 220, 92);
  text(ctx, `P${P.place}`, W - 222, 78, 54, P.place <= 3 ? '#ffd36a' : '#fff');
  text(ctx, '/8', W - 140 + (P.place > 9 ? 20 : 0), 78, 20, '#cfc8b8');
  text(ctx, `LAP ${shownLap(R, P)}/${R.laps}`, W - 30, 50, 18, '#fff', 'right');
  text(ctx, `${R.t.toFixed(1)}s`, W - 30, 78, 15, '#cfc8b8', 'right');
  text(ctx, `${Math.max(0, Math.round(P.speed || 0))} km/h`, W - 30, 100, 12, '#cfc8b8', 'right');
  // live order
  panel(ctx, 16, 118, 200, 8 * 22 + 14);
  R.order.forEach((k, i) => {
    const y = 140 + i * 22;
    if (k === P) { ctx.fillStyle = 'rgba(255,255,255,0.14)'; ctx.fillRect(20, y - 15, 192, 20); }
    ctx.fillStyle = k.colour; ctx.fillRect(28, y - 11, 10, 12);
    text(ctx, `${i + 1} ${k.name.slice(0, 11)}`, 44, y, 12, k.finished ? '#ffd36a' : '#fff', 'left', k === P ? 800 : 500);
    text(ctx, `${Math.round(k.tread)}%`, 206, y, 11, treadColour(k.tread), 'right');
  });
  // held item
  panel(ctx, 16, H - 104, 220, 62);
  text(ctx, 'ITEM [SPACE]', 30, H - 82, 12, '#cfc8b8');
  text(ctx, P.item === null ? '— empty —' : ITEMS[P.item], 30, H - 56, 20, P.item === null ? '#7d776c' : '#ffd36a');
  // crate dilemma
  if (P.crate) {
    const bx = W / 2 - 300, by = H - 178, cost = burnCost(P);
    panel(ctx, bx, by, 600, 120, 'rgba(29,27,24,0.92)');
    ctx.strokeStyle = '#ffd36a'; ctx.lineWidth = 3; ctx.strokeRect(bx + 1.5, by + 1.5, 597, 117);
    text(ctx, `CRATE OPEN · boost + ${ITEMS[P.crate.item]}`, W / 2, by + 28, 18, '#ffd36a', 'center');
    panel(ctx, bx + 16, by + 42, 276, 54, '#c8432f');
    text(ctx, '[1] BURN IT', bx + 30, by + 66, 18, '#fff');
    text(ctx, `boost now · −${cost.toFixed(1)}% tread forever`, bx + 30, by + 86, 12, '#ffe2d8');
    panel(ctx, bx + 308, by + 42, 276, 54, '#3f7d4f');
    text(ctx, '[2] SAVE RUBBER', bx + 322, by + 66, 18, '#fff');
    text(ctx, `keep ${P.tread.toFixed(1)}% · no item`, bx + 322, by + 86, 12, '#dcf3e0');
    ctx.fillStyle = '#ffd36a'; ctx.fillRect(bx + 16, by + 104, 568 * Math.max(0, (P.crate.ttl ?? 0) / CRATE_TTL), 6);
  }
  minimap(ctx, R, W - 216, H - 246, 200);
  text(ctx, `BALD · ${COUNTERS}`, 250, H - 20, 12, INK);
  if (R.countdown > 0) text(ctx, R.countdown > 0.2 ? String(Math.ceil(R.countdown)) : 'GO', W / 2, H / 2 - 40, 110, RED, 'center', 900);
  if (P.finished) {
    panel(ctx, W / 2 - 220, 150, 440, 80, 'rgba(29,27,24,0.88)');
    text(ctx, `FINISHED P${P.place} · ${P.tread.toFixed(0)}% tread left`, W / 2, 200, 22, '#ffd36a', 'center');
  }
}

export function drawTitle(ctx, G) {
  ctx.fillStyle = 'rgba(243,240,232,0.55)'; ctx.fillRect(0, 0, W, H);
  panel(ctx, W / 2 - 430, 120, 860, 440, 'rgba(29,27,24,0.9)');
  text(ctx, 'BALD', W / 2, 228, 112, '#fff', 'center', 900);
  text(ctx, 'every boost burns tyres you can never replace,', W / 2, 272, 18, '#ffd36a', 'center');
  text(ctx, 'every wall bends your steering for good', W / 2, 296, 18, '#ffd36a', 'center');
  text(ctx, COUNTERS, W / 2, 332, 15, '#cfc8b8', 'center', 500);
  const t = TRACKS[G.trackIndex];
  text(ctx, `◀ ${t.name} ▶   ▲ ${HEATS[G.heatIndex].name} ▼`, W / 2, 392, 22, '#fff', 'center');
  text(ctx, `${t.length} · ${t.surface.name} · ${t.weather.name} · ${t.itemRows} crate rows · ${t.boostPads} pads`, W / 2, 420, 14, '#cfc8b8', 'center', 500);
  text(ctx, `Race #${raceNo(G.trackIndex, G.heatIndex, G.kartId)} of 1,152 · kart: ${KARTS[G.kartId].name}`, W / 2, 448, 14, '#cfc8b8', 'center', 500);
  text(ctx, 'ENTER / CLICK race   G garage   M mute', W / 2, 500, 18, '#fff', 'center');
  text(ctx, 'WASD/arrows drive · SHIFT drift · SPACE item · [1] burn / [2] save at crates', W / 2, 530, 13, '#cfc8b8', 'center', 500);
}

export function garageLayout() {
  const karts = KARTS.map((k, i) => ({ col: 0, row: i, x: 30, y: 112 + i * 66, w: 410, h: 60 }));
  const refits = REFITS.map((r) => ({ col: r.slot + 1, row: r.id % 6, x: 460 + r.slot * 134, y: 132 + (r.id % 6) * 84, w: 128, h: 78 }));
  return { karts, refits };
}

export function drawGarage(ctx, G) {
  ctx.fillStyle = salt(ctx); ctx.fillRect(0, 0, W, H);
  text(ctx, 'GARAGE', 30, 62, 40, INK, 'left', 900);
  text(ctx, 'refits shave starting tread — rubber spent here never comes back', 250, 60, 15, '#6b6356', 'left', 600);
  const L = garageLayout(), cur = G.cursor;
  for (const b of L.karts) {
    const k = KARTS[b.row], on = G.kartId === k.id, hot = cur.col === 0 && cur.row === b.row;
    panel(ctx, b.x, b.y, b.w, b.h, on ? INK : 'rgba(29,27,24,0.55)');
    if (hot) { ctx.strokeStyle = '#ffd36a'; ctx.lineWidth = 3; ctx.strokeRect(b.x, b.y, b.w, b.h); }
    ctx.fillStyle = k.colour; ctx.fillRect(b.x + 10, b.y + 10, 14, 40);
    text(ctx, k.name, b.x + 34, b.y + 25, 16, '#fff');
    text(ctx, k.note, b.x + 34, b.y + 46, 11, '#cfc8b8', 'left', 500);
    const bars = [['TOP', (k.top - 300) / 60], ['ACC', (k.accel - 240) / 90], ['GRP', (k.grip - 0.9) / 0.2], ['RUB', (k.budget - 80) / 50]];
    bars.forEach(([n, v], i) => {
      const x = b.x + 210 + i * 50;
      text(ctx, n, x, b.y + 22, 10, '#cfc8b8', 'left', 500);
      ctx.fillStyle = '#3a3733'; ctx.fillRect(x, b.y + 30, 42, 8);
      ctx.fillStyle = k.colour; ctx.fillRect(x, b.y + 30, 42 * Math.max(0.08, Math.min(1, v)), 8);
    });
  }
  SLOTS.forEach((s, i) => text(ctx, s, 460 + i * 134 + 64, 122, 13, INK, 'center', 800));
  for (const b of L.refits) {
    const r = REFITS[b.row + (b.col - 1) * 6], on = G.loadout[r.slot] === r.id, hot = cur.col === b.col && cur.row === b.row;
    panel(ctx, b.x, b.y, b.w, b.h, on ? '#c8432f' : 'rgba(29,27,24,0.78)');
    if (hot) { ctx.strokeStyle = '#ffd36a'; ctx.lineWidth = 3; ctx.strokeRect(b.x, b.y, b.w, b.h); }
    const words = r.name.split(' '), half = Math.ceil(words.length / 2);
    text(ctx, words.slice(0, half).join(' '), b.x + 8, b.y + 18, 12, '#fff');
    text(ctx, words.slice(half).join(' '), b.x + 8, b.y + 33, 12, '#fff');
    const fx = refitText(r).split(', ');
    fx.slice(0, 2).forEach((f, i) => text(ctx, f, b.x + 8, b.y + 50 + i * 12, 10, '#e9e2d2', 'left', 500));
    text(ctx, r.tread ? `−${r.tread}% tread` : 'free', b.x + b.w - 8, b.y + 72, 10, r.tread ? '#ffb4a3' : '#9fdcae', 'right');
  }
  const st = kartStats(G.kartId, G.loadout);
  panel(ctx, 30, H - 60, W - 60, 44);
  text(ctx, `${KARTS[G.kartId].name}: top ${st.top} · accel ${st.accel} · grip ${st.grip.toFixed(2)} · steer ${st.steer.toFixed(2)} · rubber ${st.budget} · bend-proof ${Math.round(st.bendResist * 100)}% · START TREAD ${st.startTread}%`, 46, H - 32, 13, '#fff');
  text(ctx, 'arrows move · ENTER fit/remove · G/ESC back', W - 46, 92, 12, '#6b6356', 'right', 600);
}

export function drawDebrief(ctx, G) {
  ctx.fillStyle = salt(ctx); ctx.fillRect(0, 0, W, H);
  const rows = G.results, R = G.race;
  text(ctx, 'DEBRIEF', 40, 64, 40, INK, 'left', 900);
  text(ctx, `${R.track.name} · ${R.heat.name} · graded on position AND what you have left`, 250, 62, 15, '#6b6356', 'left', 600);
  panel(ctx, 40, 90, 800, 44 + rows.length * 54);
  const cols = [['POS', 60], ['KART', 120], ['TIME', 330], ['TREAD', 430], ['BEND', 560], ['FAULTS', 650], ['GRADE', 760]];
  cols.forEach(([n, x]) => text(ctx, n, x, 120, 13, '#cfc8b8'));
  rows.forEach((r, i) => {
    const y = 166 + i * 54;
    if (r.player) { ctx.fillStyle = 'rgba(255,211,106,0.16)'; ctx.fillRect(48, y - 32, 784, 48); }
    text(ctx, `P${r.place}`, 60, y, 20, r.place <= 3 ? '#ffd36a' : '#fff');
    ctx.fillStyle = r.colour; ctx.fillRect(120, y - 18, 10, 20);
    text(ctx, r.name + (r.player ? ' (you)' : ''), 140, y, 15, '#fff');
    text(ctx, `${r.time.toFixed(1)}s${r.finished ? '' : '*'}`, 330, y, 15, '#fff', 'left', 500);
    ctx.fillStyle = '#3a3733'; ctx.fillRect(430, y - 14, 100, 12);
    ctx.fillStyle = treadColour(r.tread); ctx.fillRect(430, y - 14, r.tread, 12);
    text(ctx, `${r.tread.toFixed(0)}%`, 430, y + 12, 11, '#cfc8b8', 'left', 500);
    text(ctx, `${(r.bend * 60).toFixed(1)}°`, 560, y, 15, Math.abs(r.bend) > 0.2 ? '#ff9c86' : '#fff', 'left', 500);
    text(ctx, String(r.faults.length), 650, y, 15, r.faults.length > 4 ? '#ff9c86' : '#fff', 'left', 500);
    text(ctx, r.grade, 776, y + 2, 28, r.grade === 'S' || r.grade === 'A' ? '#ffd36a' : '#fff', 'center', 900);
  });
  const me = rows.find((r) => r.player) || rows[0];
  panel(ctx, 860, 90, 380, 520);
  text(ctx, 'YOUR FAULT LEDGER', 880, 122, 15, '#ffd36a');
  text(ctx, `burned ${me.burned} crates · saved ${me.saved} · ${me.hits} wall hits`, 880, 146, 12, '#cfc8b8', 'left', 500);
  me.faults.slice(-18).forEach((f, i) => {
    text(ctx, `L${f.lap} ${f.name}`, 880, 176 + i * 23, 13, '#fff', 'left', 600);
    text(ctx, f.desc, 1224, 176 + i * 23, 10, '#ff9c86', 'right', 500);
  });
  if (!me.faults.length) text(ctx, 'clean kart — no faults', 880, 176, 13, '#9fdcae');
  text(ctx, 'R restart · N next heat · G garage · T title       * estimated', 40, H - 30, 14, INK, 'left', 700);
}
