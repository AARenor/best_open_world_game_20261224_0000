// Small deterministic regression checks for the expedition simulation.
import assert from 'node:assert/strict';
import { generateWorld, findLandmark } from './world.js';
import { Game, BEACON_IDS, RIVAL_STEP, objectiveOf } from './game.js';

const world = generateWorld(7);
assert.deepEqual(generateWorld(7).landmarks, world.landmarks, 'seed must reproduce landmarks');
assert.notDeepEqual(generateWorld(8).trees, world.trees, 'a new seed must change the world');

const game = new Game(world, 7, null);
game.startRun();
assert.equal(game.state.mode, 'play');
const dock = findLandmark(world, 'dock');
game.state.player.x = dock.x;
game.state.player.y = dock.y;
game.interact();
assert.equal(game.state.player.mounted, true, 'dock interaction mounts the skiff');

for (const id of BEACON_IDS) {
  const beacon = findLandmark(world, id);
  game.state.player.x = beacon.x;
  game.state.player.y = beacon.y;
  game.checkInteractions();
}
assert.equal(game.state.beacons, 3);
assert.equal(objectiveOf(world, game.state).id, 'gate');
const scoreAfterBeacons = game.state.score;
game.collectBeacon(BEACON_IDS[0]);
assert.equal(game.state.score, scoreAfterBeacons, 'duplicate beacons cannot score twice');
const gate = findLandmark(world, 'gate');
game.state.player.x = gate.x;
game.state.player.y = gate.y;
game.checkInteractions();
assert.equal(game.state.mode, 'won', 'three beacons and the gate win the run');

const rivalGame = new Game(world, 7, null);
rivalGame.startRun();
rivalGame.state.rival.x = rivalGame.state.player.x;
rivalGame.state.rival.y = rivalGame.state.player.y;
rivalGame.updateRival(RIVAL_STEP - 0.01);
assert.equal(rivalGame.state.player.hp, 100, 'rival waits for its 700 ms beat');
rivalGame.updateRival(0.02);
assert.ok(rivalGame.state.player.hp < 100, 'rival hit is visible after its beat');
assert.ok(rivalGame.state.floaters.some((f) => f.text.startsWith('-')), 'damage number is emitted');

rivalGame.state.player.x = 18;
rivalGame.state.player.y = 18;
rivalGame.keys.add('KeyA');
rivalGame.keys.add('KeyW');
rivalGame.movePlayer(1);
assert.equal(rivalGame.state.player.x, 18);
assert.equal(rivalGame.state.player.y, 18);
console.log('game.test.mjs: all deterministic simulation checks passed');
