// Movement, mouse waypoints, mounting, stamina, caches and the courier's strike.
export function createPlayer(world) {
  return {
    x: world.camp.x, y: world.camp.y, aim: -0.65,
    hp: 100, stamina: 100, mounted: false, stride: 0,
    strikeCd: 0, hurtFlash: 0, region: 'MOSSLIGHT BASIN',
  };
}

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

export function updatePlayer(state, dt, world) {
  const p = state.player;
  const k = state.keys;
  let dx = 0;
  let dy = 0;
  if (k.has('w') || k.has('arrowup')) dy -= 1;
  if (k.has('s') || k.has('arrowdown')) dy += 1;
  if (k.has('a') || k.has('arrowleft')) dx -= 1;
  if (k.has('d') || k.has('arrowright')) dx += 1;
  if (dx === 0 && dy === 0 && state.waypoint) {
    const wx = state.waypoint.x - p.x;
    const wy = state.waypoint.y - p.y;
    const wd = Math.hypot(wx, wy);
    if (wd < 30) state.waypoint = null;
    else { dx = wx / wd; dy = wy / wd; }
  }
  const len = Math.hypot(dx, dy);
  if (len > 0) {
    dx /= len; dy /= len;
    p.aim = Math.atan2(dy, dx);
    let speed = p.mounted ? (state.route === 'risky' ? 315 : 275) : (state.route === 'risky' ? 172 : 152);
    if (p.stamina <= 1) speed *= 0.58;
    if (!p.mounted && p.y < 1050 && p.x > 1850) speed *= 0.86;
    p.x = clamp(p.x + dx * speed * dt, 28, world.w - 28);
    p.y = clamp(p.y + dy * speed * dt, 28, world.h - 28);
    p.stride += dt * speed * 0.035;
  }
  if (p.mounted) {
    p.stamina = Math.max(0, p.stamina - dt * 5.5);
    state.glider.x = p.x;
    state.glider.y = p.y;
    if (p.stamina <= 0) {
      p.mounted = false;
      state.msg = 'Glider grounded — find dew or walk to recover';
      state.msgLife = 2.4;
    }
  } else {
    p.stamina = Math.min(100, p.stamina + dt * 13);
  }
  p.strikeCd = Math.max(0, p.strikeCd - dt);
  p.hurtFlash = Math.max(0, p.hurtFlash - dt);
  p.region = p.x > 1950 && p.y < 1150 ? 'FROSTGLASS RIDGE' : p.x < 1050 && p.y > 900 ? 'MOSSLIGHT BASIN' : 'AMBER STEPPE';
  for (const c of world.caches) {
    if (!c.taken && Math.hypot(p.x - c.x, p.y - c.y) < 48) {
      c.taken = true;
      state.caches += 1;
      p.stamina = Math.min(100, p.stamina + c.amount);
      p.hp = Math.min(100, p.hp + c.amount * 0.35);
      state.msg = c.kind === 'ember' ? 'Ember cache — glider surge restored' : 'Dew cache — stamina and health restored';
      state.msgLife = 2.2;
      state.numbers.push({ x: c.x, y: c.y - 28, text: '+' + c.amount, life: 1.4, max: 1.4, color: '#8ef0c0', vy: -42 });
    }
  }
}

export function toggleMount(state, world) {
  const p = state.player;
  if (p.mounted) {
    p.mounted = false;
    state.glider.x = p.x + 42;
    state.glider.y = p.y + 26;
    state.msg = 'On foot — dew caches restore stamina';
    state.msgLife = 1.8;
    return;
  }
  if (Math.hypot(p.x - state.glider.x, p.y - state.glider.y) < 110) {
    p.mounted = true;
    state.msg = 'Kite glider engaged — fast, exposed, stamina-hungry';
    state.msgLife = 2.2;
  } else {
    state.msg = 'The kite glider is back at camp';
    state.msgLife = 1.6;
  }
}

export function strike(state, world) {
  const p = state.player;
  const r = state.rival;
  if (p.strikeCd > 0 || r.dazed > 0) return;
  p.strikeCd = 0.45;
  if (Math.hypot(p.x - r.x, p.y - r.y) < 125) {
    const dmg = 12 + ((state.turn * 5) % 10);
    r.hp -= dmg;
    state.numbers.push({ x: r.x, y: r.y - 44, text: '-' + dmg, life: 1.2, max: 1.2, color: '#8ef0c0', vy: -48 });
    if (r.hp <= 0) {
      r.hp = 70;
      r.dazed = 5;
      state.msg = 'Vanta disrupted — five seconds to choose a route';
      state.msgLife = 2.4;
    }
  }
}
