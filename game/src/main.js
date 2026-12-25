// Boot, input, route planning and the playable loop. The run is winnable in
// under two minutes; Enter starts/restarts, mouse clicks set a destination.
import { hashSeed } from './rng.js';
import { generateWorld, landmark } from './world.js';
import { createPlayer, updatePlayer, toggleMount, strike } from './player.js';
import { createRival, updateRival } from './rival.js';
import { render } from './render.js';
import { drawHud } from './hud.js';
import { applyShot } from './shots.js';
import { initAudio, blip } from './audio.js';

const params = new URLSearchParams(location.search);
const seedText = params.get('seed') || 'skyroot';
const world = generateWorld(hashSeed(seedText));
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

function freshState() {
  world.seeds.forEach((s) => { s.taken = false; });
  world.caches.forEach((c) => { c.taken = false; });
  return {
    mode: 'title', seed: seedText, timeLeft: 120, seeds: 0, caches: 0,
    worldCacheTotal: world.caches.length, reason: '', winLeft: 0, turn: 0,
    route: 'safe', routeIds: ['rootwell', 'archive', 'windgap', 'beacon'], autoRoute: false,
    player: createPlayer(world), rival: createRival(world),
    glider: { x: world.gliderStart.x, y: world.gliderStart.y },
    cam: { x: 1500, y: 1050, zoom: 0.5 }, keys: new Set(),
    mouse: { sx: 640, sy: 360 }, waypoint: null, numbers: [], particles: [],
    msg: '', msgLife: 0, frozen: false, t: 0, dustCd: 0,
  };
}

let state = freshState();
window.skyroot = {
  get state() { return state; },
  world,
  chooseRoute: (route) => chooseRoute(route),
};

function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
window.addEventListener('resize', resize);
resize();
applyShot(params, state, world);

function screenToWorld(sx, sy) {
  const cam = state.cam;
  return {
    x: (sx - canvas.width / 2) / cam.zoom + cam.x,
    y: (sy - canvas.height / 2) / cam.zoom + cam.y,
  };
}

function targetFor(id) {
  if (id === 'beacon') return state.seeds === 3 ? world.beacon : null;
  if (id === 'quarry') {
    const cache = world.caches[1];
    return cache.taken ? null : landmark(world, 'quarry');
  }
  const seed = world.seeds.find((s) => s.id === id);
  return seed && !seed.taken ? seed : null;
}

function advanceRoute() {
  if (!state.autoRoute) return;
  for (const id of state.routeIds) {
    const target = targetFor(id);
    if (target) {
      state.waypoint = { x: target.x, y: target.y };
      return;
    }
  }
  state.waypoint = null;
}

function chooseRoute(route) {
  if (state.mode !== 'play') return;
  state.route = route === 'risky' ? 'risky' : 'safe';
  state.routeIds = state.route === 'safe' ? ['rootwell', 'archive', 'windgap', 'beacon'] : ['quarry', 'rootwell', 'archive', 'windgap', 'beacon'];
  state.autoRoute = true;
  advanceRoute();
  state.msg = state.route === 'safe' ? 'Pilgrim Road · sheltered, with dew caches' : 'Ridge Cut · faster, but Vanta ranges farther';
  state.msgLife = 2.5;
}

window.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  state.keys.add(k);
  if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) e.preventDefault();
  initAudio();
  if (k === 'enter') {
    if (state.mode === 'title') {
      state.mode = 'play';
      state.msg = 'Choose 1 Pilgrim Road or 2 Ridge Cut · click to travel';
      state.msgLife = 3;
      blip(520, 0.12);
    } else if (state.mode === 'won' || state.mode === 'lost') {
      state = freshState();
      state.mode = 'play';
      resize();
    }
    return;
  }
  if (state.mode !== 'play' || state.frozen) return;
  if (k === 'e') toggleMount(state, world);
  if (k === ' ') strike(state, world);
  if (k === '1') chooseRoute('safe');
  if (k === '2') chooseRoute('risky');
});
window.addEventListener('keyup', (e) => state.keys.delete(e.key.toLowerCase()));
window.addEventListener('mousemove', (e) => {
  state.mouse.sx = e.clientX;
  state.mouse.sy = e.clientY;
});
window.addEventListener('mousedown', (e) => {
  if (state.mode !== 'play' || state.frozen) return;
  state.autoRoute = false;
  state.waypoint = screenToWorld(e.clientX, e.clientY);
  state.msg = 'Waypoint set · the courier will travel there';
  state.msgLife = 1.4;
});

function update(dt) {
  state.t += dt;
  if (state.mode !== 'play') return;
  state.timeLeft -= dt;
  if (state.timeLeft <= 0) {
    state.timeLeft = 0;
    state.mode = 'lost';
    state.reason = 'The last light faded before the Skyhook.';
    return;
  }
  updatePlayer(state, dt, world);
  updateRival(state, dt, world);
  if (state.mode !== 'play') return;
  for (const seed of world.seeds) {
    if (!seed.taken && Math.hypot(state.player.x - seed.x, state.player.y - seed.y) < 50) {
      seed.taken = true;
      state.seeds += 1;
      blip(660 + state.seeds * 110, 0.15);
      state.msg = state.seeds < 3 ? 'Sky seed recovered · ' + (3 - state.seeds) + ' remaining' : 'All sky seeds! Reach the Skyhook Beacon';
      state.msgLife = 2.6;
      state.numbers.push({ x: seed.x, y: seed.y - 35, text: 'SEED ' + state.seeds + '/3', life: 1.5, max: 1.5, color: '#ffe58e', vy: -38 });
      advanceRoute();
    }
  }
  const b = world.beacon;
  if (state.seeds === 3 && Math.hypot(state.player.x - b.x, state.player.y - b.y) < 92) {
    state.mode = 'won';
    state.winLeft = state.timeLeft;
    state.waypoint = null;
    blip(880, 0.3);
    return;
  }
  if (state.player.hp <= 0) {
    state.mode = 'lost';
    state.reason = 'Vanta cornered the courier before the Skyhook.';
    return;
  }
  const zTarget = state.player.mounted ? 0.88 : 0.72;
  state.cam.zoom += (zTarget - state.cam.zoom) * Math.min(1, dt * 2.5);
  state.cam.x += (state.player.x - state.cam.x) * Math.min(1, dt * 4);
  state.cam.y += (state.player.y - state.cam.y) * Math.min(1, dt * 4);
  for (const n of state.numbers) {
    n.life -= dt;
    n.y += n.vy * dt;
  }
  state.numbers = state.numbers.filter((n) => n.life > 0);
  for (const p of state.particles) {
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
  }
  state.particles = state.particles.filter((p) => p.life > 0);
  if (state.msgLife > 0) state.msgLife -= dt;
  state.dustCd -= dt;
  if (state.player.mounted && state.dustCd <= 0) {
    state.dustCd = 0.08;
    state.particles.push({ x: state.player.x - Math.cos(state.player.aim) * 32, y: state.player.y - Math.sin(state.player.aim) * 32 + 10, r: 3 + (state.turn % 3), life: 0.55, max: 0.55, vx: -18, vy: -8, gold: false });
  }
  if (state.autoRoute && !state.waypoint) advanceRoute();
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!state.frozen) update(dt);
  render(ctx, state, world, state.t);
  drawHud(ctx, state, world);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
