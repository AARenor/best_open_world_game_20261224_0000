// world.js — seeded regions, roads, wind lanes, landmarks and ambient life.
export const WORLD_W = 2400;
export const WORLD_H = 1600;
export const REGIONS = [
  { name: 'MOSSFALL', x: 0, w: 800, ground: '#376f59', edge: '#70a86f', kind: 'forest' },
  { name: 'AMBER STEPPE', x: 800, w: 800, ground: '#b77a45', edge: '#e5b86b', kind: 'steppe' },
  { name: 'FROSTGLASS', x: 1600, w: 800, ground: '#527f91', edge: '#a7d7d2', kind: 'frost' },
];
export const LANDMARKS = [
  { id: 'camp', name: 'Wayfarer Camp', x: 1200, y: 850, type: 'camp' },
  { id: 'moss', name: 'Mossfall Relay', x: 390, y: 350, type: 'parcel' },
  { id: 'dune', name: 'Amber Relay', x: 2010, y: 350, type: 'parcel' },
  { id: 'frost', name: 'Frostglass Relay', x: 2010, y: 1260, type: 'parcel' },
  { id: 'aerie', name: 'The Aerie', x: 390, y: 1260, type: 'gate' },
  { id: 'workshop', name: 'Kite Workshop', x: 1200, y: 300, type: 'workshop' },
  { id: 'spring', name: 'Mirror Spring', x: 760, y: 1320, type: 'spring' },
  { id: 'lookout', name: 'Cloud Lookout', x: 1640, y: 850, type: 'lookout' },
];
export const ROADS = [
  ['camp', 'moss'], ['camp', 'dune'], ['camp', 'frost'], ['camp', 'aerie'],
  ['camp', 'workshop'], ['camp', 'lookout'], ['moss', 'aerie'], ['dune', 'frost'],
  ['aerie', 'spring'], ['spring', 'frost'], ['workshop', 'dune'], ['lookout', 'frost'],
];
export const WIND_LANES = [['camp', 'dune'], ['camp', 'frost'], ['moss', 'aerie'], ['workshop', 'lookout']];
export const byId = (world, id) => world.landmarks.find((place) => place.id === id);
export const regionAt = (x) => REGIONS[Math.max(0, Math.min(2, Math.floor(x / 800)))];
export function distanceToSegment(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(px - ax - t * dx, py - ay - t * dy);
}
function nearRoute(world, x, y, routes, radius) {
  return routes.some(([a, b]) => {
    const p = byId(world, a), q = byId(world, b);
    return distanceToSegment(x, y, p.x, p.y, q.x, q.y) < radius;
  });
}
export function surfaceAt(world, x, y) {
  if (nearRoute(world, x, y, WIND_LANES, 42)) return 'wind';
  if (nearRoute(world, x, y, ROADS, 34)) return 'road';
  return regionAt(x).kind === 'forest' ? 'forest' : 'open';
}
function randomSource(seed) {
  let a = seed >>> 0;
  return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
export function makeWorld(seed = 7) {
  const rng = randomSource(seed);
  const world = { seed, landmarks: LANDMARKS.map((p) => ({ ...p })), trees: [], rocks: [], tufts: [], clouds: [], npcs: [] };
  for (let i = 0; i < 520; i++) {
    const x = rng() * WORLD_W, y = rng() * WORLD_H;
    if (world.landmarks.some((p) => Math.hypot(x - p.x, y - p.y) < 105)) continue;
    const item = { x, y, r: 10 + rng() * 18, tone: rng() };
    if (regionAt(x).kind === 'forest' || rng() > 0.72) world.trees.push(item);
    else if (rng() > 0.55) world.rocks.push(item);
    else world.tufts.push(item);
  }
  for (let i = 0; i < 16; i++) world.clouds.push({ x: rng() * WORLD_W, y: rng() * WORLD_H, r: 50 + rng() * 90, speed: 4 + rng() * 8 });
  world.npcs = [
    { name: 'Ila · routekeeper', x: 1120, y: 900, color: '#ffe08a' },
    { name: 'Bram · kite mechanic', x: 1260, y: 260, color: '#ffcf70' },
    { name: 'Sora · storm reader', x: 1680, y: 900, color: '#b8f4ff' },
    { name: 'Nox · frost warden', x: 1930, y: 1190, color: '#d7e8ff' },
  ];
  return world;
}
