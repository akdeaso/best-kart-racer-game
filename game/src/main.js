// BALD boot: screens (title, race, garage, debrief), input, fixed-step loop.
import { createRace, step, choose, useItem, results } from './race.js';
import { W, H, drawWorld, drawHUD, drawTitle, drawGarage, drawDebrief, garageLayout } from './render.js';
import { Sound } from './sound.js';
import { applyShot } from './shots.js';
import { KARTS, REFITS, SLOTS } from './garage/8-karts-36-refits.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = W; canvas.height = H;
const sound = new Sound();

const G = { screen: 'title', trackIndex: 0, heatIndex: 0, kartId: 0, loadout: SLOTS.map(() => -1), race: null, results: null, cursor: { col: 0, row: 0 }, frozen: false, from: 'title' };
try {
  const saved = JSON.parse(localStorage.getItem('bald-garage') || 'null');
  if (saved && KARTS[saved.kartId] && saved.loadout?.length === SLOTS.length) { G.kartId = saved.kartId; G.loadout = saved.loadout; }
} catch { /* private mode: no saves */ }
const persist = () => { try { localStorage.setItem('bald-garage', JSON.stringify({ kartId: G.kartId, loadout: G.loadout })); } catch { /* ignore */ } };

function newRace(attract) {
  G.race = createRace({ trackIndex: G.trackIndex, heatIndex: G.heatIndex, kartId: G.kartId, loadout: G.loadout, attract });
  if (attract) G.race.countdown = 0;
  G.results = null;
}
function startRace() { newRace(false); G.screen = 'race'; }
function toTitle() { G.screen = 'title'; newRace(true); }

const keys = new Set();
const mouse = { down: false, x: W / 2, y: H / 2 };
let useQueued = false;

window.addEventListener('keydown', (e) => {
  sound.wake();
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
  if (e.repeat) return;
  keys.add(e.code);
  const k = e.key.toLowerCase();
  if (k === 'm') { sound.toggle(); return; }
  if (G.screen === 'race') {
    if (e.key === '1') choose(G.race, G.race.player, true);
    else if (e.key === '2') choose(G.race, G.race.player, false);
    else if (e.key === ' ') useQueued = true;
    else if (k === 'r') startRace();
    else if (k === 'g') { G.from = 'race'; G.screen = 'garage'; }
    else if (e.key === 'Escape') toTitle();
  } else if (G.screen === 'title') {
    if (e.key === 'Enter' || e.key === ' ') startRace();
    else if (k === 'g') { G.from = 'title'; G.screen = 'garage'; }
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { G.trackIndex = (G.trackIndex + (e.key === 'ArrowRight' ? 1 : 23)) % 24; newRace(true); }
    else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { G.heatIndex = (G.heatIndex + (e.key === 'ArrowDown' ? 1 : 5)) % 6; newRace(true); }
  } else if (G.screen === 'garage') garageKey(e.key);
  else if (G.screen === 'debrief') {
    if (k === 'r') startRace();
    else if (k === 'n') { G.heatIndex = (G.heatIndex + 1) % 6; if (G.heatIndex === 0) G.trackIndex = (G.trackIndex + 1) % 24; startRace(); }
    else if (k === 'g') { G.from = 'title'; G.screen = 'garage'; }
    else if (k === 't' || e.key === 'Escape') toTitle();
  }
});
window.addEventListener('keyup', (e) => keys.delete(e.code));

function garageKey(key) {
  const c = G.cursor;
  if (key === 'ArrowUp') c.row = Math.max(0, c.row - 1);
  else if (key === 'ArrowDown') c.row = Math.min(c.col === 0 ? 7 : 5, c.row + 1);
  else if (key === 'ArrowLeft') { c.col = Math.max(0, c.col - 1); c.row = Math.min(c.row, c.col === 0 ? 7 : 5); }
  else if (key === 'ArrowRight') { c.col = Math.min(6, c.col + 1); c.row = Math.min(c.row, 5); }
  else if (key === 'Enter' || key === ' ') pick(c.col, c.row);
  else if (key === 'g' || key === 'G' || key === 'Escape') {
    persist();
    if (G.from === 'race') startRace(); else toTitle();
  }
}

function pick(col, row) {
  if (col === 0) G.kartId = row;
  else {
    const r = REFITS[(col - 1) * 6 + row];
    G.loadout[r.slot] = G.loadout[r.slot] === r.id ? -1 : r.id;
  }
  sound.play('crate');
  persist();
}

const toCanvas = (e) => { const b = canvas.getBoundingClientRect(); return { x: ((e.clientX - b.left) / b.width) * W, y: ((e.clientY - b.top) / b.height) * H }; };
canvas.addEventListener('mousedown', (e) => {
  sound.wake();
  const p = toCanvas(e);
  Object.assign(mouse, p, { down: true });
  if (G.screen === 'title') startRace();
  else if (G.screen === 'debrief') startRace();
  else if (G.screen === 'garage') {
    const L = garageLayout();
    for (const b of [...L.karts, ...L.refits]) if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) { G.cursor = { col: b.col, row: b.row }; pick(b.col, b.row); }
  } else if (G.screen === 'race') useQueued = true;
});
canvas.addEventListener('mousemove', (e) => Object.assign(mouse, toCanvas(e)));
window.addEventListener('mouseup', () => { mouse.down = false; });
canvas.addEventListener('contextmenu', (e) => e.preventDefault());

function readInput() {
  const on = (...c) => c.some((x) => keys.has(x));
  let steer = (on('KeyD', 'ArrowRight') ? 1 : 0) - (on('KeyA', 'ArrowLeft') ? 1 : 0);
  if (mouse.down) steer = Math.max(-1, Math.min(1, (mouse.x - W / 2) / (W * 0.22)));
  const input = { throttle: on('KeyW', 'ArrowUp') || mouse.down ? 1 : 0, brake: on('KeyS', 'ArrowDown'), steer, drift: on('ShiftLeft', 'ShiftRight'), use: useQueued };
  useQueued = false;
  return input;
}

const DT = 1 / 60;
let last = performance.now(), acc = 0;
function frame(now) {
  acc = Math.min(acc + (now - last) / 1000, 0.25);
  last = now;
  if (!G.frozen) {
    while (acc >= DT) {
      acc -= DT;
      if (G.screen === 'race' || G.screen === 'title') step(G.race, DT, readInput());
      if (G.screen === 'title' && G.race.t > 70) newRace(true);
    }
    if (G.screen === 'race') {
      for (const ev of G.race.events) sound.play(ev);
      G.race.events.length = 0;
      const P = G.race.player;
      sound.setEngine(P.speed || 0, P.boost > 0, true);
      if (G.race.over) { G.results = results(G.race); G.screen = 'debrief'; }
    } else {
      if (G.race) G.race.events.length = 0;
      sound.setEngine(0, false, false);
    }
  }
  render();
  requestAnimationFrame(frame);
}

function render() {
  if (G.screen === 'garage') drawGarage(ctx, G);
  else if (G.screen === 'debrief') drawDebrief(ctx, G);
  else {
    drawWorld(ctx, G.race);
    if (G.screen === 'race') drawHUD(ctx, G);
    else drawTitle(ctx, G);
  }
}

const shot = new URLSearchParams(location.search).get('shot');
if (shot) applyShot(G, shot);
else toTitle();
window.BALD = G;
requestAnimationFrame(frame);
