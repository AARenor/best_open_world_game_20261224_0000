// main.js — boot, deterministic screenshot scenes and the single animation loop.
import { generateWorld } from './world.js';
import { buildTerrain, drawWorld } from './render.js';
import { drawHud } from './hud.js';
import { Game } from './game.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const params = new URLSearchParams(window.location.search);
const requestedSeed = Number.parseInt(params.get('seed') || '7', 10);
const seed = Number.isFinite(requestedSeed) ? Math.abs(requestedSeed) || 7 : 7;
const requestedShot = params.get('shot');
const shot = ['start', 'play', 'end'].includes(requestedShot) ? requestedShot : null;
const world = generateWorld(seed);
const terrain = buildTerrain(world);
const game = new Game(world, seed, shot, canvas);

window.solstice = { game, world, terrain, seed, shot };
window.__shotReady = false;

function resize() {
  canvas.width = Math.max(320, window.innerWidth);
  canvas.height = Math.max(240, window.innerHeight);
  game.viewW = canvas.width;
  game.viewH = canvas.height;
}
window.addEventListener('resize', resize);
resize();

const frozenTime = { start: 3.0, play: 12.0, end: 5.0 };
let last = performance.now();
let painted = 0;

function frame(now) {
  const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
  last = now;
  if (!shot) game.update(dt);
  game.viewW = canvas.width;
  game.viewH = canvas.height;
  const t = shot ? frozenTime[shot] : game.state.ambient;
  const view = { ctx, canvas, world, terrain, game, state: game.state, t, W: canvas.width, H: canvas.height };
  drawWorld(view);
  drawHud(view);
  status.textContent = game.state.mode + ' · beacons ' + game.state.beacons + ' · score ' + game.state.score;
  painted += 1;
  if (shot && painted >= 2) window.__shotReady = true;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
