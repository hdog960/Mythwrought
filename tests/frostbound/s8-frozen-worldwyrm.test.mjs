import assert from 'node:assert/strict';
import test from 'node:test';
import { BLOCK, meshChunk, raycast, worldKey } from '../../src/voxel.mjs';
import { runtimeMeshKey, runtimeSectionForY } from '../../src/world-height.mjs';
import { UPPER_SECTION_BYTES } from '../../src/world-height-budget.mjs';
import { FrostboundSixRegionsCandidate } from '../../src/frostbound/s4-silverwood-barrens.mjs';
import { inspectFrostboundFormationWalk } from '../../src/frostbound/s7-glacier-bridge.mjs';
import { openFrozenWorldwyrmWitness, surveyFrozenWorldwyrm } from '../../src/frostbound/s8-frozen-worldwyrm.mjs';
import { openCrownOfWinterWitness, surveyCrownOfWinter } from '../../src/frostbound/s8-crown-of-winter.mjs';
import { openSleepingTitanWitness, surveySleepingTitan } from '../../src/frostbound/s8-sleeping-titan.mjs';
import { openFrozenLeviathanWitness, surveyFrozenLeviathan } from '../../src/frostbound/s8-frozen-leviathan.mjs';

const adjacent = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];

test('Frozen Leviathan retains native footings and a complete twenty-block winter route', () => {
  const results = [];
  for (const [seed, site, count, height] of [
    [179, { x: -138, z: 341, turn: 0 }, 533, 21], [-2026, { x: 1614, z: 1680, turn: 1 }, 534, 19]
  ]) {
    const terrain = new FrostboundSixRegionsCandidate(seed), plan = surveyFrozenLeviathan(terrain, site);
    assert.equal(plan.cells.length, count);
    assert.equal(plan.footings.length, 10);
    assert.equal(plan.route.length, 21);
    assert.equal(plan.crest[1], height);
    const world = openFrozenLeviathanWitness(terrain, plan), cells = new Set(), owners = new Map();
    for (const [x, y, z, id] of plan.cells) {
      assert.equal(terrain.get(x, y, z), BLOCK.AIR);
      assert.equal(world.get(x, y, z), id);
      cells.add(worldKey(x, y, z));
      const cx = Math.floor(x / 16), cz = Math.floor(z / 16), section = runtimeSectionForY(y);
      owners.set(runtimeMeshKey(cx, cz, section), [cx, cz, section]);
    }
    assert.equal(cells.size, count);
    const queue = [plan.crest];
    cells.delete(worldKey(...plan.crest));
    for (const [x, y, z] of queue) for (const [dx, dy, dz] of adjacent) {
      const next = [x + dx, y + dy, z + dz];
      if (cells.delete(worldKey(...next))) queue.push(next);
    }
    assert.equal(queue.length, count);
    for (const [x, y, z] of plan.footings) {
      assert.equal(world.get(x, y, z), terrain.get(x, y, z));
      assert.equal(world.get(x, y + 1, z), 276);
    }
    for (const [x, feet, z] of plan.route) for (let dy = -1; dy <= 2; dy++) {
      assert.equal(world.get(x, feet + dy, z), terrain.get(x, feet + dy, z));
    }
    const [a, y, b] = plan.crest;
    assert.deepEqual(raycast(world, [a + .5, y + 3, b + .5], [0, -1, 0], 5)?.hit, plan.crest);
    assert.equal(surveyFrozenLeviathan(terrain, { ...site, reservedAt: (x, h, z) => x === a && h === y && z === b }), null);
    const walk = inspectFrostboundFormationWalk(terrain, plan);
    assert.deepEqual(walk, { forward: 284, reverse: 284 });
    let upperOwners = 0, upperBytes = 0;
    for (const [key, coords] of owners) {
      const mesh = meshChunk(world, ...coords);
      assert.notDeepEqual(mesh, meshChunk(terrain, ...coords));
      if (coords[2] > 0) {
        assert.ok(world.upperNaturalOccupied(key) && mesh.byteLength <= UPPER_SECTION_BYTES);
        upperOwners++;
        upperBytes += mesh.byteLength;
      }
    }
    assert.ok(upperOwners <= 8 && (height >= 20) === (upperOwners > 0));
    assert.equal(terrain.edits.size, 0);
    results.push({ seed, origin: plan.origin, crest: plan.crest, count, owners: owners.size, upperOwners, upperBytes, walk });
  }
  console.log('FROSTBOUND FROZEN LEVIATHANS ' + JSON.stringify(results));
});

test('Frozen Worldwyrm ice ribs connect original caps to a visible upper spine', () => {
  const results = [];
  for (const [seed, site, cells, high] of [[179, { x: -137, z: 340, axis: 'x' }, 255, 22],
    [10301, { x: -139, z: 343, axis: 'z' }, 256, 21]]) {
    const terrain = new FrostboundSixRegionsCandidate(seed), plan = surveyFrozenWorldwyrm(terrain, site);
    assert.equal(plan?.cells.length, cells);
    assert.equal(plan.footings.length, 12);
    const world = openFrozenWorldwyrmWitness(terrain, plan);
    const remaining = new Map(), owners = new Map();
    for (const [x, y, z, id] of plan.cells) {
      assert.equal(terrain.get(x, y, z), BLOCK.AIR);
      assert.equal(world.get(x, y, z), id);
      remaining.set(worldKey(x, y, z), [x, y, z]);
      const a = Math.floor(x / 16), b = Math.floor(z / 16), section = runtimeSectionForY(y);
      owners.set(runtimeMeshKey(a, b, section), [a, b, section]);
    }
    const visit = [remaining.values().next().value];
    for (let index = 0; index < visit.length; index++) {
      const [x, y, z] = visit[index];
      remaining.delete(worldKey(x, y, z));
      for (const [a, b, c] of adjacent) {
        const key = worldKey(x + a, y + b, z + c), cell = remaining.get(key);
        if (cell) {
          visit.push(cell);
          remaining.delete(key);
        }
      }
    }
    assert.equal(visit.length, cells);
    for (const [x, y, z] of plan.footings) {
      assert.equal(world.get(x, y, z), terrain.get(x, y, z));
      assert.equal(world.get(x, y + 1, z), 276);
    }
    const walk = inspectFrostboundFormationWalk(terrain, plan);
    assert.deepEqual(walk, { forward: 284, reverse: 284 });
    const tip = plan.cells.find(([, y]) => y === high).slice(0, 3);
    const [x, y, z] = tip;
    assert.deepEqual(raycast(world, [x + .5, y + 3, z + .5], [0, -1, 0], 5)?.hit, tip);
    assert.equal(surveyFrozenWorldwyrm(terrain, { ...site, reservedAt: (a, b, c) => a === x && b === y && c === z }), null);
    let upperOwners = 0, upperBytes = 0;
    for (const [key, coords] of owners) {
      const mesh = meshChunk(world, ...coords);
      assert.notDeepEqual(mesh, meshChunk(terrain, ...coords));
      if (coords[2] > 0) {
        assert.equal(world.upperNaturalOccupied(key), true);
        assert.ok(mesh.byteLength <= UPPER_SECTION_BYTES);
        upperOwners++;
        upperBytes += mesh.byteLength;
      }
    }
    assert.ok(upperOwners > 0 && upperOwners <= 8);
    assert.equal(terrain.edits.size, 0);
    assert.throws(() => world.save(), /separate save profile/);
    results.push({ seed, origin: plan.origin, high, cells, footings: plan.footings.length, upperOwners, upperBytes, ...walk });
  }
  console.log('FROSTBOUND FROZEN WORLDWYRMS ' + JSON.stringify(results));
});

test('the Crown of Winter leaves an open White Expanse approach under seven rooted pinnacles', () => {
  const results = [];
  for (const [seed, site, cells, tipY] of [[179, { x: 95, z: 611, turn: 2 }, 113, 18],
    [42, { x: 104, z: 611, turn: 2 }, 159, 20], [10301, { x: 113, z: 611, turn: 0 }, 161, 23]]) {
    const terrain = new FrostboundSixRegionsCandidate(seed), plan = surveyCrownOfWinter(terrain, site);
    assert.equal(plan?.cells.length, cells);
    assert.equal(plan.footings.length, 21);
    assert.equal(plan.tip[1], tipY);
    const world = openCrownOfWinterWitness(terrain, plan), owners = new Map();
    assert.equal(new Set(plan.cells.map(cell => worldKey(...cell.slice(0, 3)))).size, cells);
    for (const [x, y, z, id] of plan.cells) {
      assert.equal(terrain.get(x, y, z), BLOCK.AIR);
      assert.equal(world.get(x, y, z), id);
      const a = Math.floor(x / 16), b = Math.floor(z / 16), section = runtimeSectionForY(y);
      owners.set(runtimeMeshKey(a, b, section), [a, b, section]);
    }
    for (const [x, y, z] of plan.footings) {
      assert.equal(world.get(x, y, z), terrain.get(x, y, z));
      assert.notEqual(world.get(x, y + 1, z), BLOCK.AIR);
    }
    const [x, y, z] = plan.tip;
    assert.equal(world.get(x, y, z), 279);
    assert.deepEqual(raycast(world, [x + .5, y + 3, z + .5], [0, -1, 0], 5)?.hit, plan.tip);
    assert.equal(surveyCrownOfWinter(terrain, { ...site, reservedAt: (a, b, c) => a === x && b === y && c === z }), null);
    assert.deepEqual(inspectFrostboundFormationWalk(terrain, plan), { forward: 157, reverse: 157 });
    let upperOwners = 0, upperBytes = 0;
    for (const [key, coords] of owners) {
      const mesh = meshChunk(world, ...coords);
      assert.notDeepEqual(mesh, meshChunk(terrain, ...coords));
      if (coords[2] > 0) {
        assert.ok(world.upperNaturalOccupied(key) && mesh.byteLength <= UPPER_SECTION_BYTES);
        upperOwners++;
        upperBytes += mesh.byteLength;
      }
    }
    assert.equal(terrain.edits.size, 0);
    results.push({ seed, origin: plan.origin, tip: plan.tip, cells, footings: plan.footings.length, upperOwners, upperBytes });
  }
  console.log('FROSTBOUND CROWNS OF WINTER ' + JSON.stringify(results));
});

test('Sleeping Titan stands on native snow with a walkable approach and a connected figure', () => {
  const results = [];
  for (const [seed, x, z, turn, count, high] of [[42, 104, 606, 1, 676, 21], [-743, 114, 624, 2, 644, 20]]) {
    const terrain = new FrostboundSixRegionsCandidate(seed), site = { x, z, turn };
    const plan = surveySleepingTitan(terrain, site), world = openSleepingTitanWitness(terrain, plan);
    assert.equal(plan.cells.length, count);
    assert.equal(plan.footings.length, 105);
    assert.equal(plan.crest[1], high);
    const cells = new Set(), owners = new Map();
    for (const [a, y, b, id] of plan.cells) {
      assert.equal(terrain.get(a, y, b), BLOCK.AIR);
      assert.equal(world.get(a, y, b), id);
      cells.add(worldKey(a, y, b));
      const cx = Math.floor(a / 16), cz = Math.floor(b / 16), section = runtimeSectionForY(y);
      owners.set(runtimeMeshKey(cx, cz, section), [cx, cz, section]);
    }
    assert.equal(cells.size, count);
    const queue = [plan.crest];
    cells.delete(worldKey(...plan.crest));
    for (const [a, y, b] of queue) for (const [da, dy, db] of adjacent) {
      const next = [a + da, y + dy, b + db];
      if (cells.delete(worldKey(...next))) queue.push(next);
    }
    assert.equal(queue.length, count);
    for (const [a, y, b] of plan.footings) {
      assert.equal(world.get(a, y, b), terrain.get(a, y, b));
      assert.ok([276, 278, 279].includes(world.get(a, y + 1, b)));
    }
    const [a, y, b] = plan.crest;
    assert.deepEqual(raycast(world, [a + .5, y + 3, b + .5], [0, -1, 0], 5)?.hit, plan.crest);
    assert.equal(surveySleepingTitan(terrain, { ...site, reservedAt: (p, q, r) => p === a && q === y && r === b }), null);
    const walk = inspectFrostboundFormationWalk(terrain, plan);
    assert.deepEqual(walk, { forward: 256, reverse: 256 });
    let upperOwners = 0, upperBytes = 0;
    for (const [key, coords] of owners) {
      const mesh = meshChunk(world, ...coords);
      assert.notDeepEqual(mesh, meshChunk(terrain, ...coords));
      if (coords[2] > 0) {
        assert.ok(world.upperNaturalOccupied(key) && mesh.byteLength <= UPPER_SECTION_BYTES);
        upperOwners++;
        upperBytes += mesh.byteLength;
      }
    }
    assert.ok(upperOwners > 0 && upperOwners <= 8);
    assert.equal(terrain.edits.size, 0);
    results.push({ seed, origin: plan.origin, crest: plan.crest, count, footings: plan.footings.length,
      upperOwners, upperBytes, ...walk });
  }
  console.log('FROSTBOUND SLEEPING TITANS ' + JSON.stringify(results));
});
