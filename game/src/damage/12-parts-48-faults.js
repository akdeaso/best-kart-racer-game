// BALD damage catalogue: 12 named parts x 4 grades of fault = 48 faults.
// Damage is permanent for the whole race. Boost burns tyre tread that never
// comes back; a wall bends the steering and the kart pulls that way until
// the flag. The debrief grades you on what is left of the kart.

export const PARTS = [
  'front-left tyre', 'front-right tyre', 'rear-left tyre', 'rear-right tyre',
  'steering column', 'tie-rod', 'front axle', 'rear axle',
  'seat rails', 'exhaust', 'brake disc', 'chain guard',
];

const GRADES = [
  { grade: 'scuffed', pull: 0.004, gripLoss: 0.01 },
  { grade: 'bent', pull: 0.010, gripLoss: 0.025 },
  { grade: 'cracked', pull: 0.018, gripLoss: 0.045 },
  { grade: 'folded', pull: 0.030, gripLoss: 0.075 },
];

// The honest generator: every part can fail in every grade, named in full.
export const FAULTS = PARTS.flatMap((part, p) =>
  GRADES.map((g, i) => ({
    id: p * 4 + i,
    part,
    grade: g.grade,
    name: `${part} ${g.grade}`,
    pull: g.pull,
    gripLoss: g.gripLoss,
  })),
);

export function faultFor(partIndex, severity) {
  const grade = Math.max(0, Math.min(3, Math.floor(severity)));
  return FAULTS[partIndex * 4 + grade];
}

// A wall hit picks the part it hit hardest; severity grows with impact speed.
export function wallFault(impactSpeed, side) {
  const partIndex = side < 0 ? 4 : 5; // steering column / tie-rod take the bend
  const severity = impactSpeed > 260 ? 3 : impactSpeed > 190 ? 2 : impactSpeed > 120 ? 1 : 0;
  return faultFor(partIndex, severity);
}

// Tyre state in words, for the HUD and the debrief ledger.
export function tyreWord(tyre) {
  if (tyre > 0.75) return 'fresh-ish';
  if (tyre > 0.55) return 'worn';
  if (tyre > 0.35) return 'thin';
  if (tyre > 0.15) return 'bald';
  return 'canvas showing';
}

// Debrief grade: position first, then what the kart has left.
export function debriefGrade(position, tyre, bend, faults) {
  let score = (9 - position) * 10 + tyre * 22 - Math.abs(bend) * 260 - faults * 2;
  if (position === 1 && tyre > 0.35) score += 8;
  if (score >= 92) return 'S';
  if (score >= 76) return 'A';
  if (score >= 60) return 'B';
  if (score >= 44) return 'C';
  return 'D';
}
