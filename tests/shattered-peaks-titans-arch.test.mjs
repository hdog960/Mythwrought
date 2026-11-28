import assert from 'node:assert/strict';
import test from 'node:test';
import { BLOCK, chunkWindow, collides, meshChunk, raycast } from '../src/voxel.mjs';
import { stepPlayer } from '../src/physics.mjs';
import { runtimeMeshKey, runtimeSectionForY } from '../src/world-height.mjs';
import { validateUpperSectionGeometry, UPPER_GPU_OWNERS, UPPER_RESIDENT_BYTES } from '../src/world-height-budget.mjs';
import { planHeightStream } from '../src/world-height-stream.mjs';
import { ShatteredPeaksStrataWorld } from '../src/manual-biomes/shattered-peaks-strata.mjs';
import { openTitansArchWitness, surveyTitansArch } from '../src/manual-biomes/shattered-peaks-titans-arch.mjs';

const cardinal = [[-1, 0, 0], [1, 0, 0], [0, -1, 0], [0, 1, 0], [0, 0, -1], [0, 0, 1]];

function walk(world, route, xAxis) {
  const [x, feet, z] = route[0], end = route.at(-1), i = xAxis ? 0 : 2;
  const direction = Math.sign(end[i] - route[0][i]);
  const yaw = xAxis ? direction * Math.PI / 2 : direction === 1 ? 0 : Math.PI;
  const actor = { x: x + .5, z: z + .5, feet, yaw, vX: 0, vY: 0, vZ: 0, onGround: true, coyote: 0, jumpBuffer: 0 };
  const along = () => xAxis ? actor.x : actor.z;
  let frames = 0;
  while ((end[i] + .5 - along()) * direction > .1 && frames < 300) {
    assert.equal(stepPlayer(world, actor, { forward: 1 }, 1 / 60).hitWall, false);
    assert.equal(collides(world, actor.x, actor.feet, actor.z), false);
    frames++;
  }
  for (let tick = 0; tick < 25; tick++) stepPlayer(world, actor, {}, 1 / 60);
  assert.ok(actor.onGround && frames < 300 && Math.abs(actor.feet - end[1]) < .16);
  return frames;
}

test('two Titan arches stay attached to eight native footings with original-player clearance', () => {
  const terrain = new ShatteredPeaksStrataWorld(179), results = [];
  for (const [site, count] of [[{ x: -656, z: 128, axis: 'x' }, 210], [{ x: -648, z: 148, axis: 'z' }, 186]]) {
    const arch = surveyTitansArch(terrain, site);
    assert.equal(arch?.cells.length, count);
    assert.equal(arch.footings.length, 8);
    const world = openTitansArchWitness(terrain, arch), ownerKeys = new Set();
    const connected = new Set(arch.cells.map(row => row.slice(0, 3).join(',')));
    const queue = [arch.cells[0].slice(0, 3)], seen = new Set([queue[0].join(',')]);
    for (let i = 0; i < queue.length; i++) for (const delta of cardinal) {
      const point = queue[i].map((value, index) => value + delta[index]), key = point.join(',');
      if (connected.has(key) && !seen.has(key)) { seen.add(key); queue.push(point); }
    }
    assert.equal(seen.size, connected.size);
    for (const [x, y, z, id] of arch.cells) {
      assert.equal(terrain.get(x, y, z), BLOCK.AIR);
      assert.equal(world.get(x, y, z), id);
      ownerKeys.add(runtimeMeshKey(Math.floor(x / 16), Math.floor(z / 16), runtimeSectionForY(y)));
    }
    for (const [x, y, z] of arch.footings) {
      assert.equal(world.get(x, y, z), terrain.get(x, y, z));
      assert.notEqual(world.get(x, y + 1, z), BLOCK.AIR);
    }
    const [x, y, z] = arch.origin, crown = [x, y + 12, z];
    assert.deepEqual(raycast(world, [x + .5, y + 2, z + .5], [0, 1, 0], 14)?.hit, crown);
    assert.equal(surveyTitansArch(terrain, { ...site, reservedAt: (...point) => point.every((v, i) => v === crown[i]) }), null);
    const forward = walk(world, arch.route, site.axis === 'z'), reverse = walk(world, [...arch.route].reverse(), site.axis === 'z');
    const pose = { x: x + .5, feet: y + 1, z: z + .5 };
    const stream = planHeightStream(world, pose, chunkWindow(pose.x, pose.z, 2).map(owner => ({ ...owner, section: 0 })));
    assert.ok([...ownerKeys].every(key => stream.some(row => runtimeMeshKey(row.cx, row.cz, row.section) === key)));
    let upperOwners = 0, upperBytes = 0;
    for (const { cx, cz, section } of stream.filter(row => row.section > 0)) {
      const mesh = meshChunk(world, cx, cz, section), bytes = validateUpperSectionGeometry(mesh, new Float32Array());
      upperOwners += Number(bytes > 0);
      upperBytes += bytes;
      if (ownerKeys.has(runtimeMeshKey(cx, cz, section))) assert.notDeepEqual(mesh, meshChunk(terrain, cx, cz, section));
    }
    assert.ok(stream.length <= 25 && upperOwners <= UPPER_GPU_OWNERS && upperBytes <= UPPER_RESIDENT_BYTES);
    assert.equal(terrain.edits.size, 0);
    results.push({ origin: arch.origin, crown, owners: [...ownerKeys], upperOwners, upperBytes, forward, reverse });
  }
  console.log('SHATTERED PEAKS TITAN ARCHES ' + JSON.stringify(results));
});
