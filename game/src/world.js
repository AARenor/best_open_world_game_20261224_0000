// world.js — the shared atlas: regions, roads, water, landmarks and ambient life.
import { makeRng } from './rng.js';

export const WORLD_W = 2400;
export const WORLD_H = 1600;
export const REGIONS = [
  { name: 'Verdant Reach', short: 'VERDANT', x: 0, y: 0, w: 1200, h: 800, ground: '#4f8b62', accent: '#77ad71', kind: 'forest' },
  { name: 'Sunscar Expanse', short: 'SUNSCAR', x: 1200, y: 0, w: 1200, h: 800, ground: '#c88b52', accent: '#e5b96f', kind: 'desert' },
  { name: 'Tideglass Coast', short: 'TIDEGLASS', x: 0, y: 800, w: 1200, h: 800, ground: '#3d8f8d', accent: '#70c4b1', kind: 'coast' },
  { name: 'Cloudstep Highlands', short: 'CLOUDSTEP', x: 1200, y: 800, w: 1200, h: 800, ground: '#777db2', accent: '#a9a4d4', kind: 'highland' },
];

export function regionAt(world, x, y) {
  const right = x >= WORLD_W / 2;
  const bottom = y >= WORLD_H / 2;
  return REGIONS[(bottom ? 2 : 0) + (right ? 1 : 0)];
}

export function inCrossing(world, x, y) {
  return world.crossings.some((c) => Math.abs(x - c.x) < c.w / 2 && Math.abs(y - c.y) < c.h / 2);
}

export function isWater(world, x, y) {
  return Math.abs(x - world.riverX(y)) < world.riverHalf && !inCrossing(world, x, y);
}

export function roadDistance(world, x, y) {
  let best = Infinity;
  for (const road of world.roads) {
    for (let i = 1; i < road.length; i++) {
      const a = road[i - 1];
      const b = road[i];
      const dx = b[0] - a[0];
      const dy = b[1] - a[1];
      const length = dx * dx + dy * dy || 1;
      const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / length));
      best = Math.min(best, Math.hypot(x - (a[0] + t * dx), y - (a[1] + t * dy)));
    }
  }
  return best;
}

export function findLandmark(world, id) {
  return world.landmarks.find((landmark) => landmark.id === id);
}

export function generateWorld(seed) {
  const rng = makeRng((seed * 2654435761) >>> 0);
  const riverX = (y) => 1200 + 105 * Math.sin(y / 230) + 38 * Math.sin(y / 91 + 1.4);
  const crossings = [
    { x: riverX(390), y: 390, w: 190, h: 104, kind: 'bridge', name: 'Sunspan Bridge' },
    { x: riverX(1130), y: 1130, w: 176, h: 100, kind: 'ford', name: 'Reedglass Ford' },
  ];
  const landmarks = [
    { id: 'camp', name: 'Wayfarer Camp', x: 280, y: 1320, r: 62, kind: 'start', region: 'Tideglass Coast' },
    { id: 'dock', name: 'Skiff Dock', x: 470, y: 1150, r: 58, kind: 'vehicle', region: 'Tideglass Coast' },
    { id: 'dawnleaf', name: 'Dawnleaf Beacon', x: 520, y: 360, r: 62, kind: 'beacon', region: 'Verdant Reach' },
    { id: 'sunspire', name: 'Sunspire Beacon', x: 1900, y: 360, r: 62, kind: 'beacon', region: 'Sunscar Expanse' },
    { id: 'tideheart', name: 'Tideheart Beacon', x: 1900, y: 1240, r: 62, kind: 'beacon', region: 'Cloudstep Highlands' },
    { id: 'gate', name: 'Dawn Gate', x: 1200, y: 800, r: 74, kind: 'gate', region: 'Cloudstep Highlands' },
    { id: 'village', name: 'Mosslight Village', x: 700, y: 1050, r: 72, kind: 'village', region: 'Tideglass Coast' },
    { id: 'ruins', name: 'Glasswind Ruins', x: 1530, y: 1060, r: 76, kind: 'ruins', region: 'Cloudstep Highlands' },
    { id: 'observatory', name: 'Cloudstep Observatory', x: 1740, y: 690, r: 70, kind: 'observatory', region: 'Sunscar Expanse' },
    { id: 'caravan', name: 'Sunscar Caravanserai', x: 1570, y: 250, r: 68, kind: 'village', region: 'Sunscar Expanse' },
    { id: 'spring', name: 'Tideglass Spring', x: 800, y: 1400, r: 62, kind: 'spring', region: 'Tideglass Coast' },
    { id: 'arch', name: 'Whispering Arch', x: 350, y: 700, r: 64, kind: 'ruins', region: 'Verdant Reach' },
    { id: 'signpost', name: 'Old Signpost', x: 1030, y: 590, r: 44, kind: 'scenery', region: 'Verdant Reach' },
  ];
  const roads = [
    [[280, 1320], [470, 1150], [700, 1050], [960, 900], [1200, 800], [1530, 1060], [1900, 1240]],
    [[280, 1320], [350, 700], [520, 360], [850, 300], [1200, 390], [1570, 250], [1900, 360]],
    [[1200, 800], [1440, 720], [1740, 690], [1900, 360]],
    [[700, 1050], [800, 1400], [1100, 1320], [1530, 1060]],
  ];
  const clearOfLandmarks = (x, y, pad) => landmarks.every((l) => Math.hypot(x - l.x, y - l.y) > l.r + pad);
  const trees = [];
  for (let i = 0; i < 900 && trees.length < 260; i++) {
    const x = rng.range(35, WORLD_W - 35);
    const y = rng.range(35, WORLD_H - 35);
    if (isWater({ riverX, riverHalf: 72, crossings }, x, y) || !clearOfLandmarks(x, y, 22) || roadDistance({ roads }, x, y) < 28) continue;
    const region = regionAt(null, x, y);
    trees.push({ x, y, r: rng.range(15, 34), kind: region.kind, tone: rng.next(), dead: region.kind === 'desert' && rng.next() < 0.35 });
  }
  const rocks = [];
  for (let i = 0; i < 150; i++) {
    const x = rng.range(30, WORLD_W - 30);
    const y = rng.range(30, WORLD_H - 30);
    if (!clearOfLandmarks(x, y, 12)) continue;
    rocks.push({ x, y, r: rng.range(5, 18), tone: rng.next() });
  }
  const flowers = [];
  for (let i = 0; i < 260; i++) {
    const x = rng.range(20, WORLD_W - 20);
    const y = rng.range(20, WORLD_H - 20);
    flowers.push({ x, y, r: rng.range(2, 5), color: rng.pick(['#ffe49a', '#ff9e9e', '#b8e6ff', '#e4b5ff']), phase: rng.range(0, 6.28) });
  }
  const crystals = [];
  for (let i = 0; i < 42; i++) {
    const x = rng.range(1250, 2350);
    const y = rng.range(830, 1550);
    crystals.push({ x, y, r: rng.range(7, 17), phase: rng.range(0, 6.28) });
  }
  const clouds = [];
  for (let i = 0; i < 18; i++) clouds.push({ x: rng.range(0, WORLD_W), y: rng.range(0, WORLD_H), r: rng.range(90, 240), speed: rng.range(3, 10) });
  const npcs = [
    { name: 'Ila', role: 'cartographer', x: 710, y: 1010, color: '#ffe0a3', phase: 0.2 },
    { name: 'Orro', role: 'skiffkeeper', x: 455, y: 1115, color: '#b8f1df', phase: 1.4 },
    { name: 'Sera', role: 'star-reader', x: 1720, y: 650, color: '#e0d2ff', phase: 2.5 },
    { name: 'Bram', role: 'caravan guide', x: 1580, y: 220, color: '#ffd09a', phase: 3.1 },
  ];
  return { seed, riverX, riverHalf: 72, crossings, landmarks, roads, trees, rocks, flowers, crystals, clouds, npcs };
}
