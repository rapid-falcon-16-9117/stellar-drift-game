// world.js — Stellar Drift: the star map. One fixed seed, so the same map, the same
// stars and the same asteroid fields load every time. Eight survey sites, two
// refuelling stations, one sun, three asteroid fields, and the flare clock.

export const WORLD_W = 4200;
export const WORLD_H = 3200;
export const MAP_SEED = 20261204;
export const SCAN_RANGE = 430;
export const SURVEY_GOAL = 8;

/** Deterministic PRNG: mulberry32. The map never changes between loads. */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** The sun at the heart of the map: pretty, and dangerous during a flare. */
export const SUN = { x: 2100, y: 1600, r: 130, name: 'Sol Prime', danger: 950 };

/**
 * The eight survey sites. Each one is worth reaching: a distinct resource, a
 * credit value for charting it, and the log line the survey writes.
 */
export const SITES = [
  { id: 'aurelia', name: 'Aurelia', kind: 'Gas Giant', x: 1500, y: 900, r: 92, color: '#e8a34c', ring: true, resource: 'Helium-3', value: 120, log: 'Aurelia charted: helium-3 clouds skimmed, tanks at 120 cr.' },
  { id: 'vesta', name: 'Vesta Prime', kind: 'Rocky World', x: 2600, y: 700, r: 62, color: '#b08a6a', ring: false, resource: 'Iron Ore', value: 80, log: 'Vesta Prime charted: magnetite ridges assayed at 80 cr of iron ore.' },
  { id: 'thalassa', name: 'Thalassa', kind: 'Ice World', x: 3300, y: 1300, r: 72, color: '#7fd4e8', ring: false, resource: 'Water Ice', value: 90, log: 'Thalassa charted: glacier cores cut, 90 cr of water ice aboard.' },
  { id: 'pyrrhos', name: 'Pyrrhos', kind: 'Volcanic World', x: 3100, y: 2400, r: 56, color: '#e05a3a', ring: false, resource: 'Sulfur Crystals', value: 110, log: 'Pyrrhos charted: sulfur crystals harvested from the lava flats, 110 cr.' },
  { id: 'kepler', name: "Kepler's Garden", kind: 'Jungle World', x: 1900, y: 2500, r: 82, color: '#5ec96e', ring: true, resource: 'Xenospores', value: 150, log: "Kepler's Garden charted: xenospore samples sealed, 150 cr of bio-stock." },
  { id: 'maw', name: 'The Maw', kind: 'Anomaly', x: 900, y: 2600, r: 66, color: '#9a6ee8', ring: true, resource: 'Exotic Matter', value: 200, log: 'The Maw charted: exotic matter siphoned from the event horizon, 200 cr.' },
  { id: 'nyx', name: 'Nyx', kind: 'Rogue Planet', x: 3800, y: 700, r: 52, color: '#5a6a9e', ring: false, resource: 'Void Crystals', value: 160, log: 'Nyx charted: void crystals pried from the dark side, 160 cr.' },
  { id: 'solace', name: 'Solace', kind: 'Earth-like', x: 600, y: 700, r: 76, color: '#4fa8e8', ring: false, resource: 'Ancient Ruins', value: 180, log: 'Solace charted: pre-collapse ruins mapped, artefacts worth 180 cr.' },
];

/** Refuelling stations. Docking close by refills the tanks (for credits). */
export const STATIONS = [
  { id: 'helios', name: 'Helios Station', x: 700, y: 1600, r: 46, color: '#ffd75e' },
  { id: 'bastion', name: 'Bastion Station', x: 3700, y: 1600, r: 46, color: '#ffd75e' },
];

/** Three asteroid fields, placed by the seeded RNG so they never move. */
export function createAsteroids() {
  const rng = mulberry32(MAP_SEED ^ 0x5eed);
  const fields = [
    { x: 2400, y: 1600, spread: 260 },
    { x: 1500, y: 1900, spread: 220 },
    { x: 3200, y: 900, spread: 200 },
  ];
  const rocks = [];
  for (const f of fields) {
    for (let i = 0; i < 16; i += 1) {
      const a = rng() * Math.PI * 2;
      const d = rng() * f.spread;
      rocks.push({
        x: f.x + Math.cos(a) * d,
        y: f.y + Math.sin(a) * d,
        r: 10 + rng() * 18,
        spin: (rng() - 0.5) * 0.02,
        rot: rng() * Math.PI * 2,
        shade: 90 + Math.floor(rng() * 60),
      });
    }
  }
  return rocks;
}

/** The starfield: three parallax layers, seeded, so the sky is identical each run. */
export function createStars() {
  const rng = mulberry32(MAP_SEED ^ 0x5a7);
  const layers = [[], [], []];
  for (let layer = 0; layer < 3; layer += 1) {
    const count = [90, 70, 45][layer];
    for (let i = 0; i < count; i += 1) {
      layers[layer].push({
        x: rng() * WORLD_W,
        y: rng() * WORLD_H,
        r: 0.6 + rng() * (1.1 + layer * 0.5),
        tw: rng() * Math.PI * 2,
      });
    }
  }
  return layers;
}

/** Distance between two points. */
export function dist(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

/** The nearest unsurveyed-or-any site within `range` of a point, or null. */
export function nearestSite(x, y, range, sites) {
  let best = null;
  let bestD = range;
  for (const s of sites) {
    const d = dist(x, y, s.x, s.y) - s.r;
    if (d < bestD) {
      bestD = d;
      best = s;
    }
  }
  return best;
}
