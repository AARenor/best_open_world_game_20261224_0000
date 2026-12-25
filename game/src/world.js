// world.js — seeded generation of the vale: regions, the river, roads,
// landmarks, flora and the crossing points. Pure data, no rendering.
import { makeRng } from './rng.js';

export const WORLD_W = 2600;
export const WORLD_H = 2000;

export const REGIONS = [
  { name: 'Glowcap Forest', x: 0, y: 0, w: 1500, h: 1000, ground: '#16283a', accent: '#24405a', kind: 'forest' },
  { name: 'Moondew Meadow', x: 0, y: 1000, w: 1400, h: 1000, ground: '#1c3527', accent: '#2c5238', kind: 'meadow' },
  { name: 'Emberfen Marsh', x: 1400, y: 0, w: 1200, h: 2000, ground: '#2e2026', accent: '#4a2f33', kind: 'marsh' },
];

export function generateWorld(seed) {
  const rng = makeRng((seed * 2654435761) >>> 0);
  const riverX = (y) => 1325 + 70 * Math.sin(y / 260) + 30 * Math.sin(y / 97 + 1.3);
  const riverHalf = 62;
  const crossings = [
    { kind: 'bridge', x: riverX(300), y: 300, w: 170, h: 70 },
    { kind: 'ford', x: riverX(1500), y: 1500, w: 170, h: 100 },
  ];
  const isWater = (x, y) => {
    if (Math.abs(x - riverX(y)) > riverHalf) return false;
    for (const c of crossings) {
      if (Math.abs(x - c.x) < c.w / 2 && Math.abs(y - c.y) < c.h / 2) return false;
    }
    return true;
  };
  const inFord = (x, y) => {
    const c = crossings[1];
    return Math.abs(x - c.x) < c.w / 2 && Math.abs(y - c.y) < c.h / 2;
  };
  const regionAt = (x, y) => (x >= 1400 ? REGIONS[2] : y < 1000 ? REGIONS[0] : REGIONS[1]);

  const landmarks = [
    { id: 'camp', name: "Wayfarer's Rest", x: 300, y: 1830, kind: 'start', r: 70 },
    { id: 'mill', name: 'Old Mill', x: 430, y: 1620, kind: 'petal', r: 60 },
    { id: 'oak', name: 'Hollow Oak', x: 980, y: 1430, kind: 'scenery', r: 80 },
    { id: 'waystones', name: 'Waystone Circle', x: 1080, y: 820, kind: 'scenery', r: 70 },
    { id: 'grove', name: 'Glowcap Grove', x: 700, y: 480, kind: 'petal', r: 70 },
    { id: 'chapel', name: 'Sunken Chapel', x: 1150, y: 230, kind: 'scenery', r: 60 },
    { id: 'bridge', name: 'Stone Bridge', x: crossings[0].x, y: 300, kind: 'scenery', r: 50 },
    { id: 'ford', name: 'Reed Ford', x: crossings[1].x, y: 1500, kind: 'scenery', r: 50 },
    { id: 'shrine', name: 'Ember Shrine', x: 2080, y: 980, kind: 'petal', r: 60 },
    { id: 'watch', name: 'Marsh Watchtower', x: 2250, y: 1620, kind: 'scenery', r: 55 },
    { id: 'gate', name: 'Dawn Gate', x: 2380, y: 260, kind: 'goal', r: 80 },
  ];

  const roads = [
    [[300, 1830], [430, 1620], [980, 1430], [1080, 820], [700, 480], [1150, 230], [crossings[0].x, 300], [1900, 280], [2380, 260]],
    [[980, 1430], [crossings[1].x, 1500], [1700, 1400], [2080, 980], [2250, 1620]],
    [[2080, 980], [2380, 260]],
    [[430, 1620], [crossings[1].x, 1500]],
  ];

  const clearOfLandmarks = (x, y, pad) =>
    landmarks.every((l) => Math.hypot(x - l.x, y - l.y) > l.r + pad);

  const segDist = (px, py, ax, ay, bx, by) => {
    const dx = bx - ax;
    const dy = by - ay;
    const l2 = dx * dx + dy * dy || 1;
    let t = ((px - ax) * dx + (py - ay) * dy) / l2;
    t = Math.max(0, Math.min(1, t));
    return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
  };
  const roadDist = (x, y) => {
    let best = Infinity;
    for (const road of roads) {
      for (let i = 1; i < road.length; i++) {
        const d = segDist(x, y, road[i - 1][0], road[i - 1][1], road[i][0], road[i][1]);
        if (d < best) best = d;
      }
    }
    return best;
  };

  const trees = [];
  for (let i = 0; i < 420 && trees.length < 150; i++) {
    const x = rng.range(60, WORLD_W - 60);
    const y = rng.range(60, WORLD_H - 60);
    if (isWater(x, y) || !clearOfLandmarks(x, y, 26) || roadDist(x, y) < 46) continue;
    const region = regionAt(x, y);
    if (region.kind === 'marsh') {
      if (rng.next() < 0.55) continue;
      trees.push({ x, y, r: rng.range(16, 28), dead: true });
    } else if (region.kind === 'forest') {
      trees.push({ x, y, r: rng.range(26, 46), dead: false });
    } else {
      if (rng.next() < 0.45) continue;
      trees.push({ x, y, r: rng.range(20, 34), dead: false });
    }
  }

  const glowcaps = [];
  for (let i = 0; i < 200 && glowcaps.length < 80; i++) {
    const x = rng.range(60, 1450);
    const y = rng.range(60, 940);
    if (isWater(x, y) || !clearOfLandmarks(x, y, 12) || roadDist(x, y) < 18) continue;
    glowcaps.push({ x, y, r: rng.range(7, 15) });
  }
  const flowers = [];
  for (let i = 0; i < 260 && flowers.length < 110; i++) {
    const x = rng.range(60, 1350);
    const y = rng.range(1060, WORLD_H - 60);
    if (isWater(x, y) || !clearOfLandmarks(x, y, 8) || roadDist(x, y) < 14) continue;
    flowers.push({ x, y, c: rng.pick(['#ffd9ec', '#fff3c4', '#d9c4ff', '#c4f0ff']) });
  }
  const embers = [];
  for (let i = 0; i < 120 && embers.length < 40; i++) {
    const x = rng.range(1450, WORLD_W - 60);
    const y = rng.range(60, WORLD_H - 60);
    if (isWater(x, y) || !clearOfLandmarks(x, y, 14) || roadDist(x, y) < 20) continue;
    embers.push({ x, y, r: rng.range(5, 11) });
  }
  const cracks = [];
  for (let i = 0; i < 16; i++) {
    const x = rng.range(1500, WORLD_W - 120);
    const y = rng.range(80, WORLD_H - 80);
    if (isWater(x, y)) continue;
    const pts = [[x, y]];
    let cx = x;
    let cy = y;
    for (let j = 0; j < 5; j++) {
      cx += rng.range(-70, 70);
      cy += rng.range(-50, 50);
      pts.push([cx, cy]);
    }
    cracks.push(pts);
  }
  const fireflies = [];
  for (let i = 0; i < 46; i++) {
    fireflies.push({
      x: rng.range(80, WORLD_W - 80),
      y: rng.range(80, WORLD_H - 80),
      phase: rng.range(0, Math.PI * 2),
      speed: rng.range(0.5, 1.4),
    });
  }

  return {
    seed, riverX, riverHalf, crossings, isWater, inFord, regionAt,
    landmarks, roads, trees, glowcaps, flowers, embers, cracks, fireflies,
    mount: { x: 430, y: 1760 },
    rivalStart: { x: 2150, y: 1250 },
    start: { x: 300, y: 1830 },
    gate: landmarks.find((l) => l.id === 'gate'),
    petals: landmarks.filter((l) => l.kind === 'petal'),
  };
}
