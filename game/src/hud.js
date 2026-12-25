// The interface: the task panel, the valley minimap, hints and messages, and the title,
// win and loss overlays. All of it drawn on the same canvas as the world.
export function drawHud(ctx, state, world) {
  const W = ctx.canvas.width;
  const H = ctx.canvas.height;
  drawTaskPanel(ctx, state, 16, 16);
  drawMinimap(ctx, state, world, W - 286, 16);
  drawHint(ctx, state, W, H);
  drawOverlay(ctx, state, W, H);
}

export function formatTime(s) {
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60);
  return m + ':' + String(sec).padStart(2, '0');
}

function panel(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r ?? 10);
  ctx.fillStyle = 'rgba(18,13,26,0.78)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(240,205,130,0.35)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

function bar(ctx, x, y, w, h, frac, color) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, h / 2);
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fill();
  ctx.beginPath();
  ctx.roundRect(x, y, Math.max(h, w * Math.max(0, Math.min(1, frac))), h, h / 2);
  ctx.fillStyle = color;
  ctx.fill();
}

function drawTaskPanel(ctx, state, x, y) {
  const w = 340;
  const h = 158;
  panel(ctx, x, y, w, h);
  const p = state.player;
  ctx.textAlign = 'left';
  ctx.font = "700 21px Georgia, 'Times New Roman', serif";
  ctx.fillStyle = '#f0c96a';
  ctx.fillText('GLASSWIND RUN', x + 18, y + 32);
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillStyle = '#ece2cf';
  const task = state.seals < 3 ? 'Sun seals ' + state.seals + '/3 — reach the Sun Beacon' : 'All three seals — reach the Sun Beacon!';
  ctx.fillText(task, x + 18, y + 56);
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.arc(x + 28 + i * 30, y + 80, 9, 0, Math.PI * 2);
    if (i < state.seals) {
      ctx.fillStyle = '#f0c96a';
      ctx.fill();
      ctx.strokeStyle = '#a97b22';
    } else {
      ctx.fillStyle = 'rgba(255,255,255,0.06)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(240,220,170,0.5)';
    }
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.textAlign = 'right';
  ctx.font = "700 30px Georgia, 'Times New Roman', serif";
  ctx.fillStyle = state.timeLeft <= 20 ? '#ff9a8a' : '#f5ead2';
  ctx.fillText(formatTime(state.timeLeft), x + w - 18, y + 36);
  ctx.textAlign = 'left';
  ctx.font = '11px system-ui, sans-serif';
  ctx.fillStyle = '#b9ae9c';
  ctx.fillText('HP', x + 18, y + 116);
  bar(ctx, x + 44, y + 106, 180, 10, p.hp / 100, '#d95f5f');
  ctx.fillText('STAMINA', x + 18, y + 140);
  bar(ctx, x + 74, y + 130, 150, 10, p.stamina / 100, '#e0b45a');
  ctx.textAlign = 'right';
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillStyle = '#b9ae9c';
  ctx.fillText(p.mounted ? 'sand-strider' : 'on foot', x + w - 18, y + 140);
}

function drawMinimap(ctx, state, world, x, y) {
  const w = 270;
  const h = 208;
  panel(ctx, x, y, w, h);
  ctx.textAlign = 'center';
  ctx.font = "700 13px Georgia, 'Times New Roman', serif";
  ctx.fillStyle = '#f0c96a';
  ctx.fillText('THE GLASSWIND', x + w / 2, y + 20);
  const mw = 250;
  const mh = 168;
  const s = Math.min(mw / world.w, mh / world.h);
  const ox = x + 10 + (mw - world.w * s) / 2;
  const oy = y + 30;
  const px = (wx) => ox + wx * s;
  const py = (wy) => oy + wy * s;
  ctx.fillStyle = '#7a6242';
  ctx.fillRect(ox, oy, world.w * s, world.h * s);
  ctx.strokeStyle = 'rgba(60,80,90,0.8)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  world.river.forEach((p, i) => (i === 0 ? ctx.moveTo(px(p.x), py(p.y)) : ctx.lineTo(px(p.x), py(p.y))));
  ctx.stroke();
  ctx.strokeStyle = 'rgba(240,220,170,0.5)';
  ctx.lineWidth = 1.5;
  for (const road of world.roads) {
    ctx.beginPath();
    road.forEach((p, i) => (i === 0 ? ctx.moveTo(px(p.x), py(p.y)) : ctx.lineTo(px(p.x), py(p.y))));
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(90,58,38,0.9)';
  for (const m of world.mesas) {
    ctx.beginPath();
    ctx.arc(px(m.cx), py(m.cy), Math.max(2, m.r * s), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.font = '9px system-ui, sans-serif';
  for (const lm of world.landmarks) {
    const lx = px(lm.x);
    const ly = py(lm.y);
    ctx.fillStyle = '#2e1c12';
    ctx.beginPath();
    ctx.arc(lx, ly, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f5ead2';
    const left = lm.id === 'beacon' || lm.id === 'wreck';
    ctx.textAlign = left ? 'right' : 'left';
    ctx.fillText(lm.short, left ? lx - 6 : lx + 6, ly + 3);
  }
  for (const seal of world.seals) {
    ctx.beginPath();
    ctx.arc(px(seal.x), py(seal.y), 3, 0, Math.PI * 2);
    if (seal.taken) {
      ctx.strokeStyle = 'rgba(240,201,106,0.4)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    } else {
      ctx.fillStyle = '#f0c96a';
      ctx.fill();
    }
  }
  const b = world.beacon;
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const r = i % 2 === 0 ? 6 : 2.5;
    const sx = px(b.x) + Math.cos(a) * r;
    const sy = py(b.y) + Math.sin(a) * r;
    i === 0 ? ctx.moveTo(sx, sy) : ctx.lineTo(sx, sy);
  }
  ctx.closePath();
  ctx.fill();
  if (state.waypoint) {
    ctx.strokeStyle = '#fff2c8';
    ctx.lineWidth = 1.5;
    const wx = px(state.waypoint.x);
    const wy = py(state.waypoint.y);
    ctx.beginPath();
    ctx.moveTo(wx - 4, wy - 4);
    ctx.lineTo(wx + 4, wy + 4);
    ctx.moveTo(wx + 4, wy - 4);
    ctx.lineTo(wx - 4, wy + 4);
    ctx.stroke();
  }
  const r = state.rival;
  ctx.fillStyle = '#ff6a6a';
  ctx.strokeStyle = '#5a1f1f';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(px(r.x), py(r.y), 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  const p = state.player;
  ctx.save();
  ctx.translate(px(p.x), py(p.y));
  ctx.rotate(p.aim);
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#2e1c12';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(6, 0);
  ctx.lineTo(-4, -4);
  ctx.lineTo(-4, 4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  ctx.strokeStyle = 'rgba(240,205,130,0.35)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(ox, oy, world.w * s, world.h * s);
}

function pill(ctx, cx, y, text, color, font) {
  ctx.font = font;
  const tw = ctx.measureText(text).width;
  panel(ctx, cx - tw / 2 - 14, y, tw + 28, 34, 17);
  ctx.textAlign = 'center';
  ctx.fillStyle = color;
  ctx.fillText(text, cx, y + 23);
}

function drawHint(ctx, state, W, H) {
  if (state.msgLife > 0 && state.msg) {
    pill(ctx, W / 2, H - 100, state.msg, '#f0c96a', '700 16px system-ui, sans-serif');
  }
  if (state.mode !== 'play') return;
  const p = state.player;
  let text;
  if (p.mounted) {
    text = 'WASD ride · mouse aims · click waypoint · Space strike · E dismount';
  } else if (Math.hypot(p.x - state.strider.x, p.y - state.strider.y) < 90) {
    text = 'E — mount the sand-strider';
  } else {
    text = 'WASD walk · click sets a waypoint · find the sand-strider';
  }
  pill(ctx, W / 2, H - 52, text, '#ece2cf', '15px system-ui, sans-serif');
}

function drawOverlay(ctx, state, W, H) {
  if (state.mode === 'title') {
    const band = ctx.createLinearGradient(0, 0, 0, 230);
    band.addColorStop(0, 'rgba(12,9,18,0.88)');
    band.addColorStop(1, 'rgba(12,9,18,0)');
    ctx.fillStyle = band;
    ctx.fillRect(0, 0, W, 230);
    ctx.textAlign = 'center';
    ctx.shadowColor = 'rgba(0,0,0,0.6)';
    ctx.shadowBlur = 12;
    ctx.font = "700 56px Georgia, 'Times New Roman', serif";
    ctx.fillStyle = '#f5d67a';
    ctx.fillText('GLASSWIND RUN', W / 2, 92);
    ctx.shadowBlur = 0;
    ctx.font = "20px Georgia, 'Times New Roman', serif";
    ctx.fillStyle = '#ece2cf';
    ctx.fillText('Cross the valley on foot or sand-strider — gather three sun seals and reach the Sun Beacon', W / 2, 128);
    ctx.font = '15px system-ui, sans-serif';
    ctx.fillStyle = '#b9ae9c';
    ctx.fillText('WASD move · mouse aims · click sets a waypoint · E mounts · Space strikes', W / 2, 156);
    ctx.font = "700 22px Georgia, 'Times New Roman', serif";
    ctx.fillStyle = '#f0c96a';
    ctx.fillText('Press Enter to ride', W / 2, 192);
  } else if (state.mode === 'won' || state.mode === 'lost') {
    ctx.fillStyle = 'rgba(10,8,16,0.35)';
    ctx.fillRect(0, 0, W, H);
    const w = 620;
    const h = 250;
    const x = W / 2 - w / 2;
    const y = H / 2 - h / 2;
    panel(ctx, x, y, w, h, 14);
    ctx.textAlign = 'center';
    const won = state.mode === 'won';
    ctx.font = "700 46px Georgia, 'Times New Roman', serif";
    ctx.fillStyle = won ? '#f5d67a' : '#e08a8a';
    ctx.fillText(won ? 'THE BEACON BURNS' : 'THE LIGHT FAILS', W / 2, y + 76);
    ctx.font = "19px Georgia, 'Times New Roman', serif";
    ctx.fillStyle = '#ece2cf';
    const line = won
      ? 'Three sun seals delivered with ' + formatTime(state.winLeft) + ' to spare'
      : state.reason;
    ctx.fillText(line, W / 2, y + 118);
    ctx.font = '16px system-ui, sans-serif';
    ctx.fillStyle = '#b9ae9c';
    ctx.fillText(won ? 'The Vulture watches from the dunes.' : 'The valley keeps its seals a while longer.', W / 2, y + 150);
    ctx.font = "700 20px Georgia, 'Times New Roman', serif";
    ctx.fillStyle = '#f0c96a';
    ctx.fillText(won ? 'Press Enter to ride again' : 'Press Enter to try again', W / 2, y + 202);
  }
}
