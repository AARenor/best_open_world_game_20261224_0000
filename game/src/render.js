// render.js — original Canvas art, camera, atlas minimap, HUD and shot framing.
import { WORLD_W, WORLD_H, REGIONS, ROADS, RIVERS, byId, clamp, distance } from './world.js';
import { BEACON_IDS, RIVAL_STEP } from './game.js';
const TAU = Math.PI * 2;
function text(ctx, value, x, y, size = 14, color = '#f7f2d0', weight = 600, align = 'left') {
  ctx.font = weight + ' ' + size + 'px system-ui, sans-serif'; ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.fillStyle = color; ctx.fillText(value, x, y);
}
function outlined(ctx, value, x, y, size, color, align = 'center') {
  ctx.font = '800 ' + size + 'px system-ui, sans-serif'; ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(4,18,28,0.85)'; ctx.strokeText(value, x, y); ctx.fillStyle = color; ctx.fillText(value, x, y);
}
function rounded(ctx, x, y, w, h, r = 12) {
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function panel(ctx, x, y, w, h, accent = '#8de4d0') {
  rounded(ctx, x, y, w, h, 12); ctx.fillStyle = 'rgba(5,22,32,0.86)'; ctx.fill(); ctx.strokeStyle = 'rgba(190,235,220,0.22)'; ctx.lineWidth = 1; ctx.stroke(); ctx.fillStyle = accent; ctx.fillRect(x, y, 4, h);
}
function path(ctx, points) { ctx.beginPath(); points.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)); }
function wrap(ctx, value, x, y, max, size = 13, color = '#d7e9df') {
  ctx.font = '500 ' + size + 'px system-ui, sans-serif'; ctx.fillStyle = color; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
  const words = value.split(' '); let line = '', row = 0;
  for (const word of words) { const next = line ? line + ' ' + word : word; if (ctx.measureText(next).width > max && line) { ctx.fillText(line, x, y + row * 18); line = word; row++; } else line = next; }
  ctx.fillText(line, x, y + row * 18); return row + 1;
}
function cameraAxis(value, half, max) { return half * 2 >= max ? max / 2 : clamp(value, half, max - half); }
function drawSky(ctx, W, H, t, state) {
  const gradient = ctx.createLinearGradient(0, 0, 0, H); gradient.addColorStop(0, state.shot === 'end' ? '#3b2749' : '#102f46'); gradient.addColorStop(1, '#071c2a'); ctx.fillStyle = gradient; ctx.fillRect(0, 0, W, H);
  ctx.globalAlpha = 0.35; for (let i = 0; i < 24; i++) { const x = (i * 173 + t * 3) % (W + 100) - 50, y = 35 + (i * 67) % 180; ctx.fillStyle = i % 2 ? '#8bd4d0' : '#f7d78a'; ctx.fillRect(x, y, 2, 2); } ctx.globalAlpha = 1;
}
function drawTerrain(ctx, world, state, t) {
  ctx.fillStyle = '#0b3442'; ctx.fillRect(-100, -100, WORLD_W + 200, WORLD_H + 200);
  REGIONS.forEach((r, index) => {
    const g = ctx.createLinearGradient(r.x, r.y, r.x + r.w, r.y + r.h); g.addColorStop(0, r.ground); g.addColorStop(1, index % 2 ? '#18454a' : '#172f46'); ctx.fillStyle = g; ctx.fillRect(r.x, r.y, r.w, r.h);
    ctx.strokeStyle = r.edge; ctx.globalAlpha = 0.32; ctx.lineWidth = 3; ctx.strokeRect(r.x + 5, r.y + 5, r.w - 10, r.h - 10); ctx.globalAlpha = 1;
    ctx.save(); ctx.beginPath(); ctx.rect(r.x, r.y, r.w, r.h); ctx.clip(); ctx.strokeStyle = r.edge; ctx.globalAlpha = 0.09; ctx.lineWidth = 2;
    for (let k = -r.h; k < r.w; k += 74) { ctx.beginPath(); ctx.moveTo(r.x + k, r.y + r.h); ctx.lineTo(r.x + k + r.h, r.y); ctx.stroke(); } ctx.restore();
    text(ctx, r.name, r.x + 28, r.y + 34, 15, r.edge, 800); text(ctx, r.subtitle.toUpperCase(), r.x + 28, r.y + 55, 10, '#c3d7cb', 600);
  });
  ctx.strokeStyle = '#081f2d'; ctx.lineWidth = 14; ctx.strokeRect(0, 0, WORLD_W, WORLD_H); ctx.strokeStyle = '#6ba6a0'; ctx.lineWidth = 2; ctx.strokeRect(8, 8, WORLD_W - 16, WORLD_H - 16);
}
function drawRoutes(ctx, state, t) {
  RIVERS.forEach((river) => { path(ctx, river); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = '#082b40'; ctx.lineWidth = 92; ctx.stroke(); ctx.strokeStyle = '#15566b'; ctx.lineWidth = 66; ctx.stroke(); ctx.strokeStyle = '#3b9aa0'; ctx.globalAlpha = 0.55; ctx.lineWidth = 3; ctx.stroke(); ctx.globalAlpha = 1; });
  ROADS.forEach((road) => { path(ctx, road); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = '#172d32'; ctx.lineWidth = 38; ctx.stroke(); ctx.strokeStyle = '#a77c4e'; ctx.lineWidth = 25; ctx.stroke(); ctx.strokeStyle = '#e7bd73'; ctx.globalAlpha = 0.7; ctx.lineWidth = 3; ctx.setLineDash([14, 16]); ctx.lineDashOffset = -t * 12; ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1; });
  if (state.waypoint && state.mode === 'play') { const p = state.player; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(state.waypoint.x, state.waypoint.y); ctx.strokeStyle = '#fff0b0'; ctx.lineWidth = 3; ctx.setLineDash([8, 12]); ctx.lineDashOffset = -t * 22; ctx.stroke(); ctx.setLineDash([]); }
}
function drawTree(ctx, item, region) {
  ctx.fillStyle = 'rgba(3,18,24,0.28)'; ctx.beginPath(); ctx.ellipse(item.x + 7, item.y + 10, item.r * 1.1, item.r * 0.55, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#5b3d2e'; ctx.fillRect(item.x - 2, item.y, 4, item.r); const colors = region === 'peaks' ? ['#b7d7d4', '#7ea8b5', '#e5f2e9'] : region === 'steppe' ? ['#b87945', '#d99b52', '#f0c66d'] : ['#1d6753', '#2f8b65', '#65b87d'];
  colors.forEach((color, i) => { ctx.fillStyle = color; ctx.beginPath(); ctx.arc(item.x + (i - 1) * item.r * 0.42, item.y - i * item.r * 0.35, item.r * (0.72 - i * 0.08), 0, TAU); ctx.fill(); });
}
function drawRock(ctx, item) { ctx.fillStyle = '#263b4b'; ctx.beginPath(); ctx.moveTo(item.x - item.r, item.y + item.r * 0.5); ctx.lineTo(item.x - item.r * 0.5, item.y - item.r * 0.7); ctx.lineTo(item.x + item.r * 0.35, item.y - item.r); ctx.lineTo(item.x + item.r, item.y + item.r * 0.5); ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#88a9b5'; ctx.globalAlpha = 0.45; ctx.stroke(); ctx.globalAlpha = 1; }
function drawSupply(ctx, supply, taken, t) {
  if (taken) return; const pulse = 1 + Math.sin(t * 4 + supply.x) * 0.12; ctx.save(); ctx.translate(supply.x, supply.y); ctx.scale(pulse, pulse); ctx.shadowColor = supply.kind === 'heart' ? '#ff8f9f' : '#8df4e2'; ctx.shadowBlur = 18; ctx.fillStyle = supply.kind === 'heart' ? '#ff8f9f' : '#8df4e2'; ctx.beginPath(); ctx.moveTo(0, -12); ctx.lineTo(9, 0); ctx.lineTo(0, 12); ctx.lineTo(-9, 0); ctx.closePath(); ctx.fill(); ctx.shadowBlur = 0; text(ctx, supply.kind === 'heart' ? '+' : '↻', 0, 1, 13, '#12333c', 900, 'center'); ctx.restore();
}
function drawBeacon(ctx, place, active, t) {
  const color = active ? place.color : '#58717a'; ctx.save(); ctx.translate(place.x, place.y); if (active) { const glow = ctx.createRadialGradient(0, -34, 2, 0, -34, 86); glow.addColorStop(0, color); glow.addColorStop(1, 'rgba(0,0,0,0)'); ctx.globalAlpha = 0.28 + Math.sin(t * 3) * 0.05; ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(0, -34, 86, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; }
  ctx.fillStyle = '#142c38'; ctx.beginPath(); ctx.ellipse(0, 16, 42, 15, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = color; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(0, 12, 31, 11, 0, 0, TAU); ctx.stroke();
  ctx.fillStyle = '#294652'; ctx.beginPath(); ctx.moveTo(-15, 10); ctx.lineTo(-9, -62); ctx.lineTo(9, -62); ctx.lineTo(15, 10); ctx.closePath(); ctx.fill(); ctx.strokeStyle = color; ctx.stroke();
  ctx.fillStyle = color; ctx.shadowColor = color; ctx.shadowBlur = active ? 22 : 0; ctx.beginPath(); ctx.moveTo(0, -88); ctx.lineTo(13, -65); ctx.lineTo(0, -45); ctx.lineTo(-13, -65); ctx.closePath(); ctx.fill(); ctx.shadowBlur = 0; ctx.restore();
  panel(ctx, place.x - 83, place.y + 28, 166, 34, color); text(ctx, place.name.toUpperCase(), place.x, place.y + 41, 10, '#f4edcf', 800, 'center'); text(ctx, active ? 'BEACON LIT' : 'BEACON SILENT', place.x, place.y + 54, 9, color, 700, 'center');
}
function drawHaven(ctx, place, t) {
  ctx.save(); ctx.translate(place.x, place.y); ctx.fillStyle = '#142c38'; ctx.beginPath(); ctx.ellipse(0, 22, 70, 22, 0, 0, TAU); ctx.fill();
  [[-38, 0], [0, -18], [38, 4]].forEach((p, i) => { ctx.fillStyle = i === 1 ? '#d88b55' : '#b96d4d'; ctx.fillRect(p[0] - 18, p[1] - 20, 36, 30); ctx.fillStyle = '#f2c078'; ctx.beginPath(); ctx.moveTo(p[0] - 25, p[1] - 20); ctx.lineTo(p[0], p[1] - 42); ctx.lineTo(p[0] + 25, p[1] - 20); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#ffe7a3'; ctx.fillRect(p[0] - 5, p[1] - 7, 10, 12); });
  ctx.strokeStyle = '#f6c85f'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, -62, 13 + Math.sin(t * 4) * 2, 0, TAU); ctx.stroke(); ctx.restore(); text(ctx, 'HAVEN OF REEDS', place.x, place.y + 58, 12, '#ffe29a', 800, 'center');
}
function drawGate(ctx, place, active, t) {
  ctx.save(); ctx.translate(place.x, place.y); ctx.strokeStyle = active ? '#fff0b0' : '#8b9bb0'; ctx.lineWidth = 8; ctx.beginPath(); ctx.arc(0, -20, 58, Math.PI, TAU); ctx.stroke(); ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, -20, 42 + Math.sin(t * 2) * 3, 0, TAU); ctx.stroke(); ctx.fillStyle = '#203b4c'; ctx.fillRect(-67, -20, 18, 70); ctx.fillRect(49, -20, 18, 70); ctx.fillStyle = active ? '#fff0b0' : '#8b9bb0'; ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = active ? 28 : 8; ctx.beginPath(); ctx.arc(0, -20, 13, 0, TAU); ctx.fill(); ctx.restore(); text(ctx, 'THE HIGH AERIE', place.x, place.y + 72, 13, '#fff0b0', 800, 'center');
}
function drawRuin(ctx, place, found) {
  ctx.save(); ctx.translate(place.x, place.y); ctx.strokeStyle = found ? '#d8b4fe' : '#8d80b5'; ctx.lineWidth = 5; [[-28, 0], [0, -14], [28, 0]].forEach((p, i) => { ctx.beginPath(); ctx.moveTo(p[0], 22); ctx.lineTo(p[0], -30 - i * 8); ctx.stroke(); ctx.beginPath(); ctx.arc(p[0], -34 - i * 8, 9, 0, TAU); ctx.stroke(); }); ctx.fillStyle = found ? '#d8b4fe' : '#8d80b5'; ctx.beginPath(); ctx.arc(0, -72, 7, 0, TAU); ctx.fill(); ctx.restore(); text(ctx, place.name.toUpperCase(), place.x, place.y + 46, 11, '#d8b4fe', 700, 'center');
}
function drawSkiff(ctx, x, y, facing, mounted) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(facing); ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(-5, 14, 48, 15, 0, 0, TAU); ctx.fill(); ctx.fillStyle = mounted ? '#e9b94f' : '#b67b3e'; ctx.beginPath(); ctx.moveTo(-48, 0); ctx.lineTo(-25, -15); ctx.lineTo(35, -11); ctx.lineTo(52, 0); ctx.lineTo(35, 11); ctx.lineTo(-25, 15); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#fff0b0'; ctx.beginPath(); ctx.moveTo(-8, -8); ctx.lineTo(12, -48); ctx.lineTo(28, -8); ctx.closePath(); ctx.fill(); ctx.strokeStyle = '#8de4d0'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-30, 0); ctx.lineTo(-58, -18); ctx.moveTo(-30, 0); ctx.lineTo(-58, 18); ctx.stroke(); ctx.restore();
}
function drawPlayer(ctx, state, t) {
  const p = state.player; if (p.mounted) drawSkiff(ctx, p.x, p.y + 10, p.facing, true); ctx.save(); ctx.translate(p.x, p.y - (p.mounted ? 22 : 0)); ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.ellipse(5, 18, 18, 8, 0, 0, TAU); ctx.fill(); ctx.rotate(p.facing + Math.PI / 2); ctx.fillStyle = '#f4e7c3'; ctx.beginPath(); ctx.arc(0, -13, 9, 0, TAU); ctx.fill(); ctx.fillStyle = '#e76f51'; ctx.beginPath(); ctx.moveTo(-13, 16); ctx.lineTo(0, -8); ctx.lineTo(13, 16); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#ffd166'; ctx.fillRect(-3, -4, 6, 20); ctx.strokeStyle = '#8df4e2'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(0, -4); ctx.lineTo(18, 8 + Math.sin(t * 6) * 3); ctx.stroke(); ctx.restore(); outlined(ctx, 'YOU', p.x, p.y - (p.mounted ? 78 : 48), 12, '#fff0b0');
}
function drawRival(ctx, state, t) {
  const r = state.rival, p = state.player; if (distance(r, p) < 300) { ctx.beginPath(); ctx.moveTo(r.x, r.y); ctx.lineTo(p.x, p.y); ctx.strokeStyle = 'rgba(255,110,110,0.28)'; ctx.lineWidth = 2; ctx.setLineDash([5, 9]); ctx.stroke(); ctx.setLineDash([]); }
  ctx.save(); ctx.translate(r.x, r.y); ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.ellipse(4, 17, 20, 8, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#6d2948'; ctx.beginPath(); ctx.moveTo(-16, 17); ctx.lineTo(0, -15); ctx.lineTo(16, 17); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#ff9b9b'; ctx.beginPath(); ctx.arc(0, -18, 9, 0, TAU); ctx.fill(); ctx.strokeStyle = '#ff9b9b'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-7, -24); ctx.lineTo(-15, -36); ctx.moveTo(7, -24); ctx.lineTo(15, -36); ctx.stroke(); ctx.restore();
  outlined(ctx, 'GALE WARDEN', r.x, r.y - 52, 11, '#ffb0b0'); text(ctx, 'STRIKE ' + Math.max(0, RIVAL_STEP - r.timer).toFixed(1) + 's', r.x, r.y + 34, 11, '#ffb0b0', 700, 'center'); ctx.fillStyle = '#351c2b'; ctx.fillRect(r.x - 28, r.y + 43, 56, 5); ctx.fillStyle = '#ef6a7d'; ctx.fillRect(r.x - 28, r.y + 43, 56 * r.hp / 100, 5);
}
function drawWorld(ctx, world, state, t) {
  drawTerrain(ctx, world, state, t); drawRoutes(ctx, state, t);
  world.tufts.forEach((item) => { ctx.strokeStyle = '#8fc47d'; ctx.globalAlpha = 0.45; ctx.beginPath(); ctx.moveTo(item.x, item.y); ctx.lineTo(item.x - 4, item.y - 10); ctx.moveTo(item.x, item.y); ctx.lineTo(item.x + 5, item.y - 12); ctx.stroke(); }); ctx.globalAlpha = 1;
  world.trees.forEach((item) => drawTree(ctx, item, regionName(world, item))); world.rocks.forEach((item) => drawRock(ctx, item));
  world.supplies.forEach((supply) => drawSupply(ctx, supply, state.taken.includes(supply.id), t));
  drawHaven(ctx, byId(world, 'haven'), t); drawGate(ctx, byId(world, 'aerie'), state.activated.length === 3, t);
  BEACON_IDS.forEach((id) => drawBeacon(ctx, byId(world, id), state.activated.includes(id), t));
  drawRuin(ctx, byId(world, 'observatory'), state.discovered.includes('observatory')); drawRuin(ctx, byId(world, 'grove'), state.discovered.includes('grove'));
  if (!state.player.mounted) drawSkiff(ctx, state.skiff.x, state.skiff.y, -0.2, false);
  if (state.waypoint) { ctx.strokeStyle = '#fff0b0'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(state.waypoint.x, state.waypoint.y, 18 + Math.sin(t * 5) * 3, 0, TAU); ctx.stroke(); text(ctx, 'ROUTE', state.waypoint.x, state.waypoint.y - 28, 11, '#fff0b0', 800, 'center'); }
  drawRival(ctx, state, t); drawPlayer(ctx, state, t);
  state.floaters.forEach((f) => { ctx.globalAlpha = clamp(f.life, 0, 1); outlined(ctx, f.text, f.x, f.y, f.size || 18, f.color || '#fff0b0'); }); ctx.globalAlpha = 1;
  world.clouds.forEach((cloud) => { const x = (cloud.x + t * cloud.speed) % (WORLD_W + 200) - 100; ctx.fillStyle = 'rgba(220,244,235,' + cloud.alpha + ')'; ctx.beginPath(); ctx.ellipse(x, cloud.y, cloud.r, cloud.r * 0.28, 0, 0, TAU); ctx.ellipse(x + cloud.r * 0.55, cloud.y - 8, cloud.r * 0.6, cloud.r * 0.22, 0, 0, TAU); ctx.fill(); });
}
function regionName(world, item) { return REGIONS.find((r) => item.x >= r.x && item.x < r.x + r.w && item.y >= r.y && item.y < r.y + r.h)?.kind || 'forest'; }
function bar(ctx, x, y, w, label, value, color) { text(ctx, label, x, y, 11, '#b8d7cb', 700); text(ctx, String(Math.round(value)), x + w, y, 12, '#fff0b0', 800, 'right'); ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.fillRect(x, y + 13, w, 7); ctx.fillStyle = color; ctx.fillRect(x, y + 13, w * clamp(value / 100, 0, 1), 7); }
function drawMinimap(ctx, world, state, x, y, w, h) {
  panel(ctx, x, y, w, h, '#8de4d0'); text(ctx, 'ATLAS / N', x + 14, y + 18, 11, '#8de4d0', 800); const mx = x + 14, my = y + 32, mw = w - 28, mh = h - 46, sx = mw / WORLD_W, sy = mh / WORLD_H;
  ctx.fillStyle = '#0b3442'; ctx.fillRect(mx, my, mw, mh); REGIONS.forEach((r) => { ctx.fillStyle = r.ground; ctx.fillRect(mx + r.x * sx, my + r.y * sy, r.w * sx, r.h * sy); }); ROADS.forEach((road) => { path(ctx, road.map((p) => ({ x: mx + p.x * sx, y: my + p.y * sy }))); ctx.strokeStyle = '#e7bd73'; ctx.lineWidth = 1.5; ctx.stroke(); });
  world.landmarks.filter((p) => p.kind === 'beacon' || p.kind === 'gate' || p.kind === 'haven').forEach((p) => { ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(mx + p.x * sx, my + p.y * sy, p.kind === 'gate' ? 4 : 3, 0, TAU); ctx.fill(); });
  const px = mx + state.player.x * sx, py = my + state.player.y * sy; ctx.fillStyle = '#fff7d6'; ctx.beginPath(); ctx.arc(px, py, 4, 0, TAU); ctx.fill(); ctx.strokeStyle = '#fff7d6'; ctx.beginPath(); ctx.arc(px, py, 7, 0, TAU); ctx.stroke(); ctx.fillStyle = '#ff7b8f'; ctx.beginPath(); ctx.arc(mx + state.rival.x * sx, my + state.rival.y * sy, 3, 0, TAU); ctx.fill();
}
function drawHud(ctx, view) {
  const { ctx: c, world, state, W, H } = view; const s = state;
  panel(c, 22, 20, 302, 78, '#8de4d0'); text(c, 'VELLUM WINDS', 40, 43, 25, '#fff0b0', 900); text(c, 'COURIER EXPEDITION  ·  SEED ' + world.seed, 40, 68, 11, '#8de4d0', 700); text(c, s.region, 40, 85, 10, '#c3d7cb', 600);
  panel(c, W / 2 - 246, 20, 492, 84, '#ffd166'); text(c, 'CURRENT ROUTE', W / 2 - 226, 38, 10, '#ffd166', 800); text(c, s.mode === 'title' ? 'Light three beacons · return to the High Aerie' : s.message, W / 2 - 226, 60, 14, '#f7f2d0', 700); BEACON_IDS.forEach((id, i) => { const place = byId(world, id), active = s.activated.includes(id); c.fillStyle = active ? place.color : '#39515a'; c.beginPath(); c.arc(W / 2 - 110 + i * 110, 87, 7, 0, TAU); c.fill(); text(c, id.toUpperCase() + (active ? ' LIT' : ' SILENT'), W / 2 - 96 + i * 110, 87, 10, active ? place.color : '#8aa1a5', 700); });
  panel(c, W - 270, 20, 248, 84, '#ef9fc4'); text(c, 'TIME', W - 250, 40, 10, '#ef9fc4', 800); text(c, formatTime(s.timeLeft), W - 250, 65, 25, '#fff0b0', 900); text(c, 'SCORE', W - 130, 40, 10, '#ef9fc4', 800); text(c, String(s.score), W - 130, 65, 25, '#fff0b0', 900); text(c, 'DAMAGE ' + s.damage, W - 250, 88, 10, '#ffb0b0', 700);
  panel(c, 22, 116, 302, 112, '#c4b5fd'); text(c, 'FIELD NOTES', 40, 136, 11, '#c4b5fd', 800); wrap(c, s.message, 40, 153, 264, 12, '#d7e9df'); text(c, 'DISCOVERIES  ' + s.discovered.length + '/2     SUPPLIES  ' + s.taken.length + '/' + world.supplies.length, 40, 211, 10, '#a7f3d0', 700);
  drawMinimap(c, world, s, 22, H - 206, 286, 184);
  panel(c, W - 292, H - 158, 270, 136, '#8df4e2'); bar(c, W - 272, H - 137, 230, 'HEALTH', s.player.hp, '#ef6a7d'); bar(c, W - 272, H - 91, 230, 'ENERGY', s.player.energy, '#8df4e2'); text(c, s.player.mounted ? 'KESTREL SKIFF · FAST / WATER' : 'ON FOOT · E NEAR SKIFF TO RIDE', W - 272, H - 48, 11, '#fff0b0', 800); text(c, 'RIVAL TICK  ' + Math.max(0, RIVAL_STEP - s.rival.timer).toFixed(1) + 's', W - 272, H - 30, 10, '#ffb0b0', 700);
  panel(c, W / 2 - 286, H -  sixty(), 572, 42, '#ffd166'); text(c, 'WASD MOVE   ·   CLICK WAYPOINT   ·   E INTERACT / RIDE   ·   SPACE DASH   ·   SHIFT SPRINT', W / 2, H - 39, 11, '#f7f2d0', 700, 'center');
  if (s.mouse && s.mouse.x > 0 && s.mode === 'play') { c.strokeStyle = '#fff0b0'; c.lineWidth = 1.5; c.beginPath(); c.arc(s.mouse.x, s.mouse.y, 9, 0, TAU); c.stroke(); c.beginPath(); c.moveTo(s.mouse.x - 14, s.mouse.y); c.lineTo(s.mouse.x + 14, s.mouse.y); c.moveTo(s.mouse.x, s.mouse.y - 14); c.lineTo(s.mouse.x, s.mouse.y + 14); c.stroke(); }
}
function sixty() { return 60; }
function formatTime(value) { const seconds = Math.max(0, Math.ceil(value)); return String(Math.floor(seconds / 60)).padStart(2, '0') + ':' + String(seconds % 60).padStart(2, '0'); }
function drawTitle(ctx, view) {
  const x = 42, y = 244, w = 360, h = 238;
  const g = ctx.createLinearGradient(x - 20, 0, x + w + 30, 0); g.addColorStop(0, 'rgba(4,18,28,0.94)'); g.addColorStop(1, 'rgba(4,18,28,0.12)'); ctx.fillStyle = g; ctx.fillRect(x - 20, y - 18, w + 50, h + 36);
  panel(ctx, x, y, w, h, '#ffd166');
  text(ctx, 'A COURIER’S ATLAS', x + 22, y + 27, 12, '#8de4d0', 800);
  text(ctx, 'VELLUM', x + 20, y + 70, 42, '#fff0b0', 900); text(ctx, 'WINDS', x + 20, y + 112, 42, '#fff0b0', 900);
  wrap(ctx, 'Cross a floating archipelago on foot or by wind-skiff. Wake the three beacons and bring their song home.', x + 22, y + 139, w - 44, 13, '#d7e9df');
  rounded(ctx, x + 22, y + h - 45, w - 44, 32, 7); ctx.fillStyle = '#ffd166'; ctx.fill(); text(ctx, 'ENTER  ·  BEGIN EXPEDITION', x + w / 2, y + h - 29, 11, '#12333c', 900, 'center');
}
function drawEnd(ctx, view) {
  const { W, H, state } = view; ctx.fillStyle = 'rgba(4,15,25,0.38)'; ctx.fillRect(0, 0, W, H); const w = 500, h = 224, x = W / 2 - w / 2, y = H / 2 - h / 2 - 20; panel(ctx, x, y, w, h, state.mode === 'won' ? '#ffd166' : '#ef6a7d'); text(ctx, state.mode === 'won' ? 'SKYROAD RESTORED' : 'EXPEDITION LOST', W / 2, y + 42, 30, state.mode === 'won' ? '#fff0b0' : '#ffb0b0', 900, 'center'); text(ctx, state.mode === 'won' ? 'Three beacons. One connected world.' : 'The clouds keep their secrets a little longer.', W / 2, y + 78, 15, '#d7e9df', 600, 'center'); text(ctx, 'SCORE  ' + state.score +     '     TIME  ' + formatTime(state.timeLeft) + '     DISCOVERIES  ' + state.discovered.length + '/2', W / 2, y + 122, 15, '#8de4d0', 800, 'center'); rounded(ctx, W / 2 - 145, y + 154, 290, 42, 8); ctx.fillStyle = '#ffd166'; ctx.fill(); text(ctx, 'ENTER  ·  RIDE AGAIN', W / 2, y + 175, 13, '#12333c', 900, 'center');
}
export function draw(view) {
  const { ctx, world, state, t, W, H } = view; const covering = state.mode === 'title';
  const zoom = covering ? 0.78 : state.shot === 'end' ? 0.86 : 1;
  const target = state.player;
  const camera = covering ? { x: 600, y: 950, zoom } : { x: cameraAxis(target.x, W / (2 * zoom), WORLD_W), y: cameraAxis(target.y, H / (2 * zoom), WORLD_H), zoom };
  drawSky(ctx, W, H, t, state); ctx.save(); ctx.translate(W / 2, H / 2); ctx.scale(zoom, zoom); ctx.translate(-camera.x, -camera.y); drawWorld(ctx, world, state, t); ctx.restore(); drawHud(ctx, { ...view, camera });
  if (covering) drawTitle(ctx, view); if (state.mode === 'won' || state.mode === 'lost') drawEnd(ctx, view);
  const vignette = ctx.createRadialGradient(W / 2, H / 2, H * 0.2, W / 2, H / 2, W * 0.72); vignette.addColorStop(0, 'rgba(0,0,0,0)'); vignette.addColorStop(1, 'rgba(0,8,18,0.38)'); ctx.fillStyle = vignette; ctx.fillRect(0, 0, W, H); return camera;
}
