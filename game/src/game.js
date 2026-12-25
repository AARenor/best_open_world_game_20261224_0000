// game.js — the simulation: input, movement, the moonhare, petals, the
// Dawn Gate, and the Hollow Knight's watchable 700 ms hops.
import { WORLD_W, WORLD_H } from './world.js';
import { makeRng } from './rng.js';
import { sfx, ensureAudio } from './audio.js';

const TIME_LIMIT = 120;
const HOP_SECONDS = 0.7;

function freshState(world, seed) {
  return {
    seed,
    mode: 'title',
    time: 0,
    timeLeft: TIME_LIMIT,
    player: {
      x: world.start.x,
      y: world.start.y,
      facing: -Math.PI / 2,
      hp: 100,
      maxHp: 100,
      stamina: 100,
      mounted: false,
      moving: false,
    },
    petals: 0,
    collected: [],
    rival: { x: world.rivalStart.x, y: world.rivalStart.y, facing: Math.PI, hopTimer: 0, strikeFlash: 0 },
    numbers: [],
    waypoint: null,
    damageTaken: 0,
    message: '',
    messageLife: 0,
    reason: '',
    cam: null,
  };
}

export class Game {
  constructor(world, seed, shot) {
    this.world = world;
    this.seed = seed;
    this.shot = shot || null;
    this.rng = makeRng((seed * 40503 + 11) >>> 0);
    this.keys = new Set();
    this.state = freshState(world, seed);
    if (shot === 'start') this.state.mode = 'title';
    else if (shot === 'play') this.setupPlay();
    else if (shot === 'end') this.setupEnd();
    if (!shot) this.bindInput();
  }

  setupPlay() {
    const s = this.state;
    s.mode = 'play';
    s.time = 32.6;
    s.timeLeft = 87.4;
    s.player.x = 830;
    s.player.y = 640;
    s.player.facing = -2.2;
    s.player.mounted = true;
    s.player.hp = 74;
    s.player.stamina = 64;
    s.petals = 1;
    s.collected = ['mill'];
    s.damageTaken = 26;
    s.rival.x = 1060;
    s.rival.y = 800;
    s.rival.facing = -2.4;
    s.rival.hopTimer = 0.52;
    s.rival.strikeFlash = 0.22;
    s.numbers = [{ x: 1010, y: 742, life: 0.75, maxLife: 0.75, text: '-11', color: '#ff6b6b' }];
    s.message = 'Nightbloom petal taken — two remain';
    s.messageLife = 2.4;
  }

  setupEnd() {
    const s = this.state;
    s.mode = 'won';
    s.time = 78.8;
    s.timeLeft = 41.2;
    s.player.x = 2300;
    s.player.y = 360;
    s.player.facing = -0.9;
    s.player.mounted = true;
    s.player.hp = 74;
    s.petals = 3;
    s.collected = ['mill', 'grove', 'shrine'];
    s.damageTaken = 26;
    s.rival.x = 1900;
    s.rival.y = 700;
  }

  bindInput() {
    const canvas = document.getElementById('game');
    addEventListener('keydown', (e) => {
      ensureAudio();
      const k = e.key.toLowerCase();
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
      if (k === 'enter') {
        if (this.state.mode !== 'play') this.startRun();
        return;
      }
      if (k === 'e' && !this.keys.has('e') && this.state.mode === 'play') this.toggleMount();
      this.keys.add(k);
    });
    addEventListener('keyup', (e) => this.keys.delete(e.key.toLowerCase()));
    canvas.addEventListener('pointerdown', (e) => {
      ensureAudio();
      if (this.state.mode === 'title') {
        this.startRun();
        return;
      }
      if (this.state.mode !== 'play' || !this.state.cam) return;
      const cam = this.state.cam;
      const rect = canvas.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      this.state.waypoint = {
        x: (mx - cam.W / 2) / cam.zoom + cam.cx,
        y: (my - cam.H / 2) / cam.zoom + cam.cy,
      };
    });
  }

  startRun() {
    this.state = freshState(this.world, this.seed);
    this.state.mode = 'play';
    this.keys.clear();
    sfx.mount();
  }

  toggleMount() {
    const s = this.state;
    const p = s.player;
    const m = this.world.mount;
    if (!p.mounted && Math.hypot(p.x - m.x, p.y - m.y) > 90) {
      this.say("The moonhare is resting at Wayfarer's Rest");
      return;
    }
    p.mounted = !p.mounted;
    if (!p.mounted) {
      m.x = p.x + 26;
      m.y = p.y + 10;
    }
    sfx.mount();
    this.say(p.mounted ? 'Mounted the moonhare — fast, but no sprint' : 'Dismounted — Shift to sprint on foot');
  }

  say(text) {
    this.state.message = text;
    this.state.messageLife = 2.6;
  }

  update(dt) {
    const s = this.state;
    if (s.mode !== 'play') return;
    s.time += dt;
    s.timeLeft -= dt;
    if (s.timeLeft <= 0) {
      s.timeLeft = 0;
      this.lose('The night ended before the petals reached the gate.');
      return;
    }
    this.movePlayer(dt);
    this.checkPetals();
    this.checkGate();
    this.updateRival(dt);
    for (const n of s.numbers) {
      n.life -= dt;
      n.y -= 34 * dt;
    }
    s.numbers = s.numbers.filter((n) => n.life > 0);
    if (s.messageLife > 0) s.messageLife -= dt;
    if (s.rival.strikeFlash > 0) s.rival.strikeFlash -= dt;
  }

  movePlayer(dt) {
    const s = this.state;
    const p = s.player;
    const k = this.keys;
    let dx = 0;
    let dy = 0;
    if (k.has('a') || k.has('arrowleft')) dx -= 1;
    if (k.has('d') || k.has('arrowright')) dx += 1;
    if (k.has('w') || k.has('arrowup')) dy -= 1;
    if (k.has('s') || k.has('arrowdown')) dy += 1;
    if (dx === 0 && dy === 0 && s.waypoint) {
      const wx = s.waypoint.x - p.x;
      const wy = s.waypoint.y - p.y;
      const d = Math.hypot(wx, wy);
      if (d < 24) s.waypoint = null;
      else {
        dx = wx / d;
        dy = wy / d;
      }
    } else if (dx !== 0 || dy !== 0) {
      s.waypoint = null;
    }
    const len = Math.hypot(dx, dy);
    p.moving = len > 0;
    if (len > 0) {
      dx /= len;
      dy /= len;
      p.facing = Math.atan2(dy, dx);
    }
    const sprinting = !p.mounted && k.has('shift') && p.stamina > 0 && len > 0;
    let speed = p.mounted ? 330 : sprinting ? 265 : 200;
    if (this.world.inFord(p.x, p.y)) speed *= 0.55;
    if (sprinting) p.stamina = Math.max(0, p.stamina - 30 * dt);
    else p.stamina = Math.min(100, p.stamina + 16 * dt);
    if (len > 0) {
      const nx = p.x + dx * speed * dt;
      const ny = p.y + dy * speed * dt;
      if (this.free(nx, p.y)) p.x = nx;
      if (this.free(p.x, ny)) p.y = ny;
      if (p.mounted) {
        this.world.mount.x = p.x;
        this.world.mount.y = p.y;
      }
    }
    p.x = Math.max(24, Math.min(WORLD_W - 24, p.x));
    p.y = Math.max(24, Math.min(WORLD_H - 24, p.y));
  }

  free(x, y) {
    if (this.world.isWater(x, y)) return false;
    for (const t of this.world.trees) {
      const rr = t.r * 0.45 + 10;
      if ((x - t.x) * (x - t.x) + (y - t.y) * (y - t.y) < rr * rr) return false;
    }
    return true;
  }

  checkPetals() {
    const s = this.state;
    const p = s.player;
    for (const l of this.world.petals) {
      if (s.collected.includes(l.id)) continue;
      if (Math.hypot(p.x - l.x, p.y - l.y) < 52) {
        s.collected.push(l.id);
        s.petals += 1;
        sfx.chime();
        const left = 3 - s.petals;
        this.say(left > 0 ? 'Nightbloom petal taken — ' + left + ' remain' : 'All three petals! Reach the Dawn Gate');
        s.numbers.push({ x: l.x, y: l.y - 40, life: 1.1, maxLife: 1.1, text: '+1 petal', color: '#ffb3d9' });
      }
    }
  }

  checkGate() {
    const s = this.state;
    const g = this.world.gate;
    const p = s.player;
    if (Math.hypot(p.x - g.x, p.y - g.y) > 78) return;
    if (s.petals >= 3) this.win();
    else if (s.messageLife <= 0) this.say('The Dawn Gate is sealed — three petals open it');
  }

  updateRival(dt) {
    const s = this.state;
    const r = s.rival;
    const p = s.player;
    r.hopTimer += dt;
    if (r.hopTimer < HOP_SECONDS) return;
    r.hopTimer -= HOP_SECONDS;
    const hunting = s.petals > 0;
    const tx = hunting ? p.x : this.world.rivalStart.x + 110 * Math.cos(s.time * 0.6);
    const ty = hunting ? p.y : this.world.rivalStart.y + 90 * Math.sin(s.time * 0.8);
    const dx = tx - r.x;
    const dy = ty - r.y;
    const d = Math.hypot(dx, dy) || 1;
    r.facing = Math.atan2(dy, dx);
    const step = Math.min(95, d);
    r.x += (dx / d) * step;
    r.y += (dy / d) * step;
    if (hunting && d < 95) {
      const dmg = 8 + this.rng.int(0, 6);
      p.hp -= dmg;
      s.damageTaken += dmg;
      r.strikeFlash = 0.3;
      r.hopTimer = -0.7;
      s.numbers.push({ x: p.x, y: p.y - 34, life: 0.9, maxLife: 0.9, text: '-' + dmg, color: '#ff6b6b' });
      sfx.thud();
      if (p.hp <= 0) {
        p.hp = 0;
        this.lose('The Hollow Knight caught you on the road.');
      }
    }
  }

  win() {
    this.state.mode = 'won';
    sfx.win();
  }

  lose(reason) {
    this.state.mode = 'lost';
    this.state.reason = reason;
    sfx.lose();
  }
}
