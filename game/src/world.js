// world.js — seeded archipelago terrain, routes, landmarks and discoverable places.
export const WORLD_W = 2400;
export const WORLD_H = 1500;
export const REGIONS = [
  { name: 'MOSSWIND', subtitle: 'fern forests', x: 0, y: 750, w: 1200, h: 750, ground: '#214f46', edge: '#5b9b70', kind: 'forest' },
  { name: 'SUNSPILL', subtitle: 'amber grasslands', x: 1200, y: 750, w: 1200, h: 750, ground: '#8b5d3c', edge: '#e0b56d', kind: 'steppe' },
  { name: 'FROSTLIGHT', subtitle: 'snowy highlands', x: 0, y: 0, w: 1200, h: 750, ground: '#3e5c70', edge: '#a7d4d4', kind: 'peaks' },
  { name: 'STORMGARDEN', subtitle: 'electric meadows', x: 1200, y: 0, w: 1200, h: 750, ground: '#394b68', edge: '#9c8fd0', kind: 'storm' },
];
export const LANDMARKS = [
  { id: 'haven', name: 'Haven of Reeds', x: 280, y: 1220, kind: 'haven', color: '#ffd166' },
  { id: 'west', name: 'Westwind Beacon', x: 420, y: 330, kind: 'beacon', color: '#8de4d0' },
  { id: 'east', name: 'Sunspill Beacon', x: 1980, y: 330, kind: 'beacon', color: '#ffd166' },
  { id: 'south', name: 'Tideglass Beacon', x: 1950, y: 1220, kind: 'beacon', color: '#ef9fc4' },
  { id: 'aerie', name: 'The High Aerie', x: 1200, y: 760, kind: 'gate', color: '#fff0b0' },
  { id: 'observatory', name: 'Old Observatory', x: 820, y: 480, kind: 'ruin', color: '#c4b5fd' },
  { id: 'grove', name: 'Whisper Grove', x: 750, y: 1160, kind: 'grove', color: '#a7f3d0' },
  { id: 'skiff', name: 'Kestrel skiff', x: 365, y: 1170, kind: 'skiff', color: '#f6c85f' },
];
export const ROADS = [
  [{ x: 280, y: 1220 }, { x: 520, y: 1050 }, { x: 700, y: 800 }, { x: 420, y: 330 }],
  [{ x: 280, y: 1220 }, { x: 780, y: 1320 }, { x: 1200, y: 760 }, { x: 1600, y: 480 }, { x: 1980, y: 330 }],
  [{ x: 1200, y: 760 }, { x: 1500, y: 980 }, { x: 1950, y: 1220 }],
  [{ x: 420, y: 330 }, { x: 820, y: 480 }, { x: 1200, y: 760 }],
];
export const RIVERS = [
  [{ x: 1040, y: 0 }, { x: 980, y: 300 }, { x: 1120, y: 570 }, { x: 1040, y: 850 }, { x: 1160, y: 1120 }, { x: 1100, y: 1500 }],
  [{ x: 0, y: 690 }, { x: 360, y: 650 }, { x: 720, y: 730 }, { x: 1040, y: 850 }, { x: 1500, y: 700 }, { x: 1900, y: 760 }, { x: 2400, y: 680 }],
];
const TAU = Math.PI * 2;
export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export function byId(world, id) { return world.landmarks.find((place) => place.id === id); }
export function regionAt(world, x, y) {
  return REGIONS.find((r) => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) || REGIONS[0];
}
function segmentDistance(p, a, b) {
  const dx = b.x - a.x, dy = b.y - a.y;
  const length = dx * dx + dy * dy || 1;
  const t = clamp(((p.x - a.x) * dx + (p.y - a.y) * dy) / length, 0, 1);
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
}
function nearPath(p, path, width) {
  return path.some((point, i) => i && segmentDistance(p, path[i - 1], point) < width);
}
export function surfaceAt(world, x, y) {
  const p = { x, y };
  if (RIVERS.some((river) => nearPath(p, river, 48))) return 'water';
  if (ROADS.some((road) => nearPath(p, road,  thirtyTwo()))) return 'road';
  return regionAt(world, x, y).kind;
}
function thirtyTwo() { return 32; }
function randomSource(seed) {
  let n = seed >>> 0;
  return () => { n += 0x6D2B79F5; let t = n; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export function makeWorld(seed = 7) {
  const rng = randomSource(Number.isFinite(Number(seed)) ? Number(seed) : 7);
  const world = { seed: Number(seed), landmarks: LANDMARKS.map((p) => ({ ...p })), trees: [], rocks: [], tufts: [], supplies: [], clouds: [], stars: [] };
  for (let i = 0; i < 190; i++) {
    const item = { x: 35 + rng() * (WORLD_W - 70), y: 35 + rng() * (WORLD_H - 70), r: 8 + rng() * 15, hue: rng() };
    if (LANDMARKS.some((p) => distance(item, p) < 95)) continue;
    const region = regionAt(world, item.x, item.y);
    if (region.kind === 'peaks' || region.kind === 'storm') world.rocks.push(item);
    else if (rng() > 0.25) world.trees.push(item); else world.tufts.push(item);
  }
  for (let i = 0; i < 14; i++) world.supplies.push({ id: 'supply-' + i, x: 130 + rng() * (WORLD_W - 260), y: 130 + rng() * (WORLD_H - 260), kind: i % 3 === 0 ? 'heart' : 'energy' });
  for (let i = 0; i < 18; i++) world.clouds.push({ x: rng() * WORLD_W, y: rng() * WORLD_H, r: 45 + rng() * 95, speed: 3 + rng() * 8, alpha: 0.05 + rng() * 0.09 });
  for (let i = 0; i < 85; i++) world.stars.push({ x: rng() * WORLD_W, y: rng() * WORLD_H, r: 0.7 + rng() * 1.8, phase: rng() * TAU });
  return world;
}
