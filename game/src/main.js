// main.js — boot: parse the query, build the world and terrain, run the loop.
import { generateWorld } from './world.js';
import { buildTerrain, drawWorld } from './render.js';
import { drawHud } from './hud.js';
import { Game } from './game.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const seed = Math.abs(parseInt(params.get('seed') || '7', 10)) || 7;
const shot = params.get('shot');
const world = generateWorld(seed);
const terrain = buildTerrain(world);
const game = new Game(world, seed, shot);
const status = document.getElementById('status');

window.lanternwake = {
  game,
  world,
  get state() {
    return game.state;
  },
};

function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
addEventListener('resize', resize);
resize();

const frozenT = { start: 3.0, play: 12.0, end: 5.0 }[shot] ?? 3.0;
let last = performance.now();

function frame(now) {
  const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
  last = now;
  if (!shot) game.update(dt);
  const t = shot ? frozenT : game.state.time;
  const view = { ctx, canvas, world, terrain, game, state: game.state, t, W: canvas.width, H: canvas.height };
  drawWorld(view);
  drawHud(view);
  status.textContent = game.state.mode + ' petals ' + game.state.petals;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
