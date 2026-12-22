// BALD mission catalogue: 24 named salt-pan tracks x 6 named heats x 8 karts
// = 1,152 distinct races. Every race is generated and counted here, honestly:
// pick a track, a heat and a kart and you have named one of the 1,152.
// Each track carries its own shape seed and surface modifiers, so the
// catalogue is data the race actually drives on, not a label.

export const TRACKS = [
  { name: 'Vulcan Yard',      seed: 11, lobes: 5, stretch: 1.25, grip: 1.00, salt: 0.20, note: 'the home yard, stacks of dead rubber' },
  { name: 'Salt Cathedral',   seed: 23, lobes: 6, stretch: 1.10, grip: 0.94, salt: 0.45, note: 'white nave, no shade anywhere' },
  { name: 'Retread Flats',    seed: 37, lobes: 4, stretch: 1.45, grip: 1.03, salt: 0.15, note: 'long straights that beg for boost' },
  { name: 'Baldhead Bowl',    seed: 41, lobes: 7, stretch: 1.00, grip: 0.97, salt: 0.30, note: 'seven corners, all of them rude' },
  { name: 'Casing Quarry',    seed: 53, lobes: 5, stretch: 1.35, grip: 0.92, salt: 0.55, note: 'gravel shoulders eat steering' },
  { name: 'Treadmill Marsh',  seed: 67, lobes: 6, stretch: 1.15, grip: 0.90, salt: 0.60, note: 'damp salt, late braking' },
  { name: 'Inner Tube Ring',  seed: 71, lobes: 4, stretch: 1.05, grip: 1.05, salt: 0.10, note: 'a ring you can almost memorise' },
  { name: 'Sidewall Siding',  seed: 83, lobes: 8, stretch: 1.20, grip: 0.96, salt: 0.35, note: 'eight kinks beside the rail siding' },
  { name: 'Puncture Paddock', seed: 97, lobes: 5, stretch: 1.30, grip: 0.93, salt: 0.50, note: 'nails in the story, not on the road' },
  { name: 'Cord & Canvas',    seed: 103, lobes: 6, stretch: 1.40, grip: 0.99, salt: 0.25, note: 'canvas banners, cord-tight corners' },
  { name: 'Bead Seat Basin',  seed: 113, lobes: 5, stretch: 1.12, grip: 0.95, salt: 0.40, note: 'a basin that holds the heat' },
  { name: 'Valve Stem Vale',  seed: 127, lobes: 7, stretch: 1.28, grip: 0.98, salt: 0.28, note: 'small vale, big opinions' },
  { name: 'Slickrock Pan',    seed: 131, lobes: 4, stretch: 1.50, grip: 0.89, salt: 0.65, note: 'the slickest pan on the calendar' },
  { name: 'Whitewall Wash',   seed: 139, lobes: 6, stretch: 1.18, grip: 1.01, salt: 0.22, note: 'whitewalls painted on the kerbs' },
  { name: 'Rubberneck Ridge', seed: 149, lobes: 8, stretch: 1.32, grip: 0.94, salt: 0.42, note: 'look at the ridge, miss the apex' },
  { name: 'Patch Kit Hollow', seed: 157, lobes: 5, stretch: 1.08, grip: 1.02, salt: 0.18, note: 'every patch here failed once' },
  { name: 'Aquaplane Acres',  seed: 163, lobes: 6, stretch: 1.38, grip: 0.88, salt: 0.70, note: 'brine sheet after the pumps run' },
  { name: 'Camber Court',     seed: 173, lobes: 7, stretch: 1.16, grip: 1.04, salt: 0.26, note: 'camber does the steering for you' },
  { name: 'Toe-In Terrace',   seed: 179, lobes: 5, stretch: 1.22, grip: 0.97, salt: 0.33, note: 'terraces of stacked casings' },
  { name: 'Caster Chapel',    seed: 181, lobes: 6, stretch: 1.06, grip: 1.00, salt: 0.24, note: 'quiet chapel, loud karts' },
  { name: 'Ackermann Alley',  seed: 191, lobes: 8, stretch: 1.42, grip: 0.95, salt: 0.38, note: 'geometry you can feel in your wrists' },
  { name: 'Slip Angle Sands', seed: 197, lobes: 5, stretch: 1.34, grip: 0.91, salt: 0.58, note: 'drift or go home slowly' },
  { name: 'Heat Cycle Hollow',seed: 199, lobes: 6, stretch: 1.24, grip: 0.96, salt: 0.44, note: 'tyres age a year per lap here' },
  { name: 'Last Set Speedway',seed: 211, lobes: 7, stretch: 1.48, grip: 0.93, salt: 0.48, note: 'the final: your last set of tyres' },
];

export const HEATS = [
  { name: 'Dawn Scrub-In',   laps: 3, rivals: 7, heat: 0.85, wear: 0.85, note: 'cool salt, kind rubber' },
  { name: 'Noon Glare',      laps: 3, rivals: 7, heat: 1.10, wear: 1.10, note: 'the pan fights back' },
  { name: 'Dust Devil',      laps: 3, rivals: 7, heat: 1.00, wear: 1.00, note: 'gusts push you off line' },
  { name: 'Brine Sheet',     laps: 3, rivals: 7, heat: 0.92, wear: 0.95, note: 'wet grip, dry mouths' },
  { name: 'Stack Fire Dusk', laps: 3, rivals: 7, heat: 1.18, wear: 1.20, note: 'burning stacks light the kerbs' },
  { name: 'Finals: No Spares', laps: 3, rivals: 7, heat: 1.25, wear: 1.30, note: 'nobody brought a second set' },
];

// The honest combinatorial generator: one race per (track, heat, kart).
export function raceAt(index, kartCount) {
  const perTrack = HEATS.length * kartCount;
  const track = TRACKS[Math.floor(index / perTrack) % TRACKS.length];
  const heat = HEATS[Math.floor(index / kartCount) % HEATS.length];
  const kart = index % kartCount;
  return { index, track, heat, kart, label: `${track.name} · ${heat.name} · kart ${kart + 1}` };
}

export function countRaces(kartCount) {
  return TRACKS.length * HEATS.length * kartCount; // 24 x 6 x 8 = 1,152
}
