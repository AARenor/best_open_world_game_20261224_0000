// The interface: quest panel, health, the minimap, the full map on Tab, and the title, win and loss panels.
import { WORLD_W, WORLD_H, CELL } from './world.js';

const MAP_COLORS = { grass: '#2f4f3e', forest: '#254433', water: '#1e3d63', rock: '#4b4b57' };

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(9,15,25,0.82)';
  ctx.strokeStyle = 'rgba(240,200,120,0.40)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fill();
  ctx.stroke();
}

function fmt(t) {
  const m = Math.floor(t / 60);
  const s = Math.floor(t % 60);
  return m + ':' + String(s).padStart(2, '0');
}

function wrapCentered(ctx, text, cx, y, maxW, lh) {
  const words = text.split(' ');
  let line = '', yy = y;
  for (const word of words) {
    const test = line ? line + ' ' + word : word;
    if (ctx.measureText(test).width > maxW && line) {
      ctx.fillText(line, cx, yy);
      line = word;
      yy += lh;
    } else {
      line = test;
    }
  }
  if (line) ctx.fillText(line, cx, yy);
}

export function drawHUD(ctx, view, world, state) {
  const W = view.W, H = view.H;
  ctx.textAlign = 'left';
  if (state.mode !== 'title') drawQuest(ctx, state);
  drawMinimap(ctx, world, state, W - 258, H - 198, 240, 180, false);
  ctx.font = '13px Georgia, serif';
  ctx.fillStyle = 'rgba(245,233,200,0.75)';
  ctx.textAlign = 'left';
  ctx.fillText('WASD move · E mount/take · click strike · Shift sprint · Tab map · R restart', 18, H - 16);
  if (state.showMap) drawFullMap(ctx, W, H, world, state);
  if (state.mode === 'title') drawTitle(ctx, W, H);
  if (state.mode === 'won') drawWin(ctx, W, H, state);
  if (state.mode === 'lost') drawLost(ctx, W, H);
}

function rivalStatus(state) {
  const r = state.rival;
  if (r.dazed > 0) return 'dazed';
  const d = Math.hypot(state.player.x - r.x, state.player.y - r.y);
  if (d < 140) return 'striking!';
  return state.shardsTaken > 0 ? 'hunting you' : 'patrolling';
}

function drawQuest(ctx, state) {
  panel(ctx, 18, 18, 372, 140);
  ctx.textAlign = 'left';
  ctx.font = '700 17px Georgia, serif';
  ctx.fillStyle = '#f0c05a';
  ctx.fillText('EMBERWILD COURIER', 32, 46);
  ctx.font = '14px Georgia, serif';
  ctx.fillStyle = '#f5e9c8';
  const quest = state.shardsTaken < 3
    ? 'Ember shards ' + state.shardsTaken + '/3 — carry them to the Ember Shrine'
    : 'All three shards! Ride to the Ember Shrine';
  ctx.fillText(quest, 32, 70);
  ctx.font = '12px Georgia, serif';
  ctx.fillStyle = 'rgba(245,233,200,0.8)';
  ctx.fillText('You', 32, 92);
  ctx.fillStyle = '#3a2a2a';
  ctx.fillRect(70, 82, 180, 10);
  ctx.fillStyle = state.player.hp > 40 ? '#7bc47f' : '#e05b5b';
  ctx.fillRect(70, 82, 180 * (state.player.hp / 100), 10);
  ctx.fillStyle = '#f5e9c8';
  ctx.fillText('Cinder Jackal: ' + rivalStatus(state), 32, 114);
  ctx.fillStyle = 'rgba(245,233,200,0.65)';
  ctx.fillText('Time ' + fmt(state.time) + (state.player.mounted ? ' · mounted on Ashmane' : ' · on foot'), 32, 136);
}

function drawMinimap(ctx, world, state, x, y, w, h, big) {
  panel(ctx, x - 6, y - 26, w + 12, h + 32);
  ctx.font = '700 12px Georgia, serif';
  ctx.fillStyle = '#f0c05a';
  ctx.textAlign = 'left';
  ctx.fillText(big ? 'THE VALLEY — TAB TO CLOSE' : 'THE VALLEY', x, y - 9);
  const sx = w / WORLD_W, sy = h / WORLD_H;
  for (let r = 0; r < world.rows; r++) {
    for (let c = 0; c < world.cols; c++) {
      ctx.fillStyle = MAP_COLORS[world.terrain[r][c]];
      ctx.fillRect(x + c * CELL * sx, y + r * CELL * sy, CELL * sx + 0.5, CELL * sy + 0.5);
    }
  }
  ctx.strokeStyle = '#c9a86a';
  ctx.lineWidth = big ? 3 : 1.6;
  ctx.beginPath();
  world.road.forEach((p, i) => (i ? ctx.lineTo(x + p.x * sx, y + p.y * sy) : ctx.moveTo(x + p.x * sx, y + p.y * sy)));
  ctx.stroke();
  for (const l of world.landmarks) {
    const lx = x + l.x * sx, ly = y + l.y * sy;
    const shard = world.shards.find((s) => Math.abs(s.x - l.x) < 60 && Math.abs(s.y - l.y) < 60);
    let color = '#e8e2d0';
    if (l.id === 'shrine') color = '#ff5a4a';
    else if (shard) color = shard.taken ? '#8a8f7a' : '#ffd27a';
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(lx, ly, big ? 6 : 4, 0, Math.PI * 2);
    ctx.fill();
    if (big) {
      ctx.font = '13px Georgia, serif';
      ctx.fillStyle = '#f5e9c8';
      ctx.textAlign = 'left';
      ctx.fillText(l.name, lx + 10, ly + 4);
    }
  }
  if (!state.player.mounted) {
    ctx.fillStyle = '#a9743f';
    ctx.beginPath();
    ctx.arc(x + state.horse.x * sx, y + state.horse.y * sy, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#ff5a4a';
  ctx.beginPath();
  ctx.arc(x + state.rival.x * sx, y + state.rival.y * sy, big ? 5 : 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#0d1420';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(x + state.player.x * sx, y + state.player.y * sy, big ? 6 : 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
}

function drawFullMap(ctx, W, H, world, state) {
  const mw = Math.min(760, W - 80);
  const mh = mw * (WORLD_H / WORLD_W);
  const x = (W - mw) / 2, y = (H - mh) / 2 - 24;
  drawMinimap(ctx, world, state, x, y, mw, mh, true);
  ctx.textAlign = 'center';
  ctx.font = '14px Georgia, serif';
  ctx.fillStyle = '#f5e9c8';
  ctx.fillText('Task: gather the three ember shards (gold dots) and carry them to the Ember Shrine (red dot).', W / 2, y + mh + 30);
  ctx.fillStyle = 'rgba(245,233,200,0.75)';
  ctx.font = '13px Georgia, serif';
  ctx.fillText('The gold line is the old road — ride it, or cut cross-country. You are the white dot; the Cinder Jackal is red.', W / 2, y + mh + 52);
}

function drawTitle(ctx, W, H) {
  panel(ctx, 0, 0, W, 128);
  ctx.textAlign = 'center';
  ctx.font = '700 30px Georgia, serif';
  ctx.fillStyle = '#f0c05a';
  ctx.fillText('EMBERWILD COURIER', W / 2, 46);
  ctx.font = '14px Georgia, serif';
  ctx.fillStyle = '#f5e9c8';
  ctx.fillText('The Ember Shrine has gone cold. Gather the three ember shards from the valley landmarks and carry them to the shrine on the hill — on foot, or on Ashmane your horse.', W / 2, 76);
  ctx.font = '700 15px Georgia, serif';
  ctx.fillStyle = '#ffd27a';
  ctx.fillText('Press Enter or click to begin   ·   WASD ride   ·   E mounts Ashmane   ·   click strikes   ·   Tab opens the map', W / 2, 106);
}

function drawWin(ctx, W, H, state) {
  const w = Math.min(620, W - 60), h = 186;
  const x = (W - w) / 2, y = H - h - 34;
  panel(ctx, x, y, w, h);
  ctx.textAlign = 'center';
  ctx.font = '700 28px Georgia, serif';
  ctx.fillStyle = '#ffd27a';
  ctx.fillText('THE SHRINE BURNS AGAIN', W / 2, y + 50);
  ctx.font = '16px Georgia, serif';
  ctx.fillStyle = '#f5e9c8';
  ctx.fillText('You win — the valley has its fire back.', W / 2, y + 82);
  ctx.font = '14px Georgia, serif';
  ctx.fillText('Time ' + fmt(state.time) + ' · shards 3/3 · ' + (state.player.mounted ? 'Ashmane carried you' : 'you rode on foot'), W / 2, y + 110);
  ctx.font = '700 15px Georgia, serif';
  ctx.fillStyle = '#ffd27a';
  ctx.fillText('Press R to ride again', W / 2, y + 152);
}

function drawLost(ctx, W, H) {
  const w = Math.min(620, W - 60), h = 150;
  const x = (W - w) / 2, y = H - h - 34;
  panel(ctx, x, y, w, h);
  ctx.textAlign = 'center';
  ctx.font = '700 26px Georgia, serif';
  ctx.fillStyle = '#ff7b7b';
  ctx.fillText('THE JACKAL STRIKES YOU DOWN', W / 2, y + 52);
  ctx.font = '15px Georgia, serif';
  ctx.fillStyle = '#f5e9c8';
  ctx.fillText('Press R to rise again at Hearthglen', W / 2, y + 92);
  ctx.font = '13px Georgia, serif';
  ctx.fillStyle = 'rgba(245,233,200,0.75)';
  ctx.fillText('Ride faster, strike back with a click, or cut cross-country to lose him.', W / 2, y + 120);
}
