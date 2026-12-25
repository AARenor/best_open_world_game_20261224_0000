// Canvas HUD: objective, seed inventory, timer, minimap, route intelligence,
// field kit, controls and the title/win/loss overlays.
export function drawHud(ctx, state, world) {
  const W = ctx.canvas.width;
  const H = ctx.canvas.height;
  drawTask(ctx, state, 16, 16);
  drawMinimap(ctx, state, world, W - 316, 16);
  drawRouteIntel(ctx, state, W - 316, 252);
  drawFieldKit(ctx, state, 16, H - 142);
  drawMessage(ctx, state, W, H);
  drawOverlay(ctx, state, W, H);
}

export function formatTime(s) {
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60);
  return m + ':' + String(sec).padStart(2, '0');
}

function panel(ctx, x, y, w, h, accent) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 12);
  ctx.fillStyle = 'rgba(5,20,28,0.88)';
  ctx.fill();
  ctx.strokeStyle = accent || 'rgba(142,214,176,0.38)';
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

function txt(ctx, text, x, y, size, color, align, weight) {
  ctx.font = (weight || 500) + ' ' + size + 'px system-ui, sans-serif';
  ctx.textAlign = align || 'left';
  ctx.fillStyle = color || '#e9f2df';
  ctx.fillText(text, x, y);
}

function drawTask(ctx, state, x, y) {
  const w = 390;
  const h = 170;
  panel(ctx, x, y, w, h, 'rgba(231,199,109,0.55)');
  txt(ctx, 'SKYROOT REACH', x + 18, y + 31, 24, '#ffe58e', 'left', 800);
  txt(ctx, 'EXPEDITION 07  /  THE VERDANT CROSSING', x + 18, y + 50, 10, '#8ed6b0', 'left', 700);
  txt(ctx, state.seeds < 3 ? 'Recover sky seeds ' + state.seeds + '/3 · reach Skyhook Beacon' : 'All seeds recovered · reach Skyhook Beacon!', x + 18, y + 76, 14, '#f4e8c8', 'left', 600);
  for (let i = 0; i < 3; i++) {
    ctx.save();
    ctx.translate(x + 28 + i * 32, y + 101);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = i < state.seeds ? '#ffe58e' : 'rgba(255,255,255,0.08)';
    ctx.strokeStyle = i < state.seeds ? '#fff7cf' : 'rgba(255,229,142,0.45)';
    ctx.lineWidth = 2;
    ctx.fillRect(-8, -8, 16, 16);
    ctx.strokeRect(-8, -8, 16, 16);
    ctx.restore();
  }
  txt(ctx, formatTime(state.timeLeft), x + w - 18, y + 38, 31, state.timeLeft <= 20 ? '#ff8d7d' : '#f4e8c8', 'right', 800);
  txt(ctx, 'HP', x + 18, y + 133, 11, '#a7c5b5', 'left', 700);
  bar(ctx, x + 48, y + 123, 190, 10, state.player.hp / 100, '#ef8b72');
  txt(ctx, 'STAMINA', x + 18, y + 155, 11, '#a7c5b5', 'left', 700);
  bar(ctx, x + 83, y + 145, 155, 10, state.player.stamina / 100, '#e7c76d');
  txt(ctx, state.player.mounted ? 'KITE GLIDER' : 'ON FOOT', x + w - 18, y + 155, 11, state.player.mounted ? '#ffe58e' : '#8ed6b0', 'right', 700);
}

function drawMinimap(ctx, state, world, x, y) {
  const w = 300;
  const h = 224;
  panel(ctx, x, y, w, h);
  txt(ctx, 'REACH CARTOGRAPHY', x + 16, y + 23, 13, '#ffe58e', 'left', 800);
  txt(ctx, 'LIVE / seeded terrain', x + w - 16, y + 23, 10, '#8ed6b0', 'right', 600);
  const mw = w - 28;
  const mh = h - 48;
  const s = Math.min(mw / world.w, mh / world.h);
  const ox = x + 14 + (mw - world.w * s) / 2;
  const oy = y + 36;
  const px = (v) => ox + v * s;
  const py = (v) => oy + v * s;
  ctx.fillStyle = '#0b2530';
  ctx.fillRect(ox, oy, world.w * s, world.h * s);
  for (const r of world.regions) {
    ctx.fillStyle = r.color;
    ctx.beginPath();
    ctx.ellipse(px(r.x), py(r.y), r.rx * s, r.ry * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = '#55b6b1';
  ctx.lineWidth = 2;
  ctx.beginPath();
  world.river.forEach((p, i) => (i ? ctx.lineTo(px(p.x), py(p.y)) : ctx.moveTo(px(p.x), py(p.y))));
  ctx.stroke();
  for (const road of world.roads) {
    ctx.strokeStyle = road.color;
    ctx.lineWidth = road.id === 'connector' ? 1 : 2;
    ctx.beginPath();
    road.pts.forEach((p, i) => (i ? ctx.lineTo(px(p.x), py(p.y)) : ctx.moveTo(px(p.x), py(p.y))));
    ctx.stroke();
  }
  for (const l of world.landmarks) {
    ctx.fillStyle = l.kind === 'beacon' ? '#8ef0c0' : '#f4e8c8';
    ctx.beginPath();
    ctx.arc(px(l.x), py(l.y), l.kind === 'beacon' ? 5 : 3.5, 0, Math.PI * 2);
    ctx.fill();
    txt(ctx, l.short, px(l.x) + 6, py(l.y) - 5, 9, '#f4e8c8', 'left', 600);
  }
  for (const seed of world.seeds) {
    if (seed.taken) continue;
    ctx.fillStyle = '#ffe58e';
    ctx.save();
    ctx.translate(px(seed.x), py(seed.y));
    ctx.rotate(Math.PI / 4);
    ctx.fillRect(-3, -3, 6, 6);
    ctx.restore();
  }
  const r = state.rival;
  ctx.fillStyle = '#ff8d7d';
  ctx.beginPath();
  ctx.arc(px(r.x), py(r.y), 4, 0, Math.PI * 2);
  ctx.fill();
  const p = state.player;
  ctx.save();
  ctx.translate(px(p.x), py(p.y));
  ctx.rotate(p.aim);
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#071b26';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(8, 0);
  ctx.lineTo(-5, -5);
  ctx.lineTo(-5, 5);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  ctx.strokeStyle = 'rgba(142,214,176,0.5)';
  ctx.lineWidth = 1;
  ctx.strokeRect(ox, oy, world.w * s, world.h * s);
}

function drawRouteIntel(ctx, state, x, y) {
  const w = 300;
  const h = 168;
  panel(ctx, x, y, w, h, 'rgba(239,139,114,0.45)');
  txt(ctx, 'ROUTE INTELLIGENCE', x + 16, y + 23, 13, '#ffad75', 'left', 800);
  const rows = [
    { id: 'safe', key: '1', name: 'PILGRIM ROAD', note: 'sheltered · dew caches', color: '#e7c76d' },
    { id: 'risky', key: '2', name: 'RIDGE CUT', note: 'fast · exposed to Vanta', color: '#ef8b72' },
  ];
  rows.forEach((r, i) => {
    const yy = y + 43 + i * 38;
    if (state.route === r.id) {
      ctx.beginPath();
      ctx.roundRect(x + 10, yy - 17, w - 20, 32, 6);
      ctx.fillStyle = r.color + '22';
      ctx.fill();
    }
    txt(ctx, r.key, x + 18, yy + 5, 12, r.color, 'left', 800);
    txt(ctx, r.name, x + 38, yy + 5, 12, state.route === r.id ? r.color : '#a7c5b5', 'left', 700);
    txt(ctx, r.note, x + 38, yy + 20, 10, '#a7c5b5', 'left', 500);
  });
  txt(ctx, 'VANTA NEXT TURN', x + 16, y + 133, 10, '#ff8d7d', 'left', 700);
  bar(ctx, x + 137, y + 124, 145, 9, state.rival.dazed > 0 ? 0 : state.rival.tick / 0.7, '#ff8d7d');
  txt(ctx, state.rival.dazed > 0 ? 'DISRUPTED' : '700 ms', x + 16, y + 153, 10, '#a7c5b5', 'left', 600);
  txt(ctx, 'SPACE  strike', x + w - 16, y + 153, 10, '#a7c5b5', 'right', 600);
}

function drawFieldKit(ctx, state, x, y) {
  const w = 390;
  const h = 126;
  panel(ctx, x, y, w, h);
  txt(ctx, 'FIELD KIT', x + 16, y + 23, 13, '#8ed6b0', 'left', 800);
  txt(ctx, state.player.region, x + w - 16, y + 23, 10, '#e7c76d', 'right', 700);
  txt(ctx, 'CACHES', x + 16, y + 49, 11, '#a7c5b5', 'left', 700);
  txt(ctx, state.caches + ' / ' + state.worldCacheTotal, x + 76, y + 49, 15, '#ffe58e', 'left', 800);
  txt(ctx, 'WASD  move', x + 16, y + 76, 12, '#f4e8c8', 'left', 600);
  txt(ctx, 'CLICK  waypoint', x + 142, y + 76, 12, '#f4e8c8', 'left', 600);
  txt(ctx, 'E  mount / dismount', x + 16, y + 99, 12, '#f4e8c8', 'left', 600);
  txt(ctx, '1 / 2  choose road', x + 220, y + 99, 12, '#f4e8c8', 'left', 600);
}

function drawMessage(ctx, state, W, H) {
  if (state.msgLife > 0 && state.msg) {
    ctx.font = '700 15px system-ui, sans-serif';
    const tw = ctx.measureText(state.msg).width;
    panel(ctx, W / 2 - tw / 2 - 18, H - 106, tw + 36, 36, 'rgba(255,229,142,0.5)');
    txt(ctx, state.msg, W / 2, H - 82, 15, '#ffe58e', 'center', 700);
  }
  if (state.mode === 'play') {
    const hint = state.player.mounted ? 'WASD ride · click a destination · SPACE strike · E dismount' : 'WASD walk · click a destination · find the kite glider at camp';
    txt(ctx, hint, W / 2, H - 30, 13, '#a7c5b5', 'center', 600);
  }
}

function drawOverlay(ctx, state, W, H) {
  if (state.mode === 'title') {
    ctx.fillStyle = 'rgba(3,14,20,0.64)';
    ctx.fillRect(0, 0, W, H);
    panel(ctx, W / 2 - 330, H / 2 - 174, 660, 348, 'rgba(255,229,142,0.65)');
    txt(ctx, 'SKYROOT REACH', W / 2, H / 2 - 92, 48, '#ffe58e', 'center', 800);
    txt(ctx, 'AN OPEN WORLD EXPEDITION', W / 2, H / 2 - 58, 15, '#8ed6b0', 'center', 700);
    txt(ctx, 'Cross Mosslight, the Amber Steppe and Frostglass Ridge.', W / 2, H / 2 - 12, 17, '#f4e8c8', 'center', 500);
    txt(ctx, 'Recover three sky seeds. Choose a road. Reach the Skyhook Beacon.', W / 2, H / 2 + 16, 17, '#f4e8c8', 'center', 500);
    txt(ctx, 'WASD + mouse  ·  E glider  ·  SPACE strike  ·  1 / 2 route', W / 2, H / 2 + 62, 14, '#a7c5b5', 'center', 600);
    txt(ctx, 'PRESS ENTER TO BEGIN', W / 2, H / 2 + 116, 20, '#ffe58e', 'center', 800);
  } else if (state.mode === 'won' || state.mode === 'lost') {
    ctx.fillStyle = 'rgba(3,14,20,0.58)';
    ctx.fillRect(0, 0, W, H);
    panel(ctx, W / 2 - 285, H / 2 - 132, 570, 264, state.mode === 'won' ? 'rgba(142,240,192,0.7)' : 'rgba(255,141,125,0.7)');
    txt(ctx, state.mode === 'won' ? 'REACH COMPLETE' : 'EXPEDITION LOST', W / 2, H / 2 - 66, 36, state.mode === 'won' ? '#8ef0c0' : '#ff8d7d', 'center', 800);
    txt(ctx, state.mode === 'won' ? 'The Skyhook answers. The reach is yours.' : state.reason, W / 2, H / 2 - 24, 16, '#f4e8c8', 'center', 500);
    txt(ctx, 'SEEDS  ' + state.seeds + '/3     CACHES  ' + state.caches + '     TIME  ' + formatTime(state.timeLeft), W / 2, H / 2 + 22, 15, '#e7c76d', 'center', 700);
    txt(ctx, state.mode === 'won' ? 'WIN LEFT  ' + formatTime(state.winLeft) : 'THE REACH REMEMBERS YOUR ROUTE', W / 2, H / 2 + 52, 13, '#a7c5b5', 'center', 600);
    txt(ctx, 'ENTER — NEW EXPEDITION', W / 2, H / 2 + 100, 17, '#ffe58e', 'center', 800);
  }
}
