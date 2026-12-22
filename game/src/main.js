// BALD — main loop and screens. Keyboard and mouse, static files, no
// network. Every boost burns tyres you can never replace; every wall bends
// your steering for good. 1,152 races, 24 tracks, 8 karts, 36 refits,
// 48 faults — the catalogues under missions/, garage/ and damage/ count them.

import { TRACKS, HEATS, raceAt, countRaces } from './missions/1152-races-24-tracks-6-heats.js';
import { KARTS, REFITS } from './garage/8-karts-36-refits.js';
import { buildTrack, makeKart, stepRace, useItem } from './race.js';
import { drawRace, drawGarage, drawDebrief, W, H } from './render.js';
import { applyShot } from './shots.js';
import { unlockSound, engineSound, itemChime, boostRoar, wallThud, finishFanfare, toggleMute } from './sound.js';

const canvas = document.getElementById('game');
canvas.width = W; canvas.height = H;
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const shot = params.get('shot');

const state = {
  screen: 'cover', time: 0, countdown: 0, raceIndex: 0,
  garageKart: 7, garageRefit: 14, decision: null, flash: '', flashAt: -9,
  slicks: [], camera: { x: 0, y: 0, zoom: 0.95 }, order: [], lastFault: '',
};
const keys = {};
let mouseSteer = 0, mouseDown = false;

function setupRace(raceIndex, keepTyre) {
  const race = raceAt(raceIndex, KARTS.length);
  state.raceIndex = raceIndex;
  state.track = buildTrack(race.track);
  state.heat = race.heat;
  state.slicks = [];
  state.decision = null;
  state.playerFinished = false;
  // Player always drives the chosen garage kart; rivals fill the other slots.
  const order = KARTS.map((_, i) => i).filter((i) => i !== state.garageKart);
  state.karts = [];
  for (let slot = 0; slot < 8; slot++) {
    const isPlayer = slot === 7;
    const def = isPlayer ? KARTS[state.garageKart] : KARTS[order[slot]];
    const kart = makeKart(def, slot, state.track, isPlayer, isPlayer ? state.garageRefit : slot * 5 + 2);
    if (isPlayer && keepTyre != null) kart.tyre = keepTyre; // same bald tyres, next race
    state.karts.push(kart);
  }
  state.player = state.karts[7];
  state.order = [...state.karts];
  state.camera.x = state.player.x; state.camera.y = state.player.y;
  state.flash = `${race.label.toUpperCase()} — race ${raceIndex + 1} of ${countRaces(8).toLocaleString('en-US')}`;
  state.flashAt = state.time;
}

function startRace(keepTyre) {
  setupRace(state.raceIndex, keepTyre);
  state.screen = 'race';
  state.countdown = shot ? 0 : 3;
}

setupRace(0);
if (shot) applyShot(shot, state);
else state.screen = 'cover';

addEventListener('keydown', (e) => {
  unlockSound();
  const k = e.key.toLowerCase();
  keys[k] = true;
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
  if (k === 'm') toggleMute();
  if (state.screen === 'cover') {
    if (k === 'enter') startRace();
    if (k === 'g') state.screen = 'garage';
  } else if (state.screen === 'garage') {
    if (k === 'arrowleft') state.garageKart = (state.garageKart + 7) % 8;
    if (k === 'arrowright') state.garageKart = (state.garageKart + 1) % 8;
    if (k === 'arrowup') state.garageRefit = (state.garageRefit + REFITS.length - 1) % REFITS.length;
    if (k === 'arrowdown' || k === '2') state.garageRefit = (state.garageRefit + 1) % REFITS.length;
    if (k === 'enter' || k === '1') startRace(); // [1] fit this refit & race
  } else if (state.screen === 'race') {
    if (state.decision && k === '1') { // burn it now
      state.player.item = 'HOT AIR';
      useItem(state, state.player); boostRoar();
      state.decision = null; state.flashAt = state.time;
    }
    if (state.decision && k === '2') { // save rubber
      state.flash = 'RUBBER SAVED — GRIP KEPT, ITEM KEPT';
      state.flashAt = state.time; state.decision = null;
    }
    if (k === ' ') { if (state.player.item === 'HOT AIR') boostRoar(); state.useItemQueued = true; }
    if (k === 'g') state.screen = 'garage';
    if (k === 'r') startRace();
  } else if (state.screen === 'debrief') {
    if (k === '1') { state.raceIndex = (state.raceIndex + 1) % countRaces(8); startRace(state.player.tyre); }
    if (k === '2' || k === 'g') state.screen = 'garage';
    if (k === 'enter') startRace();
  }
});
addEventListener('keyup', (e) => { keys[e.key.toLowerCase()] = false; });
canvas.addEventListener('pointerdown', (e) => {
  unlockSound(); mouseDown = true;
  const rect = canvas.getBoundingClientRect();
  const x = (e.clientX - rect.left) / rect.width * W;
  if (state.screen === 'cover') startRace();
  else if (state.screen === 'garage') {
    const col = Math.floor((x - 44) / 196);
    if (col >= 0 && col < 4) state.garageKart = col + (e.clientY - rect.top > rect.height * 0.4 ? 4 : 0);
    else startRace();
  } else if (state.screen === 'debrief') { state.raceIndex = (state.raceIndex + 1) % countRaces(8); startRace(state.player.tyre); }
  else if (state.screen === 'race') state.useItemQueued = true;
});
addEventListener('pointerup', () => { mouseDown = false; mouseSteer = 0; });
canvas.addEventListener('pointermove', (e) => {
  if (!mouseDown || state.screen !== 'race') return;
  const rect = canvas.getBoundingClientRect();
  mouseSteer = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
});

let last = performance.now(), faultSeen = '';
function frame(now) {
  const dt = Math.min(0.033, (now - last) / 1000);
  last = now;
  if (!shot) {
    state.time += dt;
    if (state.screen === 'race' || state.screen === 'cover') {
      if (state.countdown > 0) state.countdown -= dt;
      else if (state.screen === 'race') {
        const input = {
          up: keys.w || keys.arrowup || mouseDown,
          down: keys.s || keys.arrowdown,
          left: keys.a || keys.arrowleft || mouseSteer < -0.25,
          right: keys.d || keys.arrowright || mouseSteer > 0.25,
          drift: keys.shift,
          useItem: state.useItemQueued,
        };
        state.useItemQueued = false;
        if (state.decision && state.time - state.decision.at > 6) state.decision = null;
        const hadItem = state.player.item;
        stepRace(state, dt, input);
        if (!hadItem && state.player.item) itemChime();
        if (state.lastFault && state.lastFault !== faultSeen) {
          faultSeen = state.lastFault;
          state.flash = `WALL — ${state.lastFault.toUpperCase()}: STEERING BENT FOR GOOD`;
          state.flashAt = state.time; wallThud();
        }
        if (state.playerFinished && state.screen === 'race') {
          state.screen = 'debrief'; finishFanfare();
        }
        engineSound(Math.abs(state.player.speed) / 560, state.player.boost > 0);
      }
      // Camera leans ahead of the kart so the next corner is in frame.
      const p = state.player;
      state.camera.x += (p.x + Math.cos(p.angle) * 90 - state.camera.x) * Math.min(1, dt * 4);
      state.camera.y += (p.y + Math.sin(p.angle) * 90 - state.camera.y) * Math.min(1, dt * 4);
    }
  }
  if (state.screen === 'garage') drawGarage(ctx, state);
  else if (state.screen === 'debrief') drawDebrief(ctx, state);
  else drawRace(ctx, state);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Catalogue sanity, visible in the console and the dossier outline alike:
// 24 tracks x 6 heats x 8 karts = 1,152 races; 36 refits; 48 faults.
console.log(`BALD: ${TRACKS.length} tracks, ${HEATS.length} heats, ${KARTS.length} karts, ${countRaces(8)} races, ${REFITS.length} refits`);
