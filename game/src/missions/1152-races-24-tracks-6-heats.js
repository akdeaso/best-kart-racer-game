// BALD calendar: 24 seeded salt-pan tracks x 6 heats x 8 karts = 1,152 races.
// Every number on the title is counted here, not claimed: the assertion at the bottom throws if it drifts.
import { KARTS } from '../garage/8-karts-36-refits.js';

export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const NAMES = [
  'Brine Mile', 'Glare Basin', 'Crust Hollow', 'Bone White', 'Halite Loop', 'Playa Ring',
  'Mirage Bend', 'Gypsum Gate', 'Chalk Kettle', 'Evap Run', 'Sodium Spur', 'White Anvil',
  'Borax Bowl', 'Dry Lake Dash', 'Pan Ninety', 'Saltpetre Snake', 'Flats Forty', 'Shimmer Straight',
  'Crystal Dogleg', 'Noon Kiln', 'Sun Plate', 'Bleach Hairpin', 'Rimfire Pan', 'Calcite Coil',
];
export const SURFACES = [
  { name: 'packed crust', grip: 1.0 },
  { name: 'loose flake', grip: 0.93 },
  { name: 'brine slush', grip: 0.87 },
  { name: 'polygon crack', grip: 0.97 },
];
export const WEATHER = [
  { name: 'still glare', wind: 0, gust: 0 },
  { name: 'crosswind', wind: 34, gust: 0.3 },
  { name: 'dust devils', wind: 12, gust: 1.0 },
  { name: 'heat haze', wind: 6, gust: 0.1 },
];
const LENGTHS = [
  { name: 'short', r: 920 },
  { name: 'medium', r: 1090 },
  { name: 'long', r: 1180 }, // 1270 made 3-lap races run past two minutes; trimmed to keep heats tight
];

// A closed, star-shaped loop of control points: monotone angles keep it from crossing itself,
// the neighbour clamp keeps corners driveable, the stretch makes ovals, kidneys and doglegs.
function makeTrack(i) {
  const seed = 0x5a17 + i * 7919;
  const R = mulberry32(seed);
  const len = LENGTHS[i % 3];
  const n = 9 + Math.floor(R() * 6);
  const sx = 1 + R() * 0.45, sy = 1 / Math.sqrt(sx);
  const spin = R() * Math.PI * 2;
  const points = [];
  let r = len.r;
  for (let j = 0; j < n; j++) {
    const ang = spin + ((j + (R() - 0.5) * 0.45) / n) * Math.PI * 2;
    const target = len.r * (0.6 + R() * 0.62);
    r = Math.min(r * 1.3, Math.max(r * 0.76, target));
    points.push([Math.round(Math.cos(ang) * r * sx), Math.round(Math.sin(ang) * r * sy)]);
  }
  return {
    id: i,
    name: NAMES[i],
    seed,
    surface: SURFACES[i % 4],
    weather: WEATHER[(i >> 2) % 4],
    length: len.name,
    laps: 3,
    halfWidth: 64 + (i % 4) * 5,
    points,
    itemRows: 3 + (i % 3),
    boostPads: 3 + ((i * 5) % 4),
  };
}

export const TRACKS = NAMES.map((_, i) => makeTrack(i));

export const HEATS = [
  { name: 'Shakedown', pace: 0.9, crateMix: [0.5, 0.25, 0.25] },
  { name: 'Brine Sprint', pace: 0.92, crateMix: [0.4, 0.3, 0.3] },
  { name: 'Glare Cup', pace: 0.94, crateMix: [0.34, 0.33, 0.33] },
  { name: 'Crust Classic', pace: 0.95, crateMix: [0.3, 0.4, 0.3] },
  { name: 'Salt Derby', pace: 0.965, crateMix: [0.3, 0.3, 0.4] },
  { name: 'Noon Final', pace: 0.98, crateMix: [0.25, 0.35, 0.4] },
];

const cache = new Map();

// Centreline the physics and renderer share: Catmull-Rom through the control points,
// resampled every `step` units, with tangents, arc length, item rows and boost pads.
export function centreline(track, step = 12) {
  if (cache.has(track.id)) return cache.get(track.id);
  const P = track.points, n = P.length, raw = [];
  for (let i = 0; i < n; i++) {
    const p0 = P[(i - 1 + n) % n], p1 = P[i], p2 = P[(i + 1) % n], p3 = P[(i + 2) % n];
    for (let k = 0; k < 24; k++) {
      const t = k / 24, t2 = t * t, t3 = t2 * t;
      const f = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      raw.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]);
    }
  }
  const cum = [0];
  for (let i = 1; i <= raw.length; i++) {
    const a = raw[i - 1], b = raw[i % raw.length];
    cum.push(cum[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1]));
  }
  const total = cum[raw.length], count = Math.floor(total / step), L = count * step;
  const pts = [];
  let j = 0;
  for (let k = 0; k < count; k++) {
    const s = (k * total) / count;
    while (cum[j + 1] < s) j++;
    const a = raw[j], b = raw[(j + 1) % raw.length], u = (s - cum[j]) / (cum[j + 1] - cum[j] || 1);
    pts.push({ x: a[0] + (b[0] - a[0]) * u, y: a[1] + (b[1] - a[1]) * u, s: k * step });
  }
  for (let k = 0; k < count; k++) {
    const a = pts[(k - 1 + count) % count], b = pts[(k + 1) % count];
    const d = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    pts[k].tx = (b.x - a.x) / d;
    pts[k].ty = (b.y - a.y) / d;
  }
  const R = mulberry32(track.seed ^ 0x9e37);
  const rows = [], pads = [];
  // row 0 sits just past the line so the first burn/save choice comes off the grid
  for (let r = 0; r < track.itemRows; r++) rows.push(Math.floor(count * (0.05 + (r + (r ? R() * 0.4 : 0)) / track.itemRows * 0.86)) % count);
  for (let p = 0; p < track.boostPads; p++) {
    const idx = Math.floor(count * (0.08 + (p + 0.5 + (R() - 0.5) * 0.5) / track.boostPads * 0.86)) % count;
    pads.push({ idx, lat: (R() < 0.5 ? -1 : 1) * (track.halfWidth * (0.25 + R() * 0.35)) });
  }
  const line = { pts, n: count, L, step, halfW: track.halfWidth, rows, pads };
  cache.set(track.id, line);
  return line;
}

// The calendar: one race per (track, heat, kart you drive). Seeds make each one replayable.
export const CALENDAR = [];
for (const t of TRACKS) {
  for (let h = 0; h < HEATS.length; h++) {
    for (const k of KARTS) {
      CALENDAR.push({ no: CALENDAR.length + 1, track: t.id, heat: h, kart: k.id, seed: (t.seed * 31 + h * 977 + k.id * 13) >>> 0 });
    }
  }
}
if (TRACKS.length !== 24 || HEATS.length !== 6 || KARTS.length !== 8 || CALENDAR.length !== 1152) {
  throw new Error(`calendar count drift: ${TRACKS.length} tracks, ${HEATS.length} heats, ${CALENDAR.length} races`);
}

export const raceNo = (track, heat, kart) => (track * HEATS.length + heat) * KARTS.length + kart + 1;
