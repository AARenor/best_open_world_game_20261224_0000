// The valley itself: terrain, the dry riverbed, roads, mesas, landmarks, the three sun
// seals and the Sun Beacon, all grown from the seed so a seed always grows the same world.
import { makeRng } from './rng.js';

export const WORLD_W = 2600;
export const WORLD_H = 1900;

export function generateWorld(seed) {
  const rng = makeRng(seed);
  const world = {
    w: WORLD_W,
    h: WORLD_H,
    speckles: [],
    dunes: [],
    mesas: [],
    roads: [],
    river: [],
    decor: [],
    landmarks: [],
    seals: [],
    beacon: null,
    camp: { x: 300, y: 1600 },
    striderStart: { x: 400, y: 1660 },
    rivalStart: { x: 1950, y: 700 },
  };

  for (let i = 0; i < 420; i++) {
    world.speckles.push({ x: rng() * WORLD_W, y: rng() * WORLD_H, r: 1 + rng() * 2.2, a: 0.04 + rng() * 0.09 });
  }
  for (let i = 0; i < 26; i++) {
    const y0 = rng() * WORLD_H;
    const pts = [];
    for (let x = -40; x <= WORLD_W + 40; x += 130) {
      pts.push({ x, y: y0 + Math.sin(x * 0.004 + i * 1.3) * 26 + (rng() - 0.5) * 18 });
    }
    world.dunes.push({ pts, a: 0.05 + rng() * 0.07 });
  }

  for (let i = 0; i <= 10; i++) {
    world.river.push({ x: 120 + i * 250, y: 240 + Math.sin(i * 1.7) * 210 + i * 132 });
  }

  const mesaAt = (cx, cy, r, n) => {
    const pts = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const rr = r * (0.72 + rng() * 0.5);
      pts.push({ x: cx + Math.cos(a) * rr, y: cy + Math.sin(a) * rr * 0.72 });
    }
    return { cx, cy, r, pts };
  };
  world.mesas.push(mesaAt(2250, 350, 215, 9));
  world.mesas.push(mesaAt(560, 480, 150, 8));
  world.mesas.push(mesaAt(1180, 1560, 170, 8));
  world.mesas.push(mesaAt(2020, 1080, 120, 7));
  world.mesas.push(mesaAt(880, 880, 90, 7));

  world.landmarks = [
    { id: 'oasis', name: 'Oasis of Nine Palms', short: 'Oasis', x: 700, y: 1250, kind: 'oasis' },
    { id: 'ruins', name: 'The Hollow Ruins', short: 'Ruins', x: 1500, y: 900, kind: 'ruins' },
    { id: 'wreck', name: 'Wreck of the Salt Queen', short: 'Wreck', x: 2150, y: 1450, kind: 'wreck' },
    { id: 'beacon', name: 'The Sun Beacon', short: 'Beacon', x: 2250, y: 350, kind: 'beacon' },
  ];
  world.beacon = world.landmarks[3];
  world.seals = [
    { x: 700, y: 1250, taken: false },
    { x: 1500, y: 900, taken: false },
    { x: 2150, y: 1450, taken: false },
  ];

  world.roads = [
    [world.camp, world.landmarks[0], world.landmarks[1], world.beacon],
    [world.landmarks[1], world.landmarks[2], world.beacon],
    [world.camp, { x: 1180, y: 1560 }, world.landmarks[2]],
  ].map((line) => line.map((p) => ({ x: p.x, y: p.y })));

  const oasis = world.landmarks[0];
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    world.decor.push({ kind: 'palm', x: oasis.x + Math.cos(a) * (70 + rng() * 60), y: oasis.y + Math.sin(a) * (50 + rng() * 40), s: 0.8 + rng() * 0.5 });
  }
  const ruins = world.landmarks[1];
  for (let i = 0; i < 7; i++) {
    world.decor.push({ kind: 'column', x: ruins.x - 120 + i * 40, y: ruins.y - 60 + (i % 2) * 110, h: 40 + rng() * 40, broken: rng() < 0.4 });
  }
  const wreck = world.landmarks[2];
  for (let i = 0; i < 6; i++) {
    world.decor.push({ kind: 'rib', x: wreck.x - 90 + i * 36, y: wreck.y + 10, h: 50 + rng() * 30 });
  }
  return world;
}
