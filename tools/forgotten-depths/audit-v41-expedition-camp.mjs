import assert from 'node:assert/strict';
import { inspectBlockTarget, applyBlockAction } from '../../src/blocks.mjs';
import { WORLD_ASCENSION_LOWEST_STAIR_GENERATOR as generator } from '../../src/environment-ground.mjs';
import { assessCamp, campSites } from '../../src/forgotten-depths/camps.mjs';
import { mountClosedV41Entrance } from '../../src/forgotten-depths/closed-v41-entrance.mjs';
import { FourRegionWorld, fourRegionProfile, restoreFourRegionWorld } from '../../src/manual-biomes/profile-world.mjs';
import { Pack2LiveWorld } from '../../src/pack2-world.mjs';
import { BLOCK, collides } from '../../src/voxel.mjs';

const seed = 180;
const profile = fourRegionProfile(seed, generator), storage = { getItem: () => null };
let world = mountClosedV41Entrance(new Pack2LiveWorld(new FourRegionWorld(seed, profile)), storage);
const { geometry, furnishing } = world.forgottenDepthsLayout;
const site = campSites(geometry, furnishing).find(site => site.roomId === 'r0.1');
const original = world.save(), read = (...cell) => world.get(...cell);
assert.equal(assessCamp(site, read).status, 'unfinished');

const [centerX, floorY, centerZ] = site.center;
const pending = [...site.posts, ...site.roof], authoredCells = pending.map(String), actions = [];
const faces = [[-1, 0, 0], [1, 0, 0], [0, -1, 0], [0, 1, 0], [0, 0, -1], [0, 0, 1]];

function findStandingCells() {
  const stances = [];
  for (let y = floorY - 1; y <= floorY + 4; y++) {
    for (let z = centerZ - 4; z <= centerZ + 4; z++) {
      for (let x = centerX - 4; x <= centerX + 4; x++) {
        if (!collides(world, x + .5, y, z + .5) && collides(world, x + .5, y - .025, z + .5))
          stances.push({ x: x + .5, feet: y, z: z + .5 });
      }
    }
  }
  return stances;
}

function findPlacement(cell, stances) {
  for (const axis of faces) {
    const support = cell.map((value, index) => value - axis[index]);
    if (read(...support) === BLOCK.AIR) continue;
    const target = support.map((value, index) => value + .5 + axis[index] * .48);
    for (const player of stances) {
      const eye = [player.x, player.feet + 1.55, player.z];
      const offset = target.map((value, index) => value - eye[index]);
      const length = Math.hypot(...offset);
      if (length < .1 || length > 5.8) continue;
      const direction = offset.map(value => value / length);
      const hit = inspectBlockTarget(world, eye, direction, BLOCK.STONE, player);
      if (hit.canPlace && String(hit.adjacent) === String(cell)) return { player, eye, direction, support };
    }
  }
  return null;
}

while (pending.length) {
  const stances = findStandingCells();
  let choice = null;
  for (const cell of pending) {
    const plan = findPlacement(cell, stances);
    if (!plan) continue;
    choice = { cell, plan };
    break;
  }
  assert.ok(choice, 'No physically supported placement for ' + JSON.stringify(pending));
  const { cell, plan } = choice;
  const action = applyBlockAction(world, plan.eye, plan.direction, 'place', BLOCK.STONE, plan.player);
  assert.ok(action.ok, action.reason);
  assert.deepEqual(action.cell, cell);
  actions.push({ cell, support: plan.support, player: plan.player });
  pending.splice(pending.indexOf(cell), 1);
}
const saved = world.save();
assert.equal(assessCamp(site, read).status, 'sheltered');
assert.deepEqual(new Set(saved.edits.map(row => String(row.slice(0, 3)))), new Set(authoredCells));
world = mountClosedV41Entrance(new Pack2LiveWorld(restoreFourRegionWorld(saved, profile)), storage);
assert.equal(assessCamp(site, read).status, 'sheltered');
assert.equal(original.edits.length, 0);
console.log(JSON.stringify({ seed, generator, site, actions, edits: saved.edits, exactRestore: true }, null, 2));
