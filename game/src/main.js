// main.js — offline browser entrypoint, input, audio and reproducible shot queries.
import { makeWorld } from './world.js';
import { Game } from './game.js';
import { draw } from './render.js';
const canvas = document.querySelector('#game');
const ctx = canvas.getContext('2d');
const status = document.querySelector('#status');
const params = new URLSearchParams(location.search);
const seedParam = params.get('seed'), parsedSeed = Number(seedParam);
const seed = seedParam !== null && Number.isFinite(parsedSeed) ? parsedSeed : 7;
const requestedShot = params.get('shot');
const shot = ['start', 'play', 'end'].includes(requestedShot) ? requestedShot : null;
const world = makeWorld(seed);
const game = new Game(world, seed);
if (shot) game.applyShot(shot);
let camera = { x: 0, y: 0 }, last = performance.now(), painted = 0, audio = null, lastSound = '', muted = false;
function resize() { canvas.width = innerWidth; canvas.height = innerHeight; }
addEventListener('resize', resize); resize();
function tone(kind) {
  if (muted || kind === lastSound) return; lastSound = kind;
  if (!kind || shot) return;
  try {
    audio ||= new (window.AudioContext || window.webkitAudioContext)();
    const oscillator = audio.createOscillator(), gain = audio.createGain(), now = audio.currentTime;
    oscillator.type = kind === 'hit' ? 'sawtooth' : 'sine'; oscillator.frequency.setValueAtTime(kind === 'win' ? 660 : kind === 'collect' ? 520 : 280, now); gain.gain.setValueAtTime(0.035, now); gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16); oscillator.connect(gain); gain.connect(audio.destination); oscillator.start(now); oscillator.stop(now + 0.17);
  } catch { audio = null; }
}
function begin() { game.startRun(); lastSound = ''; tone('start'); }
addEventListener('keydown', (event) => {
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) event.preventDefault();
  if (event.code === 'Enter' && ['title', 'won', 'lost'].includes(game.state.mode)) { begin(); return; }
  if (event.repeat) return;
  if (event.code === 'KeyE') game.interact();
  if (event.code === 'Space') game.dash();
  if (event.code === 'KeyM') { muted = !muted; game.say(muted ? 'Sound muted.' : 'Sound on.'); return; }
  game.keys.add(event.code);
});
addEventListener('keyup', (event) => game.keys.delete(event.code));
canvas.addEventListener('pointerdown', (event) => {
  if (['title', 'won', 'lost'].includes(game.state.mode)) { begin(); return; }
  const rect = canvas.getBoundingClientRect();
  game.setWaypoint((event.clientX - rect.left) + camera.x, (event.clientY - rect.top) + camera.y); tone('mount');
});
canvas.addEventListener('contextmenu', (event) => { event.preventDefault(); game.state.waypoint = null; });
window.tidebound = { game, world };
function frame(now) {
  const dt = Math.min(0.05, Math.max(0, (now - last) / 1000)); last = now;
  if (!shot) game.update(dt);
  const t = shot ? { start: 3, play: 12, end: 5 }[shot] : game.state.elapsed;
  const view = { ctx, canvas, world, game, state: game.state, t, W: canvas.width, H: canvas.height, camera };
  camera = draw(view); tone(game.state.sound);
  status.textContent = game.state.mode + ' · beacons ' + game.state.beacons.length + '/3 · score ' + game.state.score;
  painted += 1; if (shot && painted >= 2) window.__shotReady = true;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
