// Drawing the valley: terrain, the old road, landmarks, riders, embers and floating damage numbers.
import { CELL, WORLD_W, WORLD_H } from './world.js';

const COLORS = { grass: '#2f4f3e', forest: '#254433', water: '#1e3d63', rock: '#4b4b57' };

export function drawWorld(ctx, view, world, state) {
  const W = view.W, H = view.H, cam = view.cam;
  ctx.save();
  ctx.translate(W / 2, H / 2);
  ctx.scale(cam.zoom, cam.zoom);
  ctx.translate(-cam.x, -cam.y);

  const halfW = W / 2 / cam.zoom, halfH = H / 2 / cam.zoom;
  const c0 = Math.max(0, Math.floor((cam.x - halfW) / CELL) - 1);
  const c1 = Math.min(world.cols - 1, Math.ceil((cam.x + halfW) / CELL) + 1);
  const r0 = Math.max(0, Math.floor((cam.y - halfH) / CELL) - 1);
  const r1 = Math.min(world.rows - 1, Math.ceil((cam.y + halfH) / CELL) + 1);
  for (let r = r0; r <= r1; r++) {
    for (let c = c0; c <= c1; c++) {
      ctx.fillStyle = COLORS[world.terrain[r][c]] || COLORS.grass;
      ctx.fillRect(c * CELL, r * CELL, CELL + 1, CELL + 1);
    }
  }
  // lake shimmer
  ctx.strokeStyle = 'rgba(120,180,255,0.16)';
  ctx.lineWidth = 2;
  for (let r = r0; r <= r1; r++) {
    for (let c = c0; c <= c1; c++) {
      if (world.terrain[r][c] !== 'water') continue;
      const t = state.time * 0.6 + c * 0.7 + r * 1.3;
      ctx.beginPath();
      ctx.moveTo(c * CELL + 6, r * CELL + CELL / 2 + Math.sin(t) * 5);
      ctx.lineTo(c * CELL + CELL - 6, r * CELL + CELL / 2 + Math.sin(t + 1) * 5);
      ctx.stroke();
    }
  }
  // the old road
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  world.road.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  ctx.strokeStyle = '#6f5a3e';
  ctx.lineWidth = 30;
  ctx.stroke();
  ctx.strokeStyle = '#9c7f57';
  ctx.lineWidth = 20;
  ctx.stroke();
  // trees and rocks
  for (const t of world.trees) drawTree(ctx, t);
  for (const r of world.rocks) drawRock(ctx, r);
  // landmarks, each with its name
  for (const l of world.landmarks) drawLandmark(ctx, l, state, cam.zoom);
  // ember shards still waiting
  for (const s of world.shards) if (!s.taken) drawShard(ctx, s, state.time);
  // Ashmane, waiting by the road
  if (!state.player.mounted) drawHorse(ctx, state.horse.x, state.horse.y, state.time);
  // the Cinder Jackal and the player
  drawRider(ctx, state.rival.x, state.rival.y, { cloak: '#3a2430', scarf: '#c0392b', horse: true, time: state.time, bob: state.time * 6, aim: 0 });
  drawRider(ctx, state.player.x, state.player.y, { cloak: '#2e5d8a', scarf: '#f0c05a', horse: state.player.mounted, time: state.time, bob: state.player.bob, aim: state.player.aim });
  // floating damage numbers
  for (const n of state.numbers) drawNumber(ctx, n, cam.zoom);
  // drifting embers
  ctx.fillStyle = 'rgba(255,190,120,0.45)';
  for (let i = 0; i < 26; i++) {
    const x = (i * 197 + state.time * 12) % WORLD_W;
    const y = (i * 331 + Math.sin(state.time + i) * 40 + WORLD_H) % WORLD_H;
    ctx.fillRect(x, y, 3, 3);
  }
  ctx.restore();
}

function label(ctx, text, x, y, zoom, color) {
  const size = Math.max(12, 13 / zoom);
  ctx.font = '600 ' + size + 'px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.lineWidth = size * 0.3;
  ctx.strokeStyle = 'rgba(10,14,20,0.85)';
  ctx.strokeText(text, x, y);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

function drawTree(ctx, t) {
  const s = t.s;
  ctx.fillStyle = '#3a2c1e';
  ctx.fillRect(t.x - 3 * s, t.y - 4 * s, 6 * s, 10 * s);
  ctx.fillStyle = '#1d3a2a';
  ctx.beginPath();
  ctx.moveTo(t.x, t.y - 34 * s);
  ctx.lineTo(t.x - 13 * s, t.y - 2 * s);
  ctx.lineTo(t.x + 13 * s, t.y - 2 * s);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#26493a';
  ctx.beginPath();
  ctx.moveTo(t.x, t.y - 24 * s);
  ctx.lineTo(t.x - 10 * s, t.y + 2 * s);
  ctx.lineTo(t.x + 10 * s, t.y + 2 * s);
  ctx.closePath();
  ctx.fill();
}

function drawRock(ctx, r) {
  ctx.fillStyle = '#5a5a66';
  ctx.beginPath();
  ctx.ellipse(r.x, r.y, 10 * r.s, 7 * r.s, 0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#6e6e7c';
  ctx.beginPath();
  ctx.ellipse(r.x - 2 * r.s, r.y - 2 * r.s, 6 * r.s, 4 * r.s, 0.4, 0, Math.PI * 2);
  ctx.fill();
}

function house(ctx, x, y, w, h) {
  ctx.fillStyle = '#c9b28a';
  ctx.fillRect(x, y - h, w, h);
  ctx.fillStyle = '#8a4b3a';
  ctx.beginPath();
  ctx.moveTo(x - 5, y - h);
  ctx.lineTo(x + w / 2, y - h - 16);
  ctx.lineTo(x + w + 5, y - h);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#5a4632';
  ctx.fillRect(x + w / 2 - 5, y - 14, 10, 14);
}

function tower(ctx, x, y, w, h, broken) {
  ctx.fillStyle = '#6b6f7d';
  ctx.fillRect(x, y - h, w, h);
  ctx.fillStyle = '#7d8190';
  if (broken) {
    ctx.beginPath();
    ctx.moveTo(x, y - h);
    ctx.lineTo(x + w * 0.4, y - h - 12);
    ctx.lineTo(x + w * 0.7, y - h + 4);
    ctx.lineTo(x + w, y - h - 8);
    ctx.lineTo(x + w, y - h);
    ctx.closePath();
    ctx.fill();
  } else {
    for (let i = 0; i < 3; i++) ctx.fillRect(x + i * (w / 3), y - h - 8, w / 6, 8);
  }
  ctx.fillStyle = '#2c2f38';
  ctx.fillRect(x + w / 2 - 4, y - h + 14, 8, 12);
}

function drawLandmark(ctx, l, state, zoom) {
  const t = state.time;
  ctx.save();
  ctx.translate(l.x, l.y);
  if (l.kind === 'village') {
    house(ctx, -46, -6, 44, 30);
    house(ctx, 6, -18, 50, 34);
    house(ctx, -14, 26, 40, 26);
    ctx.fillStyle = '#8d99ae';
    ctx.beginPath();
    ctx.arc(52, 30, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#6b5a3e';
    ctx.lineWidth = 3;
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.moveTo(-70 + i * 12, 52);
      ctx.lineTo(-70 + i * 12, 64);
      ctx.stroke();
    }
  } else if (l.kind === 'mill') {
    ctx.fillStyle = '#d8cbb0';
    ctx.fillRect(-16, -52, 32, 56);
    ctx.fillStyle = '#8a4b3a';
    ctx.beginPath();
    ctx.moveTo(-22, -52);
    ctx.lineTo(0, -70);
    ctx.lineTo(22, -52);
    ctx.closePath();
    ctx.fill();
    ctx.save();
    ctx.translate(0, -56);
    ctx.rotate(t * 0.9);
    ctx.fillStyle = '#e8dcc0';
    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI / 2);
      ctx.fillRect(-3, -34, 6, 34);
    }
    ctx.restore();
  } else if (l.kind === 'stones') {
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      const sx = Math.cos(a) * 46, sy = Math.sin(a) * 30;
      ctx.fillStyle = '#7d7f8c';
      ctx.beginPath();
      ctx.roundRect(sx - 7, sy - 30, 14, 32, 4);
      ctx.fill();
      ctx.fillStyle = '#9a9cab';
      ctx.fillRect(sx - 7, sy - 30, 5, 32);
    }
    ctx.fillStyle = '#5f6170';
    ctx.beginPath();
    ctx.ellipse(0, 6, 16, 9, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (l.kind === 'lighthouse') {
    ctx.fillStyle = '#e8e4d8';
    ctx.beginPath();
    ctx.moveTo(-14, 8);
    ctx.lineTo(-9, -64);
    ctx.lineTo(9, -64);
    ctx.lineTo(14, 8);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#c0392b';
    ctx.fillRect(-12, -20, 24, 10);
    ctx.fillRect(-10.5, -44, 21, 9);
    ctx.fillStyle = '#2c3e50';
    ctx.fillRect(-11, -76, 22, 12);
    ctx.fillStyle = '#ffd27a';
    ctx.fillRect(-7, -73, 14, 7);
    const a = t * 0.7;
    const grad = ctx.createLinearGradient(0, -70, Math.cos(a) * 150, -70 + Math.sin(a) * 150);
    grad.addColorStop(0, 'rgba(255,220,150,0.5)');
    grad.addColorStop(1, 'rgba(255,220,150,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(0, -70);
    ctx.lineTo(Math.cos(a - 0.12) * 170, -70 + Math.sin(a - 0.12) * 170);
    ctx.lineTo(Math.cos(a + 0.12) * 170, -70 + Math.sin(a + 0.12) * 170);
    ctx.closePath();
    ctx.fill();
  } else if (l.kind === 'ruin') {
    tower(ctx, -40, 0, 26, 74, true);
    tower(ctx, 18, 6, 30, 52, false);
    ctx.fillStyle = '#6b6f7d';
    ctx.fillRect(-6, 30, 34, 8);
    ctx.fillStyle = '#4a4e5a';
    for (let i = 0; i < 8; i++) ctx.fillRect(-56 + i * 15, 44 + (i % 3) * 5, 8, 5);
  } else if (l.kind === 'shrine') {
    ctx.fillStyle = '#6f6a5e';
    ctx.beginPath();
    ctx.ellipse(0, 10, 52, 26, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8a8578';
    ctx.beginPath();
    ctx.ellipse(0, 6, 40, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    for (const px of [-34, 34]) {
      ctx.fillStyle = '#9a9484';
      ctx.fillRect(px - 5, -34, 10, 42);
    }
    ctx.fillStyle = '#4a4038';
    ctx.fillRect(-12, -14, 24, 12);
    const lit = state.mode === 'won' || state.shardsTaken === 3;
    if (lit) {
      const f = 1 + Math.sin(t * 9) * 0.12;
      ctx.fillStyle = 'rgba(255,190,120,0.22)';
      ctx.beginPath();
      ctx.arc(0, -30, 44 * f, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ff9a3c';
      ctx.beginPath();
      ctx.ellipse(0, -26, 12 * f, 20 * f, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffd27a';
      ctx.beginPath();
      ctx.ellipse(0, -30, 7 * f, 13 * f, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = '#2e2a26';
      ctx.beginPath();
      ctx.ellipse(0, -20, 8, 6, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
  label(ctx, l.name, l.x, l.y - 92, zoom, l.kind === 'shrine' ? '#ffd27a' : '#f5e9c8');
}

function drawShard(ctx, s, t) {
  const pulse = 1 + Math.sin(t * 4 + s.x) * 0.15;
  ctx.fillStyle = 'rgba(255,210,122,0.16)';
  ctx.beginPath();
  ctx.arc(s.x, s.y - 14, 22 * pulse, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.translate(s.x, s.y - 14 - Math.sin(t * 2 + s.y) * 4);
  ctx.rotate(Math.PI / 4);
  ctx.shadowColor = '#ffb347';
  ctx.shadowBlur = 18;
  ctx.fillStyle = '#ffd27a';
  ctx.fillRect(-7 * pulse, -7 * pulse, 14 * pulse, 14 * pulse);
  ctx.restore();
}

function drawHorse(ctx, x, y, t) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = '#4a3320';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  const legs = [[-12, 0], [-4, Math.PI], [8, Math.PI], [16, 0]];
  for (const leg of legs) {
    ctx.beginPath();
    ctx.moveTo(leg[0], -2);
    ctx.lineTo(leg[0] + Math.sin(t * 8 + leg[1]) * 4, 12);
    ctx.stroke();
  }
  ctx.fillStyle = '#6b4a2f';
  ctx.beginPath();
  ctx.ellipse(0, -8, 20, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(16, -20, 7, 10, -0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(22, -28, 8, 5, 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2e2018';
  ctx.fillRect(14, -30, 4, 8);
  ctx.strokeStyle = '#2e2018';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-20, -10);
  ctx.quadraticCurveTo(-30, -6 + Math.sin(t * 8) * 3, -26, 4);
  ctx.stroke();
  ctx.restore();
}

function drawRider(ctx, x, y, o) {
  if (o.horse) drawHorse(ctx, x, y + 6, o.time);
  const bob = Math.sin(o.bob || 0) * 2;
  ctx.save();
  ctx.translate(x, y - (o.horse ? 26 : 0) + bob);
  const a = o.aim || 0;
  ctx.strokeStyle = o.scarf;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, -14);
  ctx.quadraticCurveTo(-Math.cos(a) * 14, -18 - Math.sin(a) * 6, -Math.cos(a) * 24, -12 - Math.sin(a) * 10);
  ctx.stroke();
  ctx.fillStyle = o.cloak;
  ctx.beginPath();
  ctx.moveTo(0, -22);
  ctx.lineTo(-9, 2);
  ctx.lineTo(9, 2);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#e8b98a';
  ctx.beginPath();
  ctx.arc(0, -26, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = o.cloak;
  ctx.beginPath();
  ctx.arc(0, -28, 7, Math.PI * 0.9, Math.PI * 2.1);
  ctx.fill();
  ctx.restore();
}

function drawNumber(ctx, n, zoom) {
  const size = (n.big ? 20 : 15) / zoom;
  ctx.font = '700 ' + size + 'px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.globalAlpha = Math.max(0, Math.min(1, n.life));
  ctx.lineWidth = size * 0.3;
  ctx.strokeStyle = 'rgba(10,14,20,0.9)';
  ctx.strokeText(n.text, n.x, n.y);
  ctx.fillStyle = n.color;
  ctx.fillText(n.text, n.x, n.y);
  ctx.globalAlpha = 1;
}
