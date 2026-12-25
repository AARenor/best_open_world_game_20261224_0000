// hud.js — the screen-space interface: objective strip, bars, minimap,
// controls, messages and the title / win / loss panels.
import { WORLD_W, WORLD_H, REGIONS } from './world.js';
import { objectiveOf } from './render.js';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panel(ctx, x, y, w, h) {
  rr(ctx, x, y, w, h, 10);
  ctx.fillStyle = 'rgba(8,14,26,0.82)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(140,170,210,0.35)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

function fmtTime(s) {
  const v = Math.max(0, s);
  const m = Math.floor(v / 60);
  const ss = Math.floor(v % 60);
  return m + ':' + String(ss).padStart(2, '0');
}

export function drawHud(view) {
  const { ctx, world, state, W, H } = view;
  if (state.mode === 'title') {
    drawTitle(ctx, view);
    return;
  }
  if (state.mode === 'won' || state.mode === 'lost') {
    drawEnd(ctx, view);
    return;
  }

  // objective strip
  const stripW = 620;
  const sx = W / 2 - stripW / 2;
  panel(ctx, sx, 14, stripW, 46);
  ctx.textAlign = 'left';
  ctx.font = '700 17px system-ui, sans-serif';
  ctx.fillStyle = '#ffd98a';
  ctx.fillText('NIGHTBLOOM PETALS', sx + 18, 44);
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.arc(sx + 218 + i * 24, 38, 8, 0, Math.PI * 2);
    ctx.fillStyle = i < state.petals ? '#ffb3d9' : 'rgba(255,179,217,0.22)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,179,217,0.7)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
  const obj = objectiveOf(world, state);
  ctx.font = '600 15px system-ui, sans-serif';
  ctx.fillStyle = '#c8d8e8';
  const goal = state.petals >= 3 ? 'REACH THE DAWN GATE' : 'NEXT: ' + (obj ? obj.name.toUpperCase() : '');
  ctx.fillText(goal, sx + 300, 44);
  ctx.textAlign = 'right';
  ctx.font = '700 20px system-ui, sans-serif';
  ctx.fillStyle = state.timeLeft < 20 ? '#ff8a8a' : '#e8f0ff';
  ctx.fillText(fmtTime(state.timeLeft), sx + stripW - 18, 45);
  ctx.textAlign = 'left';

  // title and region, top left
  ctx.font = '800 22px system-ui, sans-serif';
  ctx.fillStyle = '#e8f0ff';
  ctx.fillText('LANTERNWAKE', 20, 36);
  ctx.font = '600 14px system-ui, sans-serif';
  ctx.fillStyle = '#9fb4c8';
  ctx.fillText(world.regionAt(state.player.x, state.player.y).name, 20, 56);

  // bars above the minimap
  const mapW = 232;
  const mapH = Math.round((mapW * WORLD_H) / WORLD_W);
  const mx = 18;
  const my = H - 18 - mapH;
  drawBars(ctx, state, mx, my - 52, mapW);
  drawMinimap(ctx, view, mx, my, mapW, mapH);

  // controls, bottom right
  const lines = [
    'WASD / arrows — move',
    'Click — set a waypoint',
    'Shift — sprint (on foot)',
    'E — mount / dismount moonhare',
    'Enter — start / restart',
  ];
  const cw = 272;
  const ch = 20 + lines.length * 21;
  const cx0 = W - 18 - cw;
  const cy0 = H - 18 - ch;
  panel(ctx, cx0, cy0, cw, ch);
  ctx.font = '500 14px system-ui, sans-serif';
  lines.forEach((ln, i) => {
    ctx.fillStyle = i === 0 ? '#e8f0ff' : '#9fb4c8';
    ctx.fillText(ln, cx0 + 14, cy0 + 26 + i * 21);
  });

  // center message
  if (state.message && state.messageLife > 0) {
    ctx.textAlign = 'center';
    ctx.font = '700 20px system-ui, sans-serif';
    ctx.globalAlpha = Math.min(1, state.messageLife * 1.6);
    ctx.lineWidth = 5;
    ctx.strokeStyle = 'rgba(6,10,20,0.9)';
    ctx.strokeText(state.message, W / 2, H - 120);
    ctx.fillStyle = '#ffe9b0';
    ctx.fillText(state.message, W / 2, H - 120);
    ctx.globalAlpha = 1;
    ctx.textAlign = 'left';
  }
}

function drawBars(ctx, state, x, y, w) {
  const p = state.player;
  ctx.font = '700 12px system-ui, sans-serif';
  ctx.fillStyle = '#c8d8e8';
  ctx.fillText('VIGOR', x, y + 11);
  rr(ctx, x + 52, y, w - 52, 13, 6);
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fill();
  rr(ctx, x + 52, y, (w - 52) * Math.max(0, p.hp / p.maxHp), 13, 6);
  ctx.fillStyle = '#e05a5a';
  ctx.fill();
  ctx.fillStyle = '#c8d8e8';
  ctx.fillText('WIND', x, y + 32);
  rr(ctx, x + 52, y + 21, w - 52, 10, 5);
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fill();
  rr(ctx, x + 52, y + 21, (w - 52) * Math.max(0, p.stamina / 100), 10, 5);
  ctx.fillStyle = '#5ad0a0';
  ctx.fill();
}

function drawMinimap(ctx, view, x, y, w, h) {
  const { world, state } = view;
  const s = w / WORLD_W;
  panel(ctx, x, y, w, h);
  ctx.save();
  rr(ctx, x, y, w, h, 10);
  ctx.clip();
  for (const reg of REGIONS) {
    ctx.globalAlpha = 0.5;
    ctx.fillStyle = reg.accent;
    ctx.fillRect(x + reg.x * s, y + reg.y * s, reg.w * s, reg.h * s);
  }
  ctx.globalAlpha = 1;
  ctx.strokeStyle = '#3a6a8a';
  ctx.lineWidth = Math.max(2, world.riverHalf * 2 * s);
  ctx.beginPath();
  for (let wy = 0; wy <= WORLD_H; wy += 100) {
    const px = x + world.riverX(wy) * s;
    const py = y + wy * s;
    if (wy === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.stroke();
  ctx.strokeStyle = 'rgba(190,170,120,0.5)';
  ctx.lineWidth = 1.5;
  for (const road of world.roads) {
    ctx.beginPath();
    road.forEach(([rx, ry], i) => {
      if (i) ctx.lineTo(x + rx * s, y + ry * s);
      else ctx.moveTo(x + rx * s, y + ry * s);
    });
    ctx.stroke();
  }
  const obj = objectiveOf(world, state);
  if (obj) {
    ctx.strokeStyle = '#ffd98a';
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(x + state.player.x * s, y + state.player.y * s);
    ctx.lineTo(x + obj.x * s, y + obj.y * s);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  for (const l of world.landmarks) {
    const lx = x + l.x * s;
    const ly = y + l.y * s;
    const done = state.collected.includes(l.id);
    if (l.kind === 'goal') {
      ctx.strokeStyle = '#ffd98a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(lx, ly - 8);
      ctx.lineTo(lx, ly + 8);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(lx - 8, ly);
      ctx.lineTo(lx + 8, ly);
      ctx.stroke();
      ctx.fillStyle = '#ffd98a';
      ctx.beginPath();
      ctx.arc(lx, ly, 3.5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle =
        l.kind === 'petal' ? (done ? '#5a4a58' : '#ffb3d9')
        : l.kind === 'start' ? '#a8e6a0'
        : '#9fb4c8';
      ctx.beginPath();
      ctx.arc(lx, ly, l.kind === 'scenery' ? 3 : 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (!state.player.mounted) {
    ctx.fillStyle = '#e8e4d8';
    ctx.beginPath();
    ctx.arc(x + world.mount.x * s, y + world.mount.y * s, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.save();
  ctx.translate(x + state.rival.x * s, y + state.rival.y * s);
  ctx.rotate(Math.PI / 4);
  ctx.fillStyle = '#ff5a5a';
  ctx.fillRect(-4, -4, 8, 8);
  ctx.restore();
  ctx.save();
  ctx.translate(x + state.player.x * s, y + state.player.y * s);
  ctx.rotate(state.player.facing);
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#0a1420';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(7, 0);
  ctx.lineTo(-5, 4.5);
  ctx.lineTo(-5, -4.5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  ctx.restore();
  ctx.strokeStyle = 'rgba(140,170,210,0.5)';
  ctx.lineWidth = 1.5;
  rr(ctx, x, y, w, h, 10);
  ctx.stroke();
}

function drawTitle(ctx, view) {
  const { state, W, H, t } = view;
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, 'rgba(4,8,18,0.55)');
  grad.addColorStop(0.5, 'rgba(4,8,18,0.25)');
  grad.addColorStop(1, 'rgba(4,8,18,0.75)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.font = '800 74px system-ui, sans-serif';
  ctx.lineWidth = 8;
  ctx.strokeStyle = 'rgba(4,8,18,0.9)';
  ctx.strokeText('LANTERNWAKE', W / 2, H * 0.34);
  const tg = ctx.createLinearGradient(0, H * 0.24, 0, H * 0.36);
  tg.addColorStop(0, '#fff3c4');
  tg.addColorStop(1, '#ffb36a');
  ctx.fillStyle = tg;
  ctx.fillText('LANTERNWAKE', W / 2, H * 0.34);
  ctx.font = '600 21px system-ui, sans-serif';
  ctx.fillStyle = '#c8d8e8';
  ctx.fillText('A night crossing of the vale — gather three nightbloom petals', W / 2, H * 0.34 + 44);
  ctx.fillText('and carry them to the Dawn Gate before the Hollow Knight finds you.', W / 2, H * 0.34 + 72);
  ctx.font = '700 24px system-ui, sans-serif';
  ctx.globalAlpha = 0.55 + 0.45 * Math.abs(Math.sin(t * 2.2));
  ctx.fillStyle = '#ffd98a';
  ctx.fillText('Press Enter or click to begin', W / 2, H * 0.62);
  ctx.globalAlpha = 1;
  ctx.font = '500 16px system-ui, sans-serif';
  ctx.fillStyle = '#9fb4c8';
  const lines = [
    'WASD / arrows to move · click to set a waypoint · Shift to sprint',
    'E near the moonhare to ride it · three petals open the Dawn Gate',
    'the Hollow Knight hops every 700 ms — watch the red ring and the damage numbers',
  ];
  lines.forEach((ln, i) => ctx.fillText(ln, W / 2, H * 0.62 + 40 + i * 26));
  ctx.font = '600 14px system-ui, sans-serif';
  ctx.fillStyle = '#6f8296';
  ctx.fillText('seed ' + state.seed + ' · an original offline open world', W / 2, H - 30);
  ctx.textAlign = 'left';
}

function drawEnd(ctx, view) {
  const { state, W, H, t } = view;
  const won = state.mode === 'won';
  ctx.fillStyle = won ? 'rgba(20,12,8,0.45)' : 'rgba(6,4,12,0.6)';
  ctx.fillRect(0, 0, W, H);
  const pw = 560;
  const ph = 320;
  const px = W / 2 - pw / 2;
  const py = H / 2 - ph / 2;
  panel(ctx, px, py, pw, ph);
  ctx.textAlign = 'center';
  ctx.font = '800 44px system-ui, sans-serif';
  ctx.fillStyle = won ? '#ffd98a' : '#ff8a8a';
  ctx.fillText(won ? 'DAWN BREAKS' : 'THE NIGHT TAKES YOU', W / 2, py + 72);
  ctx.font = '600 18px system-ui, sans-serif';
  ctx.fillStyle = '#c8d8e8';
  const rows = won
    ? [
        'Three nightbloom petals delivered to the Dawn Gate.',
        'Time remaining  ' + fmtTime(state.timeLeft),
        'Damage taken from the Hollow Knight  ' + state.damageTaken,
        state.player.mounted ? 'You rode the moonhare home.' : 'You made the crossing on foot.',
      ]
    : [state.reason, 'Petals gathered  ' + state.petals + ' / 3', 'Damage taken  ' + state.damageTaken];
  rows.forEach((r, i) => ctx.fillText(r, W / 2, py + 122 + i * 32));
  ctx.font = '700 20px system-ui, sans-serif';
  ctx.globalAlpha = 0.6 + 0.4 * Math.abs(Math.sin(t * 2.2));
  ctx.fillStyle = '#ffd98a';
  ctx.fillText('Press Enter to run the vale again', W / 2, py + ph - 34);
  ctx.globalAlpha = 1;
  ctx.textAlign = 'left';
}
