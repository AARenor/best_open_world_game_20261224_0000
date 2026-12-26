// render.js — original Canvas atlas art, world camera, HUD and minimap.
import { WORLD_W, WORLD_H, REGIONS, ROADS, RIVERS, byId } from './world.js';
import { BEACON_IDS, RIVAL_STEP } from './game.js';
const TAU = Math.PI * 2;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
function text(ctx, value, x, y, size = 14, color = '#f7f2d0', weight = 600, align = 'left') {
  ctx.font = weight + ' ' + size + 'px system-ui, sans-serif'; ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.fillStyle = color; ctx.fillText(value, x, y);
}
function outlined(ctx, value, x, y, size = 13, color = '#fff4c7', align = 'center') {
  ctx.font = '800 ' + size + 'px system-ui, sans-serif'; ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(5,25,35,0.85)'; ctx.strokeText(value, x, y); ctx.fillStyle = color; ctx.fillText(value, x, y);
}
function panel(ctx, x, y, w, h, accent = '#78d4c7', alpha = 0.94, radius = 14) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, radius); ctx.fillStyle = 'rgba(7,29,42,' + alpha + ')'; ctx.fill(); ctx.strokeStyle = accent; ctx.lineWidth = 1.5; ctx.stroke();
}
function pathLine(ctx, points, color, width, dash = []) {
  ctx.beginPath(); points.forEach((p, i) => { if (i) ctx.lineTo(p.x, p.y); else ctx.moveTo(p.x, p.y); }); ctx.strokeStyle = color; ctx.lineWidth = width; ctx.setLineDash(dash); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke(); ctx.setLineDash([]);
}
function routePaths(ctx, world, routes, color, width, dash = []) {
  for (const [a, b] of routes) { const p = byId(world, a), q = byId(world, b); pathLine(ctx, [p, q], color, width, dash); }
}
function drawTree(ctx, item, peaks) {
  ctx.save(); ctx.translate(item.x, item.y);
  ctx.fillStyle = 'rgba(3,25,28,0.22)'; ctx.beginPath(); ctx.ellipse(5, 10, item.r * 0.9, item.r * 0.35, 0, 0, TAU); ctx.fill();
  if (peaks) {
    ctx.fillStyle = item.tone > 0.5 ? '#b8b5cf' : '#7e809e'; ctx.beginPath(); ctx.moveTo(0, -item.r * 1.5); ctx.lineTo(item.r, item.r * 0.7); ctx.lineTo(-item.r, item.r * 0.7); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e5e1ef'; ctx.beginPath(); ctx.moveTo(0, -item.r * 1.5); ctx.lineTo(item.r * 0.36, -item.r * 0.35); ctx.lineTo(-item.r * 0.3, -item.r * 0.25); ctx.closePath(); ctx.fill();
  } else {
    ctx.fillStyle = '#503f32'; ctx.fillRect(-2, 0, 4, item.r * 0.8);
    ctx.fillStyle = item.tone > 0.5 ? '#1d4c3e' : '#2f6b4d'; ctx.beginPath(); ctx.moveTo(0, -item.r * 1.45); ctx.lineTo(item.r * 0.82, item.r * 0.55); ctx.lineTo(-item.r * 0.82, item.r * 0.55); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(144,196,116,0.35)'; ctx.beginPath(); ctx.moveTo(0, -item.r * 1.45); ctx.lineTo(item.r * 0.25, item.r * 0.2); ctx.lineTo(-item.r * 0.5, item.r * 0.35); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}
function drawLandmark(ctx, place, state) {
  const lit = state.beacons.includes(place.id), discovered = state.discovered.includes(place.id);
  ctx.save(); ctx.translate(place.x, place.y);
  if (place.type === 'beacon') {
    ctx.fillStyle = lit ? 'rgba(255,221,112,0.22)' : 'rgba(120,212,199,0.12)'; ctx.beginPath(); ctx.arc(0, 0, 48, 0, TAU); ctx.fill();
    ctx.fillStyle = '#163b4a'; ctx.beginPath(); ctx.moveTo(-18, 26); ctx.lineTo(-11, -22); ctx.lineTo(11, -22); ctx.lineTo(18, 26); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = lit ? '#ffe08a' : '#8bd7cb'; ctx.lineWidth = 4; ctx.stroke();
    ctx.fillStyle = lit ? '#ffdf70' : '#8bd7cb'; ctx.beginPath(); ctx.arc(0, -31, 10, 0, TAU); ctx.fill();
    if (lit) { ctx.strokeStyle = '#fff2b0'; ctx.lineWidth = 3; for (let i = 0; i < 6; i++) { const a = i * TAU / 6; ctx.beginPath(); ctx.moveTo(Math.cos(a) * 15, -31 + Math.sin(a) * 15); ctx.lineTo(Math.cos(a) * 25, -31 + Math.sin(a) * 25); ctx.stroke(); } }
  } else if (place.type === 'gate') {
    ctx.strokeStyle = '#f2c36d'; ctx.lineWidth = 9; ctx.beginPath(); ctx.arc(0, 8, 30, Math.PI, TAU); ctx.lineTo(30, 32); ctx.moveTo(-30, 8); ctx.lineTo(-30, 32); ctx.stroke();
    ctx.fillStyle = '#ffe8a3'; ctx.beginPath(); ctx.arc(0, -20, 7, 0, TAU); ctx.fill();
  } else if (place.type === 'haven' || place.type === 'village') {
    for (const [x, y, c] of [[-22, 4, '#e7b96c'], [12, -8, '#d98555'], [28, 14, '#f1d58a']]) { ctx.fillStyle = c; ctx.fillRect(x - 12, y - 10, 24, 20); ctx.fillStyle = '#563e39'; ctx.beginPath(); ctx.moveTo(x - 16, y - 10); ctx.lineTo(x, y - 25); ctx.lineTo(x + 16, y - 10); ctx.closePath(); ctx.fill(); }
  } else if (place.type === 'spring') {
    ctx.fillStyle = '#74d4d0'; ctx.beginPath(); ctx.ellipse(0, 10, 35, 17, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = '#c4fff1'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(0, 10, 23, 10, 0, 0, TAU); ctx.stroke();
  } else if (place.type === 'lookout') {
    ctx.fillStyle = '#d7c58e'; ctx.fillRect(-7, -35, 14, 65); ctx.fillStyle = '#214653'; ctx.beginPath(); ctx.moveTo(-25, -35); ctx.lineTo(0, -55); ctx.lineTo(25, -35); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#ffe08a'; ctx.fillRect(-4, -28, 8, 10);
  } else if (place.type === 'workshop') {
    ctx.fillStyle = '#c78352'; ctx.fillRect(-30, -12, 60, 35); ctx.fillStyle = '#f1c36d'; ctx.beginPath(); ctx.moveTo(-36, -12); ctx.lineTo(0, -38); ctx.lineTo(36, -12); ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#fff0b0'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(0, 7, 12, 0, TAU); ctx.stroke();
  } else {
    ctx.fillStyle = discovered ? '#d7c58e' : '#7f8194'; for (const [x, h] of [[-24, 28], [0, 48], [25, 34]]) { ctx.fillRect(x - 6, -h, 12, h); ctx.fillStyle = '#b9b5ca'; ctx.fillRect(x - 9, -h - 5, 18, 6); ctx.fillStyle = discovered ? '#d7c58e' : '#7f8194'; }
  }
  ctx.restore();
  const label = place.name;
  outlined(ctx, label, place.x, place.y + 52, 12, lit ? '#ffe8a3' : '#f4efd2');
}
function drawPlayer(ctx, state) {
  const p = state.player; ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.facing + Math.PI / 2);
  ctx.fillStyle = 'rgba(3,20,28,0.35)'; ctx.beginPath(); ctx.ellipse(4, 14, 25, 10, 0, 0, TAU); ctx.fill();
  if (p.mounted) {
    ctx.fillStyle = '#f2c36d'; ctx.beginPath(); ctx.moveTo(0, -30); ctx.lineTo(22, 20); ctx.lineTo(0, 30); ctx.lineTo(-22, 20); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff0b0'; ctx.beginPath(); ctx.moveTo(0, -28); ctx.lineTo(0, 12); ctx.lineTo(18, 4); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#6b4c3b'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, -34); ctx.lineTo(0, 28); ctx.stroke();
  } else {
    ctx.fillStyle = '#f4e5b5'; ctx.beginPath(); ctx.arc(0, -13, 9, 0, TAU); ctx.fill(); ctx.fillStyle = '#e76f51'; ctx.beginPath(); ctx.moveTo(0, -5); ctx.lineTo(15, 22); ctx.lineTo(-15, 22); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#27364b'; ctx.fillRect(-11, 20, 8, 12); ctx.fillRect(3, 20, 8, 12);
  }
  ctx.restore(); outlined(ctx, p.mounted ? 'YOU · SAIL-SKIFF' : 'YOU · ON FOOT', p.x, p.y - 55, 12, '#fff0a6');
}
function drawRival(ctx, state) {
  const r = state.rival; ctx.save(); ctx.translate(r.x, r.y); ctx.rotate(Math.PI / 4); ctx.fillStyle = '#b84e64'; ctx.fillRect(-15, -15, 30, 30); ctx.strokeStyle = '#ffb0a8'; ctx.lineWidth = 3; ctx.strokeRect(-15, -15, 30, 30); ctx.restore(); outlined(ctx, 'RIVAL · 700 ms', r.x, r.y - 42, 12, '#ffb0a8');
}
function paintWorld(ctx, view) {
  const { world, state, t } = view;
  ctx.fillStyle = '#173e48'; ctx.fillRect(0, 0, WORLD_W, WORLD_H);
  for (const region of REGIONS) {
    const g = ctx.createLinearGradient(region.x, 0, region.x + region.w, WORLD_H); g.addColorStop(0, region.ground); g.addColorStop(1, region.edge); ctx.fillStyle = g; ctx.fillRect(region.x, 0, region.w, WORLD_H);
    ctx.strokeStyle = 'rgba(255,255,255,0.12)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(region.x, 0); ctx.lineTo(region.x, WORLD_H); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.08)'; ctx.lineWidth = 2;
    for (let j = 0; j < 6; j++) { ctx.beginPath(); for (let x = region.x; x <= region.x + region.w; x += 35) { const y = 130 + j * 270 + Math.sin(x * 0.009 + j) * 28; if (x === region.x) ctx.moveTo(x, y); else ctx.lineTo(x, y); } ctx.stroke(); }
    text(ctx, region.name, region.x + region.w / 2, 72, 18, 'rgba(255,244,207,0.28)', 800, 'center');
  }
  for (const river of RIVERS) { pathLine(ctx, river, '#174b60', 92); pathLine(ctx, river, '#2d8293', 64); pathLine(ctx, river, 'rgba(167,238,222,0.65)', 3, [14, 18]); }
  routePaths(ctx, world, ROADS, 'rgba(70,52,43,0.65)', 25); routePaths(ctx, world, ROADS, '#d7b76a', 13); routePaths(ctx, world, ROADS, 'rgba(255,240,176,0.8)', 2, [10, 14]);
  for (const cloud of world.clouds) { const x = (cloud.x + t * cloud.speed) % (WORLD_W + 200) - 100; ctx.fillStyle = 'rgba(229,248,238,0.10)'; ctx.beginPath(); ctx.arc(x, cloud.y, cloud.r, 0, TAU); ctx.arc(x + cloud.r * 0.7, cloud.y + 8, cloud.r * 0.65, 0, TAU); ctx.fill(); }
  for (const item of world.tufts) { ctx.strokeStyle = 'rgba(222,222,145,0.35)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(item.x, item.y); ctx.lineTo(item.x - 5, item.y - 10); ctx.moveTo(item.x, item.y); ctx.lineTo(item.x + 5, item.y - 12); ctx.stroke(); }
  for (const item of world.rocks) { ctx.fillStyle = item.tone > 0.5 ? '#7d8790' : '#596d73'; ctx.beginPath(); ctx.ellipse(item.x, item.y, item.r, item.r * 0.55, 0.2, 0, TAU); ctx.fill(); }
  for (const item of world.trees) drawTree(ctx, item, item.x >= 1950);
  for (const place of world.landmarks) drawLandmark(ctx, place, state);
  for (const npc of world.npcs) { ctx.fillStyle = npc.color; ctx.beginPath(); ctx.arc(npc.x, npc.y, 7, 0, TAU); ctx.fill(); text(ctx, npc.name, npc.x, npc.y + 20, 11, '#e8e4c8', 600, 'center'); }
  if (state.mode !== 'title') { drawRival(ctx, state); drawPlayer(ctx, state); }
  for (const f of state.floaters) outlined(ctx, f.text, f.x, f.y, 16, f.color);
}
function drawAtlas(ctx, view, x, y, w, h) {
  const { world, state } = view; panel(ctx, x, y, w, h, '#d7b76a', 0.96, 18);
  const ax = x + 22, ay = y + 46, aw = w - 44, ah = h - 112;
  const mx = (v) => ax + v / WORLD_W * aw, my = (v) => ay + v / WORLD_H * ah;
  ctx.save(); ctx.beginPath(); ctx.roundRect(ax, ay, aw, ah, 10); ctx.clip();
  for (const region of REGIONS) { ctx.fillStyle = region.ground; ctx.fillRect(mx(region.x), ay, region.w / WORLD_W * aw + 1, ah); text(ctx, region.name, mx(region.x + region.w / 2), ay + 18, 10, 'rgba(255,244,207,0.7)', 800, 'center'); }
  for (const river of RIVERS) pathLine(ctx, river.map((p) => ({ x: mx(p.x), y: my(p.y) })), '#58b4bd', 12);
  for (const [a, b] of ROADS) { const p = byId(world, a), q = byId(world, b); pathLine(ctx, [{ x: mx(p.x), y: my(p.y) }, { x: mx(q.x), y: my(q.y) }], '#d7b76a', 3); }
  const circuit = ['haven', 'west', 'east', 'south', 'gate'].map((id) => byId(world, id));
  pathLine(ctx, circuit.map((p) => ({ x: mx(p.x), y: my(p.y) })), '#fff0a6', 4, [9, 8]);
  for (const place of world.landmarks) {
    const px = mx(place.x), py = my(place.y), lit = state.beacons.includes(place.id);
    ctx.fillStyle = place.type === 'beacon' ? (lit ? '#ffe08a' : '#8bd7cb') : place.type === 'gate' ? '#f2c36d' : '#e8e4c8'; ctx.beginPath(); ctx.arc(px, py, place.type === 'beacon' ? 8 : 6, 0, TAU); ctx.fill();
    const dy = place.y < 500 ? 22 : -18; text(ctx, place.name, px, py + dy, 11, '#fff4d0', 700, 'center');
  }
  const p = state.player; ctx.fillStyle = '#fff5bd'; ctx.beginPath(); ctx.arc(mx(p.x), my(p.y), 10, 0, TAU); ctx.fill(); ctx.strokeStyle = '#e76f51'; ctx.lineWidth = 4; ctx.stroke(); text(ctx, 'YOU + SKIFF', mx(p.x), my(p.y) - 22, 11, '#fff5bd', 800, 'center');
  ctx.restore();
  text(ctx, 'THE DAWN CIRCUIT', x + 24, y + 24, 13, '#f2c36d', 800); text(ctx, 'N', x + w - 38, y + 30, 14, '#fff0a6', 900, 'center'); ctx.strokeStyle = '#fff0a6'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x + w - 38, y + 42); ctx.lineTo(x + w - 38, y + 62); ctx.moveTo(x + w - 44, y + 49); ctx.lineTo(x + w - 38, y + 42); ctx.lineTo(x + w - 32, y + 49); ctx.stroke();
  text(ctx, '● beacon   ◆ landmark   ─ road   ┈ river', x + 24, y + h - 30, 12, '#b8d7cb', 600);
}
function drawTitle(ctx, view) {
  const { W, H, state } = view; const g = ctx.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#071d2b'); g.addColorStop(1, '#174b50'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const left = 34, top = 34, pw = Math.min(392, W * 0.33), ph = H - 68; panel(ctx, left, top, pw, ph, '#d7b76a', 0.97, 18);
  const x = left + 26, right = left + pw - 26;
  text(ctx, 'AN ORIGINAL OFFLINE OPEN WORLD', x, top + 32, 11, '#8bd7cb', 800);
  text(ctx, 'TIMEBOUND', x, top + 88, 40, '#fff0b0', 900); text(ctx, 'ATLAS', x, top + 132, 40, '#fff0b0', 900);
  text(ctx, 'Three beacons. One living map. Your route.', x, top + 172, 15, '#d7e8d5', 600);
  const taskY = top + 210; panel(ctx, x, taskY, right - x, 116, '#8bd7cb', 0.55, 10); text(ctx, 'YOUR TASK · THE DAWN CIRCUIT', x + 16, taskY + 23, 11, '#8bd7cb', 800); text(ctx, 'Light 3 sky beacons', x + 16, taskY + 51, 19, '#fff0b0', 800); text(ctx, 'Return to the Dawn Gate', x + 16, taskY + 78, 15, '#f7f2d0', 600); text(ctx, 'before the tide turns.', x + 16, taskY + 99, 13, '#b8d7cb', 500);
  const statY = taskY + 142; const stats = [['03', 'BEACONS'], ['02', 'TRAVEL MODES'], ['120', 'SECONDS']]; stats.forEach(([n, label], i) => { const sx = x + i * ((right - x) / 3); text(ctx, n, sx, statY, 27, '#f2c36d', 900); text(ctx, label, sx, statY + 27, 10, '#b8d7cb', 700); });
  const buttonY = H - 246; ctx.fillStyle = '#f2c36d'; ctx.beginPath(); ctx.roundRect(x, buttonY, right - x, 54, 9); ctx.fill(); text(ctx, 'PRESS ENTER OR CLICK TO SAIL', (x + right) / 2, buttonY + 27, 14, '#102c38', 900, 'center');
  text(ctx, 'WASD move  ·  CLICK waypoint  ·  E interact / mount', x, H - 164, 12, '#f7f2d0', 600); text(ctx, 'SHIFT sprint  ·  SPACE dash  ·  M sound', x, H - 140, 12, '#f7f2d0', 600); text(ctx, 'Roads are steady. Water rewards the skiff.', x, H - 102, 12, '#8bd7cb', 600); text(ctx, 'Forest hides you. Workshops restore energy.', x, H - 80, 12, '#8bd7cb', 600); text(ctx, 'Seed ' + view.world.seed + '  ·  original Canvas art + WebAudio', x, H - 48, 11, '#7fa9a5', 500);
  drawAtlas(ctx, view, left + pw + 24, top, W - (left + pw + 24) - 34, ph);
}
function drawMinimap(ctx, view, x, y, w, h) {
  const { world, state } = view; const mx = (v) => x + v / WORLD_W * w, my = (v) => y + v / WORLD_H * h;
  ctx.fillStyle = '#102f3d'; ctx.fillRect(x, y, w, h); for (const region of REGIONS) { ctx.fillStyle = region.ground; ctx.fillRect(mx(region.x), y, region.w / WORLD_W * w + 1, h); }
  for (const [a, b] of ROADS) { const p = byId(world, a), q = byId(world, b); pathLine(ctx, [{ x: mx(p.x), y: my(p.y) }, { x: mx(q.x), y: my(q.y) }], '#d7b76a', 1.5); }
  for (const place of world.landmarks) { ctx.fillStyle = place.type === 'beacon' ? (state.beacons.includes(place.id) ? '#ffe08a' : '#8bd7cb') : '#e8e4c8'; ctx.beginPath(); ctx.arc(mx(place.x), my(place.y), 3.5, 0, TAU); ctx.fill(); }
  ctx.fillStyle = '#ff9b9b'; ctx.beginPath(); ctx.arc(mx(state.rival.x), my(state.rival.y), 4, 0, TAU); ctx.fill(); ctx.fillStyle = '#fff5bd'; ctx.beginPath(); ctx.arc(mx(state.player.x), my(state.player.y), 5, 0, TAU); ctx.fill(); ctx.strokeStyle = '#e76f51'; ctx.lineWidth = 2; ctx.stroke();
}
function bar(ctx, x, y, w, label, value, color) { text(ctx, label, x, y, 11, '#b8d7cb', 700); text(ctx, String(Math.round(value)), x + w, y, 12, '#fff0b0', 800, 'right'); ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.fillRect(x, y + 13, w, 7); ctx.fillStyle = color; ctx.fillRect(x, y + 13, w * clamp(value / 100, 0, 1), 7); }
function drawHud(ctx, view) {
  const { W, H, state, world } = view; const p = state.player;
  ctx.fillStyle = 'rgba(5,25,36,0.94)'; ctx.fillRect(0, 0, W, 64); ctx.strokeStyle = '#d7b76a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, 64); ctx.lineTo(W, 64); ctx.stroke();
  text(ctx, 'TIMEBOUND ATLAS', 24, 31, 21, '#fff0b0', 900); text(ctx, 'BEACONS ' + state.beacons.length + '/3  →  DAWN GATE', W / 2, 31, 16, '#8bd7cb', 800, 'center'); text(ctx, Math.floor(state.timeLeft / 60) + ':' + String(Math.ceil(state.timeLeft % 60)).padStart(2, '0'), W - 190, 31, 25, '#fff0b0', 900, 'right'); text(ctx, String(state.score).padStart(5, '0'), W - 24, 31, 20, '#f2c36d', 800, 'right');
  const lx = 20, ly = 86, lw = 252, lh = 268; panel(ctx, lx, ly, lw, lh, '#8bd7cb', 0.92); text(ctx, 'DAWN CIRCUIT', lx + 16, ly + 24, 14, '#f2c36d', 800); text(ctx, 'Light all three, then reach the gate', lx + 16, ly + 45, 11, '#b8d7cb', 500);
  BEACON_IDS.forEach((id, i) => { const place = byId(world, id), done = state.beacons.includes(id), d = Math.round(Math.hypot(p.x - place.x, p.y - place.y)); const yy = ly + 78 + i *  thirty(); text(ctx, done ? '◆' : '◇', lx + 18, yy, 17, done ? '#ffe08a' : '#8bd7cb', 800); text(ctx, place.name, lx + 42, yy, 12, done ? '#ffe08a' : '#f7f2d0', 700); text(ctx, done ? 'LIT' : d + 'm', lx + lw - 16, yy, 11, done ? '#ffe08a' : '#b8d7cb', 700, 'right'); });
  text(ctx, 'ROUTE CHOICES', lx + 16, ly + 190, 11, '#8bd7cb', 800); text(ctx, '— Road: steady   ≈ Water: skiff fast', lx + 16, ly + 214, 11, '#f7f2d0', 500); text(ctx, '♣ Forest: slow   · hidden from rival', lx + 16, ly + 235, 11, '#f7f2d0', 500); text(ctx, 'DISCOVERIES  ' + state.discovered.length + ' / 7', lx + 16, ly + 256, 11, '#f2c36d', 700);
  const rx = W - 272, ry = 86, rw = 252, rh = 282; panel(ctx, rx, ry, rw, rh, '#d7b76a', 0.92); text(ctx, 'ATLAS ROUTE MAP', rx + 16, ry + 24, 13, '#f2c36d', 800); drawMinimap(ctx, view, rx + 16, ry + 42, rw - 32, 132); bar(ctx, rx + 16, ry + 198, rw - 32, 'HULL', p.hp, '#ef7d7d'); bar(ctx, rx + 16, ry + 232, rw - 32, 'SKIFF ENERGY', p.energy, '#8bd7cb'); text(ctx, p.mounted ? 'SAIL-SKIFF · WATER FAST' : 'ON FOOT · FOREST HIDES', rx + 16, ry + 267, 11, '#fff0b0', 700);
  const msgW = Math.min(720, W - 48); panel(ctx, (W - msgW) / 2, H - 100, msgW, 40, '#d7b76a', 0.9, 9); text(ctx, state.message, W / 2, H - 80, 13, '#fff0b0', 600, 'center'); ctx.fillStyle = 'rgba(5,25,36,0.9)'; ctx.fillRect(0, H - 44, W, 44); text(ctx, 'WASD / ARROWS move   SHIFT sprint   SPACE dash   E interact / mount   CLICK waypoint + auto-travel   M sound', W / 2, H - 22, 12, '#d7e8d5', 600, 'center');
}
function drawEnd(ctx, view) {
  const { W, H, state } = view; ctx.fillStyle = 'rgba(4,20,29,0.66)'; ctx.fillRect(0, 0, W, H); const w = Math.min(540, W - 48), h = 448, x = (W - w) / 2, y = (H - h) / 2; panel(ctx, x, y, w, h, '#f2c36d', 0.97, 18);
  text(ctx, 'ROUTE COMPLETE', W / 2, y + 38, 12, '#8bd7cb', 800, 'center'); text(ctx, 'THE DAWN CIRCUIT', W / 2, y + 82, 30, '#fff0b0', 900, 'center'); text(ctx, 'Every beacon is burning. The atlas is yours.', W / 2, y + 116, 14, '#d7e8d5', 600, 'center');
  const rows = [['SCORE', state.score], ['TIME REMAINING', Math.ceil(state.timeLeft) + 's'], ['DISCOVERIES', state.discovered.length + ' / 7'], ['DAMAGE TAKEN', Math.round(state.damage)]]; rows.forEach(([label, value], i) => { const yy = y + 158 + i * 42; text(ctx, label, x + 38, yy, 12, '#b8d7cb', 700); text(ctx, String(value), x + w - 38, yy, 19, '#fff0b0', 900, 'right'); ctx.strokeStyle = 'rgba(255,255,255,0.12)'; ctx.beginPath(); ctx.moveTo(x + 38, yy + 19); ctx.lineTo(x + w - 38, yy + 19); ctx.stroke(); });
  text(ctx, 'WESTWIND  ·  EMBER  ·  TIDE', W / 2, y + 338, 12, '#f2c36d', 800, 'center'); ctx.fillStyle = '#f2c36d'; ctx.beginPath(); ctx.roundRect(x + 38, y + 372, w - 76, 52, 9); ctx.fill(); text(ctx, 'PRESS ENTER OR CLICK TO SAIL AGAIN', W / 2, y + 398, 14, '#102c38', 900, 'center');
}
export function draw(view) {
  const { ctx, state, W, H } = view;
  if (state.mode === 'title') { drawTitle(ctx, view); return { x: 0, y: 0 }; }
  const p = state.player; const cam = { x: clamp(p.x - W * 0.5, 0, Math.max(0, WORLD_W - W)), y: clamp(p.y - H * 0.52, 0, Math.max(0, WORLD_H - H)) };
  view.camera = cam; ctx.clearRect(0, 0, W, H); ctx.save(); ctx.translate(-cam.x, -cam.y); paintWorld(ctx, view); ctx.restore();
  if (state.mode === 'won' || state.mode === 'lost') drawEnd(ctx, view); else drawHud(ctx, view); return cam;
}
function thirty() { return 32; }
