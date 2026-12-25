// game.test.mjs — deterministic checks for world generation, travel, deliveries and rival timing.
import assert from 'node:assert/strict';
import { makeWorld, byId, surfaceAt, WORLD_W, WORLD_H } from './world.js';
import { Game, PARCEL_IDS, RIVAL_STEP, TIME_LIMIT } from './game.js';
const world = makeWorld(11);
assert.deepEqual(makeWorld(11), world, 'same seed reproduces the world');
assert.notDeepEqual(makeWorld(12).trees, world.trees, 'different seeds change the world');
assert.equal(surfaceAt(world, 1200, 575), 'road');
assert.equal(surfaceAt(world, 100, 100), 'forest');
const game = new Game(world, 11);
assert.equal(game.state.mode, 'title');
game.startRun();
assert.equal(game.state.mode, 'play');
assert.equal(game.state.timeLeft, TIME_LIMIT);
game.state.player.x = 18; game.state.player.y = 18;
game.keys.add('KeyA'); game.keys.add('KeyW'); game.movePlayer(1);
assert.equal(game.state.player.x, 18); assert.equal(game.state.player.y, 18, 'world bounds clamp movement');
game.keys.clear(); game.setWaypoint(-50, WORLD_H + 50);
assert.deepEqual(game.state.waypoint, { x: 0, y: WORLD_H }, 'waypoints clamp to the world');
for (const id of PARCEL_IDS) {
  const place = byId(world, id); game.state.player.x = place.x; game.state.player.y = place.y; game.interact();
}
assert.deepEqual(game.state.parcels, PARCEL_IDS, 'all three relays can be packed');
const score = game.state.score, packed = byId(world, 'moss');
game.state.player.x = packed.x; game.state.player.y = packed.y; game.interact();
assert.equal(game.state.score, score, 'duplicate delivery cannot farm score');
const aerie = byId(world, 'aerie'); game.state.player.x = aerie.x; game.state.player.y = aerie.y; game.interact();
assert.equal(game.state.mode, 'won', 'three parcels and the Aerie win the run');
const rivalGame = new Game(world, 11); rivalGame.startRun();
rivalGame.state.rival.x = rivalGame.state.player.x; rivalGame.state.rival.y = rivalGame.state.player.y;
rivalGame.updateRival(RIVAL_STEP - 0.01);
assert.equal(rivalGame.state.player.hp, 100, 'rival waits for its 700 ms beat');
rivalGame.updateRival(0.02);
assert.ok(rivalGame.state.player.hp < 100, 'rival hit lands after its beat');
assert.ok(rivalGame.state.floaters.some((f) => f.text.startsWith('-')), 'damage number is emitted');
const shots = ['start', 'play', 'end'].map((shot) => { const g = new Game(world, 11); g.applyShot(shot); return g.state; });
assert.equal(new Set(shots.map((s) => s.mode)).size, 3, 'shot states are visibly different');
assert.deepEqual(shots[1], (() => { const g = new Game(world, 11); g.applyShot('play'); return g.state; })(), 'play shot is reproducible');
console.log('game.test.mjs: all deterministic simulation checks passed');
