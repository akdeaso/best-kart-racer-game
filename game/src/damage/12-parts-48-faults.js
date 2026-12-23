// BALD damage ledger: 12 parts x 4 grades = 48 named faults. Faults only ever get worse.
// Wall hits strain the front end; thinning tread scars the tyres. Nothing is repaired mid-race.

export const PARTS = [
  { name: 'Front tyres', fx: { grip: -0.1, steer: -0.06 } },
  { name: 'Rear tyres', fx: { grip: -0.12, accel: -0.04 } },
  { name: 'Steering rack', fx: { steer: -0.16 } },
  { name: 'Tie rods', fx: { steer: -0.1, grip: -0.03 } },
  { name: 'Front axle', fx: { grip: -0.06, top: -0.03 } },
  { name: 'Rear axle', fx: { accel: -0.08, top: -0.02 } },
  { name: 'Chassis rails', fx: { grip: -0.05, steer: -0.05 } },
  { name: 'Nose cone', fx: { top: -0.04 } },
  { name: 'Side pods', fx: { top: -0.03, grip: -0.02 } },
  { name: 'Exhaust', fx: { accel: -0.07 } },
  { name: 'Seat mount', fx: { steer: -0.05, accel: -0.03 } },
  { name: 'Throttle cable', fx: { accel: -0.1, top: -0.02 } },
];
export const GRADES = ['Scuffed', 'Strained', 'Bent', 'Wrecked'];
const SCALE = [0.25, 0.5, 0.75, 1];

export const FAULTS = [];
PARTS.forEach((p, pi) => GRADES.forEach((g, gi) => {
  const effect = {};
  for (const [k, v] of Object.entries(p.fx)) effect[k] = +(v * SCALE[gi]).toFixed(3);
  const desc = Object.entries(effect).map(([k, v]) => `${Math.round(v * 100)}% ${k}`).join(', ');
  FAULTS.push({ id: FAULTS.length, part: pi, grade: gi, name: `${g} ${p.name.toLowerCase()}`, effect, desc });
}));
if (PARTS.length !== 12 || GRADES.length !== 4 || FAULTS.length !== 48) throw new Error('fault count drift');

export const WALL_PARTS = [2, 3, 4, 6, 7, 8, 10];
export const TREAD_PARTS = [0, 1];
export const RUN_PARTS = [5, 9, 11];

export const newLedger = () => new Array(PARTS.length).fill(-1);

// Worsen one part by a grade; returns the fault now standing on it.
export function addFault(ledger, part) {
  ledger[part] = Math.min(3, ledger[part] + 1);
  return FAULTS[part * 4 + ledger[part]];
}

// Combined multipliers of every standing fault (only the worst grade per part counts).
export function ledgerEffect(ledger) {
  const m = { grip: 1, steer: 1, top: 1, accel: 1 };
  ledger.forEach((g, pi) => {
    if (g < 0) return;
    for (const [k, v] of Object.entries(FAULTS[pi * 4 + g].effect)) m[k] *= 1 + v;
  });
  return m;
}
