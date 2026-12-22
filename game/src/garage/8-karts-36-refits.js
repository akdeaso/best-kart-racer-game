// BALD garage catalogue: 8 named karts and 36 named refits (6 bays x 6).
// Every refit is a real modifier the race physics reads: top speed, grip,
// tyre-wear rate, steering-bend resistance, boost strength or item luck.
// Nothing here replaces a tyre. There are no spare tyres. That is the game.

export const KARTS = [
  { name: 'Vulcan',    driver: 'Mara',  color: '#e4572e', dark: '#8f2f14', speed: 1.00, grip: 1.00, wear: 1.00, bend: 1.00, note: 'the yard kart, honest in every bay' },
  { name: 'Retread',   driver: 'Bimo',  color: '#1b9aaa', dark: '#0d5a63', speed: 0.97, grip: 1.08, wear: 0.88, bend: 1.05, note: 'slow, glued, kind to rubber' },
  { name: 'Slick',     driver: 'Noor',  color: '#f2c14e', dark: '#9a7414', speed: 1.07, grip: 0.93, wear: 1.22, bend: 0.95, note: 'fastest thing here, eats its tyres' },
  { name: 'Sidewall',  driver: 'Petra', color: '#7b5ea7', dark: '#46315f', speed: 0.99, grip: 1.03, wear: 0.95, bend: 0.78, note: 'armoured steering, shrugs off walls' },
  { name: 'Beadlock',  driver: 'Santi', color: '#ef476f', dark: '#8f2340', speed: 1.03, grip: 0.98, wear: 1.08, bend: 1.10, note: 'boosts like it means it' },
  { name: 'Whitewall', driver: 'Oskar', color: '#f4f1de', dark: '#8a8570', speed: 0.95, grip: 1.10, wear: 0.82, bend: 0.90, note: 'a parade kart with a racer inside' },
  { name: 'Cord',      driver: 'Ines',  color: '#2a9d8f', dark: '#14554d', speed: 1.01, grip: 1.01, wear: 1.02, bend: 1.00, note: 'canvas-light, nervous in a good way' },
  { name: 'Last Set',  driver: 'You',   color: '#d90429', dark: '#6e0215', speed: 1.02, grip: 1.00, wear: 1.00, bend: 1.00, note: 'your kart. its tyres are its last' },
];

// 6 bays, 6 refits each = 36. stat is the physics key, delta multiplies it.
const BAYS = [
  ['Engine', 'speed', ['Tall Gearing', 'Short Gearing', 'Polished Ports', 'Big Carb', 'Light Flywheel', 'Salt Filter']],
  ['Chassis', 'grip', ['Stiff Rails', 'Soft Rails', 'Low Seat', 'Wide Track', 'Toe Plates', 'Camber Shims']],
  ['Rubber Care', 'wear', ['Cooling Ducts', 'Gentle Compound', 'Pressure Diary', 'Shade Cloth', 'Slow Warm-Up', 'Even Rotation']],
  ['Steering', 'bend', ['Braced Column', 'Spare Tie-Rods', 'Padded Stops', 'Slow Rack', 'Quick Rack', 'Straight Edge']],
  ['Boost', 'boost', ['Hot-Air Tank', 'Twin Jets', 'Long Burn', 'Short Burn', 'Clean Nozzles', 'Overinflate Valve']],
  ['Luck', 'luck', ['Lucky Valve Cap', 'Yard Cat Charm', 'Painted Number', 'Quiet Exhaust', 'Bright Livery', 'Old Gloves']],
];

export const REFITS = BAYS.flatMap(([bay, stat, names], b) =>
  names.map((name, i) => ({
    id: b * 6 + i,
    bay,
    stat,
    name,
    // Deterministic, varied modifiers: some refits trade one thing for another.
    delta: 1 + ((i % 3) - 1) * 0.03 + (b === 2 || b === 3 ? -0.02 * (i % 2) : 0.02 * (i % 2)),
    note: `${bay.toLowerCase()} work, fitted in the yard`,
  })),
);

export function refitById(id) {
  return REFITS[((id % REFITS.length) + REFITS.length) % REFITS.length];
}

// Fold a kart plus its one fitted refit into the numbers physics uses.
export function kartStats(kart, refit) {
  const s = { speed: kart.speed, grip: kart.grip, wear: kart.wear, bend: kart.bend, boost: 1, luck: 1 };
  if (refit) s[refit.stat] *= refit.delta;
  return s;
}
