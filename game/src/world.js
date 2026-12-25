// The valley: terrain, the old road, six landmarks, ember shards, trees and rocks, all from the seed.
import { mulberry32, makeNoise, fbm } from './random.js';

export const WORLD_W = 2400, WORLD_H = 1800, CELL = 40;

export const LANDMARKS = [
  { id: 'hearthglen', name: 'Hearthglen', kind: 'village', x: 320, y: 1480 },
  { id: 'mill', name: 'The Old Mill', kind: 'mill', x: 940, y: 1160, shard: true },
  { id: 'stones', name: 'Standing Stones', kind: 'stones', x: 1520, y: 1360, shard: true },
  { id: 'lighthouse', name: 'Tidelight Light', kind: 'lighthouse', x: 720, y: 520, shard: true },
  { id: 'ruin', name: 'Thornwatch Ruin', kind: 'ruin', x: 1780, y: 720 },
  { id: 'shrine', name: 'Ember Shrine', kind: 'shrine', x: 2140, y: 260 },
];

const ROUTE = ['hearthglen', 'mill', 'stones', 'lighthouse', 'ruin', 'shrine'];

export function generateWorld(seed) {
  const rand = mulberry32(seed);
  const noise = makeNoise(rand);
  const cols = WORLD_W / CELL, rows = WORLD_H / CELL;
  const terrain = [];
  for (let r = 0; r < rows; r++) {
    const row = [];
    for (let c = 0; c < cols; c++) {
      const e = fbm(noise, c * 0.09, r * 0.09, 4);
      const m = fbm(noise, c * 0.05 + 40, r * 0.05 + 40, 3);
      let t = 'grass';
      if (e < 0.34) t = 'water';
      else if (e > 0.72) t = 'rock';
      else if (m > 0.54) t = 'forest';
      row.push(t);
    }
    terrain.push(row);
  }
  const setCell = (x, y, t) => {
    const c = Math.floor(x / CELL), r = Math.floor(y / CELL);
    if (terrain[r] && terrain[r][c] !== undefined) terrain[r][c] = t;
  };
  // Tidelight's lake, then walkable ground under every landmark.
  for (let dy = -6; dy <= 6; dy++) for (let dx = -6; dx <= 6; dx++) {
    if (dx * dx + dy * dy < 30) setCell(560 + dx * CELL, 470 + dy * CELL, 'water');
  }
  for (const l of LANDMARKS) for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
    setCell(l.x + dx * CELL, l.y + dy * CELL, 'grass');
  }
  // The old road, winding between the landmarks in route order.
  const stops = ROUTE.map((id) => LANDMARKS.find((l) => l.id === id));
  const road = [];
  for (let i = 0; i < stops.length - 1; i++) {
    const a = stops[i], b = stops[i + 1];
    const steps = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 24);
    for (let s = 0; s <= steps; s++) {
      const t = s / steps;
      road.push({
        x: a.x + (b.x - a.x) * t + Math.sin(t * 9 + i * 2) * 26,
        y: a.y + (b.y - a.y) * t + Math.cos(t * 7 + i * 2) * 26,
      });
    }
  }
  const trees = [], rocks = [];
  for (let i = 0; i < 2200; i++) {
    const x = rand() * WORLD_W, y = rand() * WORLD_H;
    const t = terrainAt(terrain, x, y);
    if (t === 'forest') trees.push({ x, y, s: 0.7 + rand() * 0.6 });
    else if (t === 'rock' && rand() < 0.5) rocks.push({ x, y, s: 0.6 + rand() * 0.8 });
  }
  const shards = LANDMARKS.filter((l) => l.shard).map((l) => ({ x: l.x + 34, y: l.y - 24, taken: false, by: null }));
  return { seed, terrain, cols, rows, road, trees, rocks, shards, landmarks: LANDMARKS };
}

export function terrainAt(terrain, x, y) {
  const c = Math.max(0, Math.min(terrain[0].length - 1, Math.floor(x / CELL)));
  const r = Math.max(0, Math.min(terrain.length - 1, Math.floor(y / CELL)));
  return terrain[r][c];
}

export function roadDist(road, x, y) {
  let best = 1e9;
  for (const p of road) {
    const d = (p.x - x) * (p.x - x) + (p.y - y) * (p.y - y);
    if (d < best) best = d;
  }
  return Math.sqrt(best);
}
