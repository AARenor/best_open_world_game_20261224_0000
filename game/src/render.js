// render.js — original screen-printed Canvas art, world camera, HUD and minimap.
import { WORLD_W, WORLD_H, REGIONS, ROADS, WIND_LANES, byId, regionAt } from './world.js';
import { PARCEL_IDS, TIME_LIMIT } from './game.js';
const TAU = Math.PI * 2;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
function text(ctx, value, x, y, size = 14, color = '#f7f2d0', weight = 600, align = 'left') {
  ctx.font = weight + ' ' + size + 'px system-ui, sans-serif'; ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.fillStyle = color; ctx.fillText(value, x, y);
}
function panel(ctx, x, y, w, h, accent = '#8bd7cb', alpha = 0.92) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 14); ctx.fillStyle = 'rgba(12,35,45,' + alpha + ')'; ctx.fill();
  ctx.strokeStyle = accent; ctx.lineWidth = 1.5; ctx.stroke();
}
function routeLines(ctx, world, routes, color, width, dash = []) {
  ctx.strokeStyle = color; ctx.lineWidth = width; ctx.setLineDash(dash); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const [a, b] of routes) { const p = byId(world, a), q = byId(world, b); ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke(); }
  ctx.setLineDash([]);
}
function drawTerrain(ctx, view, cam) {
  const { world, state, t, W, H } = view;
  ctx.fillStyle = '#183f49'; ctx.fillRect(cam.x, cam.y, W, H);
  for (const region of REGIONS) {
    const gradient = ctx.createLinearGradient(region.x, 0, region.x + region.w, WORLD_H);
    gradient.addColorStop(0, region.edge); gradient.addColorStop(0.45, region.ground); gradient.addColorStop(1, region.ground);
    ctx.fillStyle = gradient; ctx.fillRect(region.x, 0, region.w, WORLD_H);
    ctx.strokeStyle = 'rgba(255,255,255,0.08)'; ctx.lineWidth = 2;
    for (let y = 90; y < WORLD_H; y += 115) { ctx.beginPath(); ctx.moveTo(region.x, y); ctx.bezierCurveTo(region.x + 220, y - 45, region.x + 520, y + 50, region.x + region.w, y); ctx.stroke(); }
    text(ctx, region.name, region.x + region.w / 2, 110, 42, 'rgba(255,255,255,0.13)', 900, 'center');
  }
  routeLines(ctx, world, ROADS, 'rgba(42,48,42,0.35)', 24);
  routeLines(ctx, world, ROADS, '#d9bd7d', 13);
  routeLines(ctx, world, ROADS, 'rgba(255,244,190,0.55)', 2, [8, 14]);
  routeLines(ctx, world, WIND_LANES, 'rgba(85,225,238,0.22)', 34);
  routeLines(ctx, world, WIND_LANES, '#8ce8e5', 4, [18, 14]);
  for (const cloud of world.clouds) {
    const x = (cloud.x + t * cloud.speed) % (WORLD_W + 300) - 150;
    ctx.fillStyle = 'rgba(255,255,255,0.055)'; ctx.beginPath(); ctx.ellipse(x, cloud.y, cloud.r * 1.8, cloud.r * 0.55, 0, 0, TAU); ctx.fill();
  }
  ctx.fillStyle = 'rgba(80,120,160,0.18)'; ctx.fillRect(state.stormX - 95, 0, 190, WORLD_H);
  ctx.strokeStyle = 'rgba(190,230,255,0.35)'; ctx.lineWidth = 3; ctx.setLineDash([12, 18]);
  ctx.beginPath(); ctx.moveTo(state.stormX, 0); ctx.lineTo(state.stormX, WORLD_H); ctx.stroke(); ctx.setLineDash([]);
  for (const item of world.tufts) { ctx.strokeStyle = regionAt(item.x).edge; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(item.x, item.y); ctx.lineTo(item.x - 4, item.y - 9); ctx.moveTo(item.x, item.y); ctx.lineTo(item.x + 5, item.y - 8); ctx.stroke(); }
  for (const rock of world.rocks) { ctx.fillStyle = 'rgba(20,40,45,0.25)'; ctx.beginPath(); ctx.ellipse(rock.x + 7, rock.y + 8, rock.r, rock.r * 0.55, 0, 0, TAU); ctx.fill(); ctx.fillStyle = regionAt(rock.x).kind === 'frost' ? '#b8d7d5' : '#827c68'; ctx.beginPath(); ctx.moveTo(rock.x - rock.r, rock.y + 5); ctx.lineTo(rock.x - rock.r * 0.4, rock.y - rock.r * 0.7); ctx.lineTo(rock.x + rock.r * 0.7, rock.y - rock.r * 0.4); ctx.lineTo(rock.x + rock.r, rock.y + 5); ctx.closePath(); ctx.fill(); }
  for (const tree of world.trees) {
    ctx.fillStyle = 'rgba(10,35,30,0.28)'; ctx.beginPath(); ctx.ellipse(tree.x + 10, tree.y + 12, tree.r * 0.9, tree.r * 0.45, 0.4, 0, TAU); ctx.fill();
    ctx.fillStyle = tree.tone > 0.5 ? '#214f43' : '#2f6548'; ctx.beginPath(); ctx.moveTo(tree.x, tree.y - tree.r * 1.5); ctx.lineTo(tree.x - tree.r * 0.85, tree.y + tree.r * 0.6); ctx.lineTo(tree.x + tree.r * 0.85, tree.y + tree.r * 0.6); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#8a6b45'; ctx.fillRect(tree.x - 2, tree.y + tree.r * 0.4, 4, tree.r * 0.6);
  }
}
function landmark(ctx, place, state, t) {
  const done = state.parcels.includes(place.id), discovered = state.discovered.includes(place.id);
  ctx.save(); ctx.translate(place.x, place.y);
  ctx.fillStyle = 'rgba(5,25,30,0.3)'; ctx.beginPath(); ctx.ellipse(8, 18, 48, 18, 0, 0, TAU); ctx.fill();
  if (place.type === 'parcel' || place.type === 'gate') {
    const color = place.type === 'gate' ? '#ffd66b' : done ? '#8ff0d0' : '#9defff';
    ctx.strokeStyle = color; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(0, 0, 34 + Math.sin(t * 3) * 3, 0, TAU); ctx.stroke();
    ctx.fillStyle = '#203f4a'; ctx.fillRect(-13, -40, 26, 70); ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(0, -72); ctx.lineTo(18, -48); ctx.lineTo(0, -24); ctx.lineTo(-18, -48); ctx.closePath(); ctx.fill();
    ctx.globalAlpha = 0.18; ctx.beginPath(); ctx.moveTo(-18, -48); ctx.lineTo(-70, -190); ctx.lineTo(70, -190); ctx.lineTo(18, -48); ctx.fill(); ctx.globalAlpha = 1;
  } else if (place.type === 'camp') {
    ctx.fillStyle = '#f2c36d'; ctx.beginPath(); ctx.moveTo(-42, 15); ctx.lineTo(-10, -38); ctx.lineTo(22, 15); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#b85f4d'; ctx.beginPath(); ctx.moveTo(5, 15); ctx.lineTo(35, -28); ctx.lineTo(60, 15); ctx.closePath(); ctx.fill();
  } else if (place.type === 'spring') {
    ctx.fillStyle = '#8ce8e5'; ctx.beginPath(); ctx.ellipse(0, 0, 48, 25, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = '#d8ffff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(0, 0, 28, 13, 0, 0, TAU); ctx.stroke();
  } else {
    ctx.fillStyle = discovered ? '#ffd66b' : '#d9e5d5'; ctx.fillRect(-24, -35, 48, 50); ctx.fillStyle = '#31525a'; ctx.beginPath(); ctx.moveTo(-34, -35); ctx.lineTo(0, -65); ctx.lineTo(34, -35); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#ffdf78'; ctx.fillRect(-7, -10, 14, 25);
  }
  ctx.restore();
  const label = (done ? 'PACKED · ' : discovered && !['parcel', 'gate'].includes(place.type) ? 'FOUND · ' : '') + place.name;
  ctx.font = '700 13px system-ui'; const width = ctx.measureText(label).width + 20;
  panel(ctx, place.x - width / 2, place.y + 32, width, 28, done ? '#8ff0d0' : '#d7c27d', 0.82); text(ctx, label, place.x, place.y + 46, 13, '#fff4cf', 800, 'center');
}
function drawActor(ctx, actor, mounted, rival = false) {
  ctx.save(); ctx.translate(actor.x, actor.y);
  ctx.fillStyle = 'rgba(5,20,25,0.35)'; ctx.beginPath(); ctx.ellipse(5, 15, rival ? 28 : 22, 10, 0, 0, TAU); ctx.fill();
  if (rival) {
    ctx.rotate(Math.atan2(actor.y - 0, actor.x - 0)); ctx.fillStyle = '#63354b'; ctx.beginPath(); ctx.moveTo(0, -28); ctx.lineTo(25, 0); ctx.lineTo(0, 28); ctx.lineTo(-25, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ff8c7a'; ctx.beginPath(); ctx.arc(-7, -4, 4, 0, TAU); ctx.arc(7, -4, 4, 0, TAU); ctx.fill();
  } else if (mounted) {
    ctx.strokeStyle = '#f7e5b0'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(-18, 12, 12, 0, TAU); ctx.arc(20, 12, 12, 0, TAU); ctx.stroke();
    ctx.strokeStyle = '#8ce8e5'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-18, 12); ctx.lineTo(0, -8); ctx.lineTo(20, 12); ctx.lineTo(-18, 12); ctx.stroke();
    ctx.fillStyle = '#ffcf70'; ctx.beginPath(); ctx.moveTo(0, -12); ctx.lineTo(-42, -48); ctx.lineTo(0, -38); ctx.lineTo(42, -48); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#f7f2d0'; ctx.beginPath(); ctx.arc(0, -18, 9, 0, TAU); ctx.fill();
  } else {
    ctx.fillStyle = '#f4c96f'; ctx.beginPath(); ctx.arc(0, -12, 10, 0, TAU); ctx.fill(); ctx.fillStyle = '#e86f51'; ctx.fillRect(-9, 0, 18, 24); ctx.fillStyle = '#263f4b'; ctx.fillRect(-12, 2, 7, 20);
    ctx.strokeStyle = '#fff0b5'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, -20); ctx.lineTo(Math.cos(actor.facing) * 28, -20 + Math.sin(actor.facing) * 28); ctx.stroke();
  }
  ctx.restore();
}
function drawWorldActors(ctx, view) {
  const { world, state, t } = view;
  for (const place of world.landmarks) landmark(ctx, place, state, t);
  for (const npc of world.npcs) { drawActor(ctx, { ...npc, facing: 0 }, false); text(ctx, npc.name, npc.x, npc.y + 38, 11, '#fff1c7', 700, 'center'); }
  if (state.waypoint) {
    const p = state.player, w = state.waypoint; ctx.strokeStyle = '#fff08a'; ctx.lineWidth = 3; ctx.setLineDash([8, 10]); ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(w.x, w.y); ctx.stroke(); ctx.setLineDash([]);
    ctx.strokeStyle = '#fff0b5'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(w.x, w.y, 18 + Math.sin(t * 5) * 3, 0, TAU); ctx.stroke(); ctx.beginPath(); ctx.moveTo(w.x - 24, w.y); ctx.lineTo(w.x + 24, w.y); ctx.moveTo(w.x, w.y - 24); ctx.lineTo(w.x, w.y + 24); ctx.stroke();
  }
  drawActor(ctx, state.rival, false, true); text(ctx, 'VEX · 700 ms', state.rival.x, state.rival.y - 42, 12, '#ffb0a0', 800, 'center');
  drawActor(ctx, state.player, state.player.mounted); text(ctx, state.player.mounted ? 'YOU · KITE-BIKE' : 'YOU · ON FOOT', state.player.x, state.player.y - 58, 12, '#fff6cf', 900, 'center');
  for (const f of state.floaters) { ctx.globalAlpha = Math.min(1, f.life * 2); text(ctx, f.text, f.x, f.y, 20, f.color, 900, 'center'); ctx.globalAlpha = 1; }
}
function bar(ctx, x, y, w, value, color, label) {
  text(ctx, label, x, y, 11, '#c9ddd4', 800); text(ctx, Math.round(value) + '', x + w, y, 11, '#fff3c4', 800, 'right');
  ctx.fillStyle = '#29444a'; ctx.beginPath(); ctx.roundRect(x, y + 10, w, 8, 4); ctx.fill(); ctx.fillStyle = color; ctx.beginPath(); ctx.roundRect(x, y + 10, w * clamp(value / 100, 0, 1), 8, 4); ctx.fill();
}
function minimap(ctx, view, x, y, w, h) {
  const { world, state } = view, sx = w / WORLD_W, sy = h / WORLD_H;
  panel(ctx, x - 10, y - 30, w + 20, h + 52, '#8bd7cb'); text(ctx, 'VAEL ROUTE MAP', x, y - 14, 12, '#ffe29a', 900);
  for (const region of REGIONS) { ctx.fillStyle = region.ground; ctx.fillRect(x + region.x * sx, y, region.w * sx, h); }
  ctx.save(); ctx.translate(x, y); ctx.scale(sx, sy); routeLines(ctx, world, ROADS, '#f2d48a', 16); routeLines(ctx, world, WIND_LANES, '#8ce8e5', 12, [30, 25]);
  for (const p of world.landmarks) { ctx.fillStyle = state.parcels.includes(p.id) ? '#8ff0d0' : p.type === 'gate' ? '#ffd66b' : '#f7f2d0'; ctx.beginPath(); ctx.arc(p.x, p.y, p.type === 'parcel' || p.type === 'gate' ? 34 : 20, 0, TAU); ctx.fill(); }
  ctx.fillStyle = '#ff8c7a'; ctx.beginPath(); ctx.arc(state.rival.x, state.rival.y, 32, 0, TAU); ctx.fill(); ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(state.player.x, state.player.y, 38, 0, TAU); ctx.fill(); ctx.restore();
  ctx.strokeStyle = '#d7c27d'; ctx.lineWidth = 1; ctx.strokeRect(x, y, w, h);
}
function drawHud(ctx, view) {
  const { state, W, H, world } = view, p = state.player;
  if (state.mode !== 'title') {
    panel(ctx, 22, 18, W - 44, 58, '#d7c27d'); text(ctx, 'STORMPOST VAEL', 40, 47, 22, '#ffe29a', 900);
    text(ctx, 'STORMGLASS  ' + state.parcels.length + '/3  →  THE AERIE', W / 2, 47, 16, '#f7f2d0', 800, 'center');
    text(ctx, Math.floor(state.timeLeft / 60) + ':' + String(Math.floor(state.timeLeft % 60)).padStart(2, '0'), W - 180, 47, 25, state.timeLeft < 20 ? '#ff9b8f' : '#fff3c4', 900, 'center');
    text(ctx, String(state.score).padStart(5, '0'), W - 48, 47, 20, '#8ce8e5', 900, 'right');
  }
  if (state.mode === 'play') {
    panel(ctx, 22, 94, 268, 268, '#d7c27d'); text(ctx, 'POSTAL ROUTE', 40, 120, 15, '#ffe29a', 900); text(ctx, 'Deliver all three, then reach the Aerie', 40, 142, 11, '#b8d7cb', 600);
    PARCEL_IDS.forEach((id, i) => { const place = byId(world, id), done = state.parcels.includes(id), d = Math.round(Math.hypot(p.x - place.x, p.y - place.y)); text(ctx, done ? '◆' : '◇', 42, 174 + i * 32, 18, done ? '#8ff0d0' : '#9defff', 900); text(ctx, place.name, 66, 174 + i * 32, 13, done ? '#8ff0d0' : '#f7f2d0', 700); text(ctx, done ? 'PACKED' : d + 'm', 270, 174 + i * 32, 11, '#c9ddd4', 700, 'right'); });
    text(ctx, 'ROUTE CHOICES', 40, 278, 11, '#ffe29a', 900); text(ctx, '— Road: steady   - - Wind: fast / charge', 40, 300, 11, '#8ce8e5', 600); text(ctx, '♣ Forest: slow   ·   hidden from Vex', 40, 322, 11, '#b8d7a0', 600); text(ctx, 'DISCOVERIES  ' + state.discovered.length + ' / 6', 40, 346, 11, '#f7f2d0', 800);
    minimap(ctx, view, W - 272, 116, 240, 160);
    panel(ctx, W - 282, 344, 260, 148, '#8bd7cb'); bar(ctx, W - 264, 366, 224, p.hp, '#ff8c7a', 'HULL'); bar(ctx, W - 264, 406, 224, p.charge, '#8ce8e5', 'KITE CHARGE');
    text(ctx, p.mounted ? 'KITE-BIKE · FAST' : 'ON FOOT · STEADY', W - 264, 452, 12, '#ffe29a', 800); text(ctx, state.surface.toUpperCase() + ' SURFACE', W - 48, 452, 11, '#b8d7cb', 700, 'right'); text(ctx, 'VEX MOVES EVERY 700 ms', W - 264, 474, 11, '#ffb0a0', 700);
    panel(ctx, 22, H - 70, W - 44, 48, '#8bd7cb', 0.88); text(ctx, 'WASD / ARROWS  move     SHIFT  sprint     SPACE  dash     E  interact / mount     CLICK  waypoint + auto-travel     M  sound', W / 2, H - 46, 13, '#f7f2d0', 700, 'center');
    panel(ctx, W / 2 - 330, H - 122, 660, 38, '#d7c27d', 0.88); text(ctx, state.message, W / 2, H - 103, 13, '#fff0b5', 700, 'center');
  }
  if (state.mode === 'title') drawTitle(ctx, view);
  if (state.mode === 'won' || state.mode === 'lost') drawEnd(ctx, view);
}
function drawTitle(ctx, view) {
  const { W, H } = view; const gradient = ctx.createLinearGradient(0, 0, W * 0.72, 0); gradient.addColorStop(0, 'rgba(8,28,38,0.98)'); gradient.addColorStop(0.55, 'rgba(8,28,38,0.88)'); gradient.addColorStop(1, 'rgba(8,28,38,0)'); ctx.fillStyle = gradient; ctx.fillRect(0, 0, W, H);
  panel(ctx, 38, 42, 480, H - 84, '#d7c27d', 0.94); text(ctx, 'AN ORIGINAL OFFLINE OPEN WORLD', 66, 78, 12, '#8ce8e5', 900);
  text(ctx, 'STORMPOST', 64, 142, 48, '#fff0b5', 900); text(ctx, 'VAEL', 64, 198, 64, '#fff0b5', 900); text(ctx, 'Three relays. One storm. Your route.', 66, 246, 18, '#d7e8d5', 600);
  panel(ctx, 64, 282, 426, 94, '#8ce8e5', 0.65); text(ctx, 'YOUR TASK', 84, 306, 11, '#8ce8e5', 900); text(ctx, 'Collect 3 stormglass parcels', 84, 334, 18, '#fff3c4', 800); text(ctx, '→ carry them to the Aerie before the storm', 84, 358, 14, '#f7f2d0', 600);
  text(ctx, '03', 76, 420, 30, '#ffe29a', 900); text(ctx, 'RELAYS', 76, 450, 11, '#b8d7cb', 800); text(ctx, '02', 220, 420, 30, '#ffe29a', 900); text(ctx, 'TRAVEL MODES', 220, 450, 11, '#b8d7cb', 800); text(ctx, '120', 402, 420, 30, '#ffe29a', 900); text(ctx, 'SECONDS', 402, 450, 11, '#b8d7cb', 800);
  ctx.fillStyle = '#f2c36d'; ctx.beginPath(); ctx.roundRect(64, 490, 426, 62, 10); ctx.fill(); text(ctx, 'PRESS ENTER OR CLICK TO BEGIN', 277, 521, 16, '#17333d', 900, 'center');
  text(ctx, 'WASD move  ·  CLICK waypoint  ·  E interact / mount', 66, 588, 13, '#f7f2d0', 700); text(ctx, 'SHIFT sprint  ·  SPACE dash  ·  M sound', 66, 614, 13, '#f7f2d0', 700);
  text(ctx, ' Roads are steady. Wind lanes are fast.', 66, 660, 13, '#8ce8e5', 600); text(ctx, ' Forest hides you. Workshops restore charge.', 66, 684, 13, '#b8d7a0', 600); text(ctx, 'Seed ' + view.world.seed + '  ·  original Canvas art + WebAudio', 66, H - 66, 11, '#91aaa5', 600);
}
function drawEnd(ctx, view) {
  const { state, W, H } = view, won = state.mode === 'won'; ctx.fillStyle = 'rgba(5,20,28,0.56)'; ctx.fillRect(0, 0, W, H);
  panel(ctx, W / 2 - 300, H / 2 - 238, 600, 476, won ? '#ffd66b' : '#ff9b8f', 0.96); text(ctx, won ? 'ROUTE COMPLETE' : 'STORM OVERTAKES THE POST', W / 2, H / 2 - 194, 13, won ? '#8ce8e5' : '#ff9b8f', 900, 'center');
  text(ctx, won ? 'THE AERIE IS LIT' : 'RUN ENDED', W / 2, H / 2 - 142, 38, '#fff0b5', 900, 'center'); text(ctx, state.message, W / 2, H / 2 - 94, 14, '#d7e8d5', 600, 'center');
  const rows = [['SCORE', state.score], ['TIME REMAINING', Math.ceil(state.timeLeft) + 's'], ['DISCOVERIES', state.discovered.length + ' / 6'], ['DAMAGE TAKEN', Math.round(state.damage)]];
  rows.forEach(([label, value], i) => { const y = H / 2 - 38 + i * 42; text(ctx, label, W / 2 - 240, y, 13, '#b8d7cb', 700); text(ctx, String(value), W / 2 + 240, y, 18, '#fff3c4', 900, 'right'); ctx.strokeStyle = 'rgba(255,255,255,0.1)'; ctx.beginPath(); ctx.moveTo(W / 2 - 240, y + 20); ctx.lineTo(W / 2 + 240, y + 20); ctx.stroke(); });
  ctx.fillStyle = '#f2c36d'; ctx.beginPath(); ctx.roundRect(W / 2 - 240, H / 2 + 146, 480, 54, 9); ctx.fill(); text(ctx, 'PRESS ENTER OR CLICK TO RUN AGAIN', W / 2, H / 2 + 173, 15, '#17333d', 900, 'center');
}
export function draw(view) {
  const { ctx, state, W, H } = view, p = state.player;
  const anchorX = state.mode === 'title' ? 0.52 : 0.5, anchorY = 0.52;
  const cam = { x: clamp(p.x + Math.cos(p.facing) * 45 - W * anchorX, 0, Math.max(0, WORLD_W - W)), y: clamp(p.y + Math.sin(p.facing) * 35 - H * anchorY, 0, Math.max(0, WORLD_H - H)) };
  ctx.clearRect(0, 0, W, H); ctx.save(); ctx.translate(-cam.x, -cam.y); drawTerrain(ctx, view, cam); drawWorldActors(ctx, view); ctx.restore(); drawHud(ctx, view); return cam;
}
