// Reproducible, frozen browser frames for the harness:
// ?shot=start|play|end&seed=N. Each frame is a real state of the same game.
import { landmark } from './world.js';

export function applyShot(params, state, world) {
  const shot = params.get('shot');
  if (!shot) return false;
  state.frozen = true;
  state.t = 2.4;
  state.mode = 'play';
  state.msgLife = 4;
  state.turn = 12;
  if (shot === 'start') {
    state.timeLeft = 116;
    state.route = 'safe';
    state.routeIds = ['rootwell', 'archive', 'windgap', 'beacon'];
    state.player.x = world.camp.x;
    state.player.y = world.camp.y;
    state.player.aim = -0.72;
    state.glider.x = world.gliderStart.x;
    state.glider.y = world.gliderStart.y;
    state.cam = { x: 1500, y: 1050, zoom: 0.5 };
    const target = world.seeds[0];
    state.waypoint = { x: target.x, y: target.y };
    state.msg = 'Two roads. Three seeds. One Skyhook.';
  } else if (shot === 'play') {
    state.timeLeft = 68;
    state.seeds = 2;
    state.caches = 1;
    state.route = 'risky';
    state.routeIds = ['quarry', 'rootwell', 'archive', 'windgap', 'beacon'];
    world.seeds[0].taken = true;
    world.seeds[1].taken = true;
    world.caches[1].taken = true;
    state.player.x = 1810;
    state.player.y = 920;
    state.player.mounted = true;
    state.player.stamina = 68;
    state.player.hp = 82;
    state.player.aim = -0.35;
    state.glider.x = state.player.x;
    state.glider.y = state.player.y;
    state.rival.x = 2010;
    state.rival.y = 1080;
    state.rival.aim = -2.2;
    state.rival.tick = 0.42;
    state.cam = { x: 1840, y: 900, zoom: 0.9 };
    const target = world.seeds[2];
    state.waypoint = { x: target.x, y: target.y };
    state.numbers.push(
      { x: 1880, y: 790, text: '-9', life: 1.2, max: 1.2, color: '#ff8d7d', vy: -46 },
      { x: 2010, y: 1010, text: '-17', life: 1.1, max: 1.1, color: '#8ef0c0', vy: -46 },
    );
    for (let i = 0; i < 12; i++) {
      state.particles.push({ x: 1760 + (i % 4) * 28, y: 960 + Math.floor(i / 4) * 18, r: 3 + (i % 3), life: 0.8, max: 0.8, vx: 0, vy: 0, gold: i % 2 === 0 });
    }
    state.msg = 'Ridge Cut · Vanta is closing';
  } else if (shot === 'end') {
    state.mode = 'won';
    state.timeLeft = 42;
    state.winLeft = 42;
    state.seeds = 3;
    state.caches = 3;
    state.route = 'safe';
    world.seeds.forEach((s) => { s.taken = true; });
    world.caches.forEach((c, i) => { c.taken = i !== 3; });
    state.player.x = world.beacon.x;
    state.player.y = world.beacon.y + 40;
    state.player.mounted = true;
    state.player.hp = 76;
    state.player.stamina = 44;
    state.player.aim = -1.4;
    state.glider.x = state.player.x;
    state.glider.y = state.player.y;
    state.rival.x = 2100;
    state.rival.y = 1050;
    state.rival.dazed = 4;
    state.cam = { x: 2380, y: 570, zoom: 0.82 };
    state.waypoint = null;
    for (let i = 0; i < 22; i++) {
      const a = i * 2.17;
      state.particles.push({ x: world.beacon.x + Math.cos(a) * (35 + i * 3), y: world.beacon.y - ((i * 31) % 190), r: 3 + (i % 3), life: 0.9, max: 0.9, vx: 0, vy: -20, gold: true });
    }
    state.numbers.push({ x: world.beacon.x + 110, y: world.beacon.y - 120, text: '+300', life: 1.4, max: 1.4, color: '#8ef0c0', vy: -35 });
    state.msg = 'Skyhook synchronized · route complete';
  }
  return true;
}
