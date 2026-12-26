// game.js — deterministic expedition simulation, discoveries, travel and rival turns.
import { WORLD_W, WORLD_H, byId, clamp, distance, regionAt, surfaceAt } from './world.js';
export const TIME_LIMIT = 120;
export const RIVAL_STEP = 0.7;
export const BEACON_IDS = ['west', 'east', 'south'];
const freshState = (world) => ({
  mode: 'title', shot: null, elapsed: 0, timeLeft: TIME_LIMIT, score: 0, damage: 0,
  player: { x: byId(world, 'haven').x, y: byId(world, 'haven').y, hp: 100, energy: 100, mounted: false, facing: -Math.PI / 2, dash: 0 },
  skiff: { x: byId(world, 'skiff').x, y: byId(world, 'skiff').y },
  rival: { x: 2140, y: 760, hp: 100, timer: 0, step: 0, facing: Math.PI },
  activated: [], discovered: [], taken: [], floaters: [], waypoint: null,
  message: 'Light three beacons, then return to the High Aerie.', sound: '', region: 'MOSSWIND', mouse: { x: 0, y: 0 },
});
export class Game {
  constructor(world, seed = 7) { this.world = world; this.seed = seed; this.state = freshState(world); this.keys = new Set(); }
  startRun() {
    this.state = freshState(this.world); this.state.mode = 'play'; this.keys.clear();
    this.state.message = 'Find the Kestrel skiff · E to ride · follow the gold roads.'; this.state.sound = 'start';
  }
  setWaypoint(x, y) {
    if (this.state.mode !== 'play') return;
    this.state.waypoint = { x: clamp(x, 20, WORLD_W - 20), y: clamp(y, 20, WORLD_H - 20) };
    this.state.message = 'Waypoint set · click elsewhere to choose another route.';
  }
  update(dt) {
    const s = this.state;
    if (s.mode !== 'play' || dt <= 0) return;
    s.elapsed += dt; s.timeLeft = Math.max(0, s.timeLeft - dt);
    if (s.timeLeft <= 0) { s.mode = 'lost'; s.message = 'The light faded · press Enter to try another route.'; return; }
    this.updatePlayer(dt); this.updateRival(dt); this.updateFloaters(dt); this.checkDiscoveries();
  }
  updatePlayer(dt) {
    const s = this.state, p = s.player;
    let dx = 0, dy = 0;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) dx -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) dx += 1;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) dy -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) dy += 1;
    if (!dx && !dy && s.waypoint) {
      const d = distance(p, s.waypoint);
      if (d < 24) s.waypoint = null;
      else { dx = (s.waypoint.x - p.x) / d; dy = (s.waypoint.y - p.y) / d; }
    }
    const length = Math.hypot(dx, dy);
    if (length > 0) {
      dx /= length; dy /= length; p.facing = Math.atan2(dy, dx);
      const surface = surfaceAt(this.world, p.x, p.y);
      let speed = p.mounted ? 285 : 145;
      if (surface === 'road') speed *= 1.12;
      if (surface === 'water') speed *= p.mounted ? 1.18 : 0.58;
      if ((this.keys.has('ShiftLeft') || this.keys.has('ShiftRight')) && p.energy > 0) { speed *= 1.32; p.energy = Math.max(0, p.energy - 10 * dt); }
      else p.energy = Math.min(100, p.energy + 3 * dt);
      p.x = clamp(p.x + dx * speed * dt, 18, WORLD_W - 18); p.y = clamp(p.y + dy * speed * dt, 18, WORLD_H - 18);
      if (p.mounted) { s.skiff.x = p.x; s.skiff.y = p.y; }
    }
    p.dash = Math.max(0, p.dash - dt); s.region = regionAt(this.world, p.x, p.y).name;
  }
  updateRival(dt) {
    const s = this.state, r = s.rival, p = s.player, d = distance(r, p);
    if (d > 115) {
      const speed = Math.min(128, 78 + r.step * 2) * (p.mounted ? 1.12 : 1);
      r.facing = Math.atan2(p.y - r.y, p.x - r.x); r.x += Math.cos(r.facing) * speed * dt; r.y += Math.sin(r.facing) * speed * dt;
    }
    r.timer += dt;
    while (r.timer >= RIVAL_STEP && s.mode === 'play') {
      r.timer -= RIVAL_STEP; r.step += 1;
      if (distance(r, p) < 235) this.hurt(3 + (r.step % 3));
    }
  }
  hurt(amount) {
    const s = this.state, p = s.player;
    p.hp = Math.max(0, p.hp - amount); s.damage += amount; s.sound = 'hit';
    s.floaters.push({ text: '-' + amount, x: p.x, y: p.y - 34, life: 1.15, color: '#ff8f8f', size: 22 });
    if (p.hp <= 0) { s.mode = 'lost'; s.message = 'The rival scattered your courier · press Enter to retry.'; }
  }
  updateFloaters(dt) {
    const s = this.state;
    s.floaters.forEach((f) => { f.life -= dt; f.y -= 20 * dt; }); s.floaters = s.floaters.filter((f) => f.life > 0);
  }
  checkDiscoveries() {
    const s = this.state, p = s.player;
    for (const id of BEACON_IDS) {
      const place = byId(this.world, id);
      if (!s.activated.includes(id) && distance(p, place) < 64) this.activate(id);
    }
    for (const supply of this.world.supplies) {
      if (!s.taken.includes(supply.id) && distance(p, supply) < 38) {
        s.taken.push(supply.id); s.score += 50;
        if (supply.kind === 'heart') p.hp = Math.min(100, p.hp + 22); else p.energy = Math.min(100, p.energy + 30);
        s.floaters.push({ text: '+50', x: supply.x, y: supply.y - 20, life: 1.2, color: '#ffe29a', size: 18 }); s.sound = 'collect';
      }
    }
    for (const id of ['observatory', 'grove']) {
      const place = byId(this.world, id);
      if (!s.discovered.includes(id) && distance(p, place) < 72) this.discover(id);
    }
    if (s.activated.length === BEACON_IDS.length && distance(p, byId(this.world, 'aerie')) < 86) this.win();
  }
  activate(id) {
    const s = this.state; if (s.activated.includes(id)) return;
    const place = byId(this.world, id); s.activated.push(id); s.score += 250; s.sound = 'collect';
    s.floaters.push({ text: '+250', x: place.x, y: place.y - 58, life: 1.5, color: place.color, size: 24 });
    s.message = place.name + ' is singing · ' + (3 - s.activated.length) + ' beacons remain.';
  }
  discover(id) {
    const s = this.state; if (s.discovered.includes(id)) return;
    const place = byId(this.world, id); s.discovered.push(id); s.score += 150; s.player.energy = 100; s.sound = 'collect';
    s.floaters.push({ text: 'DISCOVERY +150', x: place.x, y: place.y - 54, life: 1.8, color: '#d8b4fe', size: 18 });
    s.message = place.name + ' added to your atlas · energy restored.';
  }
  interact() {
    const s = this.state; if (s.mode === 'title') { this.startRun(); return; }
    if (s.mode !== 'play') return;
    const p = s.player;
    if (distance(p, s.skiff) < 105) {
      p.mounted = !p.mounted; s.sound = 'start';
      s.message = p.mounted ? 'Kestrel skiff ready · fast over water and roads.' : 'On foot · discoveries restore energy.';
      if (!p.mounted) { s.skiff.x = p.x + 42; s.skiff.y = p.y + 20; } return;
    }
    for (const id of BEACON_IDS) if (distance(p, byId(this.world, id)) < 100) { this.activate(id); return; }
    for (const id of ['observatory', 'grove']) if (distance(p, byId(this.world, id)) < 105) { this.discover(id); return; }
    if (distance(p, byId(this.world, 'aerie')) < 110 && s.activated.length === 3) { this.win(); return; }
    s.message = 'Move closer to a landmark · click the map to set a waypoint.';
  }
  dash() {
    const s = this.state, p = s.player;
    if (s.mode !== 'play' || p.energy < 18 || p.dash > 0) return;
    p.energy -= 18; p.dash = 0.25; p.x = clamp(p.x + Math.cos(p.facing) * 105, 18, WORLD_W - 18); p.y = clamp(p.y + Math.sin(p.facing) * 105, 18, WORLD_H - 18);
    s.floaters.push({ text: 'DASH', x: p.x, y: p.y - 38, life: 0.7, color: '#a5f3fc', size: 17 }); s.sound = 'start';
  }
  win() {
    const s = this.state; if (s.mode !== 'play') return;
    s.mode = 'won'; s.score += Math.round(s.timeLeft * 5); s.sound = 'win'; s.message = 'The Skyroad is restored · every region can hear the beacons.';
  }
  objective() {
    const s = this.state;
    if (s.mode === 'won') return 'SKYROAD RESTORED';
    if (s.mode === 'lost') return 'EXPEDITION LOST';
    if (s.activated.length < 3) return 'Light the beacons · ' + (3 - s.activated.length) + ' remaining';
    return 'Return to the High Aerie';
  }
  applyShot(shot) {
    this.startRun(); const s = this.state; s.shot = shot;
    if (shot === 'start') {
      s.mode = 'title'; s.message = 'A courier. Three silent beacons. One road through the clouds.';
    } else if (shot === 'play') {
      s.activated = ['west']; s.discovered = ['observatory']; s.taken = ['supply-0']; s.score = 530; s.elapsed = 36; s.timeLeft = 84;
      Object.assign(s.player, { x: 1130, y: 850, hp: 82, energy: 64, mounted: true, facing: -0.42 }); Object.assign(s.skiff, { x: 1130, y: 850 });
      Object.assign(s.rival, { x: 1370, y: 740, timer: 0.42, step: 4 }); s.waypoint = { x: 1980, y: 330 };
      s.floaters = [{ text: '-4', x: 1130, y: 790, life: 1.1, color: '#ff8f8f', size: 22 }, { text: '+150', x: 820, y: 430, life: 1.4, color: '#d8b4fe', size: 18 }];
      s.message = 'Sunspill Beacon · follow the amber road or cut through the river.'; s.region = 'MOSSWIND';
    } else if (shot === 'end') {
      s.mode = 'won'; s.activated = [...BEACON_IDS]; s.discovered = ['observatory', 'grove']; s.score = 1840; s.elapsed = 78; s.timeLeft = 42; s.damage = 12;
      Object.assign(s.player, { x: 1200, y: 760, hp: 88, energy: 70, mounted: false, facing: -Math.PI / 2 }); Object.assign(s.skiff, { x: 1260, y: 820 });
      Object.assign(s.rival, { x: 1500, y: 930, timer: 0.2, step: 8 }); s.region = 'STORMGARDEN';
      s.floaters = [{ text: 'SKYROAD RESTORED', x: 1200, y: 650, life: 2, color: '#fff0b0', size: 25 }]; s.message = 'All three beacons are singing · expedition complete.';
    }
  }
}
