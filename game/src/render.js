// Painted canvas rendering: regions, contour lines, roads, river, forests,
// distinctive landmarks, the courier, kite glider, Vanta and floating numbers.
export function render(ctx, state, world, t) {
  const W = ctx.canvas.width;
  const H = ctx.canvas.height;
  const cam = state.cam;
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#071b26');
  bg.addColorStop(1, '#0b2530');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);
  ctx.save();
  ctx.translate(W / 2, H / 2);
  ctx.scale(cam.zoom, cam.zoom);
  ctx.translate(-cam.x, -cam.y);
  drawTerrain(ctx, world);
  drawRiver(ctx, world);
  drawRoads(ctx, world);
  drawTrees(ctx, world);
  drawRocks(ctx, world);
  drawCamp(ctx, world, t);
  drawLandmarks(ctx, world, t);
  drawCaches(ctx, world, t);
  drawSeeds(ctx, world, t);
  drawWaypoint(ctx, state, t);
  drawGlider(ctx, state, t);
  drawRival(ctx, state, t);
  drawPlayer(ctx, state, t);
  drawParticles(ctx, state);
  drawNumbers(ctx, state);
  ctx.restore();
  drawAtmosphere(ctx, W, H, state);
}

function path(ctx, pts) {
  ctx.beginPath();
  pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
}

function drawTerrain(ctx, world) {
  ctx.fillStyle = '#102e36';
  ctx.fillRect(0, 0, world.w, world.h);
  for (const r of world.regions) {
    const g = ctx.createRadialGradient(r.x, r.y, 30, r.x, r.y, r.rx);
    g.addColorStop(0, r.color);
    g.addColorStop(0.72, r.color + 'cc');
    g.addColorStop(1, r.color + '00');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(r.x, r.y, r.rx, r.ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = r.accent + '28';
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  for (const c of world.contours) {
    path(ctx, c.pts);
    ctx.strokeStyle = 'rgba(151,211,181,' + c.alpha.toFixed(3) + ')';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.textAlign = 'center';
  ctx.font = '700 30px system-ui, sans-serif';
  for (const r of world.regions) {
    ctx.fillStyle = r.accent + '20';
    ctx.fillText(r.name, r.x, r.y - r.ry * 0.55);
  }
  // A distant ridge along the northern edge gives the map a horizon silhouette.
  ctx.fillStyle = '#0a202b';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  for (let x = 0; x <= world.w; x += 120) {
    ctx.lineTo(x, 110 + Math.sin(x * 0.013) * 52 + (x % 240 === 0 ? 45 : 0));
  }
  ctx.lineTo(world.w, 0);
  ctx.closePath();
  ctx.fill();
}

function drawRiver(ctx, world) {
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  path(ctx, world.river);
  ctx.strokeStyle = '#081e2a';
  ctx.lineWidth = 46;
  ctx.stroke();
  path(ctx, world.river);
  ctx.strokeStyle = '#1d6470';
  ctx.lineWidth = 32;
  ctx.stroke();
  path(ctx, world.river);
  ctx.strokeStyle = '#55b6b1';
  ctx.lineWidth = 5;
  ctx.setLineDash([28, 24]);
  ctx.stroke();
  ctx.setLineDash([]);
}

function drawRoads(ctx, world) {
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const road of world.roads) {
    path(ctx, road.pts);
    ctx.strokeStyle = 'rgba(3,17,23,0.72)';
    ctx.lineWidth = road.id === 'connector' ? 14 : 24;
    ctx.stroke();
    path(ctx, road.pts);
    ctx.strokeStyle = road.color + 'b0';
    ctx.lineWidth = road.id === 'connector' ? 5 : 11;
    ctx.stroke();
    path(ctx, road.pts);
    ctx.strokeStyle = '#f5e8bd';
    ctx.lineWidth = 2;
    ctx.setLineDash([14, 18]);
    ctx.stroke();
    ctx.setLineDash([]);
    const p = road.pts[Math.floor(road.pts.length / 2)];
    ctx.font = '700 17px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 5;
    ctx.strokeStyle = 'rgba(5,20,26,0.9)';
    ctx.strokeText(road.name, p.x, p.y - 24);
    ctx.fillStyle = road.color;
    ctx.fillText(road.name, p.x, p.y - 24);
  }
}

function drawTrees(ctx, world) {
  for (const tr of world.trees) {
    const colors = tr.region === 2 ? ['#244d5b', '#3f7480', '#79b4b5'] : tr.region === 0 ? ['#124d42', '#23745a', '#62b877'] : ['#4b5134', '#6f7742', '#a5a65b'];
    ctx.fillStyle = 'rgba(2,15,20,0.35)';
    ctx.beginPath();
    ctx.ellipse(tr.x + 8, tr.y + 10, 18 * tr.s, 8 * tr.s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#492f29';
    ctx.lineWidth = 5 * tr.s;
    ctx.beginPath();
    ctx.moveTo(tr.x, tr.y);
    ctx.lineTo(tr.x, tr.y - 25 * tr.s);
    ctx.stroke();
    if (tr.kind === 'pine') {
      ctx.fillStyle = colors[1];
      ctx.beginPath();
      ctx.moveTo(tr.x, tr.y - 62 * tr.s);
      ctx.lineTo(tr.x - 22 * tr.s, tr.y - 20 * tr.s);
      ctx.lineTo(tr.x + 22 * tr.s, tr.y - 20 * tr.s);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = colors[2];
      ctx.beginPath();
      ctx.moveTo(tr.x, tr.y - 52 * tr.s);
      ctx.lineTo(tr.x - 13 * tr.s, tr.y - 25 * tr.s);
      ctx.lineTo(tr.x + 13 * tr.s, tr.y - 25 * tr.s);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.fillStyle = colors[0];
      ctx.beginPath();
      ctx.arc(tr.x, tr.y - 34 * tr.s, 24 * tr.s, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = colors[1];
      ctx.beginPath();
      ctx.arc(tr.x - 10 * tr.s, tr.y - 40 * tr.s, 17 * tr.s, 0, Math.PI * 2);
      ctx.arc(tr.x + 12 * tr.s, tr.y - 35 * tr.s, 16 * tr.s, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = colors[2] + '99';
      ctx.beginPath();
      ctx.arc(tr.x - 7 * tr.s, tr.y - 47 * tr.s, 8 * tr.s, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawRocks(ctx, world) {
  for (const r of world.rocks) {
    ctx.fillStyle = r.region === 2 ? '#47616d' : '#625b46';
    ctx.strokeStyle = '#182d32';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const x = r.x + Math.cos(a) * r.r;
      const y = r.y + Math.sin(a) * r.r * 0.65;
      i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
}

function label(ctx, text, x, y, color) {
  ctx.font = '700 21px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.lineWidth = 6;
  ctx.strokeStyle = 'rgba(4,18,24,0.92)';
  ctx.strokeText(text, x, y);
  ctx.fillStyle = color || '#f4e8c8';
  ctx.fillText(text, x, y);
}

function drawCamp(ctx, world, t) {
  const c = world.camp;
  ctx.fillStyle = '#d7835f';
  ctx.strokeStyle = '#f4c07d';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(c.x - 58, c.y + 20);
  ctx.lineTo(c.x, c.y - 48);
  ctx.lineTo(c.x + 58, c.y + 20);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#492f35';
  ctx.beginPath();
  ctx.moveTo(c.x - 13, c.y + 20);
  ctx.lineTo(c.x, c.y - 10);
  ctx.lineTo(c.x + 13, c.y + 20);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffd77e';
  ctx.beginPath();
  ctx.arc(c.x + 82, c.y + 12 + Math.sin(t * 4) * 3, 9, 0, Math.PI * 2);
  ctx.fill();
  label(ctx, 'CAMP // START', c.x, c.y + 62, '#f4c07d');
}

function drawLandmarks(ctx, world, t) {
  for (const l of world.landmarks) {
    if (l.kind === 'grove') drawGrove(ctx, l, t);
    else if (l.kind === 'archive') drawArchive(ctx, l, t);
    else if (l.kind === 'pass') drawPass(ctx, l, t);
    else if (l.kind === 'quarry') drawQuarry(ctx, l, t);
    else if (l.kind === 'beacon') drawBeacon(ctx, l, t);
  }
}

function drawGrove(ctx, l, t) {
  const g = ctx.createRadialGradient(l.x, l.y, 8, l.x, l.y, 130);
  g.addColorStop(0, '#5ed59a55');
  g.addColorStop(1, '#5ed59a00');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(l.x, l.y, 130, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1d6b62';
  ctx.strokeStyle = '#8de2b1';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(l.x, l.y + 20, 72, 35, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = '#6b4530';
  ctx.lineWidth = 16;
  ctx.beginPath();
  ctx.moveTo(l.x, l.y + 10);
  ctx.lineTo(l.x, l.y - 100);
  ctx.stroke();
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    ctx.fillStyle = i % 2 ? '#3ca66f' : '#67c77e';
    ctx.beginPath();
    ctx.arc(l.x + Math.cos(a) * 58, l.y - 105 + Math.sin(a) * 35, 38, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = '#b8f4c8';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(l.x, l.y + 20, 45 + Math.sin(t * 2) * 4, 0, Math.PI * 2);
  ctx.stroke();
  label(ctx, l.name, l.x, l.y + 92, '#a9f0bd');
}

function drawArchive(ctx, l, t) {
  ctx.fillStyle = '#263c4a';
  ctx.strokeStyle = '#d0b36d';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.rect(l.x - 130, l.y - 70, 260, 140);
  ctx.fill();
  ctx.stroke();
  for (let i = 0; i < 5; i++) {
    const x = l.x - 100 + i * 50;
    const h = i === 2 ? 55 : 100;
    ctx.fillStyle = '#b7a77d';
    ctx.fillRect(x - 9, l.y - h, 18, h);
    ctx.fillStyle = '#e2cd94';
    ctx.fillRect(x - 15, l.y - h - 10, 30, 10);
  }
  ctx.strokeStyle = '#e7c76d';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(l.x, l.y - 30, 48, Math.PI, 0);
  ctx.stroke();
  ctx.fillStyle = '#8ed6b0';
  ctx.font = '26px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('◇  ◇  ◇', l.x, l.y + 42 + Math.sin(t * 2) * 3);
  label(ctx, l.name, l.x, l.y + 108, '#e7c76d');
}

function drawPass(ctx, l, t) {
  ctx.fillStyle = '#172c3d';
  ctx.strokeStyle = '#8fd7e8';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(l.x - 170, l.y + 70);
  ctx.lineTo(l.x - 65, l.y - 150);
  ctx.lineTo(l.x + 5, l.y + 70);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(l.x - 5, l.y + 70);
  ctx.lineTo(l.x + 80, l.y - 125);
  ctx.lineTo(l.x + 170, l.y + 70);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = '#ef8b72';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(l.x, l.y + 65);
  ctx.lineTo(l.x, l.y - 80);
  ctx.stroke();
  ctx.fillStyle = '#ef8b72';
  ctx.beginPath();
  ctx.moveTo(l.x, l.y - 80);
  ctx.lineTo(l.x + 48, l.y - 62);
  ctx.lineTo(l.x, l.y - 42);
  ctx.closePath();
  ctx.fill();
  label(ctx, l.name, l.x, l.y + 112, '#8fd7e8');
}

function drawQuarry(ctx, l, t) {
  for (let i = 3; i > 0; i--) {
    ctx.fillStyle = i % 2 ? '#5b4034' : '#785043';
    ctx.strokeStyle = '#e98b68';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(l.x, l.y, 35 + i * 28, 18 + i * 15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  for (let i = 0; i < 5; i++) {
    const x = l.x - 70 + i * 35;
    const h = 28 + (i % 3) * 18;
    ctx.fillStyle = '#ffad75';
    ctx.beginPath();
    ctx.moveTo(x, l.y - h);
    ctx.lineTo(x - 12, l.y + 8);
    ctx.lineTo(x + 12, l.y + 8);
    ctx.closePath();
    ctx.fill();
  }
  label(ctx, l.name, l.x, l.y + 112, '#ffad75');
}

function drawBeacon(ctx, l, t) {
  const pulse = 0.5 + Math.sin(t * 3) * 0.5;
  const beam = ctx.createLinearGradient(l.x, l.y - 260, l.x, l.y + 40);
  beam.addColorStop(0, 'rgba(142,240,192,0)');
  beam.addColorStop(0.6, 'rgba(142,240,192,' + (0.1 + pulse * 0.12).toFixed(3) + ')');
  beam.addColorStop(1, 'rgba(142,240,192,0.35)');
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(l.x - 22, l.y + 20);
  ctx.lineTo(l.x - 70, l.y - 280);
  ctx.lineTo(l.x + 70, l.y - 280);
  ctx.lineTo(l.x + 22, l.y + 20);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#8ef0c0';
  ctx.lineWidth = 5;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.ellipse(l.x, l.y + 28, 70 + i * 22 + pulse * 5, 22 + i * 8, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = '#d7f4d0';
  ctx.strokeStyle = '#2b6c64';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(l.x - 32, l.y + 20);
  ctx.lineTo(l.x - 18, l.y - 150);
  ctx.lineTo(l.x, l.y - 205);
  ctx.lineTo(l.x + 18, l.y - 150);
  ctx.lineTo(l.x + 32, l.y + 20);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ffdf70';
  ctx.beginPath();
  ctx.arc(l.x, l.y - 205, 15 + pulse * 4, 0, Math.PI * 2);
  ctx.fill();
  label(ctx, l.name, l.x, l.y + 100, '#8ef0c0');
}

function drawCaches(ctx, world, t) {
  for (const c of world.caches) {
    if (c.taken) continue;
    ctx.save();
    ctx.translate(c.x, c.y + Math.sin(t * 3 + c.x) * 4);
    ctx.shadowColor = c.kind === 'ember' ? '#ffad75' : '#8ef0c0';
    ctx.shadowBlur = 18;
    ctx.fillStyle = c.kind === 'ember' ? '#ffad75' : '#8ef0c0';
    ctx.strokeStyle = '#e8ffd9';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-15, -12, 30, 24, 5);
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#123b3d';
    ctx.font = '700 18px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('+', 0, 7);
    ctx.restore();
  }
}

function drawSeeds(ctx, world, t) {
  for (const s of world.seeds) {
    ctx.save();
    ctx.translate(s.x, s.y + Math.sin(t * 3 + s.x) * 5);
    if (s.taken) {
      ctx.strokeStyle = 'rgba(142,240,192,0.25)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 18, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      ctx.shadowColor = '#ffe58e';
      ctx.shadowBlur = 25;
      ctx.fillStyle = '#ffe58e';
      ctx.strokeStyle = '#fff7cf';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, -22);
      ctx.lineTo(16, 0);
      ctx.lineTo(0, 22);
      ctx.lineTo(-16, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#fff7cf';
      ctx.font = '700 15px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('SKY SEED', 0, -32);
    }
    ctx.restore();
  }
}

function drawWaypoint(ctx, state, t) {
  if (!state.waypoint) return;
  const p = state.player;
  const w = state.waypoint;
  ctx.strokeStyle = 'rgba(255,239,174,0.72)';
  ctx.lineWidth = 3;
  ctx.setLineDash([12, 14]);
  ctx.beginPath();
  ctx.moveTo(p.x, p.y);
  ctx.lineTo(w.x, w.y);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle = '#ffe58e';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(w.x, w.y, 22 + Math.sin(t * 4) * 3, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(w.x, w.y - 22);
  ctx.lineTo(w.x, w.y - 58);
  ctx.stroke();
  ctx.fillStyle = '#ffe58e';
  ctx.beginPath();
  ctx.moveTo(w.x, w.y - 58);
  ctx.lineTo(w.x + 32, w.y - 48);
  ctx.lineTo(w.x, w.y - 36);
  ctx.closePath();
  ctx.fill();
}

function drawGlider(ctx, state, t) {
  const p = state.player;
  const g = p.mounted ? p : state.glider;
  ctx.save();
  ctx.translate(g.x, g.y + (p.mounted ? 16 : 0));
  ctx.rotate(p.mounted ? p.aim : -0.65);
  ctx.fillStyle = 'rgba(2,15,20,0.4)';
  ctx.beginPath();
  ctx.ellipse(0, 18, 48, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e7c76d';
  ctx.strokeStyle = '#fff0b0';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(38, 0);
  ctx.lineTo(-12, -34);
  ctx.lineTo(-34, -28);
  ctx.lineTo(-12, 0);
  ctx.lineTo(-34, 28);
  ctx.lineTo(-12, 34);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = '#8ed6b0';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-12, 0);
  ctx.lineTo(28, 0);
  ctx.stroke();
  ctx.restore();
}

function drawPlayer(ctx, state, t) {
  const p = state.player;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.fillStyle = 'rgba(2,15,20,0.45)';
  ctx.beginPath();
  ctx.ellipse(0, 18, 25, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  if (p.hurtFlash > 0) {
    ctx.strokeStyle = '#ff8d7d';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(0, 0, 32 + p.hurtFlash * 20, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.rotate(p.aim);
  ctx.fillStyle = '#f4e8c8';
  ctx.strokeStyle = '#102e36';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(24, 0);
  ctx.lineTo(-12, -17);
  ctx.lineTo(-22, 0);
  ctx.lineTo(-12, 17);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ef8b72';
  ctx.beginPath();
  ctx.arc(2, 0, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffe58e';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-10, -10);
  ctx.lineTo(-30 - Math.sin(t * 5) * 5, -20);
  ctx.stroke();
  ctx.restore();
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f4e8c8';
  ctx.fillText(p.mounted ? 'COURIER // GLIDER' : 'COURIER', p.x, p.y - 38);
}

function drawRival(ctx, state, t) {
  const r = state.rival;
  ctx.save();
  ctx.translate(r.x, r.y + Math.sin(t * 5) * 5);
  ctx.rotate(r.aim);
  ctx.strokeStyle = '#ff8d7d';
  ctx.lineWidth = 3;
  ctx.setLineDash([8, 8]);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(90, 0);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = '#7e2f3d';
  ctx.strokeStyle = '#ff8d7d';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(28, 0);
  ctx.lineTo(0, -22);
  ctx.lineTo(-28, 0);
  ctx.lineTo(0, 22);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ffbf9d';
  ctx.beginPath();
  ctx.arc(0, 0, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff8d7d';
  ctx.fillText('VANTA // 700 ms', r.x, r.y - 38);
}

function drawParticles(ctx, state) {
  for (const p of state.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.max);
    ctx.fillStyle = p.gold ? '#ffe58e' : '#8ed6b0';
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawNumbers(ctx, state) {
  ctx.textAlign = 'center';
  ctx.font = '800 25px system-ui, sans-serif';
  for (const n of state.numbers) {
    ctx.globalAlpha = Math.max(0, n.life / n.max);
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#071b26';
    ctx.strokeText(n.text, n.x, n.y);
    ctx.fillStyle = n.color;
    ctx.fillText(n.text, n.x, n.y);
  }
  ctx.globalAlpha = 1;
}

function drawAtmosphere(ctx, W, H, state) {
  const v = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.25, W / 2, H / 2, Math.max(W, H) * 0.72);
  v.addColorStop(0, 'rgba(3,14,20,0)');
  v.addColorStop(1, 'rgba(3,14,20,0.42)');
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(142,240,192,0.35)';
  ctx.font = '11px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('LIVE WORLD  /  SEED ' + String(state.seed).toUpperCase(), W - 18, H - 14);
}
