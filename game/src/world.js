// The reach is grown from the seed: three regions, two roads, landmarks,
// collectible sky seeds, dew caches and a beacon. No external data is used.
import { makeRng } from './rng.js';

export const WORLD_W = 3000;
export const WORLD_H = 2100;

export function generateWorld(seed) {
  const rng = makeRng(seed);
  const world = {
    w: WORLD_W,
    h: WORLD_H,
    seed,
    regions: [
      { name: 'MOSSLIGHT BASIN', short: 'Mosslight', x: 650, y: 1500, rx: 850, ry: 650, color: '#174f4a', accent: '#63c58b' },
      { name: 'AMBER STEPPE', short: 'Amber Steppe', x: 1550, y: 1220, rx: 850, ry: 700, color: '#5b4a2d', accent: '#e7bd67' },
      { name: 'FROSTGLASS RIDGE', short: 'Frostglass', x: 2450, y: 570, rx: 750, ry: 650, color: '#263f59', accent: '#8fd7e8' },
    ],
    contours: [],
    trees: [],
    rocks: [],
    roads: [],
    river: [],
    landmarks: [],
    seeds: [],
    caches: [],
    camp: { x: 330, y: 1770 },
    gliderStart: { x: 465, y: 1710 },
    rivalStart: { x: 2670, y: 420 },
    beacon: { x: 2580, y: 390 },
  };

  world.landmarks = [
    { id: 'rootwell', name: 'Rootwell Grove', short: 'Rootwell', x: 790, y: 1360, kind: 'grove', region: 0 },
    { id: 'archive', name: 'Sunken Archive', short: 'Archive', x: 1390, y: 1070, kind: 'archive', region: 1 },
    { id: 'windgap', name: 'Windgap Pass', short: 'Windgap', x: 2050, y: 820, kind: 'pass', region: 2 },
    { id: 'quarry', name: 'Ember Quarry', short: 'Quarry', x: 1370, y: 1610, kind: 'quarry', region: 1 },
    { id: 'beacon', name: 'Skyhook Beacon', short: 'Skyhook', x: 2580, y: 390, kind: 'beacon', region: 2 },
  ];
  world.seeds = [world.landmarks[0], world.landmarks[1], world.landmarks[2]].map((l, i) => ({
    x: l.x + (i === 1 ? 54 : -42), y: l.y + (i === 2 ? 48 : -38), taken: false, id: l.id,
  }));
  world.caches = [
    { x: 1120, y: 1510, kind: 'dew', taken: false, amount: 34 },
    { x: 1370, y: 1610, kind: 'ember', taken: false, amount: 28 },
    { x: 1880, y: 610, kind: 'dew', taken: false, amount: 30 },
    { x: 560, y: 1040, kind: 'dew', taken: false, amount: 24 },
  ];

  const camp = world.camp;
  const root = world.landmarks[0];
  const archive = world.landmarks[1];
  const gap = world.landmarks[2];
  const quarry = world.landmarks[3];
  const beacon = world.beacon;
  world.roads = [
    { id: 'safe', name: 'PILGRIM ROAD', color: '#e7c76d', pts: [camp, { x: 520, y: 1580 }, root, { x: 1060, y: 1190 }, archive, { x: 1710, y: 920 }, gap, { x: 2320, y: 590 }, beacon] },
    { id: 'risky', name: 'RIDGE CUT', color: '#ef8b72', pts: [camp, { x: 760, y: 1810 }, quarry, { x: 1640, y: 1430 }, { x: 1830, y: 1130 }, gap, { x: 2290, y: 710 }, beacon] },
    { id: 'connector', name: 'ROOTWAY', color: '#8ed6b0', pts: [quarry, { x: 1080, y: 1450 }, root] },
  ];
  world.river = [{ x: -80, y: 780 }, { x: 420, y: 900 }, { x: 880, y: 820 }, { x: 1280, y: 930 }, { x: 1700, y: 760 }, { x: 2150, y: 1040 }, { x: 2600, y: 960 }, { x: 3080, y: 1120 }];

  for (let i = 0; i < 74; i++) {
    const y = 80 + i * 28 + rng() * 16;
    const pts = [];
    for (let j = 0; j <= 12; j++) {
      const x = (j / 12) * WORLD_W;
      pts.push({ x, y: y + Math.sin(j * 0.72 + i * 0.31) * (18 + rng() * 20) });
    }
    world.contours.push({ pts, alpha: 0.08 + rng() * 0.1 });
  }
  for (let i = 0; i < 230; i++) {
    const x = 70 + rng() * (WORLD_W - 140);
    const y = 90 + rng() * (WORLD_H - 180);
    const region = x > 1950 && y < 1150 ? 2 : x < 1050 && y > 900 ? 0 : 1;
    world.trees.push({ x, y, s: 0.55 + rng() * 0.85, region, kind: rng() < 0.22 ? 'pine' : 'round' });
  }
  for (let i = 0; i < 82; i++) {
    world.rocks.push({ x: 80 + rng() * (WORLD_W - 160), y: 80 + rng() * (WORLD_H - 160), r: 5 + rng() * 18, region: rng() < 0.5 ? 1 : 2 });
  }
  return world;
}

export function landmark(world, id) {
  return world.landmarks.find((l) => l.id === id);
}
