// Vanta takes one observable turn every 700 ms. Damage is deterministic per turn,
// so a seed and a shot frame always produce the same numbers.
export const RIVAL_TICK = 0.7;

export function createRival(world) {
  return { x: world.rivalStart.x, y: world.rivalStart.y, hp: 100, dazed: 0, tick: 0, throwCd: 0, aim: Math.PI, bob: 0 };
}

export function updateRival(state, dt, world) {
  const r = state.rival;
  if (r.dazed > 0) {
    r.dazed -= dt;
    return;
  }
  r.tick += dt;
  r.throwCd = Math.max(0, r.throwCd - dt);
  while (r.tick >= RIVAL_TICK) {
    r.tick -= RIVAL_TICK;
    takeTurn(state, world);
    if (state.mode !== 'play') return;
  }
}

function takeTurn(state, world) {
  const r = state.rival;
  const p = state.player;
  const dx = p.x - r.x;
  const dy = p.y - r.y;
  const dist = Math.hypot(dx, dy) || 1;
  r.aim = Math.atan2(dy, dx);
  const step = Math.min(state.route === 'risky' ? 104 : 72, Math.max(0, dist - 76));
  r.x += (dx / dist) * step;
  r.y += (dy / dist) * step;
  r.bob += 1;
  state.turn += 1;
  const range = state.route === 'risky' ? 360 : 275;
  if (dist < range && r.throwCd <= 0) {
    r.throwCd = 1.4;
    const dmg = 6 + ((state.turn * 3) % 8);
    p.hp = Math.max(0, p.hp - dmg);
    p.hurtFlash = 0.35;
    state.numbers.push({ x: p.x, y: p.y - 48, text: '-' + dmg, life: 1.3, max: 1.3, color: '#ff8d7d', vy: -46 });
    if (p.hp <= 0) {
      state.mode = 'lost';
      state.reason = 'Vanta cornered the courier before the Skyhook.';
    }
  }
}
