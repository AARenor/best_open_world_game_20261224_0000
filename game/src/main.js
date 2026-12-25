// Emberwild Courier: boot, input, the loop, and the win condition.
import { mulberry32 } from './random.js';
import { generateWorld, WORLD_W, WORLD_H, terrainAt, roadDist, LANDMARKS } from './world.js';
import { drawWorld } from './render.js';
import { drawHUD } from './hud.js';
import { updateRival, playerStrike } from './rival.js';
import { applyShot } from './shots.js';
import { sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 7) || 7;
const world = generateWorld(seed);
const shrine = LANDMARKS.find((l) => l.id === 'shrine');

const state = {
  mode: 'title',
  time: 0,
  shardsTaken: 0,
  numbers: [],
  showMap: false,
  rand: mulberry32((seed ^ 0x9e3779b9) >>> 0),
  player: { x: 320, y: 1480, hp: 100, mounted: false, aim: 0, strikeCd: 0, bob: 0 },
  rival: { x: 1780, y: 720, hp: 60, timer: 0, dazed: 0 },
  horse: { x: 430, y: 1530 },
  cam: { x: 320, y: 1480, zoom: 1 },
  sfx: sfx,
};

const view = { W: 0, H: 0, cam: state.cam };
function resize() {
  view.W = canvas.width = window.innerWidth;
  view.H = canvas.height = window.innerHeight;
}
window.addEventListener('resize', resize);
resize();

const keys = new Set();
window.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  keys.add(k);
  if (e.key === 'Tab') {
    e.preventDefault();
    state.showMap = true;
  }
  if (e.key === 'Enter' && state.mode === 'title') startGame();
  if (k === 'e') interact();
  if (k === 'r' && (state.mode === 'won' || state.mode === 'lost')) location.reload();
});
window.addEventListener('keyup', (e) => {
  keys.delete(e.key.toLowerCase());
  if (e.key === 'Tab') state.showMap = false;
});
canvas.addEventListener('mousemove', (e) => {
  const rect = canvas.getBoundingClientRect();
  const wx = state.cam.x + (e.clientX - rect.left - view.W / 2) / state.cam.zoom;
  const wy = state.cam.y + (e.clientY - rect.top - view.H / 2) / state.cam.zoom;
  state.player.aim = Math.atan2(wy - state.player.y, wx - state.player.x);
});
canvas.addEventListener('mousedown', () => {
  if (state.mode === 'title') startGame();
  else playerStrike(state);
});

function say(text) {
  status.textContent = text;
}

function startGame() {
  state.mode = 'play';
  sfx('mount');
  say('Ride! Gather three ember shards and carry them to the Ember Shrine.');
}

function interact() {
  if (state.mode !== 'play') return;
  const p = state.player;
  if (p.mounted) {
    p.mounted = false;
    state.horse.x = p.x + 26;
    state.horse.y = p.y + 10;
    sfx('mount');
    say('You dismount.');
    return;
  }
  if (Math.hypot(p.x - state.horse.x, p.y - state.horse.y) < 80) {
    p.mounted = true;
    sfx('mount');
    say('You mount Ashmane.');
  }
}

function update(dt) {
  state.time += dt;
  const p = state.player;
  p.strikeCd = Math.max(0, p.strikeCd - dt);
  if (state.mode === 'play') {
    let dx = 0, dy = 0;
    if (keys.has('w') || keys.has('arrowup')) dy -= 1;
    if (keys.has('s') || keys.has('arrowdown')) dy += 1;
    if (keys.has('a') || keys.has('arrowleft')) dx -= 1;
    if (keys.has('d') || keys.has('arrowright')) dx += 1;
    if (dx || dy) {
      const len = Math.hypot(dx, dy);
      dx /= len;
      dy /= len;
      let speed = p.mounted ? 330 : 150;
      if (keys.has('shift')) speed *= 1.3;
      const t = terrainAt(world.terrain, p.x, p.y);
      if (t === 'water') speed *= 0.45;
      else if (t === 'forest') speed *= 0.8;
      if (roadDist(world.road, p.x, p.y) < 24) speed *= 1.15;
      p.x = Math.max(16, Math.min(WORLD_W - 16, p.x + dx * speed * dt));
      p.y = Math.max(16, Math.min(WORLD_H - 16, p.y + dy * speed * dt));
      p.bob += dt * speed * 0.05;
      p.aim = Math.atan2(dy, dx);
    }
    // ride over an ember shard to take it
    for (const s of world.shards) {
      if (!s.taken && Math.hypot(p.x - s.x, p.y - s.y) < 46) {
        s.taken = true;
        s.by = 'player';
        state.shardsTaken++;
        state.numbers.push({ x: s.x, y: s.y - 30, text: 'Ember shard ' + state.shardsTaken + '/3', life: 1.6, color: '#ffd27a' });
        sfx('collect');
        say('Ember shard ' + state.shardsTaken + ' of 3 taken.');
      }
    }
    // the win: all three shards carried to the shrine
    if (state.shardsTaken === 3 && Math.hypot(p.x - shrine.x, p.y - shrine.y) < 95) {
      state.mode = 'won';
      sfx('win');
      say('The shrine burns again. You win in ' + state.time.toFixed(1) + ' seconds.');
    }
    updateRival(state, world, dt);
  }
  // the camera frames the distance ahead of the rider
  const lead = p.mounted ? 60 : 30;
  const tx = p.x + Math.cos(p.aim) * lead;
  const ty = p.y + Math.sin(p.aim) * lead;
  const k = Math.min(1, dt * 5);
  state.cam.x += (tx - state.cam.x) * k;
  state.cam.y += (ty - state.cam.y) * k;
}

function render() {
  ctx.clearRect(0, 0, view.W, view.H);
  drawWorld(ctx, view, world, state);
  drawHUD(ctx, view, world, state);
}

const shotMode = applyShot(params, state, world);
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shotMode) update(dt);
  render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
