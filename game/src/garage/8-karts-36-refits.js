// BALD garage: 8 karts, 36 refits (6 slots x 6). A refit's `tread` is shaved off your starting
// rubber before the flag drops: fitting it is a spend, and there are no spare tyres to win it back.

export const KARTS = [
  { id: 0, name: 'Saltbox', colour: '#d8392b', top: 336, accel: 290, grip: 1.0, steer: 1.0, budget: 100, note: 'all-rounder' },
  { id: 1, name: 'Glare Hornet', colour: '#f0b400', top: 356, accel: 270, grip: 0.94, steer: 0.96, budget: 90, note: 'fast, greedy on rubber' },
  { id: 2, name: 'Brine Mule', colour: '#14919f', top: 318, accel: 282, grip: 1.05, steer: 0.98, budget: 125, note: 'slow, tyres last' },
  { id: 3, name: 'Kiln Dart', colour: '#f06a14', top: 348, accel: 322, grip: 0.96, steer: 1.04, budget: 85, note: 'punchy, thin tread' },
  { id: 4, name: 'Crust Wren', colour: '#2a59d6', top: 328, accel: 310, grip: 1.04, steer: 1.1, budget: 95, note: 'sharp turn-in' },
  { id: 5, name: 'Pan Bison', colour: '#2d8a3a', top: 340, accel: 252, grip: 1.08, steer: 0.9, budget: 115, note: 'heavy, planted' },
  { id: 6, name: 'Mirage Fox', colour: '#7b3fae', top: 345, accel: 296, grip: 0.98, steer: 1.02, budget: 92, note: 'quick on the brakes' },
  { id: 7, name: 'Bone Moth', colour: '#26262c', top: 332, accel: 300, grip: 1.02, steer: 1.0, budget: 106, note: 'steady' },
];

export const SLOTS = ['TYRES', 'ENGINE', 'STEERING', 'CHASSIS', 'EXHAUST', 'BALLAST'];

// [name, slot, stat deltas, starting-tread cost %]
const TABLE = [
  ['Slick Crust Compound', 0, { grip: 0.07 }, 8],
  ['Hard Salt Compound', 0, { grip: -0.03, budget: 18 }, 0],
  ['Siped Treads', 0, { grip: 0.04, budget: 6 }, 4],
  ['Wide Rears', 0, { grip: 0.05, top: -6 }, 3],
  ['Re-grooved Casings', 0, { budget: 10, grip: -0.02 }, 2],
  ['Bead-locked Rims', 0, { steer: 0.04 }, 1],
  ['Ported Head', 1, { top: 10 }, 3],
  ['Short Gearing', 1, { accel: 35, top: -5 }, 2],
  ['Tall Gearing', 1, { top: 14, accel: -25 }, 1],
  ['Salt-Air Filter', 1, { accel: 12 }, 0],
  ['Hot Cam', 1, { top: 7, accel: 15 }, 5],
  ['Limiter Pull', 1, { top: 18, budget: -10 }, 4],
  ['Quick Rack', 2, { steer: 0.1 }, 2],
  ['Heavy Rack', 2, { steer: -0.05, grip: 0.03 }, 0],
  ['Toe-In Shims', 2, { steer: 0.04, grip: 0.02 }, 1],
  ['Caster Wedges', 2, { steer: 0.06 }, 1],
  ['Kingpin Bushes', 2, { steer: 0.03, budget: 4 }, 0],
  ['Bend Brace', 2, { bendResist: 0.3 }, 2],
  ['Stiff Rails', 3, { grip: 0.03, steer: 0.03 }, 2],
  ['Soft Rails', 3, { grip: 0.05, top: -4 }, 1],
  ['Bumper Cage', 3, { bendResist: 0.25, top: -6 }, 0],
  ['Low Floor Pan', 3, { top: 6, grip: 0.02 }, 3],
  ['Flex Plate', 3, { budget: 8, steer: -0.02 }, 0],
  ['Lightened Frame', 3, { accel: 20, bendResist: -0.15 }, 1],
  ['Twin Pipe', 4, { top: 6 }, 1],
  ['Megaphone', 4, { accel: 18 }, 2],
  ['Turbo Blower', 4, { boostPower: 0.12 }, 4],
  ['Quiet Can', 4, { budget: 5 }, 0],
  ['Dump Valve', 4, { boostPower: 0.06, accel: 8 }, 2],
  ['Heat Wrap', 4, { boostBurn: -0.15 }, 1],
  ['Lead Nose', 5, { grip: 0.04, accel: -12 }, 0],
  ['Lead Tail', 5, { steer: 0.05, grip: -0.02 }, 0],
  ['Water Ballast', 5, { budget: 12, top: -8 }, 0],
  ['Stripped Seat', 5, { accel: 22, bendResist: -0.1 }, 0],
  ['Sandbags', 5, { bendResist: 0.15, accel: -10 }, 0],
  ['Brine Tank Delete', 5, { top: 5, budget: -6 }, 0],
];

export const REFITS = TABLE.map(([name, slot, d, tread], id) => ({ id, name, slot, d, tread }));
if (KARTS.length !== 8 || REFITS.length !== 36) throw new Error('garage count drift');

const LABEL = { top: 'top', accel: 'accel', grip: 'grip', steer: 'steer', budget: 'rubber', bendResist: 'bend-proof', boostPower: 'boost', boostBurn: 'boost burn' };
export function refitText(r) {
  return Object.entries(r.d).map(([k, v]) => {
    const pct = k === 'top' || k === 'accel' || k === 'budget' ? v : Math.round(v * 100) + '%';
    return `${v > 0 ? '+' : ''}${pct} ${LABEL[k]}`;
  }).join(', ');
}

// loadout: one refit id (or -1) per slot.
export function kartStats(kartId, loadout = []) {
  const k = KARTS[kartId];
  const s = { top: k.top, accel: k.accel, grip: k.grip, steer: k.steer, budget: k.budget, bendResist: 0, boostPower: 0, boostBurn: 0, startTread: 100 };
  for (const id of loadout) {
    const r = REFITS[id];
    if (!r) continue;
    for (const [key, v] of Object.entries(r.d)) s[key] += v;
    s.startTread -= r.tread;
  }
  s.bendResist = Math.max(-0.3, Math.min(0.7, s.bendResist));
  return s;
}
