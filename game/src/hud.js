// hud.js — screen-space expedition interface, journal, minimap and end cards.
import { WORLD_W, WORLD_H, REGIONS, findLandmark } from './world.js';
import { objectiveOf, BEACON_IDS } from './game.js';

function rounded(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath(); ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius); ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius); ctx.arcTo(x, y, x + w, y, radius); ctx.closePath();
}

function panel(ctx, x, y, w, h, accent) {
  rounded(ctx, x, y, w, h, 12);
  ctx.fillStyle = 'rgba(17,39,52,0.88)'; ctx.fill();
  ctx.strokeStyle = accent || 'rgba(196,231,218,0.38)'; ctx.lineWidth = 1.5; ctx.stroke();
}

function label(ctx, text, x, y, size, color, weight, align) {
  ctx.font = (weight || 600) + ' ' + (size || 14) + 'px system-ui, sans-serif';
  ctx.fillStyle = color || '#e9f5e9'; ctx.textAlign = align || 'left'; ctx.textBaseline = 'alphabetic';
  ctx.fillText(text, x, y); ctx.textAlign = 'left';
}

function timeText(seconds) {
  const value = Math.max(0, Math.ceil(seconds));
  return Math.floor(value / 60) + ':' + String(value % 60).padStart(2, '0');
}

function bar(ctx, x, y, w, h, value, color, back) {
  rounded(ctx, x, y, w, h, h / 2); ctx.fillStyle = back || 'rgba(255,255,255,0.13)'; ctx.fill();
  rounded(ctx, x, y, Math.max(0, w * Math.min(1, value)), h, h / 2); ctx.fillStyle = color; ctx.fill();
}

function beaconIcon(ctx, x, y, done, color) {
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = done ? (color || '#a9fff1') : 'rgba(255,255,255,0.16)';
  ctx.strokeStyle = done ? (color || '#a9fff1') : 'rgba(255,238,178,0.6)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(0, -11); ctx.lineTo(8, 0); ctx.lineTo(0, 11); ctx.lineTo(-8, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
  if (done) { ctx.strokeStyle = '#17404a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-4, 0); ctx.lineTo(-1, 4); ctx.lineTo(5, -4); ctx.stroke(); }
  ctx.restore();
}

function drawMinimap(ctx, view, x, y, w, h) {
  const { world, state } = view;
  panel(ctx, x, y, w, h, 'rgba(255,226,150,0.65)');
  const pad = 10;
  const mw = w - pad * 2;
  const mh = h - pad * 2 - 20;
  const sx = mw / WORLD_W;
  const sy = mh / WORLD_H;
  const ox = x + pad;
  const oy = y + 27;
  label(ctx, 'ATLAS MAP', x + 13, y + 19, 12, '#ffe3a0', 800);
  label(ctx, 'N', x + w - 20, y + 19, 11, '#b8fff1', 800);
  ctx.save(); rounded(ctx, ox, oy, mw, mh, 7); ctx.clip();
  ctx.fillStyle = '#294f5b'; ctx.fillRect(ox, oy, mw, mh);
  for (const region of REGIONS) {
    ctx.globalAlpha = 0.82; ctx.fillStyle = region.ground;
    ctx.fillRect(ox + region.x * sx, oy + region.y * sy, region.w * sx, region.h * sy);
  }
  ctx.globalAlpha = 1;
  ctx.strokeStyle = '#65c6ca'; ctx.lineWidth = Math.max(3, world.riverHalf * 2 * sx);
  ctx.beginPath();
  for (let wy = 0; wy <= WORLD_H; wy += 80) {
    const px = ox + world.riverX(wy) * sx; const py = oy + wy * sy;
    if (wy === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,225,157,0.7)'; ctx.lineWidth = 1.5;
  for (const road of world.roads) {
    ctx.beginPath(); road.forEach((point, i) => i ? ctx.lineTo(ox + point[0] * sx, oy + point[1] * sy) : ctx.moveTo(ox + point[0] * sx, oy + point[1] * sy)); ctx.stroke();
  }
  const objective = objectiveOf(world, state);
  if (objective && state.mode !== 'won') {
    ctx.strokeStyle = '#ffe49a'; ctx.lineWidth = 2; ctx.setLineDash([4, 3]);
    ctx.beginPath(); ctx.moveTo(ox + state.player.x * sx, oy + state.player.y * sy); ctx.lineTo(ox + objective.x * sx, oy + objective.y * sy); ctx.stroke(); ctx.setLineDash([]);
  }
  for (const landmark of world.landmarks) {
    const lx = ox + landmark.x * sx; const ly = oy + landmark.y * sy;
    const done = state.collected.includes(landmark.id);
    if (landmark.kind === 'beacon') beaconIcon(ctx, lx, ly, done, done ? '#a9fff1' : '#ffe08a');
    else {
      ctx.fillStyle = landmark.kind === 'gate' ? '#ffe8a0' : landmark.kind === 'vehicle' ? '#b8f1df' : '#e6e1cf';
      ctx.beginPath(); ctx.arc(lx, ly, landmark.kind === 'gate' ? 5 : 3, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.save(); ctx.translate(ox + state.rival.x * sx, oy + state.rival.y * sy); ctx.rotate(Math.PI / 4); ctx.fillStyle = '#ff6477'; ctx.fillRect(-4, -4, 8, 8); ctx.restore();
  ctx.save(); ctx.translate(ox + state.player.x * sx, oy + state.player.y * sy); ctx.rotate(state.player.facing);
  ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#173b4a'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(8, 0); ctx.lineTo(-5, 5); ctx.lineTo(-5, -5); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,238,178,0.5)'; ctx.lineWidth = 1; rounded(ctx, ox, oy, mw, mh, 7); ctx.stroke();
}

function drawJournal(ctx, view, x, y, w, h) {
  const { world, state } = view;
  panel(ctx, x, y, w, h);
  label(ctx, 'FIELD JOURNAL', x + 15, y + 25, 14, '#ffe3a0', 800);
  label(ctx, 'RESTORE THE SKY BEACONS', x + 15, y + 45, 10, '#9fc8c2', 700);
  BEACON_IDS.forEach((id, index) => {
    const landmark = findLandmark(world, id);
    const done = state.collected.includes(id);
    const distance = Math.round(Math.hypot(state.player.x - landmark.x, state.player.y - landmark.y) / 10) * 10;
    const yy = y + 76 + index * 43;
    beaconIcon(ctx, x + 24, yy - 5, done, done ? '#a9fff1' : '#ffe08a');
    label(ctx, landmark.name, x + 42, yy, 13, done ? '#a9fff1' : '#f4f1dc', 700);
    label(ctx, done ? 'SYNCED' : distance + ' m away', x + 42, yy + 16, 11, done ? '#7fd8cb' : '#b5c9c5', 500);
  });
  ctx.strokeStyle = 'rgba(196,231,218,0.2)'; ctx.beginPath(); ctx.moveTo(x + 14, y + h - 57); ctx.lineTo(x + w - 14, y + h - 57); ctx.stroke();
  label(ctx, 'DISCOVERIES', x + 15, y + h - 35, 10, '#9fc8c2', 700);
  label(ctx, state.discovered.length + ' / ' + world.landmarks.length, x + w - 15, y + h - 35, 13, '#ffe3a0', 800, 'right');
  label(ctx, 'Road travel is faster · springs restore vigor', x + 15, y + h - 15, 10, '#b5c9c5', 500);
}

function drawStatus(ctx, view, x, y, w, h) {
  const { state } = view;
  const p = state.player;
  panel(ctx, x, y, w, h);
  label(ctx, 'EXPEDITION STATUS', x + 14, y + 23, 12, '#ffe3a0', 800);
  label(ctx, 'VIGOR', x + 14, y + 49, 11, '#c5d9d2', 700);
  label(ctx, Math.ceil(p.hp) + ' / ' + p.maxHp, x + w - 14, y + 49, 11, '#ffb0a0', 800, 'right');
  bar(ctx, x + 14, y + 57, w - 28, 10, p.hp / p.maxHp, '#f07f6f');
  label(ctx, 'WIND', x + 14, y + 87, 11, '#c5d9d2', 700);
  label(ctx, Math.ceil(p.stamina) + ' / 100', x + w - 14, y + 87, 11, '#a9fff1', 800, 'right');
  bar(ctx, x + 14, y + 95, w - 28, 9, p.stamina / 100, '#62d4b5');
  label(ctx, 'TRAVEL MODE', x + 14, y + 128, 10, '#9fc8c2', 700);
  label(ctx, p.mounted ? 'SAIL-SKIFF · FAST' : 'ON FOOT · SPRINT', x + 14, y + 147, 14, p.mounted ? '#ffe3a0' : '#f4f1dc', 800);
  label(ctx, 'SUNSHARDS  ' + state.sunshards, x + 14, y + h - 14, 12, '#ffe3a0', 800);
}

function drawPlay(ctx, view) {
  const { world, state, W, H } = view;
  const objective = objectiveOf(world, state);
  panel(ctx, 18, 16, 298, 74, 'rgba(255,226,150,0.6)');
  label(ctx, 'SOLSTICE ATLAS', 34, 43, 23, '#fff0b8', 900);
  label(ctx, worldRegion(world, state.player.x, state.player.y).name + '  ·  GOLDEN HOUR', 34, 65, 12, '#b8d9ce', 600);
  label(ctx, 'DAY 01', 34, 81, 10, '#7fb4ae', 700);

  panel(ctx, 332, 16, 596, 74, 'rgba(255,226,150,0.6)');
  label(ctx, 'ATLAS RESTORATION', 350, 38, 12, '#ffe3a0', 800);
  BEACON_IDS.forEach((id, i) => beaconIcon(ctx, 355 + i * 27, 61, state.collected.includes(id), state.collected.includes(id) ? '#a9fff1' : '#ffe08a'));
  label(ctx, state.beacons + ' / 3 SYNCED', 445, 65, 12, '#a9fff1', 800);
  label(ctx, state.beacons >= 3 ? 'REACH THE DAWN GATE' : 'NEXT · ' + (objective ? objective.name.toUpperCase() : 'DAWN GATE'), 545, 43, 13, '#f4f1dc', 800);
  label(ctx, state.beacons >= 3 ? 'The gate is open' : 'Follow the gold route thread', 545, 65, 11, '#b5c9c5', 500);
  label(ctx, timeText(state.timeLeft), 910, 61, 28, state.timeLeft < 20 ? '#ff9a8f' : '#fff0b8', 900, 'right');

  panel(ctx, 944, 16, W - 962, 74);
  label(ctx, 'EXPEDITION SCORE', 960, 38, 11, '#9fc8c2', 800);
  label(ctx, String(state.score).padStart(5, '0'), 960, 67, 27, '#ffe3a0', 900);
  label(ctx, 'SUNSHARDS', W - 28, 38, 10, '#9fc8c2', 800, 'right');
  label(ctx, String(state.sunshards), W - 28, 65, 23, '#a9fff1', 900, 'right');

  drawJournal(ctx, view, 18, 108, 276, 254);
  drawMinimap(ctx, view, W - 292, 108, 274, 194);
  drawStatus(ctx, view, W - 292, 316, 274, 176);

  panel(ctx, 18, H - 78, 386, 60);
  label(ctx, 'WASD / ARROWS  move    SHIFT  sprint', 32, H - 52, 12, '#f4f1dc', 700);
  label(ctx, 'CLICK  waypoint    E  interact / mount', 32, H - 31, 12, '#b5c9c5', 500);
  panel(ctx, 420, H - 78, W - 738, 60, 'rgba(255,226,150,0.5)');
  label(ctx, state.mode === 'play' ? view.game.prompt() : '', 438, H - 48, 13, '#ffe3a0', 700);
  label(ctx, 'M  sound    ENTER  restart after the expedition', 438, H - 27, 11, '#b5c9c5', 500);

  if (state.message && state.messageLife > 0) {
    const alpha = Math.min(1, state.messageLife * 1.5);
    ctx.globalAlpha = alpha;
    ctx.font = '800 16px system-ui, sans-serif';
    const width = Math.min(650, Math.max(360, ctx.measureText(state.message).width + 70));
    panel(ctx, W / 2 - width / 2, H - 145, width, 42, 'rgba(255,226,150,0.55)');
    label(ctx, state.message, W / 2, H - 118, 16, '#fff0b8', 800, 'center');
    ctx.globalAlpha = 1;
  }
}

function worldRegion(world, x, y) {
  return REGIONS[(y >= WORLD_H / 2 ? 2 : 0) + (x >= WORLD_W / 2 ? 1 : 0)];
}

function drawTitle(ctx, view) {
  const { state, W, H, t } = view;
  const shade = ctx.createLinearGradient(0, 0, W, 0);
  shade.addColorStop(0, 'rgba(12,35,48,0.9)'); shade.addColorStop(0.58, 'rgba(12,35,48,0.5)'); shade.addColorStop(1, 'rgba(12,35,48,0.08)');
  ctx.fillStyle = shade; ctx.fillRect(0, 0, W, H);
  panel(ctx, 48, 70, 580, H - 140, 'rgba(255,226,150,0.7)');
  label(ctx, 'AN ORIGINAL OFFLINE EXPEDITION', 76, 108, 12, '#a9fff1', 800);
  label(ctx, 'SOLSTICE', 74, 178, 62, '#fff0b8', 900);
  label(ctx, 'ATLAS', 74, 238, 62, '#ffe3a0', 900);
  label(ctx, 'Four living regions. One road home.', 78, 276, 20, '#e5f2e7', 600);
  label(ctx, 'Cross forests, dunes, coast and highlands on foot', 78, 304, 14, '#b8d9ce', 500);
  label(ctx, 'or by sail-skiff. Wake three beacons before dusk.', 78, 326, 14, '#b8d9ce', 500);
  rounded(ctx, 76, 356, 522, 74, 10); ctx.fillStyle = 'rgba(255,224,138,0.12)'; ctx.fill();
  ctx.strokeStyle = 'rgba(255,224,138,0.5)'; ctx.stroke();
  label(ctx, 'YOUR TASK', 94, 380, 11, '#ffe3a0', 800);
  label(ctx, 'Sync 3 sky beacons  →  reach the Dawn Gate', 94, 407, 17, '#fff0b8', 800);
  const features = [['04', 'REGIONS TO CROSS'], ['02', 'TRAVEL MODES'], ['120', 'SECONDS TO WIN']];
  features.forEach((feature, i) => {
    const x = 78 + i * 174;
    label(ctx, feature[0], x, 474, 28, i === 1 ? '#a9fff1' : '#ffe3a0', 900);
    label(ctx, feature[1], x, 495, 10, '#b8d9ce', 700);
  });
  const pulse = 0.72 + Math.abs(Math.sin(t * 2.4)) * 0.28;
  ctx.globalAlpha = pulse;
  rounded(ctx, 76, 532, 522, 58, 10); ctx.fillStyle = '#f2c76f'; ctx.fill();
  label(ctx, 'PRESS ENTER OR CLICK TO BEGIN', 337, 569, 18, '#17374a', 900, 'center');
  ctx.globalAlpha = 1;
  label(ctx, 'WASD move  ·  click waypoint  ·  E interact  ·  Shift sprint', 78, 622, 12, '#d5e7dc', 600);
  label(ctx, 'Seed ' + state.seed + '  ·  original canvas art and WebAudio', 78, 646, 11, '#8fb9b2', 500);
  panel(ctx, W - 304, H - 150, 256, 92, 'rgba(169,255,241,0.5)');
  label(ctx, 'LIVE WORLD', W - 286, H - 122, 11, '#a9fff1', 800);
  label(ctx, 'Roads · river crossings · ruins', W - 286, H - 98, 12, '#f4f1dc', 600);
  label(ctx, 'A rival stalks every 700 ms', W - 286, H - 76, 12, '#ffb0c0', 600);
}

function drawEnd(ctx, view) {
  const { state, W, H, t } = view;
  const won = state.mode === 'won';
  ctx.fillStyle = won ? 'rgba(15,45,52,0.48)' : 'rgba(35,25,45,0.66)'; ctx.fillRect(0, 0, W, H);
  const w = 650; const h = 420; const x = W / 2 - w / 2; const y = H / 2 - h / 2;
  panel(ctx, x, y, w, h, won ? 'rgba(255,226,150,0.85)' : 'rgba(255,154,172,0.7)');
  label(ctx, won ? 'EXPEDITION COMPLETE' : 'EXPEDITION ENDED', W / 2, y + 42, 12, won ? '#a9fff1' : '#ffb0c0', 800, 'center');
  label(ctx, won ? 'ATLAS RESTORED' : 'THE GLOAM WINS', W / 2, y + 94, 44, won ? '#fff0b8' : '#ffb0c0', 900, 'center');
  label(ctx, state.reason, W / 2, y + 130, 15, '#e5f2e7', 600, 'center');
  BEACON_IDS.forEach((id, i) => beaconIcon(ctx, W / 2 - 54 + i * 54, y + 169, state.collected.includes(id), '#ffe08a'));
  const rows = [
    ['SCORE', String(state.score)],
    ['TIME REMAINING', timeText(state.timeLeft)],
    ['DISCOVERIES', state.discovered.length + ' / ' + view.world.landmarks.length],
    ['DAMAGE TAKEN', String(Math.round(state.damageTaken))],
  ];
  rows.forEach((row, i) => {
    const yy = y + 214 + i * 29;
    label(ctx, row[0], x + 70, yy, 12, '#9fc8c2', 700);
    label(ctx, row[1], x + w - 70, yy, 16, '#fff0b8', 800, 'right');
  });
  ctx.globalAlpha = 0.72 + Math.abs(Math.sin(t * 2.2)) * 0.28;
  label(ctx, 'PRESS ENTER OR CLICK TO RUN THE ATLAS AGAIN', W / 2, y + h - 30, 15, won ? '#a9fff1' : '#ffb0c0', 800, 'center');
  ctx.globalAlpha = 1;
}

export function drawHud(view) {
  const { ctx, state } = view;
  ctx.textBaseline = 'alphabetic';
  if (state.mode === 'title') drawTitle(ctx, view);
  else if (state.mode === 'won' || state.mode === 'lost') drawEnd(ctx, view);
  else drawPlay(ctx, view);
}
