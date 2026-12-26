// world.js — seeded archipelago regions, routes, water and landmarks.
export const WORLD_W = 2600;
export const WORLD_H = 1700;
export const REGIONS = [
  { name: 'VERDANT REACH', x: 0, w: 650, ground: '#245b4c', edge: '#5b9b70', kind: 'forest' },
  { name: 'AMBER EXPANSE', x: 650, w: 650, ground: '#a86f3f', edge: '#e0b56d', kind: 'steppe' },
  { name: 'TIDAL GLASS', x: 1300, w: 650, ground: '#27667a', edge: '#76c6c4', kind: 'water' },
  { name: 'CROWN PEAKS', x: 1950, w: 650, ground: '#53566f', edge: '#a7a4c7', kind: 'peaks' },
];
export const LANDMARKS = [
  { id: 'haven', name: 'Wayfarer Haven', x: 1300, y: 900, type: 'haven' },
  { id: 'west', name: 'Westwind Beacon', x: 350, y: 350, type: 'beacon' },
  { id: 'east', name: 'Ember Beacon', x: 2250, y: 350, type: 'beacon' },
  { id: 'south', name: 'Tide Beacon', x: 2250, y: 1350, type: 'beacon' },
  { id: 'gate', name: 'Dawn Gate', x: 350, y: 1350, type: 'gate' },
  { id: 'workshop', name: 'Skiff Workshop', x: 1300, y: 300, type: 'workshop' },
  { id: 'spring', name: 'Raincatcher Spring', x: 700, y: 1400, type: 'spring' },
  { id: 'lookout', name: 'Cloudlook Tower', x: 1800, y: 900, type: 'lookout' },
  { id: 'village', name: 'Reedmarket', x: 700, y: 500, type: 'village' },
  { id: 'ruins', name: 'Starfall Ruins', x: 1800, y: 1400, type: 'ruins' },
];
export const ROADS = [
  ['haven', 'west'], ['haven', 'east'], ['haven', 'south'], ['haven', 'gate'],
  ['haven', 'workshop'], ['haven', 'lookout'], ['west', 'village'], ['village', 'workshop'],
  ['workshop', 'east'], ['lookout', 'east'], ['lookout', 'south'], ['south', 'ruins'],
  ['ruins', 'gate'], ['spring', 'gate'], ['haven', 'spring'], ['west', 'gate'],
];
export const RIVERS = [
  [{ x: 1180, y: 0 }, { x: 1240, y: 300 }, { x: 1160, y: 620 }, { x: 1320, y: 900 }, { x: 1210, y: 1220 }, { x: 1300, y: 1700 }],
  [{ x: 1900, y: 0 }, { x: 1820, y: 360 }, { x: 1940, y: 700 }, { x: 1800, y: 900 }, { x: 1900, y: 1250 }, { x: 1820, y: 1700 }],
];
export const byId = (world, id) => world.landmarks.find((place) => place.id === id);
export const regionAt = (x) => REGIONS[Math.max(0, Math.min(3, Math.floor(x / 650)))];
export function distanceToSegment(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(px - ax - t * dx, py - ay - t * dy);
}
function nearRoutes(world, x, y, routes, radius) {
  return routes.some(([a, b]) => {
    const p = byId(world, a), q = byId(world, b);
    return distanceToSegment(x, y, p.x, p.y, q.x, q.y) < radius;
  });
}
function nearRiver(x, y, radius) {
  return RIVERS.some((line) => line.slice(1).some((q, i) => {
    const p = line[i]; return distanceToSegment(x, y, p.x, p.y, q.x, q.y) < radius;
  }));
}
export function surfaceAt(world, x, y) {
  if (nearRiver(x, y, 54)) return 'water';
  if (nearRoutes(world, x, y, ROADS, 38)) return 'road';
  return regionAt(x).kind === 'forest' ? 'forest' : 'open';
}
function randomSource(seed) {
  let a = seed >>> 0;
  return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
export function makeWorld(seed = 7) {
  const rng = randomSource(seed);
  const world = { seed, landmarks: LANDMARKS.map((p) => ({ ...p })), trees: [], rocks: [], tufts: [], clouds: [], npcs: [] };
  for (let i = 0; i < 460; i++) {
    const x = rng() * WORLD_W, y = rng() * WORLD_H;
    if (world.landmarks.some((p) => Math.hypot(x - p.x, y - p.y) < 100)) continue;
    const item = { x, y, r: 9 + rng() * 17, tone: rng() };
    if (regionAt(x).kind === 'forest' || rng() > 0.76) world.trees.push(item);
    else if (rng() > 0.52) world.rocks.push(item);
    else world.tufts.push(item);
  }
  for (let i = 0; i < 14; i++) world.clouds.push({ x: rng() * WORLD_W, y: rng() * WORLD_H, r: 45 + rng() * 85, speed: 3 + rng() * 7 });
  world.npcs = [
    { name: 'Mara · tide reader', x: 1230, y: 950, color: '#ffe29a' },
    { name: 'Tern · skiff keeper', x: 1360, y: 260, color: '#ffcc80' },
    { name: 'Orin · cloud watcher', x: 1740, y: 850, color: '#b9efff' },
    { name: 'Sable · gate warden', x: 420, y: 1280, color: '#d9dcff' },
  ];
  return world;
}
