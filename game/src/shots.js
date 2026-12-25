// ?shot=start|play|end&seed=N — reproducible frames of the game itself, set up on load and rendered as-is.
export function applyShot(params, state, world) {
  const shot = params.get('shot');
  if (!shot) return false;
  if (shot === 'start') {
    // the whole valley under the title: map, road, landmarks, task
    state.mode = 'title';
    state.cam.x = 1200;
    state.cam.y = 800;
    state.cam.zoom = 0.4;
    state.player.x = 320;
    state.player.y = 1480;
    state.rival.x = 1780;
    state.rival.y = 720;
    state.horse.x = 430;
    state.horse.y = 1530;
  } else if (shot === 'play') {
    // mid-ride at the Old Mill: mounted, one shard taken, the Jackal striking, damage numbers in the air
    state.mode = 'play';
    state.time = 47.2;
    state.shardsTaken = 1;
    world.shards[0].taken = true;
    world.shards[0].by = 'player';
    state.player.x = 1015;
    state.player.y = 1125;
    state.player.mounted = true;
    state.player.hp = 82;
    state.player.bob = 1.2;
    state.player.aim = -0.5;
    state.horse.x = 1015;
    state.horse.y = 1125;
    state.rival.x = 1108;
    state.rival.y = 1082;
    state.rival.hp = 44;
    state.cam.x = 1062;
    state.cam.y = 1104;
    state.cam.zoom = 1.05;
    state.numbers.push({ x: 1015, y: 1082, text: '-9', life: 1.0, color: '#ff7b7b' });
    state.numbers.push({ x: 1108, y: 1042, text: '-16', life: 0.85, color: '#8ef0a8' });
  } else if (shot === 'end') {
    // the win at the Ember Shrine, all three shards delivered
    state.mode = 'won';
    state.time = 83.4;
    state.shardsTaken = 3;
    world.shards.forEach((s) => {
      s.taken = true;
      s.by = 'player';
    });
    state.player.x = 2140;
    state.player.y = 336;
    state.player.mounted = true;
    state.player.aim = -1.2;
    state.horse.x = 2140;
    state.horse.y = 336;
    state.rival.x = 1900;
    state.rival.y = 520;
    state.rival.dazed = 5;
    state.cam.x = 1750;
    state.cam.y = 500;
    state.cam.zoom = 1.1;
  }
  return true;
}
