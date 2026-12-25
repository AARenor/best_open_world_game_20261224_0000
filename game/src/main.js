// Boot, input and the loop: the run starts on Enter, ends at the beacon with three seals,
// or when the light fails or the Vulture runs the courier down.
import { hashSeed } from './rng.js';
import { generateWorld } from './world.js';
import { createPlayer, updatePlayer, toggleMount, strike } from './player.js';
import { createRival, updateRival } from './rival.js';
import { render } from './render.js';
import { drawHud } from './hud.js';
import { applyShot } from './shots.js';
import { initAudio, blip } from './audio.js';

const params = new URLSearchParams(location.search);
const world = generateWorld(hashSeed(params.get('seed') ?? 'glasswind'));
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

function freshState() {
  world.seals.forEach((s) => {
    s.taken = false;
  });
  return {
    mode: 'title',
    timeLeft: 120,
    seals: 0,
    reason: '',
    winLeft: 0,
    player: createPlayer(world),
    rival: createRival(world),
    strider: { x: world.striderStart.x, y: world.striderStart.y },
    cam: { x: 1150, y: 1020, zoom: 0.62 },
    view: { w: canvas.width, h: canvas.height },
    keys: new Set(),
    mouse: { sx: 640, sy: 400 },
    waypoint: null,
    numbers: [],
    particles: [],
    msg: '',
    msgLife: 0,
    frozen: false,
    t: 0,
    dustCd: 0,
  };
}

let state = freshState();

// A read-only handle for playtests: window.glasswind.state and window.glasswind.world.
window.glasswind = {
  get state() {
    return state;
  },
  world,
};

function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  state.view.w = canvas.width;
  state.view.h = canvas.height;
}
window.addEventListener('resize', resize);
resize();

// ?shot= frames: set the state up on load and hold it still, so the frame reproduces.
applyShot(params, state, world);

function screenToWorld(sx, sy) {
  const cam = state.cam;
  return {
    x: (sx - canvas.width / 2) / cam.zoom + cam.x,
    y: (sy - canvas.height / 2) / cam.zoom + cam.y,
  };
}

window.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  state.keys.add(k);
  if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) e.preventDefault();
  initAudio();
  if (k === 'enter') {
    if (state.mode === 'title') {
      state.mode = 'play';
      blip(520, 0.12);
    } else if (state.mode === 'won' || state.mode === 'lost') {
      state = freshState();
      state.mode = 'play';
      resize();
    }
    return;
  }
  if (state.mode !== 'play') return;
  if (k === 'e') toggleMount(state, world);
  if (k === ' ') strike(state, world);
});
window.addEventListener('keyup', (e) => state.keys.delete(e.key.toLowerCase()));
window.addEventListener('mousemove', (e) => {
  state.mouse.sx = e.clientX;
  state.mouse.sy = e.clientY;
});
window.addEventListener('mousedown', (e) => {
  if (state.mode !== 'play') return;
  state.waypoint = screenToWorld(e.clientX, e.clientY);
});

function update(dt) {
  state.t += dt;
  if (state.mode !== 'play') return;
  state.timeLeft -= dt;
  if (state.timeLeft <= 0) {
    state.timeLeft = 0;
    state.mode = 'lost';
    state.reason = 'The light failed before the beacon was reached.';
    return;
  }
  updatePlayer(state, dt, world);
  updateRival(state, dt, world);
  if (state.mode !== 'play') return;
  for (const s of world.seals) {
    if (!s.taken && Math.hypot(state.player.x - s.x, state.player.y - s.y) < 42) {
      s.taken = true;
      state.seals += 1;
      blip(660 + state.seals * 110, 0.15);
      state.msg = state.seals < 3 ? 'Sun seal taken — ' + (3 - state.seals) + ' to go' : 'All three seals! Ride to the Sun Beacon';
      state.msgLife = 2.6;
    }
  }
  const b = world.beacon;
  if (state.seals === 3 && Math.hypot(state.player.x - b.x, state.player.y - b.y) < 85) {
    state.mode = 'won';
    state.winLeft = state.timeLeft;
    blip(880, 0.3);
    return;
  }
  if (state.player.hp <= 0) {
    state.mode = 'lost';
    state.reason = 'The Vulture ran you down on the glasswind.';
    return;
  }
  const zTarget = state.player.mounted ? 0.92 : 1.0;
  state.cam.zoom += (zTarget - state.cam.zoom) * Math.min(1, dt * 3);
  state.cam.x += (state.player.x - state.cam.x) * Math.min(1, dt * 5);
  state.cam.y += (state.player.y - state.cam.y) * Math.min(1, dt * 5);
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
    state.dustCd = 0.05;
    state.particles.push({
      x: state.player.x - Math.cos(state.player.aim) * 30,
      y: state.player.y - Math.sin(state.player.aim) * 30 + 8,
      r: 4 + Math.random() * 4,
      life: 0.55,
      max: 0.55,
      vx: -20 - Math.random() * 20,
      vy: -8,
      gold: false,
    });
  }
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
