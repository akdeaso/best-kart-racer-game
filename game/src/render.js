// BALD renderer: noon salt pan, ink-dark asphalt, kerbs you can read at a
// thumbnail, karts distinct by colour, and a HUD that always shows the two
// things that never heal — tyre tread left and steering bend.

import { WORLD, pointAt } from './race.js';
import { KARTS, REFITS } from './garage/8-karts-36-refits.js';
import { TRACKS, HEATS, countRaces } from './missions/1152-races-24-tracks-6-heats.js';
import { FAULTS, tyreWord, debriefGrade } from './damage/12-parts-48-faults.js';

export const W = 1280, H = 720;
const INK = '#191713', PAPER = '#f7f0dc', SALT = '#ece0c4', RUST = '#c1440e', TEAL = '#147d82';

function hash(x, y) { let h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return h - Math.floor(h); }
function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }
function text(ctx, s, x, y, size, color = INK, align = 'left', weight = 800) {
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.fillStyle = color;
  ctx.fillText(s, x, y);
}

export function drawRace(ctx, state) {
  const cam = state.camera;
  ctx.fillStyle = SALT; ctx.fillRect(0, 0, W, H);
  ctx.save();
  ctx.translate(W / 2, H / 2); ctx.scale(cam.zoom, cam.zoom); ctx.translate(-cam.x, -cam.y);
  drawSalt(ctx, cam);
  drawTrack(ctx, state);
  drawItems(ctx, state);
  for (const s of state.slicks) {
    ctx.fillStyle = 'rgba(25,20,16,.85)';
    ctx.beginPath(); ctx.ellipse(s.x, s.y, 34, 20, 0.4, 0, 7); ctx.fill();
    text(ctx, 'TAR', s.x, s.y, 15, '#f2c14e', 'center', 900);
  }
  const sorted = [...state.karts].sort((a, b) => a.y - b.y);
  for (const k of sorted) drawKart(ctx, k, state.time);
  ctx.restore();
  drawHud(ctx, state);
  if (state.screen === 'cover') drawCover(ctx, state);
  if (state.decision && state.screen === 'race') drawDecision(ctx, state);
  if (state.countdown > 0) {
    text(ctx, String(Math.ceil(state.countdown)), W / 2, 300, 150, RUST, 'center', 900);
    text(ctx, '8 KARTS ON THE GRID — 3 LAPS — NO SPARE TYRES', W / 2, 410, 30, INK, 'center', 900);
  }
}

function drawSalt(ctx, cam) {
  const step = 90;
  const x0 = Math.floor((cam.x - W / cam.zoom) / step) * step, x1 = cam.x + W / cam.zoom;
  const y0 = Math.floor((cam.y - H / cam.zoom) / step) * step, y1 = cam.y + H / cam.zoom;
  for (let x = x0; x < x1; x += step) for (let y = y0; y < y1; y += step) {
    const h = hash(x, y);
    ctx.fillStyle = h > 0.5 ? 'rgba(255,252,240,.34)' : 'rgba(196,170,125,.20)';
    ctx.beginPath(); ctx.ellipse(x + h * 60, y + hash(y, x) * 60, 26 + h * 42, 12 + h * 18, h * 3, 0, 7); ctx.fill();
    if (h > 0.86) { // a dead tyre, half buried in the pan
      ctx.strokeStyle = 'rgba(40,36,32,.75)'; ctx.lineWidth = 9;
      ctx.beginPath(); ctx.arc(x + 30, y + 30, 17, 0, 7); ctx.stroke();
    }
  }
}

function ribbon(ctx, track, width, style) {
  ctx.strokeStyle = style; ctx.lineWidth = width; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  ctx.beginPath();
  track.pts.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y));
  ctx.closePath(); ctx.stroke();
}

function drawTrack(ctx, state) {
  const { track } = state;
  ribbon(ctx, track, WORLD.halfWidth * 2 + 52, '#c9b489'); // salt shoulder
  // Kerbs: alternating rust / paper blocks along both edges.
  for (let i = 0; i < WORLD.samples; i += 6) {
    const p = track.pts[i], q = track.pts[(i + 6) % WORLD.samples];
    ctx.strokeStyle = (i / 6) % 2 ? RUST : PAPER; ctx.lineWidth = 20;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(p.x + p.nx * side * (WORLD.halfWidth + 8), p.y + p.ny * side * (WORLD.halfWidth + 8));
      ctx.lineTo(q.x + q.nx * side * (WORLD.halfWidth + 8), q.y + q.ny * side * (WORLD.halfWidth + 8));
      ctx.stroke();
    }
  }
  ribbon(ctx, track, WORLD.halfWidth * 2, '#363b40');
  ribbon(ctx, track, WORLD.halfWidth * 2 - 26, '#40464c');
  // Centre dashes and racing-line wear.
  ctx.strokeStyle = 'rgba(247,240,220,.75)'; ctx.lineWidth = 6; ctx.setLineDash([34, 30]);
  ctx.beginPath();
  track.pts.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y));
  ctx.closePath(); ctx.stroke(); ctx.setLineDash([]);
  // Start / finish checker across the full width.
  const s = track.pts[0];
  for (let r = 0; r < 3; r++) for (let c = 0; c < 12; c++) {
    ctx.fillStyle = (r + c) % 2 ? INK : '#fff';
    const lane = -1 + (c + 0.5) / 6;
    const x = s.x + s.nx * lane * WORLD.halfWidth + s.tx * (r - 1) * 17;
    const y = s.y + s.ny * lane * WORLD.halfWidth + s.ty * (r - 1) * 17;
    ctx.save(); ctx.translate(x, y); ctx.rotate(Math.atan2(s.ty, s.tx)); ctx.fillRect(-9, -10, 18, 20); ctx.restore();
  }
  text(ctx, 'FINISH', s.x + s.nx * (WORLD.halfWidth + 74), s.y + s.ny * (WORLD.halfWidth + 74), 34, RUST, 'center', 900);
  // Tyre-stack walls and cones.
  for (let i = 0; i < WORLD.samples; i += 18) {
    const p = track.pts[i];
    for (const side of [-1, 1]) {
      const x = p.x + p.nx * side * (WORLD.halfWidth + 58), y = p.y + p.ny * side * (WORLD.halfWidth + 58);
      ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.beginPath(); ctx.ellipse(x + 5, y + 7, 24, 11, 0, 0, 7); ctx.fill();
      for (let t = 0; t < 3; t++) {
        ctx.fillStyle = ['#2b2b2b', '#3d3d3d', t === 2 ? RUST : '#2b2b2b'][t];
        ctx.beginPath(); ctx.arc(x, y - t * 7, 20 - t * 2, 0, 7); ctx.fill();
        ctx.fillStyle = SALT; ctx.beginPath(); ctx.arc(x, y - t * 7, 8, 0, 7); ctx.fill();
      }
    }
    if (i % 54 === 0) {
      const x = p.x + p.nx * (WORLD.halfWidth + 34), y = p.y + p.ny * (WORLD.halfWidth + 34);
      ctx.fillStyle = '#e4572e'; ctx.beginPath(); ctx.moveTo(x, y - 20); ctx.lineTo(x - 12, y + 12); ctx.lineTo(x + 12, y + 12); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.fillRect(x - 7, y - 2, 14, 6);
    }
  }
  // Boost pads: chevrons that promise speed and bill your tyres.
  for (const pad of track.pads) {
    const pos = pointAt(track, pad.at, pad.lane), a = Math.atan2(pos.p.ty, pos.p.tx);
    ctx.save(); ctx.translate(pos.x, pos.y); ctx.rotate(a);
    ctx.fillStyle = 'rgba(242,193,78,.9)'; rr(ctx, -44, -34, 88, 68, 10); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 7;
    for (const dx of [-22, 2, 26]) { ctx.beginPath(); ctx.moveTo(dx - 10, -20); ctx.lineTo(dx + 12, 0); ctx.lineTo(dx - 10, 20); ctx.stroke(); }
    ctx.restore();
  }
}

function drawItems(ctx, state) {
  for (const it of state.track.items) {
    if (it.taken > state.time) continue;
    const pos = pointAt(state.track, it.at, it.lane);
    const bob = Math.sin(state.time * 4 + it.at) * 4;
    ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(pos.x, pos.y + 20, 26, 9, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#f2c14e'; rr(ctx, pos.x - 25, pos.y - 25 + bob, 50, 50, 9); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 4; rr(ctx, pos.x - 25, pos.y - 25 + bob, 50, 50, 9); ctx.stroke();
    text(ctx, '?', pos.x, pos.y + bob + 1, 36, INK, 'center', 900);
  }
}

export function drawKart(ctx, k, time, scale = 1) {
  ctx.save(); ctx.translate(k.x, k.y); ctx.scale(scale, scale);
  ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.beginPath(); ctx.ellipse(4, 12, 38, 17, 0, 0, 7); ctx.fill();
  ctx.rotate(k.angle);
  if (k.boost > 0) { // flame reads before the speed does
    const f = 34 + Math.sin(time * 40 + k.slot) * 12;
    ctx.fillStyle = '#f2c14e'; ctx.beginPath(); ctx.moveTo(-34, -9); ctx.lineTo(-34 - f, 0); ctx.lineTo(-34, 9); ctx.closePath(); ctx.fill();
    ctx.fillStyle = RUST; ctx.beginPath(); ctx.moveTo(-34, -5); ctx.lineTo(-34 - f * 0.6, 0); ctx.lineTo(-34, 5); ctx.closePath(); ctx.fill();
  }
  if (k.drift && Math.abs(k.speed) > 200) {
    ctx.fillStyle = 'rgba(250,246,235,.75)';
    for (const dy of [-20, 20]) { ctx.beginPath(); ctx.arc(-30, dy, 13 + Math.sin(time * 18 + dy) * 4, 0, 7); ctx.fill(); }
  }
  // Wheels: front pair visibly turned, bald ones pale.
  const bald = k.tyre < 0.35;
  for (const [wx, wy, front] of [[24, -24, 1], [24, 24, 1], [-24, -25, 0], [-24, 25, 0]]) {
    ctx.save(); ctx.translate(wx, wy); if (front) ctx.rotate((k.steerVis || 0) * 0.45 + k.bend * 3);
    ctx.fillStyle = bald ? '#8d8578' : '#1c1c1c'; rr(ctx, -13, -8, 26, 16, 6); ctx.fill();
    ctx.fillStyle = '#d9d2bd'; ctx.beginPath(); ctx.arc(0, 0, 5, 0, 7); ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = k.def.color; rr(ctx, -36, -21, 74, 42, 15); ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 3; rr(ctx, -36, -21, 74, 42, 15); ctx.stroke();
  ctx.fillStyle = k.def.dark; rr(ctx, -40, -25, 16, 50, 6); ctx.fill(); // spoiler
  ctx.fillStyle = PAPER; rr(ctx, 12, -13, 24, 26, 8); ctx.fill(); // nose plate
  text(ctx, String(k.slot + 1), 24, 1, 21, INK, 'center', 900);
  ctx.fillStyle = '#26221e'; rr(ctx, -18, -15, 30, 30, 9); ctx.fill(); // seat
  ctx.fillStyle = k.def.color; ctx.beginPath(); ctx.arc(-4, 0, 14, 0, 7); ctx.fill(); // helmet
  ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(-4, 0, 14, 0, 7); ctx.stroke();
  ctx.fillStyle = '#bfe8ef'; rr(ctx, 2, -10, 10, 20, 4); ctx.fill(); // visor
  ctx.restore();
  if (k.hideName) { /* garage cards label themselves */ }
  else if (!k.isPlayer) {
    const label = k.def.driver.toUpperCase();
    ctx.fillStyle = 'rgba(25,23,19,.82)';
    rr(ctx, k.x - label.length * 7.5 - 8, k.y - 66 * scale, label.length * 15 + 16, 26, 8); ctx.fill();
    text(ctx, label, k.x, k.y - 52 * scale, 18, PAPER, 'center', 900);
  } else {
    ctx.fillStyle = RUST; ctx.beginPath();
    ctx.moveTo(k.x, k.y - 52); ctx.lineTo(k.x - 15, k.y - 78); ctx.lineTo(k.x + 15, k.y - 78); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(25,23,19,.88)'; rr(ctx, k.x - 42, k.y - 116, 84, 32, 9); ctx.fill();
    text(ctx, 'YOU', k.x, k.y - 99, 24, '#f2c14e', 'center', 900);
  }
}

function panel(ctx, x, y, w, h, fill = 'rgba(25,23,19,.88)') {
  ctx.fillStyle = fill; rr(ctx, x, y, w, h, 14); ctx.fill();
}

function drawHud(ctx, state) {
  const p = state.player;
  panel(ctx, 18, 16, 372, 104);
  text(ctx, `LAP ${Math.min(p.lap, state.heat.laps)}/${state.heat.laps}`, 38, 48, 40, PAPER, 'left', 900);
  text(ctx, `POS ${p.position || 8}/8`, 226, 48, 37, '#f2c14e', 'left', 900);
  text(ctx, `${state.track.track.name} · ${state.heat.name}`, 38, 92, 19, '#d9d2bd', 'left', 700);
  // The two permanent ledgers, always on screen.
  panel(ctx, 18, 540, 438, 156);
  text(ctx, `TYRE ${Math.round(p.tyre * 100)}% — ${tyreWord(p.tyre).toUpperCase()}`, 38, 572, 27, PAPER, 'left', 900);
  ctx.fillStyle = '#4a4438'; rr(ctx, 38, 594, 398, 22, 8); ctx.fill();
  ctx.fillStyle = p.tyre > 0.4 ? '#7fc96b' : p.tyre > 0.2 ? '#f2c14e' : '#e4572e';
  rr(ctx, 38, 594, 398 * p.tyre, 22, 8); ctx.fill();
  text(ctx, 'NEVER REPLACED — BOOST BURNS IT', 38, 634, 18, '#f2c14e', 'left', 800);
  const bendDeg = (p.bend * 900).toFixed(1);
  text(ctx, `STEERING BEND ${bendDeg}° ${p.bend > 0.002 ? 'PULLS RIGHT' : p.bend < -0.002 ? 'PULLS LEFT' : 'STRAIGHT'}`, 38, 664, 21, PAPER, 'left', 800);
  // Item slot and speed.
  panel(ctx, 930, 540, 332, 156);
  text(ctx, p.item ? `ITEM: ${p.item}` : 'ITEM: — find a ? crate', 950, 576, 25, '#f2c14e', 'left', 900);
  text(ctx, p.item ? 'SPACE — use it (burns 8% tyre)' : 'HOT AIR · TAR · BRAKE DUST', 950, 610, 18, PAPER, 'left', 700);
  text(ctx, `${Math.round(Math.abs(p.speed) * 0.36)} km/h`, 950, 656, 36, PAPER, 'left', 900);
  drawMinimap(ctx, state);
  if (state.flash && state.time - (state.flashAt || 0) < 3) {
    panel(ctx, 250, 182, 780, 50, 'rgba(193,68,14,.94)');
    text(ctx, state.flash, W / 2, 208, 24, '#fff', 'center', 900);
  }
  // Live order strip.
  panel(ctx, 1010, 16, 252, 196);
  text(ctx, 'ORDER', 1030, 40, 20, '#f2c14e', 'left', 900);
  (state.order || state.karts).forEach((k, i) => {
    ctx.fillStyle = k.def.color; ctx.beginPath(); ctx.arc(1042, 72 + i * 18, 7, 0, 7); ctx.fill();
    text(ctx, `${i + 1} ${k.isPlayer ? 'YOU' : k.def.driver} · L${Math.min(k.lap, 3)}`, 1058, 72 + i * 18, 17, k.isPlayer ? '#f2c14e' : PAPER, 'left', 800);
  });
}

function drawMinimap(ctx, state) {
  const pts = state.track.pts;
  let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
  for (const p of pts) { minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x); minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y); }
  const s = Math.min(210 / (maxX - minX), 130 / (maxY - minY));
  const ox = 640 - ((minX + maxX) / 2) * s, oy = 92 - ((minY + maxY) / 2) * s;
  panel(ctx, 520, 16, 240, 152, 'rgba(25,23,19,.72)');
  ctx.strokeStyle = PAPER; ctx.lineWidth = 5; ctx.beginPath();
  pts.forEach((p, i) => i % 6 ? null : (i === 0 ? ctx.moveTo(ox + p.x * s, oy + p.y * s) : ctx.lineTo(ox + p.x * s, oy + p.y * s)));
  ctx.closePath(); ctx.stroke();
  for (const k of state.karts) {
    ctx.fillStyle = k.isPlayer ? '#f2c14e' : k.def.color;
    ctx.beginPath(); ctx.arc(ox + k.x * s, oy + k.y * s, k.isPlayer ? 7 : 5, 0, 7); ctx.fill();
  }
  text(ctx, 'YOU = GOLD DOT', 640, 154, 14, PAPER, 'center', 800);
}

function drawCover(ctx, state) {
  panel(ctx, 190, 176, 900, 300, 'rgba(247,240,220,.94)');
  text(ctx, 'BALD', W / 2, 252, 118, RUST, 'center', 900);
  text(ctx, 'Every boost burns tyres you can never replace.', W / 2, 330, 34, INK, 'center', 900);
  text(ctx, 'Every wall bends your steering for good.', W / 2, 372, 34, INK, 'center', 900);
  text(ctx, `${countRaces(8).toLocaleString('en-US')} races · ${TRACKS.length} tracks · ${KARTS.length} karts · ${REFITS.length} refits · ${FAULTS.length} faults`, W / 2, 420, 27, TEAL, 'center', 900);
  text(ctx, 'ENTER race · G garage · WASD drive · SHIFT drift · SPACE item', W / 2, 458, 21, INK, 'center', 700);
}

function drawDecision(ctx, state) {
  panel(ctx, 200, 428, 880, 104, 'rgba(247,240,220,.96)');
  text(ctx, 'ITEM CRATE OPEN — CHOOSE NOW', W / 2, 456, 25, RUST, 'center', 900);
  text(ctx, '[1] BURN IT: boost, −8% tyre forever     [2] SAVE RUBBER: keep grip', W / 2, 494, 24, INK, 'center', 900);
}

export function drawGarage(ctx, state) {
  ctx.fillStyle = '#2e2a24'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#3a352c'; ctx.fillRect(0, 470, W, 250);
  for (let i = 0; i < 40; i++) { ctx.fillStyle = 'rgba(0,0,0,.16)'; ctx.fillRect(hash(i, 3) * W, 480 + hash(3, i) * 220, 70, 5); }
  text(ctx, 'GARAGE — 8 KARTS · 36 REFITS · ZERO SPARE TYRES', 44, 52, 40, PAPER, 'left', 900);
  text(ctx, 'Pick your kart and one refit. The tyres on it are the tyres you finish on.', 44, 94, 22, '#f2c14e', 'left', 700);
  KARTS.forEach((kart, i) => {
    const x = 44 + (i % 4) * 196, y = 128 + Math.floor(i / 4) * 158;
    const sel = state.garageKart === i;
    ctx.fillStyle = sel ? PAPER : 'rgba(247,240,220,.14)'; rr(ctx, x, y, 182, 144, 14); ctx.fill();
    if (sel) { ctx.strokeStyle = RUST; ctx.lineWidth = 5; rr(ctx, x, y, 182, 144, 14); ctx.stroke(); }
    drawKart(ctx, { def: kart, slot: i, x: x + 91, y: y + 52, angle: -0.12, tyre: 1, bend: 0, boost: 0, drift: 0, speed: 0, steerVis: 0.3, isPlayer: false, hideName: true }, 0, 0.92);
    text(ctx, `${i + 1} ${kart.name.toUpperCase()}`, x + 91, y + 104, 21, sel ? INK : PAPER, 'center', 900);
    wrapNote(ctx, kart.note, x + 91, y + 122, sel ? '#5a5344' : '#cfc6ab');
  });
  // Refit wall: all 36 named, the fitted one lit.
  panel(ctx, 848, 128, 388, 302, 'rgba(247,240,220,.96)');
  text(ctx, 'REFIT WALL — 36', 872, 156, 25, RUST, 'left', 900);
  REFITS.forEach((r, i) => {
    const x = 872 + (i % 2) * 188, y = 186 + Math.floor(i / 2) * 13.2;
    const sel = state.garageRefit === i;
    if (sel) { ctx.fillStyle = '#f2c14e'; rr(ctx, x - 6, y - 8, 184, 16, 5); ctx.fill(); }
    text(ctx, `${sel ? '▸' : '·'} ${r.name}`, x, y, 13.5, INK, 'left', sel ? 900 : 600);
  });
  const kart = KARTS[state.garageKart], refit = REFITS[state.garageRefit];
  panel(ctx, 44, 470, 1192, 214, 'rgba(25,23,19,.92)');
  text(ctx, `${kart.name.toUpperCase()} + ${refit.name.toUpperCase()} (${refit.bay})`, 70, 512, 34, '#f2c14e', 'left', 900);
  const bars = [['SPEED', kart.speed], ['GRIP', kart.grip], ['TYRE CARE', 2 - kart.wear], ['BEND RESIST', 2 - kart.bend]];
  bars.forEach(([label, v], i) => {
    const x = 70 + i * 290;
    text(ctx, label, x, 560, 19, PAPER, 'left', 800);
    ctx.fillStyle = '#4a4438'; rr(ctx, x, 582, 240, 18, 7); ctx.fill();
    ctx.fillStyle = TEAL; rr(ctx, x, 582, 240 * Math.max(0.08, Math.min(1, (v - 0.8) / 0.45)), 18, 7); ctx.fill();
  });
  text(ctx, '[1] FIT THIS REFIT & RACE        [2] NEXT REFIT        ←/→ kart · ↑/↓ refit · ENTER race', 70, 646, 24, PAPER, 'left', 900);
}

export function drawDebrief(ctx, state) {
  ctx.fillStyle = SALT; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = PAPER; rr(ctx, 150, 36, 980, 648, 18); ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 4; rr(ctx, 150, 36, 980, 648, 18); ctx.stroke();
  const p = state.player;
  text(ctx, 'DEBRIEF — THE LEDGER OF WHAT IS LEFT', W / 2, 88, 38, RUST, 'center', 900);
  text(ctx, `${state.track.track.name} · ${state.heat.name} · you crossed the finish ${ordinal(p.position)} of 8`, W / 2, 130, 24, INK, 'center', 800);
  (state.order || state.karts).forEach((k, i) => {
    const y = 182 + i * 42;
    if (k.isPlayer) { ctx.fillStyle = '#f2c14e'; rr(ctx, 196, y - 19, 888, 38, 9); ctx.fill(); }
    ctx.fillStyle = k.def.color; ctx.beginPath(); ctx.arc(232, y, 13, 0, 7); ctx.fill();
    text(ctx, `${i + 1}. ${k.isPlayer ? 'YOU' : k.def.driver} — ${k.def.name}`, 262, y, 24, INK, 'left', 900);
    text(ctx, `tyre ${Math.round(k.tyre * 100)}%`, 640, y, 22, INK, 'left', 700);
    text(ctx, `bend ${(k.bend * 900).toFixed(1)}°`, 800, y, 22, INK, 'left', 700);
    text(ctx, `${k.faults.length} faults`, 950, y, 22, INK, 'left', 700);
  });
  const grade = debriefGrade(p.position, p.tyre, p.bend, p.faults.length);
  ctx.save(); ctx.translate(1032, 516); ctx.rotate(-0.16);
  ctx.strokeStyle = RUST; ctx.lineWidth = 6; rr(ctx, -78, -62, 156, 124, 14); ctx.stroke();
  text(ctx, grade, 0, -6, 84, RUST, 'center', 900);
  text(ctx, 'GRADE', 0, 42, 20, RUST, 'center', 900);
  ctx.restore();
  text(ctx, `Your tyres end ${tyreWord(p.tyre)} at ${Math.round(p.tyre * 100)}%. They will not be replaced.`, 196, 548, 25, INK, 'left', 900);
  text(ctx, p.faults.length ? `Faults carried home: ${p.faults.map((f) => f.name).join(', ')}` : 'No faults. The walls never touched you.', 196, 586, 21, '#453e30', 'left', 700);
  text(ctx, '[1] NEXT RACE — SAME BALD TYRES     [2] GARAGE', 196, 640, 25, TEAL, 'left', 900);
}

function wrapNote(ctx, note, x, y, color) {
  const words = note.split(' '); let line = '', lines = [];
  for (const w of words) { if ((line + ' ' + w).trim().length > 27) { lines.push(line.trim()); line = w; } else line += ' ' + w; }
  lines.push(line.trim());
  lines.slice(0, 2).forEach((l, i) => text(ctx, l, x, y + i * 15, 12.5, color, 'center', 600));
}

function ordinal(n) { return ['1st', '2nd', '3rd'][n - 1] || `${n}th`; }
