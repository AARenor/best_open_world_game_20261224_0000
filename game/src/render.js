// render.js — illustrated terrain, landmarks, travel, characters and effects.
import { WORLD_W, WORLD_H, REGIONS, regionAt, findLandmark } from './world.js';
import { makeRng } from './rng.js';
import { objectiveOf, BEACON_IDS } from './game.js';

function rounded(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function pathRoad(ctx, road) {
  ctx.beginPath();
  road.forEach((point, index) => index ? ctx.lineTo(point[0], point[1]) : ctx.moveTo(point[0], point[1]));
}

function riverPath(ctx, world) {
  ctx.beginPath();
  for (let y = -30; y <= WORLD_H + 30; y += 32) {
    const x = world.riverX(y);
    if (y === -30) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
}

function drawTree(ctx, tree) {
  ctx.save();
  ctx.translate(tree.x, tree.y);
  ctx.fillStyle = 'rgba(25,45,48,0.24)';
  ctx.beginPath();
  ctx.ellipse(9, 12, tree.r * 1.05, tree.r * 0.48, 0, 0, Math.PI * 2);
  ctx.fill();
  if (tree.dead) {
    ctx.strokeStyle = '#705441';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 8); ctx.lineTo(0, -tree.r);
    ctx.moveTo(0, -tree.r * 0.45); ctx.lineTo(-tree.r * 0.65, -tree.r * 0.85);
    ctx.moveTo(0, -tree.r * 0.65); ctx.lineTo(tree.r * 0.6, -tree.r * 1.05);
    ctx.stroke();
  } else if (tree.kind === 'highland') {
    ctx.fillStyle = '#4b526f';
    ctx.fillRect(-3, -2, 6, tree.r * 0.7);
    ctx.fillStyle = tree.tone > 0.5 ? '#627c88' : '#536d7d';
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(0, -tree.r * (1.35 - i * 0.28));
      ctx.lineTo(-tree.r * (0.72 - i * 0.12), tree.r * (0.15 + i * 0.2));
      ctx.lineTo(tree.r * (0.72 - i * 0.12), tree.r * (0.15 + i * 0.2));
      ctx.closePath(); ctx.fill();
    }
  } else if (tree.kind === 'coast') {
    ctx.strokeStyle = '#725c3d';
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(0, 8); ctx.quadraticCurveTo(-5, -tree.r * 0.5, 4, -tree.r); ctx.stroke();
    ctx.fillStyle = tree.tone > 0.5 ? '#3f9b78' : '#55ad83';
    for (let i = 0; i < 6; i++) {
      const angle = (i / 6) * Math.PI * 2;
      ctx.beginPath();
      ctx.ellipse(Math.cos(angle) * tree.r * 0.55, -tree.r + Math.sin(angle) * tree.r * 0.25, tree.r * 0.65, tree.r * 0.18, angle, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    ctx.fillStyle = '#6b4d35';
    ctx.fillRect(-4, -1, 8, tree.r * 0.65);
    const colors = tree.kind === 'desert' ? ['#8c9b58', '#a8ad64', '#c0b86b'] : ['#2f6b4f', '#3f8258', '#63a365'];
    ctx.fillStyle = colors[Math.floor(tree.tone * colors.length) % colors.length];
    ctx.beginPath(); ctx.arc(-tree.r * 0.35, -tree.r * 0.55, tree.r * 0.72, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(tree.r * 0.35, -tree.r * 0.62, tree.r * 0.78, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(0, -tree.r * 1.05, tree.r * 0.82, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,210,0.16)';
    ctx.beginPath(); ctx.arc(-tree.r * 0.2, -tree.r * 1.25, tree.r * 0.38, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function drawRock(ctx, rock) {
  ctx.save();
  ctx.translate(rock.x, rock.y);
  ctx.fillStyle = 'rgba(30,45,55,0.2)';
  ctx.beginPath(); ctx.ellipse(5, 7, rock.r * 1.2, rock.r * 0.55, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = rock.tone > 0.5 ? '#8b9190' : '#737f82';
  ctx.beginPath();
  ctx.moveTo(-rock.r, 4); ctx.lineTo(-rock.r * 0.55, -rock.r * 0.7); ctx.lineTo(rock.r * 0.2, -rock.r); ctx.lineTo(rock.r, -rock.r * 0.1); ctx.lineTo(rock.r * 0.65, rock.r * 0.55); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.2)';
  ctx.beginPath(); ctx.moveTo(-rock.r * 0.5, -rock.r * 0.55); ctx.lineTo(rock.r * 0.15, -rock.r * 0.85); ctx.lineTo(rock.r * 0.45, -rock.r * 0.2); ctx.closePath(); ctx.fill();
  ctx.restore();
}

function drawCrystal(ctx, crystal, t) {
  ctx.save();
  ctx.translate(crystal.x, crystal.y);
  const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, crystal.r * 3);
  glow.addColorStop(0, 'rgba(190,240,255,0.35)'); glow.addColorStop(1, 'rgba(190,240,255,0)');
  ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(0, 0, crystal.r * 3, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#b9e6ef';
  ctx.beginPath(); ctx.moveTo(0, -crystal.r * 1.8); ctx.lineTo(crystal.r * 0.7, 0); ctx.lineTo(0, crystal.r); ctx.lineTo(-crystal.r * 0.7, 0); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  ctx.beginPath(); ctx.moveTo(0, -crystal.r * 1.8); ctx.lineTo(0, crystal.r); ctx.lineTo(-crystal.r * 0.7, 0); ctx.closePath(); ctx.fill();
  ctx.restore();
}

export function buildTerrain(world) {
  const canvas = document.createElement('canvas');
  canvas.width = WORLD_W;
  canvas.height = WORLD_H;
  const ctx = canvas.getContext('2d');
  const rng = makeRng((world.seed * 31 + 11) >>> 0);
  ctx.fillStyle = '#376f65';
  ctx.fillRect(0, 0, WORLD_W, WORLD_H);
  for (const region of REGIONS) {
    const gradient = ctx.createLinearGradient(region.x, region.y, region.x + region.w, region.y + region.h);
    gradient.addColorStop(0, region.ground);
    gradient.addColorStop(1, region.accent);
    ctx.fillStyle = gradient;
    ctx.fillRect(region.x, region.y, region.w, region.h);
    for (let i = 0; i < 170; i++) {
      const x = region.x + rng.range(0, region.w);
      const y = region.y + rng.range(0, region.h);
      const radius = rng.range(18, 110);
      ctx.globalAlpha = rng.range(0.025, 0.1);
      ctx.fillStyle = rng.next() > 0.5 ? '#ffffff' : '#173f4c';
      ctx.beginPath(); ctx.arc(x, y, radius, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  // Fine contour lines make each biome readable without hiding the roads.
  ctx.strokeStyle = 'rgba(255,255,225,0.1)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 34; i++) {
    const y = rng.range(0, WORLD_H);
    ctx.beginPath();
    for (let x = 0; x <= WORLD_W; x += 80) {
      const yy = y + Math.sin(x / 170 + i) * 18;
      if (x === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(255,244,205,0.22)';
  ctx.setLineDash([10, 14]);
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(1200, 0); ctx.lineTo(1200, WORLD_H); ctx.moveTo(0, 800); ctx.lineTo(WORLD_W, 800); ctx.stroke();
  ctx.setLineDash([]);
  // Roads have a dark shoulder, a warm track and a bright center thread.
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const road of world.roads) {
    pathRoad(ctx, road); ctx.strokeStyle = 'rgba(72,65,54,0.38)'; ctx.lineWidth = 34; ctx.stroke();
    pathRoad(ctx, road); ctx.strokeStyle = '#c5a36d'; ctx.lineWidth = 21; ctx.stroke();
    pathRoad(ctx, road); ctx.strokeStyle = '#e7c98c'; ctx.lineWidth = 13; ctx.stroke();
    pathRoad(ctx, road); ctx.strokeStyle = 'rgba(255,244,190,0.72)'; ctx.lineWidth = 3; ctx.setLineDash([12, 16]); ctx.stroke(); ctx.setLineDash([]);
  }
  riverPath(ctx, world); ctx.strokeStyle = '#285b67'; ctx.lineWidth = world.riverHalf * 2 + 42; ctx.stroke();
  riverPath(ctx, world); ctx.strokeStyle = '#3b9fb0'; ctx.lineWidth = world.riverHalf * 2; ctx.stroke();
  riverPath(ctx, world); ctx.strokeStyle = '#62c4c5'; ctx.lineWidth = world.riverHalf * 1.25; ctx.stroke();
  ctx.strokeStyle = 'rgba(220,255,244,0.48)';
  ctx.lineWidth = 3;
  for (let y = 35; y < WORLD_H; y += 58) {
    const x = world.riverX(y) + rng.range(-42, 42);
    ctx.beginPath(); ctx.moveTo(x - 18, y); ctx.quadraticCurveTo(x, y - 5, x + 22, y); ctx.stroke();
  }
  for (const crossing of world.crossings) {
    ctx.save(); ctx.translate(crossing.x, crossing.y);
    if (crossing.kind === 'bridge') {
      ctx.fillStyle = '#72533b'; ctx.fillRect(-crossing.w / 2, -crossing.h / 2, crossing.w, crossing.h);
      ctx.fillStyle = '#c18a55'; ctx.fillRect(-crossing.w / 2, -crossing.h / 2 + 9, crossing.w, crossing.h - 18);
      ctx.strokeStyle = '#5b3e31'; ctx.lineWidth = 4;
      for (let x = -crossing.w / 2 + 12; x < crossing.w / 2; x += 18) { ctx.beginPath(); ctx.moveTo(x, -crossing.h / 2); ctx.lineTo(x, crossing.h / 2); ctx.stroke(); }
      ctx.strokeStyle = '#f0c47e'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(-crossing.w / 2, -crossing.h / 2); ctx.lineTo(crossing.w / 2, -crossing.h / 2); ctx.moveTo(-crossing.w / 2, crossing.h / 2); ctx.lineTo(crossing.w / 2, crossing.h / 2); ctx.stroke();
    } else {
      ctx.fillStyle = 'rgba(195,235,215,0.65)'; ctx.fillRect(-crossing.w / 2, -crossing.h / 2, crossing.w, crossing.h);
      ctx.fillStyle = '#8a9b83';
      for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.ellipse(-crossing.w / 2 + 18 + i * 27, i % 2 ? 15 : -14, 15, 9, 0, 0, Math.PI * 2); ctx.fill(); }
      ctx.strokeStyle = '#3f7c62'; ctx.lineWidth = 4;
      for (let i = 0; i < 12; i++) { const x = -crossing.w / 2 + i * crossing.w / 11; ctx.beginPath(); ctx.moveTo(x, -crossing.h / 2); ctx.lineTo(x + 5, -crossing.h / 2 - 20); ctx.moveTo(x, crossing.h / 2); ctx.lineTo(x - 5, crossing.h / 2 + 20); ctx.stroke(); }
    }
    ctx.restore();
  }
  for (const rock of world.rocks) drawRock(ctx, rock);
  for (const tree of world.trees) drawTree(ctx, tree);
  for (const flower of world.flowers) {
    ctx.fillStyle = flower.color; ctx.globalAlpha = 0.8;
    ctx.beginPath(); ctx.arc(flower.x, flower.y, flower.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const crystal of world.crystals) drawCrystal(ctx, crystal, 0);
  // Region names are part of the map, not a separate overlay.
  ctx.textAlign = 'center';
  ctx.font = '800 38px system-ui, sans-serif';
  for (const region of REGIONS) {
    ctx.fillStyle = 'rgba(255,248,215,0.2)';
    ctx.fillText(region.name.toUpperCase(), region.x + region.w / 2, region.y + region.h / 2 + 14);
  }
  ctx.textAlign = 'left';
  return canvas;
}

function drawSky(ctx, W, H, t) {
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#8ed4df'); sky.addColorStop(0.55, '#c5e4d0'); sky.addColorStop(1, '#f2cf93');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(255,244,206,0.42)';
  ctx.beginPath(); ctx.arc(W * 0.78, H * 0.16, 54, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(69,111,125,0.22)';
  ctx.beginPath(); ctx.moveTo(0, H * 0.25); ctx.lineTo(W * 0.14, H * 0.08); ctx.lineTo(W * 0.25, H * 0.23); ctx.lineTo(W * 0.39, H * 0.05); ctx.lineTo(W * 0.55, H * 0.25); ctx.lineTo(W * 0.72, H * 0.11); ctx.lineTo(W, H * 0.26); ctx.lineTo(W, H * 0.34); ctx.lineTo(0, H * 0.34); ctx.closePath(); ctx.fill();
  for (let i = 0; i < 5; i++) {
    const x = ((i * 283 + t * 4) % (W + 300)) - 150;
    ctx.fillStyle = 'rgba(255,255,245,0.2)';
    ctx.beginPath(); ctx.ellipse(x, 70 + (i % 2) * 35, 100, 18, 0, 0, Math.PI * 2); ctx.fill();
  }
}

function drawRoute(ctx, world, state, t) {
  const objective = objectiveOf(world, state);
  const p = state.player;
  if (objective && state.mode !== 'won') {
    ctx.strokeStyle = 'rgba(255,229,139,0.9)';
    ctx.lineWidth = 5;
    ctx.setLineDash([16, 13]);
    ctx.lineDashOffset = -t * 18;
    ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(objective.x, objective.y); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#fff0ae';
    ctx.beginPath(); ctx.arc(objective.x, objective.y, 10 + Math.sin(t * 3) * 2, 0, Math.PI * 2); ctx.fill();
  }
  if (state.waypoint) {
    ctx.strokeStyle = 'rgba(157,245,255,0.85)'; ctx.lineWidth = 3; ctx.setLineDash([7, 9]);
    ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(state.waypoint.x, state.waypoint.y); ctx.stroke(); ctx.setLineDash([]);
    ctx.strokeStyle = '#b8f6ff'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(state.waypoint.x, state.waypoint.y, 15, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(state.waypoint.x - 22, state.waypoint.y); ctx.lineTo(state.waypoint.x + 22, state.waypoint.y); ctx.moveTo(state.waypoint.x, state.waypoint.y - 22); ctx.lineTo(state.waypoint.x, state.waypoint.y + 22); ctx.stroke();
  }
}

function label(ctx, text, x, y, camera, color) {
  const size = 15 / camera.zoom;
  ctx.font = '700 ' + size + 'px system-ui, sans-serif';
  const width = ctx.measureText(text).width + 18 / camera.zoom;
  const height = 25 / camera.zoom;
  rounded(ctx, x - width / 2, y - height / 2, width, height, 7 / camera.zoom);
  ctx.fillStyle = 'rgba(20,43,52,0.82)'; ctx.fill();
  ctx.strokeStyle = color || 'rgba(255,238,178,0.55)'; ctx.lineWidth = 1.5 / camera.zoom; ctx.stroke();
  ctx.fillStyle = color || '#fff1c2'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y + 1 / camera.zoom);
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
}

function drawBeacon(ctx, landmark, state, t, camera) {
  const done = state.collected.includes(landmark.id);
  const color = done ? '#a9fff1' : '#ffe08a';
  ctx.save(); ctx.translate(landmark.x, landmark.y);
  const pulse = 1 + Math.sin(t * 3 + landmark.x) * 0.08;
  ctx.strokeStyle = done ? 'rgba(169,255,241,0.65)' : 'rgba(255,224,138,0.65)';
  ctx.lineWidth = 4 / camera.zoom;
  ctx.beginPath(); ctx.ellipse(0, 12, 52 * pulse, 22 * pulse, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(0, 12, 34 * pulse, 14 * pulse, 0, 0, Math.PI * 2); ctx.stroke();
  const glow = ctx.createRadialGradient(0, -20, 0, 0, -20, 90);
  glow.addColorStop(0, done ? 'rgba(169,255,241,0.5)' : 'rgba(255,224,138,0.48)'); glow.addColorStop(1, 'rgba(255,224,138,0)');
  ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(0, -20, 90, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#5d6170'; ctx.beginPath(); ctx.ellipse(0, 18, 32, 13, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.moveTo(0, -78); ctx.lineTo(22, -28); ctx.lineTo(0, 4); ctx.lineTo(-22, -28); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.beginPath(); ctx.moveTo(0, -78); ctx.lineTo(0, 4); ctx.lineTo(-22, -28); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = color; ctx.lineWidth = 3 / camera.zoom; ctx.beginPath(); ctx.moveTo(0, -78); ctx.lineTo(0, -125); ctx.stroke();
  ctx.restore();
  label(ctx, (done ? 'SYNCED · ' : '') + landmark.name, landmark.x, landmark.y - 145, camera, color);
}

function drawGate(ctx, landmark, state, t, camera) {
  ctx.save(); ctx.translate(landmark.x, landmark.y);
  const open = state.beacons >= 3;
  const glow = ctx.createRadialGradient(0, -25, 0, 0, -25, 130);
  glow.addColorStop(0, open ? 'rgba(255,239,164,0.65)' : 'rgba(167,222,255,0.25)'); glow.addColorStop(1, 'rgba(255,239,164,0)');
  ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(0, -25, 130, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#595b73'; ctx.fillRect(-62, -70, 25, 100); ctx.fillRect(37, -70, 25, 100);
  ctx.fillStyle = '#9b8fb5'; ctx.fillRect(-68, -78, 37, 15); ctx.fillRect(31, -78, 37, 15);
  ctx.strokeStyle = open ? '#ffe8a0' : '#9bbbd0'; ctx.lineWidth = 12 / camera.zoom;
  ctx.beginPath(); ctx.arc(0, -62, 49, Math.PI, 0); ctx.stroke();
  ctx.fillStyle = open ? 'rgba(255,238,166,0.5)' : 'rgba(109,168,190,0.25)';
  ctx.beginPath(); ctx.ellipse(0, -18, 37, 62, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffe8a0'; ctx.beginPath(); ctx.arc(0, -18, 8 + Math.sin(t * 4) * 2, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  label(ctx, landmark.name + (open ? ' · OPEN' : ' · ' + state.beacons + '/3'), landmark.x, landmark.y - 125, camera, open ? '#ffe8a0' : '#c5e5ff');
}

function drawVillage(ctx, landmark, camera) {
  ctx.save(); ctx.translate(landmark.x, landmark.y);
  for (let i = 0; i < 4; i++) {
    const x = (i % 2) * 58 - 29; const y = Math.floor(i / 2) * 42 - 21;
    ctx.fillStyle = '#785743'; ctx.fillRect(x - 18, y - 10, 36, 28);
    ctx.fillStyle = i % 2 ? '#e59a62' : '#f2c276'; ctx.beginPath(); ctx.moveTo(x - 25, y - 10); ctx.lineTo(x, y - 34); ctx.lineTo(x + 25, y - 10); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffe8a6'; ctx.fillRect(x - 5, y + 2, 10, 12);
  }
  ctx.restore(); label(ctx, landmark.name, landmark.x, landmark.y - 70, camera, '#ffe0a3');
}

function drawRuins(ctx, landmark, camera) {
  ctx.save(); ctx.translate(landmark.x, landmark.y);
  ctx.fillStyle = '#777b8d';
  for (let i = 0; i < 5; i++) { const x = (i - 2) * 25; const h = 35 + (i % 3) * 18; ctx.fillRect(x - 7, -h, 14, h + 18); ctx.fillStyle = '#a5a4b5'; ctx.fillRect(x - 10, -h - 6, 20, 7); ctx.fillStyle = '#777b8d'; }
  ctx.strokeStyle = '#c0b4d7'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(0, -25, 62, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
  ctx.restore(); label(ctx, landmark.name, landmark.x, landmark.y - 92, camera, '#d7d0ff');
}

function drawObservatory(ctx, landmark, t, camera) {
  ctx.save(); ctx.translate(landmark.x, landmark.y);
  ctx.fillStyle = '#625d83'; ctx.beginPath(); ctx.arc(0, 0, 48, Math.PI, 0); ctx.fill(); ctx.fillRect(-48, 0, 96, 25);
  ctx.fillStyle = '#b7b4e0'; ctx.beginPath(); ctx.arc(0, -4, 34, Math.PI, 0); ctx.fill();
  ctx.strokeStyle = '#ffe6a6'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(0, -28); ctx.lineTo(48, -72); ctx.stroke();
  ctx.fillStyle = '#ffe6a6'; ctx.beginPath(); ctx.arc(48, -72, 9 + Math.sin(t * 2) * 2, 0, Math.PI * 2); ctx.fill();
  ctx.restore(); label(ctx, landmark.name, landmark.x, landmark.y - 100, camera, '#e4d8ff');
}

function drawSpring(ctx, landmark, t, camera) {
  ctx.save(); ctx.translate(landmark.x, landmark.y);
  ctx.fillStyle = '#77d4cf'; ctx.beginPath(); ctx.ellipse(0, 0, 58, 28, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(224,255,246,0.8)'; ctx.lineWidth = 3;
  for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.ellipse(0, 0, 20 + i * 15 + Math.sin(t * 2 + i) * 3, 9 + i * 6, 0, 0, Math.PI * 2); ctx.stroke(); }
  ctx.restore(); label(ctx, landmark.name, landmark.x, landmark.y - 58, camera, '#b8fff1');
}

function drawCamp(ctx, landmark, camera) {
  ctx.save(); ctx.translate(landmark.x, landmark.y);
  ctx.fillStyle = '#f2c276'; ctx.beginPath(); ctx.moveTo(-45, 20); ctx.lineTo(0, -42); ctx.lineTo(45, 20); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#9b6548'; ctx.beginPath(); ctx.moveTo(0, -42); ctx.lineTo(45, 20); ctx.lineTo(0, 20); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#fff0b0'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(0, -42); ctx.lineTo(0, -78); ctx.stroke();
  ctx.fillStyle = '#ffdf80'; ctx.beginPath(); ctx.moveTo(0, -78); ctx.lineTo(32, -67); ctx.lineTo(0, -55); ctx.closePath(); ctx.fill();
  ctx.restore(); label(ctx, landmark.name, landmark.x, landmark.y - 100, camera, '#ffe0a3');
}

function drawDock(ctx, landmark, state, camera) {
  ctx.save(); ctx.translate(landmark.x, landmark.y);
  ctx.fillStyle = '#806146'; ctx.fillRect(-65, 18, 130, 15); ctx.fillRect(-52, 30, 10, 28); ctx.fillRect(42, 30, 10, 28);
  if (!state.player.mounted) {
    ctx.fillStyle = '#d9f4e7'; ctx.beginPath(); ctx.moveTo(-42, 0); ctx.quadraticCurveTo(0, 28, 48, 0); ctx.quadraticCurveTo(0, 12, -42, 0); ctx.fill();
    ctx.strokeStyle = '#f7d888'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(0, 4); ctx.lineTo(0, -58); ctx.stroke();
    ctx.fillStyle = '#f7d888'; ctx.beginPath(); ctx.moveTo(2, -55); ctx.lineTo(38, -12); ctx.lineTo(2, -12); ctx.closePath(); ctx.fill();
  }
  ctx.restore(); label(ctx, landmark.name, landmark.x, landmark.y - 82, camera, '#b8f1df');
}

function drawLandmarks(ctx, world, state, t, camera) {
  for (const landmark of world.landmarks) {
    if (landmark.kind === 'beacon') drawBeacon(ctx, landmark, state, t, camera);
    else if (landmark.kind === 'gate') drawGate(ctx, landmark, state, t, camera);
    else if (landmark.kind === 'village') drawVillage(ctx, landmark, camera);
    else if (landmark.kind === 'ruins') drawRuins(ctx, landmark, camera);
    else if (landmark.kind === 'observatory') drawObservatory(ctx, landmark, t, camera);
    else if (landmark.kind === 'spring') drawSpring(ctx, landmark, t, camera);
    else if (landmark.kind === 'start') drawCamp(ctx, landmark, camera);
    else if (landmark.kind === 'vehicle') drawDock(ctx, landmark, state, camera);
    else label(ctx, landmark.name, landmark.x, landmark.y - 35, camera, '#fff1c2');
  }
}

function drawNpcs(ctx, world, t, camera) {
  for (const npc of world.npcs) {
    const bob = Math.sin(t * 2 + npc.phase) * 3;
    ctx.save(); ctx.translate(npc.x, npc.y + bob);
    ctx.fillStyle = 'rgba(20,40,45,0.25)'; ctx.beginPath(); ctx.ellipse(5, 13, 15, 6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = npc.color; ctx.beginPath(); ctx.arc(0, -12, 10, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#425466'; ctx.fillRect(-8, -2, 16, 20);
    ctx.fillStyle = '#ffe0b0'; ctx.beginPath(); ctx.arc(0, -25, 7, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    if (camera.zoom > 0.6) label(ctx, npc.name + ' · ' + npc.role, npc.x, npc.y - 55, camera, npc.color);
  }
}

function drawPlayer(ctx, state, t, camera) {
  const p = state.player;
  const bob = p.moving ? Math.sin(t * 12) * 3 : Math.sin(t * 2) * 1.5;
  ctx.save(); ctx.translate(p.x, p.y + bob); ctx.rotate(p.facing);
  ctx.fillStyle = 'rgba(20,40,45,0.3)'; ctx.beginPath(); ctx.ellipse(-2, 17, p.mounted ? 48 : 20, p.mounted ? 14 : 8, 0, 0, Math.PI * 2); ctx.fill();
  if (p.mounted) {
    ctx.fillStyle = '#e9f7e8'; ctx.beginPath(); ctx.moveTo(-48, 0); ctx.quadraticCurveTo(0, 30, 58, 0); ctx.quadraticCurveTo(0, 13, -48, 0); ctx.fill();
    ctx.strokeStyle = '#4f8f91'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-38, 9); ctx.lineTo(-70, 18); ctx.moveTo(-28, 14); ctx.lineTo(-58, 28); ctx.stroke();
    ctx.strokeStyle = '#805b3e'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(0, 4); ctx.lineTo(0, -65); ctx.stroke();
    ctx.fillStyle = '#ffdf80'; ctx.beginPath(); ctx.moveTo(3, -62); ctx.lineTo(45, -12); ctx.lineTo(3, -12); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff3c4'; ctx.beginPath(); ctx.moveTo(-3, -62); ctx.lineTo(-35, -12); ctx.lineTo(-3, -12); ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#263e52'; ctx.fillRect(-12, -2, 9, 22); ctx.fillRect(5, -2, 9, 22);
  ctx.fillStyle = '#f07f5f'; rounded(ctx, -17, -28, 34, 32, 10); ctx.fill();
  ctx.fillStyle = '#ffd39a'; ctx.beginPath(); ctx.arc(0, -38, 13, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#3b5260'; ctx.beginPath(); ctx.arc(-3, -43, 13, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#fff0b0'; ctx.beginPath(); ctx.arc(18, -12, 7 + Math.sin(t * 5) * 1.5, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#fff7d6'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-14, -20); ctx.lineTo(-30, -8); ctx.stroke();
  ctx.restore();
  label(ctx, p.mounted ? 'YOU · SAIL-SKIFF' : 'YOU · ON FOOT', p.x, p.y - (p.mounted ? 100 : 76), camera, '#fff3c4');
}

function drawRival(ctx, state, t, camera) {
  const r = state.rival;
  const scale = 1 + r.hop * 0.18;
  ctx.save(); ctx.translate(r.x, r.y); ctx.rotate(r.facing); ctx.scale(scale, scale);
  ctx.strokeStyle = 'rgba(255,90,110,0.55)'; ctx.lineWidth = 3 / camera.zoom;
  ctx.beginPath(); ctx.ellipse(0, 10, 52 + r.hop * 14, 23 + r.hop * 5, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = 'rgba(40,20,45,0.35)'; ctx.beginPath(); ctx.ellipse(0, 18, 34, 12, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#492d59'; ctx.beginPath(); ctx.ellipse(0, 0, 31, 20, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#792f59'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  for (let i = -1; i <= 1; i += 2) { ctx.beginPath(); ctx.moveTo(-12, i * 12); ctx.lineTo(-30, i * 30); ctx.moveTo(14, i * 12); ctx.lineTo(32, i * 28); ctx.stroke(); }
  ctx.fillStyle = '#ff6477'; ctx.beginPath(); ctx.arc(23, -5, 7, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffd0d8'; ctx.beginPath(); ctx.arc(25, -7, 2.5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  label(ctx, 'GLOAM STALKER · 700 ms', r.x, r.y - 62, camera, '#ff9aac');
}

function drawParticles(ctx, state, t) {
  for (const p of state.particles) {
    ctx.globalAlpha = 0.35 + 0.35 * Math.sin(t * 2 + p.phase);
    ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawFloaters(ctx, state, camera) {
  ctx.textAlign = 'center';
  for (const floater of state.floaters) {
    ctx.globalAlpha = Math.min(1, floater.life * 1.5);
    ctx.font = '800 ' + (24 / camera.zoom) + 'px system-ui, sans-serif';
    ctx.lineWidth = 5 / camera.zoom; ctx.strokeStyle = 'rgba(30,35,50,0.85)';
    ctx.strokeText(floater.text, floater.x, floater.y - (2 - floater.life) * 18);
    ctx.fillStyle = floater.color; ctx.fillText(floater.text, floater.x, floater.y - (2 - floater.life) * 18);
  }
  ctx.globalAlpha = 1; ctx.textAlign = 'left';
}

export function drawWorld(view) {
  const { ctx, world, terrain, game, state, t, W, H } = view;
  const camera = game.camera(W, H);
  game.lastCamera = camera;
  drawSky(ctx, W, H, t);
  ctx.save();
  ctx.translate(W / 2, H / 2);
  ctx.scale(camera.zoom, camera.zoom);
  ctx.translate(-camera.x, -camera.y);
  ctx.drawImage(terrain, 0, 0);
  for (const cloud of world.clouds) {
    ctx.fillStyle = 'rgba(255,255,240,0.055)';
    ctx.beginPath(); ctx.ellipse(cloud.x + Math.sin(t * 0.03 + cloud.speed) * 40, cloud.y, cloud.r, cloud.r * 0.35, 0, 0, Math.PI * 2); ctx.fill();
  }
  drawRoute(ctx, world, state, t);
  drawLandmarks(ctx, world, state, t, camera);
  drawNpcs(ctx, world, t, camera);
  drawRival(ctx, state, t, camera);
  drawPlayer(ctx, state, t, camera);
  drawParticles(ctx, state, t);
  drawFloaters(ctx, state, camera);
  ctx.restore();
  const vignette = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.25, W / 2, H / 2, Math.max(W, H) * 0.72);
  vignette.addColorStop(0, 'rgba(20,40,50,0)'); vignette.addColorStop(1, 'rgba(20,40,50,0.2)');
  ctx.fillStyle = vignette; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(255,224,160,0.045)'; ctx.fillRect(0, 0, W, H);
}
