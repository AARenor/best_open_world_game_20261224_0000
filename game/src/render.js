// render.js — all drawing: the pre-rendered terrain, the world frame,
// entities, particles, labels and the night lighting.
import { WORLD_W, WORLD_H, REGIONS } from './world.js';
import { makeRng } from './rng.js';

export function buildTerrain(world) {
  const cv = document.createElement('canvas');
  cv.width = WORLD_W;
  cv.height = WORLD_H;
  const g = cv.getContext('2d');
  g.fillStyle = '#0a1420';
  g.fillRect(0, 0, WORLD_W, WORLD_H);

  // regions with soft noise blobs
  REGIONS.forEach((reg, idx) => {
    g.fillStyle = reg.ground;
    g.fillRect(reg.x, reg.y, reg.w, reg.h);
    const rng = makeRng((world.seed * 97 + idx * 13 + 5) >>> 0);
    for (let i = 0; i < 240; i++) {
      const x = reg.x + rng.range(0, reg.w);
      const y = reg.y + rng.range(0, reg.h);
      const r = rng.range(40, 150);
      g.globalAlpha = 0.16;
      g.fillStyle = rng.next() < 0.5 ? reg.accent : '#0d1a26';
      g.beginPath();
      g.arc(x, y, r, 0, Math.PI * 2);
      g.fill();
    }
    g.globalAlpha = 1;
  });

  // roads: dashed earth tracks between landmarks
  g.lineCap = 'round';
  for (const road of world.roads) {
    g.strokeStyle = 'rgba(122,100,66,0.55)';
    g.lineWidth = 7;
    g.setLineDash([16, 13]);
    g.beginPath();
    road.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.stroke();
    g.setLineDash([]);
  }

  // the river with banks and ripples
  const riverPath = () => {
    g.beginPath();
    for (let y = -20; y <= WORLD_H + 20; y += 40) {
      const x = world.riverX(y);
      if (y === -20) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
  };
  riverPath();
  g.strokeStyle = '#0b1c2c';
  g.lineWidth = world.riverHalf * 2 + 26;
  g.stroke();
  riverPath();
  g.strokeStyle = '#16324a';
  g.lineWidth = world.riverHalf * 2;
  g.stroke();
  riverPath();
  g.strokeStyle = 'rgba(38,84,116,0.8)';
  g.lineWidth = world.riverHalf;
  g.stroke();
  const rrng = makeRng((world.seed * 31 + 7) >>> 0);
  g.strokeStyle = 'rgba(150,200,230,0.35)';
  g.lineWidth = 2;
  for (let y = 40; y < WORLD_H; y += 74) {
    const x = world.riverX(y) + rrng.range(-40, 40);
    g.beginPath();
    g.moveTo(x - 16, y);
    g.lineTo(x + 16, y + rrng.range(-4, 4));
    g.stroke();
  }

  // crossings: the stone bridge and the reed ford
  for (const c of world.crossings) {
    if (c.kind === 'bridge') {
      g.fillStyle = '#6a5842';
      g.fillRect(c.x - c.w / 2, c.y - c.h / 2, c.w, c.h);
      g.strokeStyle = '#4a3c2c';
      g.lineWidth = 3;
      for (let x = c.x - c.w / 2 + 10; x < c.x + c.w / 2; x += 14) {
        g.beginPath();
        g.moveTo(x, c.y - c.h / 2);
        g.lineTo(x, c.y + c.h / 2);
        g.stroke();
      }
      g.strokeStyle = '#8a7a5e';
      g.lineWidth = 6;
      g.beginPath();
      g.moveTo(c.x - c.w / 2, c.y - c.h / 2);
      g.lineTo(c.x + c.w / 2, c.y - c.h / 2);
      g.stroke();
      g.beginPath();
      g.moveTo(c.x - c.w / 2, c.y + c.h / 2);
      g.lineTo(c.x + c.w / 2, c.y + c.h / 2);
      g.stroke();
    } else {
      g.fillStyle = 'rgba(46,96,124,0.85)';
      g.fillRect(c.x - c.w / 2, c.y - c.h / 2, c.w, c.h);
      g.fillStyle = '#8a97a0';
      for (let i = 0; i < 5; i++) {
        g.beginPath();
        g.ellipse(c.x - c.w / 2 + 18 + i * ((c.w - 36) / 4), c.y + (i % 2 ? 14 : -12), 13, 9, 0, 0, Math.PI * 2);
        g.fill();
      }
      g.strokeStyle = '#3f6b45';
      g.lineWidth = 3;
      for (let i = 0; i < 14; i++) {
        const x = c.x - c.w / 2 + (i * c.w) / 13;
        g.beginPath();
        g.moveTo(x, c.y - c.h / 2);
        g.lineTo(x + 4, c.y - c.h / 2 - 16);
        g.stroke();
        g.beginPath();
        g.moveTo(x, c.y + c.h / 2);
        g.lineTo(x - 4, c.y + c.h / 2 + 16);
        g.stroke();
      }
    }
  }

  // marsh ember cracks and vents
  g.lineCap = 'round';
  for (const pts of world.cracks) {
    g.strokeStyle = 'rgba(255,122,44,0.8)';
    g.lineWidth = 3;
    g.shadowColor = '#ff7a2c';
    g.shadowBlur = 12;
    g.beginPath();
    pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.stroke();
  }
  g.shadowBlur = 0;
  for (const e of world.embers) {
    const grad = g.createRadialGradient(e.x, e.y, 0, e.x, e.y, e.r * 4);
    grad.addColorStop(0, 'rgba(255,150,70,0.55)');
    grad.addColorStop(1, 'rgba(255,120,40,0)');
    g.fillStyle = grad;
    g.beginPath();
    g.arc(e.x, e.y, e.r * 4, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#ffb066';
    g.beginPath();
    g.arc(e.x, e.y, e.r * 0.5, 0, Math.PI * 2);
    g.fill();
  }

  // trees
  for (const t of world.trees) {
    g.fillStyle = 'rgba(0,0,0,0.38)';
    g.beginPath();
    g.ellipse(t.x + 10, t.y + 12, t.r * 0.95, t.r * 0.5, 0, 0, Math.PI * 2);
    g.fill();
    if (t.dead) {
      g.strokeStyle = '#4a3b32';
      g.lineWidth = 5;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(t.x, t.y + 8);
      g.lineTo(t.x, t.y - t.r);
      g.stroke();
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(t.x, t.y - t.r * 0.5);
      g.lineTo(t.x - t.r * 0.6, t.y - t.r * 0.9);
      g.stroke();
      g.beginPath();
      g.moveTo(t.x, t.y - t.r * 0.7);
      g.lineTo(t.x + t.r * 0.6, t.y - t.r * 1.1);
      g.stroke();
    } else {
      const region = world.regionAt(t.x, t.y);
      const dark = region.kind === 'forest' ? '#16302a' : '#1e3a28';
      const mid = region.kind === 'forest' ? '#24463a' : '#2c5238';
      const light = region.kind === 'forest' ? '#2f5a48' : '#3a6a48';
      g.fillStyle = '#3a2c22';
      g.fillRect(t.x - 4, t.y - 2, 8, t.r * 0.55);
      g.fillStyle = dark;
      g.beginPath();
      g.arc(t.x - t.r * 0.45, t.y - t.r * 0.15, t.r * 0.72, 0, Math.PI * 2);
      g.fill();
      g.beginPath();
      g.arc(t.x + t.r * 0.45, t.y - t.r * 0.2, t.r * 0.66, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = mid;
      g.beginPath();
      g.arc(t.x, t.y - t.r * 0.35, t.r * 0.85, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = light;
      g.globalAlpha = 0.5;
      g.beginPath();
      g.arc(t.x - t.r * 0.25, t.y - t.r * 0.6, t.r * 0.4, 0, Math.PI * 2);
      g.fill();
      g.globalAlpha = 1;
    }
  }

  // glowcap mushrooms and meadow flowers
  for (const m of world.glowcaps) {
    g.strokeStyle = '#c8e6d0';
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(m.x, m.y + 4);
    g.lineTo(m.x, m.y - m.r * 0.6);
    g.stroke();
    g.fillStyle = '#7ef0c8';
    g.shadowColor = '#7ef0c8';
    g.shadowBlur = 16;
    g.beginPath();
    g.arc(m.x, m.y - m.r * 0.7, m.r * 0.75, Math.PI, 0);
    g.fill();
    g.shadowBlur = 0;
    g.fillStyle = '#d8fff0';
    g.beginPath();
    g.arc(m.x - m.r * 0.2, m.y - m.r * 0.9, m.r * 0.16, 0, Math.PI * 2);
    g.fill();
  }
  for (const f of world.flowers) {
    g.fillStyle = f.c;
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2;
      g.beginPath();
      g.arc(f.x + Math.cos(a) * 3.4, f.y + Math.sin(a) * 3.4, 2.4, 0, Math.PI * 2);
      g.fill();
    }
    g.fillStyle = '#ffd98a';
    g.beginPath();
    g.arc(f.x, f.y, 1.8, 0, Math.PI * 2);
    g.fill();
  }

  // landmark structures
  for (const l of world.landmarks) drawLandmark(g, l);
  return cv;
}

function drawLandmark(g, l) {
  const x = l.x;
  const y = l.y;
  switch (l.id) {
    case 'camp': {
      g.fillStyle = '#8a6a4a';
      g.beginPath();
      g.moveTo(x - 34, y + 18);
      g.lineTo(x, y - 30);
      g.lineTo(x + 34, y + 18);
      g.closePath();
      g.fill();
      g.strokeStyle = '#5a4330';
      g.lineWidth = 3;
      g.stroke();
      g.fillStyle = '#2a1c12';
      g.beginPath();
      g.moveTo(x - 10, y + 18);
      g.lineTo(x, y - 6);
      g.lineTo(x + 10, y + 18);
      g.closePath();
      g.fill();
      const grad = g.createRadialGradient(x + 52, y + 8, 0, x + 52, y + 8, 46);
      grad.addColorStop(0, 'rgba(255,170,80,0.8)');
      grad.addColorStop(1, 'rgba(255,140,60,0)');
      g.fillStyle = grad;
      g.beginPath();
      g.arc(x + 52, y + 8, 46, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#ffcf8a';
      g.beginPath();
      g.arc(x + 52, y + 8, 7, 0, Math.PI * 2);
      g.fill();
      break;
    }
    case 'mill': {
      g.fillStyle = '#6a5a4a';
      g.fillRect(x - 45, y - 30, 90, 62);
      g.fillStyle = '#4a3a2e';
      g.beginPath();
      g.moveTo(x - 54, y - 30);
      g.lineTo(x, y - 66);
      g.lineTo(x + 54, y - 30);
      g.closePath();
      g.fill();
      g.fillStyle = '#241a12';
      g.fillRect(x - 12, y + 6, 24, 26);
      g.strokeStyle = '#8a7a5a';
      g.lineWidth = 6;
      g.beginPath();
      g.arc(x + 62, y + 6, 24, 0, Math.PI * 2);
      g.stroke();
      g.lineWidth = 3;
      for (let k = 0; k < 4; k++) {
        const a = (k / 4) * Math.PI;
        g.beginPath();
        g.moveTo(x + 62 - Math.cos(a) * 24, y + 6 - Math.sin(a) * 24);
        g.lineTo(x + 62 + Math.cos(a) * 24, y + 6 + Math.sin(a) * 24);
        g.stroke();
      }
      break;
    }
    case 'oak': {
      g.fillStyle = 'rgba(0,0,0,0.4)';
      g.beginPath();
      g.ellipse(x + 16, y + 20, 100, 46, 0, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#3a2c22';
      g.fillRect(x - 16, y - 40, 32, 74);
      g.fillStyle = '#0e1a14';
      g.beginPath();
      g.ellipse(x, y + 22, 13, 18, 0, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#1e3a28';
      g.beginPath();
      g.arc(x - 52, y - 52, 56, 0, Math.PI * 2);
      g.fill();
      g.beginPath();
      g.arc(x + 52, y - 58, 50, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#2c5238';
      g.beginPath();
      g.arc(x, y - 84, 66, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#3a6a48';
      g.globalAlpha = 0.55;
      g.beginPath();
      g.arc(x - 20, y - 110, 30, 0, Math.PI * 2);
      g.fill();
      g.globalAlpha = 1;
      break;
    }
    case 'waystones': {
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI * 2;
        const sx = x + Math.cos(a) * 56;
        const sy = y + Math.sin(a) * 56;
        g.save();
        g.translate(sx, sy);
        g.rotate(a + Math.PI / 2);
        g.fillStyle = '#7a8494';
        g.fillRect(-9, -24, 18, 44);
        g.fillStyle = '#9aa8bc';
        g.fillRect(-9, -24, 18, 8);
        g.restore();
      }
      const grad = g.createRadialGradient(x, y, 0, x, y, 40);
      grad.addColorStop(0, 'rgba(140,200,255,0.5)');
      grad.addColorStop(1, 'rgba(120,180,255,0)');
      g.fillStyle = grad;
      g.beginPath();
      g.arc(x, y, 40, 0, Math.PI * 2);
      g.fill();
      break;
    }
    case 'grove': {
      for (let k = 0; k < 7; k++) {
        const a = (k / 7) * Math.PI * 2;
        const mx = x + Math.cos(a) * 62;
        const my = y + Math.sin(a) * 62;
        const r = 20 + (k % 3) * 5;
        g.strokeStyle = '#c8e6d0';
        g.lineWidth = 5;
        g.beginPath();
        g.moveTo(mx, my + 8);
        g.lineTo(mx, my - r * 0.5);
        g.stroke();
        g.fillStyle = '#7ef0c8';
        g.shadowColor = '#7ef0c8';
        g.shadowBlur = 26;
        g.beginPath();
        g.arc(mx, my - r * 0.6, r * 0.8, Math.PI, 0);
        g.fill();
        g.shadowBlur = 0;
      }
      break;
    }
    case 'chapel': {
      g.fillStyle = '#5a6470';
      g.fillRect(x - 60, y - 20, 46, 54);
      g.fillRect(x + 14, y - 34, 46, 68);
      g.fillStyle = '#39424e';
      g.fillRect(x - 60, y - 26, 46, 8);
      g.fillRect(x + 14, y - 40, 46, 8);
      g.strokeStyle = '#5a6470';
      g.lineWidth = 10;
      g.lineCap = 'round';
      g.beginPath();
      g.arc(x - 6, y + 6, 30, Math.PI * 0.9, Math.PI * 1.9);
      g.stroke();
      g.fillStyle = '#4a525e';
      g.beginPath();
      g.ellipse(x + 40, y + 44, 16, 8, 0.4, 0, Math.PI * 2);
      g.fill();
      break;
    }
    case 'shrine': {
      g.fillStyle = '#4a3a3a';
      g.fillRect(x - 40, y + 10, 80, 18);
      g.fillRect(x - 30, y - 6, 60, 18);
      g.fillStyle = '#2a2020';
      g.fillRect(x - 14, y - 26, 28, 22);
      const grad = g.createRadialGradient(x, y - 34, 0, x, y - 34, 60);
      grad.addColorStop(0, 'rgba(255,160,70,0.9)');
      grad.addColorStop(1, 'rgba(255,120,40,0)');
      g.fillStyle = grad;
      g.beginPath();
      g.arc(x, y - 34, 60, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#ffd98a';
      g.beginPath();
      g.arc(x, y - 34, 9, 0, Math.PI * 2);
      g.fill();
      break;
    }
    case 'watch': {
      g.fillStyle = '#5a4a3a';
      g.fillRect(x - 20, y - 70, 40, 100);
      g.fillStyle = '#6a5a46';
      g.fillRect(x - 30, y - 84, 60, 16);
      g.fillStyle = '#3a2e24';
      g.beginPath();
      g.moveTo(x - 34, y - 84);
      g.lineTo(x, y - 116);
      g.lineTo(x + 34, y - 84);
      g.closePath();
      g.fill();
      g.strokeStyle = '#8a7a5e';
      g.lineWidth = 3;
      for (let k = 0; k < 5; k++) {
        g.beginPath();
        g.moveTo(x - 14, y - 60 + k * 18);
        g.lineTo(x + 14, y - 60 + k * 18);
        g.stroke();
      }
      break;
    }
    case 'gate': {
      const grad = g.createRadialGradient(x, y - 30, 0, x, y - 30, 120);
      grad.addColorStop(0, 'rgba(255,214,130,0.75)');
      grad.addColorStop(1, 'rgba(255,190,90,0)');
      g.fillStyle = grad;
      g.beginPath();
      g.arc(x, y - 30, 120, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#8a7a5a';
      g.fillRect(x - 62, y - 96, 26, 130);
      g.fillRect(x + 36, y - 96, 26, 130);
      g.fillStyle = '#a8946e';
      g.fillRect(x - 68, y - 104, 38, 14);
      g.fillRect(x + 30, y - 104, 38, 14);
      g.fillRect(x - 62, y - 112, 124, 16);
      g.fillStyle = '#6a5c42';
      g.fillRect(x - 80, y + 34, 160, 14);
      g.fillRect(x - 92, y + 48, 184, 12);
      break;
    }
    default:
      break;
  }
}

export function objectiveOf(world, state) {
  if (state.petals >= 3) return world.gate;
  let best = null;
  let bd = Infinity;
  for (const l of world.petals) {
    if (state.collected.includes(l.id)) continue;
    const d = Math.hypot(l.x - state.player.x, l.y - state.player.y);
    if (d < bd) {
      bd = d;
      best = l;
    }
  }
  return best;
}

export function drawWorld(view) {
  const { ctx, world, terrain, state, t, W, H } = view;
  const p = state.player;
  let zoom = 1;
  let cx = p.x;
  let cy = p.y;
  if (state.mode === 'title') {
    zoom = Math.min(W / (WORLD_W + 260), H / (WORLD_H + 260));
    cx = WORLD_W / 2;
    cy = WORLD_H / 2;
  } else if (state.mode === 'won') {
    zoom = 0.95;
  }
  const halfW = W / 2 / zoom;
  const halfH = H / 2 / zoom;
  cx = WORLD_W * zoom <= W ? WORLD_W / 2 : Math.max(halfW, Math.min(WORLD_W - halfW, cx));
  cy = WORLD_H * zoom <= H ? WORLD_H / 2 : Math.max(halfH, Math.min(WORLD_H - halfH, cy));
  state.cam = { cx, cy, zoom, W, H };

  ctx.fillStyle = '#050d18';
  ctx.fillRect(0, 0, W, H);
  ctx.save();
  ctx.translate(W / 2, H / 2);
  ctx.scale(zoom, zoom);
  ctx.translate(-cx, -cy);
  ctx.drawImage(terrain, 0, 0);

  // route line to the current objective
  if (state.mode === 'play' || state.mode === 'won') {
    const obj = objectiveOf(world, state);
    if (obj) {
      ctx.strokeStyle = 'rgba(255,214,130,0.6)';
      ctx.lineWidth = 3.5;
      ctx.setLineDash([14, 11]);
      ctx.lineDashOffset = -t * 30;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(obj.x, obj.y);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.lineDashOffset = 0;
    }
  }

  // uncollected petals
  for (const l of world.petals) {
    if (state.collected.includes(l.id)) continue;
    drawPetal(ctx, l.x, l.y - 6, t);
  }

  // the moonhare when it is not being ridden
  if (!p.mounted) drawHare(ctx, world.mount.x, world.mount.y, t);

  drawRival(ctx, state, t);
  drawPlayer(ctx, p, t);

  // fireflies
  for (const f of world.fireflies) {
    const fx = f.x + 34 * Math.sin(t * f.speed + f.phase);
    const fy = f.y + 22 * Math.cos(t * f.speed * 0.7 + f.phase * 1.3);
    ctx.globalAlpha = 0.35 + 0.65 * Math.abs(Math.sin(t * 1.7 + f.phase));
    ctx.fillStyle = '#ffe9a0';
    ctx.shadowColor = '#ffe9a0';
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.arc(fx, fy, 2.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.shadowBlur = 0;
  ctx.globalAlpha = 1;

  // floating damage numbers
  ctx.textAlign = 'center';
  for (const n of state.numbers) {
    const rise = (1 - n.life / n.maxLife) * 46;
    ctx.globalAlpha = Math.min(1, n.life * 2.2);
    ctx.font = '700 26px system-ui, sans-serif';
    ctx.lineWidth = 5;
    ctx.strokeStyle = 'rgba(10,6,14,0.9)';
    ctx.strokeText(n.text, n.x, n.y - rise);
    ctx.fillStyle = n.color;
    ctx.fillText(n.text, n.x, n.y - rise);
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'left';
  ctx.restore();

  // night lighting, in screen space
  const sx = (x) => (x - cx) * zoom + W / 2;
  const sy = (y) => (y - cy) * zoom + H / 2;
  const dark = state.mode === 'won' ? 0.16 : state.mode === 'title' ? 0.3 : 0.38;
  ctx.fillStyle = 'rgba(2,6,18,' + dark + ')';
  ctx.fillRect(0, 0, W, H);
  ctx.globalCompositeOperation = 'lighter';
  const glow = (x, y, r, rgb, alpha) => {
    const gx = sx(x);
    const gy = sy(y);
    if (gx < -r || gy < -r || gx > W + r || gy > H + r) return;
    const grad = ctx.createRadialGradient(gx, gy, 0, gx, gy, r);
    grad.addColorStop(0, 'rgba(' + rgb + ',' + alpha + ')');
    grad.addColorStop(1, 'rgba(' + rgb + ',0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(gx, gy, r, 0, Math.PI * 2);
    ctx.fill();
  };
  glow(p.x, p.y, 300, '255,198,120', 0.32);
  for (const l of world.petals) {
    if (state.collected.includes(l.id)) continue;
    glow(l.x, l.y, 150 + 20 * Math.sin(t * 3), '255,150,210', 0.3);
  }
  glow(world.gate.x, world.gate.y, 260, '255,210,120', state.petals >= 3 ? 0.5 : 0.3);
  glow(state.rival.x, state.rival.y, 170, '255,60,70', 0.22);
  if (!p.mounted) glow(world.mount.x, world.mount.y, 90, '200,220,255', 0.18);
  if (state.mode === 'won') {
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, 'rgba(255,160,90,0.28)');
    grad.addColorStop(1, 'rgba(255,120,60,0.05)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);
  }
  ctx.globalCompositeOperation = 'source-over';

  // vignette
  const vig = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.42, W / 2, H / 2, Math.max(W, H) * 0.75);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(0,0,0,0.5)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, W, H);

  drawLabels(ctx, view, sx, sy, zoom);
}

function drawLabels(ctx, view, sx, sy, zoom) {
  const { world, state, W, H } = view;
  ctx.textAlign = 'center';
  if (state.mode === 'title') {
    for (const reg of REGIONS) {
      const x = sx(reg.x + reg.w / 2);
      const y = sy(reg.y + reg.h / 2);
      if (x < -200 || x > W + 200 || y < -100 || y > H + 100) continue;
      ctx.font = '800 34px system-ui, sans-serif';
      ctx.fillStyle = 'rgba(190,215,240,0.4)';
      ctx.fillText(reg.name.toUpperCase(), x, y);
    }
  }
  for (const l of world.landmarks) {
    const x = sx(l.x);
    const y = sy(l.y) + l.r * zoom + 18;
    if (x < -120 || x > W + 120 || y < -40 || y > H + 40) continue;
    const done = state.collected.includes(l.id);
    const color =
      l.kind === 'petal' ? (done ? '#7a8a99' : '#ffb3d9')
      : l.kind === 'goal' ? '#ffd98a'
      : l.kind === 'start' ? '#a8e6a0'
      : '#c8d8e8';
    ctx.font = '600 15px system-ui, sans-serif';
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(6,10,20,0.85)';
    const label = done ? l.name + ' (taken)' : l.name;
    ctx.strokeText(label, x, y);
    ctx.fillStyle = color;
    ctx.fillText(label, x, y);
  }
  ctx.textAlign = 'left';
}

function drawPetal(ctx, x, y, t) {
  const pulse = 1 + 0.08 * Math.sin(t * 3);
  const beam = ctx.createLinearGradient(x, y - 170, x, y);
  beam.addColorStop(0, 'rgba(255,170,220,0)');
  beam.addColorStop(1, 'rgba(255,170,220,' + (0.28 + 0.1 * Math.sin(t * 3)) + ')');
  ctx.fillStyle = beam;
  ctx.fillRect(x - 13, y - 170, 26, 170);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(pulse, pulse);
  ctx.fillStyle = '#ffb3d9';
  ctx.shadowColor = '#ff9ad0';
  ctx.shadowBlur = 24;
  for (let k = 0; k < 6; k++) {
    ctx.save();
    ctx.rotate((k / 6) * Math.PI * 2 + t * 0.4);
    ctx.beginPath();
    ctx.ellipse(0, -13, 6.5, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#fff6c8';
  ctx.beginPath();
  ctx.arc(0, 0, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawHare(ctx, x, y, t) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(4, 16, 30, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8e4d8';
  ctx.strokeStyle = '#23232e';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.ellipse(0, 4, 27, 15, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(20, -6, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.save();
  ctx.translate(16, -14);
  ctx.rotate(-0.5 + 0.08 * Math.sin(t * 2));
  ctx.beginPath();
  ctx.ellipse(0, -12, 4.5, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  ctx.save();
  ctx.translate(24, -13);
  ctx.rotate(0.25 + 0.08 * Math.sin(t * 2 + 1));
  ctx.beginPath();
  ctx.ellipse(0, -12, 4.5, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  ctx.strokeStyle = '#23232e';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(-16, 14);
  ctx.lineTo(-20, 24);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(12, 14);
  ctx.lineTo(16, 24);
  ctx.stroke();
  ctx.fillStyle = '#fff8ec';
  ctx.beginPath();
  ctx.arc(-26, 0, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#23232e';
  ctx.beginPath();
  ctx.arc(24, -8, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawPlayer(ctx, p, t) {
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.beginPath();
  ctx.ellipse(3, p.mounted ? 12 : 14, 16, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  if (p.mounted) drawHare(ctx, 0, 2, t);
  const bob = p.moving ? Math.sin(t * 10) * 1.5 : 0;
  ctx.translate(0, bob - (p.mounted ? 16 : 0));
  ctx.fillStyle = '#2f6f6a';
  ctx.strokeStyle = '#12211f';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(0, -16);
  ctx.quadraticCurveTo(15, -6, 12, 14);
  ctx.quadraticCurveTo(0, 20, -12, 14);
  ctx.quadraticCurveTo(-15, -6, 0, -16);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#3f8f88';
  ctx.beginPath();
  ctx.arc(0, -14, 8.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#e8d8b8';
  ctx.beginPath();
  ctx.arc(0, -13, 5, 0, Math.PI * 2);
  ctx.fill();
  const lx = Math.cos(p.facing) * 15;
  const ly = Math.sin(p.facing) * 15 - 2;
  ctx.strokeStyle = '#12211f';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -2);
  ctx.lineTo(lx, ly);
  ctx.stroke();
  ctx.fillStyle = '#ffd98a';
  ctx.shadowColor = '#ffc46e';
  ctx.shadowBlur = 18;
  ctx.beginPath();
  ctx.arc(lx, ly, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.restore();
}

function drawRival(ctx, state, t) {
  const r = state.rival;
  ctx.save();
  ctx.translate(r.x, r.y);
  const aura = ctx.createRadialGradient(0, 0, 0, 0, 0, 70);
  aura.addColorStop(0, 'rgba(255,50,60,' + (0.22 + 0.1 * Math.sin(t * 4)) + ')');
  aura.addColorStop(1, 'rgba(255,50,60,0)');
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(0, 0, 70, 0, Math.PI * 2);
  ctx.fill();
  if (state.mode === 'play' && r.hopTimer > 0.45) {
    ctx.strokeStyle = 'rgba(255,80,90,' + (r.hopTimer - 0.45) * 1.4 + ')';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([8, 8]);
    ctx.beginPath();
    ctx.arc(0, 0, 95, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.beginPath();
  ctx.ellipse(3, 20, 17, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1a1420';
  ctx.strokeStyle = '#4a2a3a';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(0, -26);
  ctx.lineTo(13, -8);
  ctx.lineTo(9, 2);
  ctx.lineTo(15, 20);
  ctx.lineTo(4, 14);
  ctx.lineTo(0, 22);
  ctx.lineTo(-5, 13);
  ctx.lineTo(-15, 20);
  ctx.lineTo(-9, 1);
  ctx.lineTo(-13, -8);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#241a2e';
  ctx.beginPath();
  ctx.arc(0, -24, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ff4048';
  ctx.shadowColor = '#ff4048';
  ctx.shadowBlur = 12;
  ctx.beginPath();
  ctx.arc(-3.5, -25, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(3.5, -25, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  if (r.strikeFlash > 0) {
    ctx.strokeStyle = 'rgba(255,90,90,' + r.strikeFlash * 3 + ')';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(0, 0, 42, r.facing - 0.7, r.facing + 0.7);
    ctx.stroke();
  }
  ctx.restore();
}
