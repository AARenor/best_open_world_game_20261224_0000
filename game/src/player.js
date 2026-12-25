// The courier: walking and riding the sand-strider, stamina, the strike, mounting.
export function createPlayer(world) {
  return {
    x: world.camp.x,
    y: world.camp.y,
    aim: -0.6,
    hp: 100,
    stamina: 100,
    mounted: false,
    stride: 0,
    strikeCd: 0,
    hurtFlash: 0,
  };
}

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

export function updatePlayer(state, dt, world) {
  const p = state.player;
  const k = state.keys;
  let dx = 0;
  let dy = 0;
  if (k.has('w') || k.has('arrowup')) dy -= 1;
  if (k.has('s') || k.has('arrowdown')) dy += 1;
  if (k.has('a') || k.has('arrowleft')) dx -= 1;
  if (k.has('d') || k.has('arrowright')) dx += 1;
  const len = Math.hypot(dx, dy) || 1;
  const speed = p.mounted ? 340 : 160;
  if (p.mounted) {
    p.stamina = Math.max(0, p.stamina - 6.5 * dt);
    if (p.stamina <= 0) {
      p.mounted = false;
      state.msg = 'The strider is spent — on foot!';
      state.msgLife = 2.2;
    }
  } else {
    p.stamina = Math.min(100, p.stamina + 13 * dt);
  }
  p.x = clamp(p.x + (dx / len) * speed * dt, 30, world.w - 30);
  p.y = clamp(p.y + (dy / len) * speed * dt, 30, world.h - 30);
  if (dx !== 0 || dy !== 0) p.stride += dt * (p.mounted ? 14 : 9);
  const cam = state.cam;
  const mx = (state.mouse.sx - state.view.w / 2) / cam.zoom + cam.x;
  const my = (state.mouse.sy - state.view.h / 2) / cam.zoom + cam.y;
  p.aim = Math.atan2(my - p.y, mx - p.x);
  p.strikeCd = Math.max(0, p.strikeCd - dt);
  p.hurtFlash = Math.max(0, p.hurtFlash - dt);
  if (p.mounted) {
    state.strider.x = p.x;
    state.strider.y = p.y;
  }
}

export function toggleMount(state, world) {
  const p = state.player;
  if (p.mounted) {
    p.mounted = false;
    state.msg = 'Dismounted — the strider waits here';
    state.msgLife = 2;
    return;
  }
  const d = Math.hypot(p.x - state.strider.x, p.y - state.strider.y);
  if (d < 90) {
    p.mounted = true;
    state.msg = 'Mounted — the strider flies';
    state.msgLife = 2;
  } else {
    state.msg = 'Too far from the sand-strider';
    state.msgLife = 1.6;
  }
}

export function strike(state, world) {
  const p = state.player;
  if (p.strikeCd > 0) return;
  p.strikeCd = 0.45;
  const r = state.rival;
  if (r.dazed > 0) return;
  const d = Math.hypot(p.x - r.x, p.y - r.y);
  if (d < 95) {
    const dmg = 15 + Math.floor(Math.random() * 8);
    r.hp -= dmg;
    state.numbers.push({ x: r.x, y: r.y - 40, text: '-' + dmg, life: 1.2, max: 1.2, color: '#8ef0a8', vy: -46 });
    if (r.hp <= 0) {
      r.dazed = 6;
      r.hp = 60;
      state.msg = 'The Vulture is dazed — ride!';
      state.msgLife = 2.4;
    }
  }
}
