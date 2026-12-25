// ?shot=start|play|end&seed=N — three reproducible frames of the game itself, set up on
// load and held still, so the same query always renders the same frame.
export function applyShot(params, state, world) {
  const shot = params.get('shot');
  if (!shot) return false;
  state.frozen = true;
  state.t = 1.6;
  if (shot === 'start') {
    // the cover: the courier and the sand-strider at the camp, the road running through the
    // oasis to the ruins, the waypoint flag on the route, the task panel and the whole-valley map
    state.mode = 'play';
    state.timeLeft = 118;
    state.cam.x = 900;
    state.cam.y = 1250;
    state.cam.zoom = 0.75;
    state.player.x = 330;
    state.player.y = 1590;
    state.player.aim = -0.9;
    state.player.stride = 1.1;
    state.strider.x = 400;
    state.strider.y = 1640;
    state.rival.x = world.rivalStart.x;
    state.rival.y = world.rivalStart.y;
    state.waypoint = { x: 1500, y: 900 };
  } else if (shot === 'play') {
    // mid-ride at the Hollow Ruins: mounted, one seal taken, the Vulture striking,
    // two damage numbers in the air and dust behind the strider
    state.mode = 'play';
    state.timeLeft = 74;
    state.seals = 1;
    world.seals[0].taken = true;
    state.player.x = 1430;
    state.player.y = 960;
    state.player.mounted = true;
    state.player.hp = 76;
    state.player.stamina = 58;
    state.player.aim = -0.35;
    state.player.stride = 2.1;
    state.strider.x = 1430;
    state.strider.y = 960;
    state.rival.x = 1560;
    state.rival.y = 880;
    state.rival.aim = 2.6;
    state.rival.hp = 62;
    state.rival.bob = 1;
    state.cam.x = 1500;
    state.cam.y = 920;
    state.cam.zoom = 1.0;
    state.numbers.push({ x: 1430, y: 900, text: '-12', life: 1.1, max: 1.3, color: '#ff8a8a', vy: -46 });
    state.numbers.push({ x: 1560, y: 830, text: '-19', life: 0.8, max: 1.3, color: '#8ef0a8', vy: -46 });
    for (let i = 0; i < 10; i++) {
      state.particles.push({ x: 1360 - i * 14, y: 985 + (i % 3) * 12, r: 5 + (i % 4) * 2, life: 0.5 + (i % 5) * 0.08, max: 0.9, vx: -30, vy: -12, gold: false });
    }
    state.waypoint = { x: 2150, y: 1450 };
  } else if (shot === 'end') {
    // the win at the Sun Beacon, all three seals delivered, gold motes rising
    state.mode = 'won';
    state.timeLeft = 41;
    state.winLeft = 41;
    state.seals = 3;
    world.seals.forEach((s) => {
      s.taken = true;
    });
    state.player.x = 2250;
    state.player.y = 430;
    state.player.mounted = true;
    state.player.aim = -1.4;
    state.player.stride = 1.2;
    state.player.hp = 64;
    state.strider.x = 2250;
    state.strider.y = 430;
    state.rival.x = 1860;
    state.rival.y = 830;
    state.rival.dazed = 4;
    state.cam.x = 1900;
    state.cam.y = 620;
    state.cam.zoom = 0.95;
    for (let i = 0; i < 14; i++) {
      state.particles.push({ x: 2250 + Math.cos(i * 2.1) * (30 + i * 4), y: 430 - ((i * 37) % 160), r: 3 + (i % 3) * 2, life: 0.9, max: 0.9, vx: 0, vy: -26, gold: true });
    }
  }
  return true;
}
