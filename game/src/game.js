// game.js — simulation, input, quests, travel and the watchable rival.
import { WORLD_W, WORLD_H, regionAt, isWater, roadDistance, findLandmark } from './world.js';
import { makeRng } from './rng.js';
import { sfx, ensureAudio, toggleMute } from './audio.js';

export const TIME_LIMIT = 120;
export const RIVAL_STEP = 0.7;
export const BEACON_IDS = ['dawnleaf', 'sunspire', 'tideheart'];

const clamp = (value, low, high) => Math.max(low, Math.min(high, value));

export function objectiveOf(world, state) {
  const next = BEACON_IDS.find((id) => !state.collected.includes(id));
  return findLandmark(world, next || 'gate');
}

function makeParticles(world, seed) {
  const rng = makeRng((seed * 97 + 19) >>> 0);
  return Array.from({ length: 86 }, () => ({
    x: rng.range(0, WORLD_W), y: rng.range(0, WORLD_H),
    vx: rng.range(-7, 7), vy: rng.range(-12, -2),
    r: rng.range(1.5, 4.5), phase: rng.range(0, 6.28),
    color: rng.pick(['#fff1b8', '#b8fff1', '#ffd0e8', '#ffffff']),
  }));
}

function freshState(world, seed, shot) {
  const mode = shot === 'play' ? 'play' : shot === 'end' ? 'won' : 'title';
  return {
    seed, shot, mode, elapsed: 0, ambient: 0, timeLeft: TIME_LIMIT,
    score: 0, sunshards: 0, beacons: 0, collected: [], discovered: [],
    damageTaken: 0, message: 'Choose a road. The atlas is listening.', messageLife: 4,
    reason: '', waypoint: null, cameraOverride: null, springCooldown: 0,
    player: { x: 280, y: 1320, facing: -1.2, hp: 100, maxHp: 100, stamina: 100, mounted: false, hasSkiff: false, moving: false },
    rival: { x: 2110, y: 1390, clock: 0, hop: 0, facing: 0 },
    particles: makeParticles(world, seed), floaters: [],
  };
}

export class Game {
  constructor(world, seed, shot, canvas) {
    this.world = world;
    this.seed = seed;
    this.shot = shot;
    this.keys = new Set();
    this.state = freshState(world, seed, shot);
    this.lastCamera = null;
    this.viewW = 1280;
    this.viewH = 720;
    if (shot === 'play') this.setupPlay();
    if (shot === 'end') this.setupEnd();
    if (shot === 'start') this.state.cameraOverride = { x: 1200, y: 800, zoom: 0.43 };
    if (canvas) this.bindInput(canvas);
  }

  setupPlay() {
    const s = this.state;
    s.mode = 'play';
    s.elapsed = 32;
    s.timeLeft = 88;
    s.score = 1680;
    s.sunshards = 7;
    s.collected = ['dawnleaf', 'sunspire'];
    s.beacons = 2;
    s.discovered = ['village', 'arch', 'caravan'];
    s.player.x = 1060;
    s.player.y = 920;
    s.player.mounted = true;
    s.player.hasSkiff = true;
    s.player.facing = -0.45;
    s.rival.x = 1430;
    s.rival.y = 850;
    s.rival.clock = 0.42;
    s.cameraOverride = { x: 1200, y: 800, zoom: 0.72 };
    s.message = 'Sunspire synced — Tideheart is calling';
    s.messageLife = 5;
    s.floaters = [
      { x: 1390, y: 790, text: '-12', life: 1.8, color: '#ff7d7d' },
      { x: 1130, y: 850, text: '+500', life: 2.4, color: '#ffe49a' },
    ];
  }

  setupEnd() {
    const s = this.state;
    s.mode = 'won';
    s.elapsed = 79;
    s.timeLeft = 41;
    s.score = 4860;
    s.sunshards = 12;
    s.collected = [...BEACON_IDS];
    s.beacons = 3;
    s.discovered = ['village', 'arch', 'caravan', 'ruins', 'observatory', 'spring'];
    s.damageTaken = 18;
    s.player.x = 1200;
    s.player.y = 800;
    s.player.mounted = true;
    s.player.hasSkiff = true;
    s.cameraOverride = { x: 1200, y: 800, zoom: 0.62 };
    s.message = 'The Dawn Gate is awake';
    s.messageLife = 5;
    s.reason = 'All three beacons are singing. The atlas is restored.';
    s.floaters = [
      { x: 1130, y: 710, text: '+1200', life: 3, color: '#ffe49a' },
      { x: 1280, y: 730, text: 'ATLAS RESTORED', life: 3, color: '#b8fff1' },
    ];
  }

  bindInput(canvas) {
    this.canvas = canvas;
    window.addEventListener('keydown', (event) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) event.preventDefault();
      ensureAudio();
      if (event.code === 'Enter' && ['title', 'won', 'lost'].includes(this.state.mode)) {
        this.startRun();
        return;
      }
      if (event.code === 'KeyM') {
        const muted = toggleMute();
        this.say(muted ? 'Sound muted' : 'Sound on');
        return;
      }
      if (event.code === 'KeyE' && this.state.mode === 'play') {
        this.interact();
        return;
      }
      this.keys.add(event.code);
    });
    window.addEventListener('keyup', (event) => this.keys.delete(event.code));
    canvas.addEventListener('pointerdown', (event) => {
      ensureAudio();
      if (['title', 'won', 'lost'].includes(this.state.mode)) {
        this.startRun();
        return;
      }
      if (this.state.mode !== 'play') return;
      const rect = canvas.getBoundingClientRect();
      const camera = this.lastCamera || this.camera(rect.width, rect.height);
      const x = (event.clientX - rect.left - rect.width / 2) / camera.zoom + camera.x;
      const y = (event.clientY - rect.top - rect.height / 2) / camera.zoom + camera.y;
      this.state.waypoint = { x: clamp(x, 0, WORLD_W), y: clamp(y, 0, WORLD_H) };
      this.say('Waypoint marked — follow the gold thread');
    });
  }

  startRun() {
    this.state = freshState(this.world, this.seed, null);
    this.state.mode = 'play';
    this.keys.clear();
    this.say('Expedition started — reach the three beacons');
  }

  say(text) {
    this.state.message = text;
    this.state.messageLife = 3.5;
  }

  camera(W, H) {
    const s = this.state;
    if (s.cameraOverride) return s.cameraOverride;
    if (s.mode === 'title') return { x: WORLD_W / 2, y: WORLD_H / 2, zoom: Math.min(W / WORLD_W, H / WORLD_H) * 0.94 };
    const zoom = clamp(W / 1450, 0.72, 1.08);
    const halfW = W / (2 * zoom);
    const halfH = H / (2 * zoom);
    return {
      x: clamp(s.player.x, Math.min(halfW, WORLD_W / 2), Math.max(WORLD_W - halfW, WORLD_W / 2)),
      y: clamp(s.player.y, Math.min(halfH, WORLD_H / 2), Math.max(WORLD_H - halfH, WORLD_H / 2)),
      zoom,
    };
  }

  update(dt) {
    const s = this.state;
    s.ambient += dt;
    this.updateParticles(dt);
    if (s.mode !== 'play') return;
    s.elapsed += dt;
    s.timeLeft = Math.max(0, s.timeLeft - dt);
    s.messageLife = Math.max(0, s.messageLife - dt);
    s.springCooldown = Math.max(0, s.springCooldown - dt);
    this.movePlayer(dt);
    this.checkInteractions();
    this.updateRival(dt);
    for (const floater of s.floaters) floater.life -= dt;
    s.floaters = s.floaters.filter((floater) => floater.life > 0);
    if (s.timeLeft <= 0 && s.mode === 'play') this.lose('The sun set before the atlas was restored.');
  }

  updateParticles(dt) {
    for (const p of this.state.particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.y < -20) p.y = WORLD_H + 20;
      if (p.x < -20) p.x = WORLD_W + 20;
      if (p.x > WORLD_W + 20) p.x = -20;
    }
  }

  movePlayer(dt) {
    const s = this.state;
    const p = s.player;
    let dx = 0;
    let dy = 0;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) dx -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) dx += 1;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) dy -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) dy += 1;
    if (!dx && !dy && s.waypoint) {
      dx = s.waypoint.x - p.x;
      dy = s.waypoint.y - p.y;
      if (Math.hypot(dx, dy) < 26) s.waypoint = null;
    }
    const length = Math.hypot(dx, dy);
    p.moving = length > 0.01;
    if (!p.moving) {
      p.stamina = Math.min(100, p.stamina + 18 * dt);
      return;
    }
    dx /= length;
    dy /= length;
    p.facing = Math.atan2(dy, dx);
    const sprinting = !p.mounted && (this.keys.has('ShiftLeft') || this.keys.has('ShiftRight')) && p.stamina > 1;
    let speed = p.mounted ? 390 : 225;
    if (sprinting) {
      speed *= 1.48;
      p.stamina = Math.max(0, p.stamina - 30 * dt);
    } else {
      p.stamina = Math.min(100, p.stamina + 12 * dt);
    }
    if (roadDistance(this.world, p.x, p.y) < 38) speed *= 1.16;
    if (isWater(this.world, p.x, p.y)) speed *= p.mounted ? 0.74 : 0.5;
    const nx = clamp(p.x + dx * speed * dt, 18, WORLD_W - 18);
    const ny = clamp(p.y + dy * speed * dt, 18, WORLD_H - 18);
    if (this.free(nx, p.y)) p.x = nx;
    if (this.free(p.x, ny)) p.y = ny;
  }

  free(x, y) {
    return x >= 0 && x <= WORLD_W && y >= 0 && y <= WORLD_H && (this.state.player.mounted || !isWater(this.world, x, y));
  }

  nearestLandmark(radius) {
    const p = this.state.player;
    let best = null;
    let distance = radius;
    for (const landmark of this.world.landmarks) {
      const d = Math.hypot(p.x - landmark.x, p.y - landmark.y);
      if (d < distance) { best = landmark; distance = d; }
    }
    return best;
  }

  checkInteractions() {
    const s = this.state;
    const p = s.player;
    for (const landmark of this.world.landmarks) {
      if (s.discovered.includes(landmark.id)) continue;
      if (Math.hypot(p.x - landmark.x, p.y - landmark.y) < landmark.r + 32) {
        s.discovered.push(landmark.id);
        s.score += 120;
        s.sunshards += 1;
        this.say('Discovered ' + landmark.name + '  +120');
        sfx.chime();
      }
    }
    for (const id of BEACON_IDS) {
      if (s.collected.includes(id)) continue;
      const beacon = findLandmark(this.world, id);
      if (Math.hypot(p.x - beacon.x, p.y - beacon.y) < 58) this.collectBeacon(id);
    }
    const gate = findLandmark(this.world, 'gate');
    if (Math.hypot(p.x - gate.x, p.y - gate.y) < 72 && s.beacons >= 3) this.win();
    const spring = findLandmark(this.world, 'spring');
    if (s.springCooldown <= 0 && Math.hypot(p.x - spring.x, p.y - spring.y) < 62 && p.hp < p.maxHp) {
      p.hp = p.maxHp;
      p.stamina = 100;
      s.springCooldown = 4;
      this.say('Tideglass Spring restores vigor and wind');
      sfx.chime();
    }
  }

  interact() {
    const s = this.state;
    const p = s.player;
    const near = this.nearestLandmark(105);
    if (near && near.kind === 'vehicle') {
      p.mounted = !p.mounted;
      p.hasSkiff = true;
      sfx.mount();
      this.say(p.mounted ? 'Sail-skiff ready — fast over roads and water' : 'Back on foot — sprint with Shift');
      return;
    }
    if (near && near.kind === 'beacon' && !s.collected.includes(near.id)) {
      this.collectBeacon(near.id);
      return;
    }
    if (near && near.kind === 'gate') {
      if (s.beacons >= 3) this.win();
      else this.say('The Dawn Gate needs ' + (3 - s.beacons) + ' more beacon' + (s.beacons === 2 ? '' : 's'));
      return;
    }
    if (near && near.kind === 'spring') {
      p.hp = p.maxHp;
      p.stamina = 100;
      this.say('The spring refreshes your expedition');
      sfx.chime();
      return;
    }
    if (p.hasSkiff) {
      p.mounted = !p.mounted;
      sfx.mount();
      this.say(p.mounted ? 'Sail-skiff deployed' : 'Sail-skiff packed away');
      return;
    }
    this.say('Follow the gold thread or click a destination');
  }

  collectBeacon(id) {
    const s = this.state;
    if (s.collected.includes(id)) return;
    const beacon = findLandmark(this.world, id);
    s.collected.push(id);
    s.beacons = s.collected.length;
    s.score += 500;
    s.sunshards += 2;
    s.floaters.push({ x: beacon.x, y: beacon.y - 35, text: '+500', life: 2.2, color: '#ffe49a' });
    this.say(beacon.name + ' synced — ' + (3 - s.beacons) + ' remaining');
    sfx.chime();
    if (s.beacons === 3) this.say('All beacons awake — reach the Dawn Gate');
  }

  updateRival(dt) {
    const s = this.state;
    const r = s.rival;
    const p = s.player;
    r.clock += dt;
    r.hop = Math.max(0, r.hop - dt * 3.5);
    if (r.clock < RIVAL_STEP) return;
    r.clock -= RIVAL_STEP;
    const dx = p.x - r.x;
    const dy = p.y - r.y;
    const distance = Math.hypot(dx, dy) || 1;
    r.facing = Math.atan2(dy, dx);
    const hop = Math.min(128, distance);
    r.x += (dx / distance) * hop;
    r.y += (dy / distance) * hop;
    r.hop = 1;
    if (distance < 118 && s.mode === 'play') {
      const damage = 8 + ((s.elapsed * 10) % 7);
      p.hp = Math.max(0, p.hp - damage);
      s.damageTaken += damage;
      s.floaters.push({ x: p.x, y: p.y - 42, text: '-' + Math.round(damage), life: 1.25, color: '#ff7d7d' });
      this.say('Gloam stalker strikes — keep moving');
      sfx.thud();
      if (p.hp <= 0) this.lose('The Gloam stalker caught your expedition.');
    }
  }

  win() {
    const s = this.state;
    if (s.mode !== 'play') return;
    s.mode = 'won';
    s.score += Math.floor(s.timeLeft) * 12;
    s.reason = 'All three beacons are singing. The atlas is restored.';
    s.message = 'Atlas restored';
    s.messageLife = 5;
    sfx.win();
  }

  lose(reason) {
    const s = this.state;
    if (s.mode !== 'play') return;
    s.mode = 'lost';
    s.reason = reason;
    s.message = 'Expedition ended';
    s.messageLife = 5;
    sfx.lose();
  }

  prompt() {
    const s = this.state;
    const near = this.nearestLandmark(105);
    if (near && near.kind === 'vehicle') return 'E  ·  ' + (s.player.mounted ? 'dismount sail-skiff' : 'board sail-skiff');
    if (near && near.kind === 'beacon' && !s.collected.includes(near.id)) return 'E  ·  sync ' + near.name;
    if (near && near.kind === 'gate') return s.beacons >= 3 ? 'E  ·  open the Dawn Gate' : 'Dawn Gate  ·  ' + s.beacons + ' / 3 beacons';
    if (near && near.kind === 'spring') return 'E  ·  restore vigor at the spring';
    if (s.player.hasSkiff) return 'E  ·  ' + (s.player.mounted ? 'dismount' : 'deploy sail-skiff') + '   ·   click to steer';
    return 'Click to set a waypoint   ·   Shift to sprint   ·   find the skiff dock';
  }
}
