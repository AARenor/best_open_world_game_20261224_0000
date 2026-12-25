// Everything the eye sees: the painted valley, its roads and mesas, the landmarks, the
// courier and the sand-strider, the Vulture, the sun seals, the beacon's beam, dust and
// floating damage numbers.
export function render(ctx, state, world, t) {
  const cam = state.cam;
  const W = ctx.canvas.width;
  const H = ctx.canvas.height;
  ctx.save();
  ctx.fillStyle = '#14101c';
  ctx.fillRect(0, 0, W, H);
  ctx.translate(W / 2, H / 2);
  ctx.scale(cam.zoom, cam.zoom);
  ctx.translate(-cam.x, -cam.y);
  drawTerrain(ctx, world);
  drawRiver(ctx, world);
  drawRoads(ctx, world);
  drawMesas(ctx, world);
  const hudRects = [
    { x: 0, y: 0, w: 370, h: 190 },
    { x: W - 300, y: 0, w: 300, h: 240 },
  ];
  if (state.mode === 'won' || state.mode === 'lost') {
    hudRects.push({ x: W / 2 - 310, y: H / 2 - 125, w: 620, h: 250 });
  }
  if (state.mode === 'title') {
    hudRects.push({ x: 0, y: 0, w: W, h: 230 });
  }
  drawLandmarks(ctx, world, t, cam.zoom, { W, H, cam, hudRects });
  drawSeals(ctx, world, t);
  drawWaypoint(ctx, state);
  drawStrider(ctx, state, t);
  drawRival(ctx, state, t);
  drawPlayer(ctx, state, t);
  drawParticles(ctx, state);
  drawNumbers(ctx, state, cam.zoom);
  ctx.restore();
  drawGrade(ctx, W, H);
}

function drawTerrain(ctx, world) {
  const g = ctx.createLinearGradient(0, 0, 0, world.h);
  g.addColorStop(0, '#dcbe82');
  g.addColorStop(0.55, '#c9a86a');
  g.addColorStop(1, '#a9834c');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, world.w, world.h);
  for (const d of world.dunes) {
    ctx.strokeStyle = 'rgba(122,86,44,' + d.a.toFixed(3) + ')';
    ctx.lineWidth = 3;
    ctx.beginPath();
    d.pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.stroke();
  }
  for (const s of world.speckles) {
    ctx.fillStyle = 'rgba(96,64,32,' + s.a.toFixed(3) + ')';
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawRiver(ctx, world) {
  const line = () => {
    ctx.beginPath();
    world.river.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  };
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  line();
  ctx.strokeStyle = '#9c8a6d';
  ctx.lineWidth = 30;
  ctx.stroke();
  line();
  ctx.strokeStyle = '#b3a184';
  ctx.lineWidth = 18;
  ctx.stroke();
  line();
  ctx.strokeStyle = 'rgba(110,92,66,0.8)';
  ctx.lineWidth = 2;
  ctx.setLineDash([16, 14]);
  ctx.stroke();
  ctx.setLineDash([]);
}

function drawRoads(ctx, world) {
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const road of world.roads) {
    const line = () => {
      ctx.beginPath();
      road.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    };
    line();
    ctx.strokeStyle = 'rgba(96,68,40,0.5)';
    ctx.lineWidth = 12;
    ctx.stroke();
    line();
    ctx.strokeStyle = 'rgba(240,220,170,0.75)';
    ctx.lineWidth = 3;
    ctx.setLineDash([16, 14]);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

function mesaPath(ctx, m, scale) {
  ctx.beginPath();
  m.pts.forEach((p, i) => {
    const x = m.cx + (p.x - m.cx) * scale;
    const y = m.cy + (p.y - m.cy) * scale;
    i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
  });
  ctx.closePath();
}

function drawMesas(ctx, world) {
  for (const m of world.mesas) {
    ctx.fillStyle = 'rgba(70,40,25,0.28)';
    ctx.beginPath();
    ctx.ellipse(m.cx + 14, m.cy + 18, m.r * 1.05, m.r * 0.75, 0, 0, Math.PI * 2);
    ctx.fill();
    mesaPath(ctx, m, 1);
    ctx.fillStyle = '#8a5a3c';
    ctx.fill();
    ctx.strokeStyle = '#5e3a26';
    ctx.lineWidth = 3;
    ctx.stroke();
    mesaPath(ctx, m, 0.8);
    ctx.fillStyle = '#a9714a';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,225,180,0.35)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

function label(ctx, text, x, y, zoom) {
  ctx.font = '600 ' + Math.round(20 / zoom) + "px Georgia, 'Times New Roman', serif";
  ctx.textAlign = 'center';
  ctx.lineWidth = 5 / zoom;
  ctx.strokeStyle = 'rgba(255,246,225,0.85)';
  ctx.strokeText(text, x, y);
  ctx.fillStyle = 'rgba(46,28,18,0.95)';
  ctx.fillText(text, x, y);
}

function drawLandmarks(ctx, world, t, zoom, view) {
  // Landmark names are drawn only where they stay clear of the screen edges and the HUD
  // panels, so no frame ever shows a clipped fragment of a name.
  const putLabel = (text, x, y) => {
    const sx = (x - view.cam.x) * zoom + view.W / 2;
    const sy = (y - view.cam.y) * zoom + view.H / 2;
    const halfW = text.length * 5;
    if (sx - halfW < 40 || sx + halfW > view.W - 40 || sy < 50 || sy > view.H - 50) return;
    for (const r of view.hudRects) {
      if (sx + halfW > r.x && sx - halfW < r.x + r.w && sy > r.y - 14 && sy < r.y + r.h + 14) return;
    }
    label(ctx, text, x, y, zoom);
  };
  for (const d of world.decor) {
    if (d.kind === 'palm') {
      ctx.strokeStyle = '#6b4a2f';
      ctx.lineWidth = 5 * d.s;
      ctx.beginPath();
      ctx.moveTo(d.x, d.y);
      ctx.lineTo(d.x, d.y - 34 * d.s);
      ctx.stroke();
      ctx.strokeStyle = '#3f7a3a';
      ctx.lineWidth = 4 * d.s;
      for (let i = 0; i < 5; i++) {
        const a = -Math.PI / 2 + (i - 2) * 0.5;
        ctx.beginPath();
        ctx.moveTo(d.x, d.y - 34 * d.s);
        ctx.quadraticCurveTo(
          d.x + Math.cos(a) * 18 * d.s,
          d.y - 34 * d.s + Math.sin(a) * 18 * d.s - 6,
          d.x + Math.cos(a) * 30 * d.s,
          d.y - 34 * d.s + Math.sin(a) * 14 * d.s + 8,
        );
        ctx.stroke();
      }
    } else if (d.kind === 'column') {
      const h = d.broken ? d.h * 0.55 : d.h;
      ctx.fillStyle = '#c4b394';
      ctx.strokeStyle = '#8a7a5e';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.rect(d.x - 7, d.y - h, 14, h);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.rect(d.x - 10, d.y - h - 8, 20, 8);
      ctx.fill();
      ctx.stroke();
    } else if (d.kind === 'rib') {
      ctx.strokeStyle = '#9a7a55';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(d.x, d.y + 24, d.h, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
    }
  }
  const oasis = world.landmarks[0];
  const wg = ctx.createRadialGradient(oasis.x, oasis.y, 10, oasis.x, oasis.y, 95);
  wg.addColorStop(0, '#7fc4c9');
  wg.addColorStop(1, '#2f6d78');
  ctx.fillStyle = wg;
  ctx.beginPath();
  ctx.ellipse(oasis.x, oasis.y, 95, 60, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(230,240,220,0.5)';
  ctx.lineWidth = 3;
  ctx.stroke();

  const ruins = world.landmarks[1];
  ctx.fillStyle = 'rgba(120,95,65,0.35)';
  ctx.beginPath();
  ctx.ellipse(ruins.x, ruins.y, 150, 90, 0, 0, Math.PI * 2);
  ctx.fill();

  const wreck = world.landmarks[2];
  ctx.fillStyle = '#6e4a33';
  ctx.strokeStyle = '#46301f';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(wreck.x - 110, wreck.y + 30);
  ctx.quadraticCurveTo(wreck.x, wreck.y + 70, wreck.x + 110, wreck.y + 30);
  ctx.lineTo(wreck.x + 90, wreck.y - 10);
  ctx.quadraticCurveTo(wreck.x, wreck.y + 20, wreck.x - 90, wreck.y - 10);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = '#5a3d28';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(wreck.x, wreck.y + 10);
  ctx.lineTo(wreck.x, wreck.y - 120);
  ctx.stroke();
  ctx.fillStyle = 'rgba(235,225,205,0.55)';
  ctx.beginPath();
  ctx.moveTo(wreck.x, wreck.y - 115);
  ctx.lineTo(wreck.x + 70, wreck.y - 60);
  ctx.lineTo(wreck.x, wreck.y - 40);
  ctx.closePath();
  ctx.fill();

  const b = world.beacon;
  const pulse = 1 + 0.08 * Math.sin(t * 3);
  const glow = ctx.createRadialGradient(b.x, b.y, 8, b.x, b.y, 90 * pulse);
  glow.addColorStop(0, 'rgba(255,205,110,0.4)');
  glow.addColorStop(1, 'rgba(255,205,110,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(b.x, b.y, 90 * pulse, 0, Math.PI * 2);
  ctx.fill();
  const beam = ctx.createLinearGradient(0, b.y - 160, 0, b.y - 430);
  beam.addColorStop(0, 'rgba(255,220,130,0.30)');
  beam.addColorStop(1, 'rgba(255,220,130,0)');
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(b.x, b.y - 160);
  ctx.lineTo(b.x - 70, b.y - 430);
  ctx.lineTo(b.x + 70, b.y - 430);
  ctx.closePath();
  ctx.fill();
  const sg = ctx.createLinearGradient(0, b.y - 150, 0, b.y);
  sg.addColorStop(0, '#f5d67a');
  sg.addColorStop(1, '#c98f3a');
  ctx.fillStyle = sg;
  ctx.beginPath();
  ctx.rect(b.x - 10, b.y - 150, 20, 150);
  ctx.fill();
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath();
  ctx.arc(b.x, b.y - 156, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,220,140,0.5)';
  ctx.lineWidth = 3;
  for (const r of [40, 62]) {
    ctx.beginPath();
    ctx.ellipse(b.x, b.y + 6, r, r * 0.4, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  putLabel(world.landmarks[0].name, oasis.x, oasis.y + 100);
  putLabel(world.landmarks[1].name, ruins.x, ruins.y + 130);
  putLabel(world.landmarks[2].name, wreck.x, wreck.y + 100);
  putLabel(world.landmarks[3].name, b.x, b.y + 210);
}

function drawSeals(ctx, world, t) {
  world.seals.forEach((s, i) => {
    if (s.taken) return;
    const bob = Math.sin(t * 2.2 + i * 2) * 5;
    const y = s.y + bob;
    const glow = ctx.createRadialGradient(s.x, y, 4, s.x, y, 34);
    glow.addColorStop(0, 'rgba(255,200,90,0.35)');
    glow.addColorStop(1, 'rgba(255,200,90,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(s.x, y, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#f0c96a';
    ctx.lineWidth = 3;
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2 + t * 0.6;
      ctx.beginPath();
      ctx.moveTo(s.x + Math.cos(a) * 16, y + Math.sin(a) * 16);
      ctx.lineTo(s.x + Math.cos(a) * 24, y + Math.sin(a) * 24);
      ctx.stroke();
    }
    const dg = ctx.createRadialGradient(s.x - 4, y - 4, 2, s.x, y, 13);
    dg.addColorStop(0, '#ffe9a0');
    dg.addColorStop(1, '#e0a83c');
    ctx.fillStyle = dg;
    ctx.beginPath();
    ctx.arc(s.x, y, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#a97b22';
    ctx.lineWidth = 2;
    ctx.stroke();
  });
}

function drawWaypoint(ctx, state) {
  const wp = state.waypoint;
  if (!wp) return;
  const p = state.player;
  ctx.strokeStyle = 'rgba(255,244,210,0.55)';
  ctx.lineWidth = 3;
  ctx.setLineDash([12, 10]);
  ctx.beginPath();
  ctx.moveTo(p.x, p.y);
  ctx.lineTo(wp.x, wp.y);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle = '#5a3d28';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(wp.x, wp.y);
  ctx.lineTo(wp.x, wp.y - 34);
  ctx.stroke();
  ctx.fillStyle = '#e8c15a';
  ctx.beginPath();
  ctx.moveTo(wp.x, wp.y - 34);
  ctx.lineTo(wp.x + 26, wp.y - 26);
  ctx.lineTo(wp.x, wp.y - 18);
  ctx.closePath();
  ctx.fill();
}

function drawStrider(ctx, state, t) {
  const p = state.player;
  const x = p.mounted ? p.x : state.strider.x;
  const y = p.mounted ? p.y : state.strider.y;
  const aim = p.mounted ? p.aim : -0.9;
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = 'rgba(60,35,20,0.3)';
  ctx.beginPath();
  ctx.ellipse(0, 12, 38, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.rotate(aim);
  ctx.strokeStyle = '#5f4428';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  for (let i = 0; i < 4; i++) {
    const lx = i < 2 ? 14 : -14;
    const ly = i % 2 === 0 ? -8 : 8;
    const swing = Math.sin(t * 14 + i * 1.7) * 6;
    ctx.beginPath();
    ctx.moveTo(lx, ly);
    ctx.lineTo(lx + swing, ly + 14);
    ctx.stroke();
  }
  ctx.fillStyle = '#8a6a44';
  ctx.strokeStyle = '#5f4428';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(0, 0, 34, 14, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = '#8a6a44';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(24, 0);
  ctx.lineTo(40, -6);
  ctx.stroke();
  ctx.fillStyle = '#8a6a44';
  ctx.beginPath();
  ctx.arc(44, -8, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#8a6a44';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-30, 0);
  ctx.lineTo(-44, -6 + Math.sin(t * 6) * 4);
  ctx.stroke();
  ctx.fillStyle = '#a33b3b';
  ctx.beginPath();
  ctx.roundRect(-8, -11, 18, 22, 4);
  ctx.fill();
  ctx.restore();
}

function drawPlayer(ctx, state, t) {
  const p = state.player;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.fillStyle = 'rgba(60,35,20,0.35)';
  ctx.beginPath();
  ctx.ellipse(0, 12, 16, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.rotate(p.aim);
  if (p.mounted) ctx.translate(0, -16);
  if (!p.mounted) {
    ctx.strokeStyle = '#3a2c1e';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    const sw = Math.sin(p.stride) * 7;
    ctx.beginPath();
    ctx.moveTo(-2, 8);
    ctx.lineTo(-2 + sw, 16);
    ctx.moveTo(2, 8);
    ctx.lineTo(2 - sw, 16);
    ctx.stroke();
  }
  ctx.fillStyle = '#c94f4f';
  ctx.beginPath();
  ctx.moveTo(-6, -4);
  ctx.lineTo(-20, -8 + Math.sin(t * 10) * 3);
  ctx.lineTo(-6, 4);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#2e4a6b';
  ctx.strokeStyle = '#1d3149';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#eec39a';
  ctx.beginPath();
  ctx.arc(6, 0, 7.5, 0, Math.PI * 2);
  ctx.fill();
  if (p.strikeCd > 0.3) {
    ctx.strokeStyle = 'rgba(255,240,200,0.8)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, 26, -0.6, 0.6);
    ctx.stroke();
  }
  if (p.hurtFlash > 0) {
    ctx.fillStyle = 'rgba(255,80,80,' + (p.hurtFlash * 0.5).toFixed(3) + ')';
    ctx.beginPath();
    ctx.arc(0, 0, 18, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawRival(ctx, state, t) {
  const r = state.rival;
  ctx.save();
  ctx.translate(r.x, r.y);
  ctx.fillStyle = 'rgba(40,25,50,0.35)';
  ctx.beginPath();
  ctx.ellipse(0, 12, 26, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.rotate(r.aim);
  ctx.fillStyle = '#4a3d58';
  ctx.strokeStyle = '#241d29';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(0, 0, 26, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = 'rgba(170,225,255,0.55)';
  ctx.strokeStyle = 'rgba(210,240,255,0.7)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, -4);
  ctx.lineTo(6, -34);
  ctx.lineTo(-14, -10);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  const flap = Math.sin(t * 8 + r.bob) * 8;
  ctx.fillStyle = '#241d29';
  ctx.beginPath();
  ctx.moveTo(-4, -14);
  ctx.lineTo(-26, -20 - flap);
  ctx.lineTo(-6, -8);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(4, -14);
  ctx.lineTo(26, -20 + flap);
  ctx.lineTo(6, -8);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#2a2230';
  ctx.beginPath();
  ctx.arc(0, -12, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(6, -16, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ff5a5a';
  ctx.beginPath();
  ctx.arc(8, -17, 1.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  if (r.dazed > 0) {
    ctx.strokeStyle = '#ffe9a0';
    ctx.lineWidth = 2.5;
    for (let i = 0; i < 3; i++) {
      const a = t * 3 + (i * Math.PI * 2) / 3;
      const sx = r.x + Math.cos(a) * 20;
      const sy = r.y - 40 + Math.sin(a) * 6;
      ctx.beginPath();
      ctx.moveTo(sx - 5, sy);
      ctx.lineTo(sx + 5, sy);
      ctx.moveTo(sx, sy - 5);
      ctx.lineTo(sx, sy + 5);
      ctx.stroke();
    }
  }
}

function drawParticles(ctx, state) {
  for (const p of state.particles) {
    const a = Math.max(0, p.life / p.max);
    ctx.fillStyle = p.gold ? 'rgba(255,214,120,' + (a * 0.8).toFixed(3) + ')' : 'rgba(214,184,138,' + (a * 0.55).toFixed(3) + ')';
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r * (1.4 - a * 0.4), 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawNumbers(ctx, state, zoom) {
  ctx.textAlign = 'center';
  ctx.font = '700 ' + Math.round(24 / zoom) + "px Georgia, 'Times New Roman', serif";
  for (const n of state.numbers) {
    const a = Math.max(0, n.life / n.max);
    ctx.lineWidth = 4 / zoom;
    ctx.strokeStyle = 'rgba(30,18,10,' + (a * 0.6).toFixed(3) + ')';
    ctx.strokeText(n.text, n.x, n.y);
    ctx.globalAlpha = a;
    ctx.fillStyle = n.color;
    ctx.fillText(n.text, n.x, n.y);
    ctx.globalAlpha = 1;
  }
}

function drawGrade(ctx, W, H) {
  const v = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.45, W / 2, H / 2, Math.max(W, H) * 0.75);
  v.addColorStop(0, 'rgba(24,14,32,0)');
  v.addColorStop(1, 'rgba(24,14,32,0.38)');
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, W, H);
  const warm = ctx.createLinearGradient(0, 0, 0, H * 0.3);
  warm.addColorStop(0, 'rgba(255,190,120,0.07)');
  warm.addColorStop(1, 'rgba(255,190,120,0)');
  ctx.fillStyle = warm;
  ctx.fillRect(0, 0, W, H * 0.3);
}
