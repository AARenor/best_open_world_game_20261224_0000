// The Cinder Jackal, a rival rider: one action every 700 ms, each blow with its damage number,
// so a turn can be watched instead of resolving in a single frame.
import { WORLD_W, WORLD_H } from './world.js';

export const RIVAL_TICK_MS = 700;

export function updateRival(state, world, dt) {
  const r = state.rival;
  r.timer += dt * 1000;
  while (r.timer >= RIVAL_TICK_MS) {
    r.timer -= RIVAL_TICK_MS;
    rivalAction(state);
  }
  for (const n of state.numbers) {
    n.life -= dt;
    n.y -= 30 * dt;
  }
  state.numbers = state.numbers.filter((n) => n.life > 0);
}

function rivalAction(state) {
  const r = state.rival, p = state.player;
  if (state.mode !== 'play') return;
  if (r.dazed > 0) {
    r.dazed--;
    if (r.dazed === 0) r.hp = 60;
    return;
  }
  const d = Math.hypot(p.x - r.x, p.y - r.y) || 1;
  if (d < 95) {
    // one blow per tick, with its damage number floating up
    const dmg = 6 + Math.floor(state.rand() * 7);
    p.hp = Math.max(0, p.hp - dmg);
    state.numbers.push({ x: p.x, y: p.y - 34, text: '-' + dmg, life: 1.1, color: '#ff7b7b' });
    state.sfx('hit');
    if (p.hp <= 0) state.mode = 'lost';
    return;
  }
  // otherwise one step per tick toward the player, quicker when they carry shards
  const speed = state.shardsTaken > 0 ? 58 : 30;
  r.x = Math.max(20, Math.min(WORLD_W - 20, r.x + ((p.x - r.x) / d) * speed));
  r.y = Math.max(20, Math.min(WORLD_H - 20, r.y + ((p.y - r.y) / d) * speed));
}

export function playerStrike(state) {
  const r = state.rival, p = state.player;
  if (state.mode !== 'play' || p.strikeCd > 0) return;
  p.strikeCd = 0.45;
  state.sfx('strike');
  const d = Math.hypot(p.x - r.x, p.y - r.y);
  if (d < 130 && r.dazed <= 0) {
    const dmg = 13 + Math.floor(state.rand() * 8);
    r.hp -= dmg;
    state.numbers.push({ x: r.x, y: r.y - 40, text: '-' + dmg, life: 1.0, color: '#8ef0a8' });
    if (r.hp <= 0) {
      r.dazed = 12;
      r.hp = 0;
      state.numbers.push({ x: r.x, y: r.y - 62, text: 'Jackal dazed!', life: 1.6, color: '#ffd27a' });
    }
  }
}
