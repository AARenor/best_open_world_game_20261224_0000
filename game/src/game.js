// game.js — deterministic travel, beacon circuit, discoveries and rival simulation.
import { WORLD_W, WORLD_H, byId, surfaceAt } from './world.js';
export const TIME_LIMIT = 120;
export const RIVAL_STEP = 0.7;
export const BEACON_IDS = ['west', 'east', 'south'];
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const freshState = (world) => ({
  mode: 'title', elapsed: 0, timeLeft: TIME_LIMIT, score: 0, damage: 0,
  player: { x: byId(world, 'haven').x, y: byId(world, 'haven').y, hp: 100, energy: 100, mounted: false, facing: -Math.PI / 2 },
  rival: { x: 2470, y: 1570, beat: 0 }, beacons: [], discovered: [], floaters: [],
  waypoint: null, message: 'Light three sky beacons, then return to the Dawn Gate.', surface: 'road', sound: '',
});
export class Game {
  constructor(world, seed = 7) { this.world = world; this.seed = seed; this.keys = new Set(); this.state = freshState(world); }
  startRun() { this.state = freshState(this.world); this.state.mode = 'play'; this.state.sound = 'start'; }
  say(text) { this.state.message = text; }
  floater(text, x, y, color = '#fff0a6') { this.state.floaters.push({ text, x, y, color, life: 1.5 }); }
  setWaypoint(x, y) { this.state.waypoint = { x: clamp(x, 0, WORLD_W), y: clamp(y, 0, WORLD_H) }; this.say('Waypoint set — click open water or ground to auto-travel.'); }
  applyShot(shot) {
    const s = this.state, haven = byId(this.world, 'haven'), south = byId(this.world, 'south'), gate = byId(this.world, 'gate');
    if (shot === 'play') {
      s.mode = 'play'; s.elapsed = 38; s.timeLeft = 82; s.score = 2380; s.damage = 10;
      Object.assign(s.player, { x: 1570, y: 1050, mounted: true, facing: -0.65, hp: 86, energy: 68 });
      s.beacons = ['west', 'east']; s.discovered = ['workshop', 'spring', 'lookout'];
      Object.assign(s.rival, { x: 1930, y: 1190, beat: 0.35 });
      s.waypoint = { x: south.x, y: south.y }; s.surface = 'water';
      s.floaters = [{ text: '-10', x: 1880, y: 1080, color: '#ff9b9b', life: 1.2 }, { text: '+175 DISCOVERY', x: 1450, y: 880, color: '#ffe59a', life: 1.2 }];
      s.message = 'Tide Beacon ahead — skiff over the glass or take the long road.';
    } else if (shot === 'end') {
      s.mode = 'won'; s.elapsed = 74; s.timeLeft = 46; s.score = 6240; s.damage = 16;
      Object.assign(s.player, { x: gate.x, y: gate.y, mounted: true, hp: 84, energy: 42 });
      s.beacons = [...BEACON_IDS]; s.discovered = ['workshop', 'spring', 'lookout', 'village', 'ruins'];
      s.message = 'The Dawn Circuit is complete. Every beacon is burning.';
    } else { s.player.x = haven.x; s.player.y = haven.y; }
  }
  update(dt) {
    const s = this.state;
    if (s.mode !== 'play') return;
    dt = Math.min(dt, 0.05); s.elapsed += dt; s.timeLeft = Math.max(0, s.timeLeft - dt);
    this.movePlayer(dt); this.updateRival(dt); this.checkDiscoveries();
    s.floaters.forEach((f) => { f.life -= dt; f.y -= 25 * dt; }); s.floaters = s.floaters.filter((f) => f.life > 0);
    if (s.player.hp <= 0) { s.mode = 'lost'; s.message = 'The rival scattered your chart. Press Enter to try another route.'; }
    else if (s.timeLeft <= 0) { s.mode = 'lost'; s.message = 'The tide turned before the circuit closed. Press Enter to retry.'; }
  }
  movePlayer(dt) {
    const s = this.state, p = s.player;
    let dx = (this.keys.has('KeyD') || this.keys.has('ArrowRight') ? 1 : 0) - (this.keys.has('KeyA') || this.keys.has('ArrowLeft') ? 1 : 0);
    let dy = (this.keys.has('KeyS') || this.keys.has('ArrowDown') ? 1 : 0) - (this.keys.has('KeyW') || this.keys.has('ArrowUp') ? 1 : 0);
    if (!dx && !dy && s.waypoint) {
      const wx = s.waypoint.x - p.x, wy = s.waypoint.y - p.y, d = Math.hypot(wx, wy);
      if (d > 25) { dx = wx / d; dy = wy / d; } else s.waypoint = null;
    }
    const length = Math.hypot(dx, dy); if (!length) return;
    dx /= length; dy /= length; p.facing = Math.atan2(dy, dx); s.surface = surfaceAt(this.world, p.x, p.y);
    let speed = p.mounted ? 390 : 230;
    if (s.surface === 'road') speed *= 1.18;
    if (s.surface === 'forest') speed *= p.mounted ? 0.72 : 0.82;
    if (s.surface === 'water') speed *= p.mounted ? 1.42 : 0.42;
    if ((this.keys.has('ShiftLeft') || this.keys.has('ShiftRight')) && p.energy > 0) { speed *= 1.32; p.energy = Math.max(0, p.energy - 10 * dt); }
    if (s.surface === 'water' && p.mounted) p.energy = Math.max(0, p.energy - 5 * dt);
    else p.energy = Math.min(100, p.energy + 3 * dt);
    p.x = clamp(p.x + dx * speed * dt, 18, WORLD_W - 18); p.y = clamp(p.y + dy * speed * dt, 18, WORLD_H - 18);
  }
  dash() {
    const s = this.state, p = s.player;
    if (s.mode !== 'play' || p.energy < 15) return;
    p.energy -= 15; p.x = clamp(p.x + Math.cos(p.facing) * 82, 18, WORLD_W - 18); p.y = clamp(p.y + Math.sin(p.facing) * 82, 18, WORLD_H - 18);
    this.floater('DASH', p.x, p.y - 38, '#a9f4ff'); s.sound = 'dash';
  }
  updateRival(dt) {
    const s = this.state; if (s.mode !== 'play') return;
    s.rival.beat += dt;
    while (s.rival.beat >= RIVAL_STEP) {
      s.rival.beat -= RIVAL_STEP;
      const p = s.player, r = s.rival, dx = p.x - r.x, dy = p.y - r.y, d = Math.hypot(dx, dy) || 1;
      const hidden = surfaceAt(this.world, p.x, p.y) === 'forest';
      const step = hidden ? 22 : 46; r.x += dx / d * step; r.y += dy / d * step;
      if (Math.hypot(p.x - r.x, p.y - r.y) < 92) { this.hurt(10, true); s.sound = 'hit'; }
    }
  }
  hurt(amount, number = true) {
    const s = this.state; s.player.hp = Math.max(0, s.player.hp - amount); s.damage += amount;
    if (number) this.floater('-' + Math.round(amount), s.player.x + 44, s.player.y - 88, '#ff9b9b');
  }
  checkDiscoveries() {
    const s = this.state;
    for (const place of this.world.landmarks) {
      if (['beacon', 'gate', 'haven'].includes(place.type) || s.discovered.includes(place.id)) continue;
      if (Math.hypot(s.player.x - place.x, s.player.y - place.y) < 86) {
        s.discovered.push(place.id); s.score += 175; this.floater('+175 DISCOVERY', place.x, place.y - 62, '#ffe59a');
        if (place.type === 'spring') s.player.hp = Math.min(100, s.player.hp + 25);
        if (place.type === 'workshop') s.player.energy = 100;
        this.say(place.name + ' charted — +175 discovery bonus.'); s.sound = 'discover';
      }
    }
  }
  interact() {
    const s = this.state; if (s.mode !== 'play') return;
    const p = s.player;
    const near = this.world.landmarks.filter((place) => Math.hypot(p.x - place.x, p.y - place.y) < 94).sort((a, b) => Math.hypot(p.x - a.x, p.y - a.y) - Math.hypot(p.x - b.x, p.y - b.y))[0];
    if (near && near.type === 'beacon' && !s.beacons.includes(near.id)) {
      s.beacons.push(near.id); s.score += 600; p.energy = Math.min(100, p.energy + 25);
      this.floater('+600 BEACON', near.x, near.y - 72, '#a9f4ff'); this.say(near.name + ' lit — ' + s.beacons.length + '/3 beacons burning.'); s.sound = 'collect'; return;
    }
    if (near && near.type === 'beacon') { this.say(near.name + ' is already lit.'); return; }
    if (near && near.type === 'gate' && s.beacons.length === 3) {
      s.mode = 'won'; s.score += Math.round(s.timeLeft) * 10 + s.player.hp * 5; this.say('The Dawn Circuit is complete. Every beacon is burning.'); s.sound = 'win'; return;
    }
    if (near && near.type === 'gate') { this.say('The Dawn Gate needs all three beacon flames.'); return; }
    p.mounted = !p.mounted; this.say(p.mounted ? 'Sail-skiff deployed — water is fast but drains energy.' : 'On foot — forest hides you from the rival.'); s.sound = 'mount';
  }
}
