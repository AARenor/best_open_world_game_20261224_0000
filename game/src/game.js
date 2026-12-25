// game.js — deterministic travel, deliveries, discoveries, storm and rival simulation.
import { WORLD_W, WORLD_H, byId, surfaceAt } from './world.js';
export const TIME_LIMIT = 120;
export const RIVAL_STEP = 0.7;
export const PARCEL_IDS = ['moss', 'dune', 'frost'];
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const freshState = (world) => ({
  mode: 'title', elapsed: 0, timeLeft: TIME_LIMIT, score: 0, damage: 0,
  player: { x: byId(world, 'camp').x, y: byId(world, 'camp').y, hp: 100, charge: 100, mounted: false, facing: -Math.PI / 2 },
  rival: { x: 2220, y: 1450, beat: 0 }, parcels: [], discovered: [], floaters: [],
  waypoint: null, message: 'Three relays hold the stormglass. Bring it to the Aerie.', surface: 'road', stormX: -300, sound: '',
});
export class Game {
  constructor(world, seed = 7) { this.world = world; this.seed = seed; this.keys = new Set(); this.state = freshState(world); }
  startRun() { this.state = freshState(this.world); this.state.mode = 'play'; this.state.sound = 'start'; }
  say(text) { this.state.message = text; }
  floater(text, x, y, color = '#fff3b0') { this.state.floaters.push({ text, x, y, color, life: 1.4 }); }
  setWaypoint(x, y) { this.state.waypoint = { x: clamp(x, 0, WORLD_W), y: clamp(y, 0, WORLD_H) }; this.say('Waypoint set — click open ground to auto-travel.'); }
  applyShot(shot) {
    const s = this.state, camp = byId(this.world, 'camp'), frost = byId(this.world, 'frost'), aerie = byId(this.world, 'aerie');
    if (shot === 'play') {
      s.mode = 'play'; s.elapsed = 42; s.timeLeft = 78; s.score = 1680; s.damage = 12;
      Object.assign(s.player, { x: 1500, y: 1030, mounted: true, facing: -0.7, hp: 88, charge: 64 });
      s.parcels = ['moss', 'dune']; s.discovered = ['workshop', 'spring', 'lookout'];
      Object.assign(s.rival, { x: 1770, y: 1130, beat: 0.35 });
      s.waypoint = { x: frost.x, y: frost.y }; s.surface = 'wind'; s.stormX = 2180;
      s.floaters = [{ text: '-12', x: 1710, y: 1000, color: '#ff9b8f', life: 1.2 }, { text: '+150 DISCOVERY', x: 1390, y: 900, color: '#ffe59a', life: 1.2 }];
      s.message = 'Frostglass is ahead — ride the wind lane or take the long road.';
    } else if (shot === 'end') {
      s.mode = 'won'; s.elapsed = 79; s.timeLeft = 41; s.score = 4860; s.damage = 18;
      Object.assign(s.player, { x: aerie.x, y: aerie.y, mounted: true, hp: 82, charge: 38 });
      s.parcels = [...PARCEL_IDS]; s.discovered = ['workshop', 'spring', 'lookout', 'camp']; s.stormX = 2300;
      s.message = 'All three stormglass parcels delivered. The Aerie is lit.';
    } else { s.player.x = camp.x; s.player.y = camp.y; }
  }
  update(dt) {
    const s = this.state;
    if (s.mode !== 'play') return;
    dt = Math.min(dt, 0.05); s.elapsed += dt; s.timeLeft = Math.max(0, s.timeLeft - dt);
    s.stormX = (s.elapsed * 30) % (WORLD_W + 500) - 250;
    this.movePlayer(dt); this.updateRival(dt); this.checkDiscoveries();
    s.floaters.forEach((f) => { f.life -= dt; f.y -= 24 * dt; }); s.floaters = s.floaters.filter((f) => f.life > 0);
    if (Math.abs(s.player.x - s.stormX) < 95) this.hurt(5 * dt, false);
    if (s.player.hp <= 0) { s.mode = 'lost'; s.message = 'The storm scattered the post. Press Enter to try another route.'; }
    else if (s.timeLeft <= 0) { s.mode = 'lost'; s.message = 'The storm arrived before the last delivery. Press Enter to retry.'; }
  }
  movePlayer(dt) {
    const s = this.state, p = s.player;
    let dx = (this.keys.has('KeyD') || this.keys.has('ArrowRight') ? 1 : 0) - (this.keys.has('KeyA') || this.keys.has('ArrowLeft') ? 1 : 0);
    let dy = (this.keys.has('KeyS') || this.keys.has('ArrowDown') ? 1 : 0) - (this.keys.has('KeyW') || this.keys.has('ArrowUp') ? 1 : 0);
    if (!dx && !dy && s.waypoint) {
      const wx = s.waypoint.x - p.x, wy = s.waypoint.y - p.y, d = Math.hypot(wx, wy);
      if (d > 24) { dx = wx / d; dy = wy / d; } else s.waypoint = null;
    }
    const length = Math.hypot(dx, dy); if (!length) return;
    dx /= length; dy /= length; p.facing = Math.atan2(dy, dx); s.surface = surfaceAt(this.world, p.x, p.y);
    let speed = p.mounted ? 285 : 175;
    if (s.surface === 'road') speed *= 1.15;
    if (s.surface === 'forest') speed *= 0.78;
    if (s.surface === 'wind') speed *= p.mounted && p.charge > 0 ? 1.55 : 0.9;
    if ((this.keys.has('ShiftLeft') || this.keys.has('ShiftRight')) && p.charge > 0) { speed *= 1.35; p.charge = Math.max(0, p.charge - 9 * dt); }
    if (s.surface === 'wind' && p.mounted) p.charge = Math.max(0, p.charge - 7 * dt);
    else p.charge = Math.min(100, p.charge + 2.5 * dt);
    p.x = clamp(p.x + dx * speed * dt, 18, WORLD_W - 18); p.y = clamp(p.y + dy * speed * dt, 18, WORLD_H - 18);
  }
  dash() {
    const s = this.state, p = s.player;
    if (s.mode !== 'play' || p.charge < 15) return;
    p.charge -= 15; p.x = clamp(p.x + Math.cos(p.facing) * 72, 18, WORLD_W - 18); p.y = clamp(p.y + Math.sin(p.facing) * 72, 18, WORLD_H - 18);
    this.floater('DASH', p.x, p.y - 35, '#a9f4ff'); s.sound = 'dash';
  }
  updateRival(dt) {
    const s = this.state; if (s.mode !== 'play') return;
    s.rival.beat += dt;
    while (s.rival.beat >= RIVAL_STEP) {
      s.rival.beat -= RIVAL_STEP;
      const p = s.player, r = s.rival, dx = p.x - r.x, dy = p.y - r.y, d = Math.hypot(dx, dy) || 1;
      const hidden = surfaceAt(this.world, p.x, p.y) === 'forest';
      const step = hidden ? 24 : 48; r.x += dx / d * step; r.y += dy / d * step;
      if (Math.hypot(p.x - r.x, p.y - r.y) < 95) { this.hurt(12, true); s.sound = 'hit'; }
    }
  }
  hurt(amount, number = true) {
    const s = this.state; s.player.hp = Math.max(0, s.player.hp - amount); s.damage += amount;
    if (number) this.floater('-' + Math.round(amount), s.player.x + 42, s.player.y - 88, '#ff9b8f');
  }
  checkDiscoveries() {
    const s = this.state;
    for (const place of this.world.landmarks) {
      if (['parcel', 'gate'].includes(place.type) || s.discovered.includes(place.id)) continue;
      if (Math.hypot(s.player.x - place.x, s.player.y - place.y) < 82) {
        s.discovered.push(place.id); s.score += 150; this.floater('+150 DISCOVERY', place.x, place.y - 60, '#ffe59a');
        if (place.type === 'spring') s.player.hp = Math.min(100, s.player.hp + 25);
        if (place.type === 'workshop') s.player.charge = 100;
        this.say(place.name + ' discovered — +150 route bonus.'); s.sound = 'discover';
      }
    }
  }
  interact() {
    const s = this.state; if (s.mode !== 'play') return;
    const p = s.player;
    const near = this.world.landmarks.filter((place) => Math.hypot(p.x - place.x, p.y - place.y) < 88).sort((a, b) => Math.hypot(p.x - a.x, p.y - a.y) - Math.hypot(p.x - b.x, p.y - b.y))[0];
    if (near && near.type === 'parcel' && !s.parcels.includes(near.id)) {
      s.parcels.push(near.id); s.score += 500; p.charge = Math.min(100, p.charge + 25);
      this.floater('+500 STORMGLASS', near.x, near.y - 70, '#a9f4ff'); this.say(near.name + ' packed — ' + s.parcels.length + '/3 stormglass secured.'); s.sound = 'collect'; return;
    }
    if (near && near.type === 'parcel') { this.say(near.name + ' is already packed.'); return; }
    if (near && near.type === 'gate' && s.parcels.length === 3) {
      s.mode = 'won'; s.score += Math.round(s.timeLeft) * 10 + s.player.hp * 5; this.say('All three stormglass parcels delivered. The Aerie is lit.'); s.sound = 'win'; return;
    }
    if (near && near.type === 'gate') { this.say('The Aerie needs all three stormglass parcels.'); return; }
    p.mounted = !p.mounted; this.say(p.mounted ? 'Kite-bike deployed — wind lanes are fast but drain charge.' : 'On foot — forest hides you from Vex.'); s.sound = 'mount';
  }
}
