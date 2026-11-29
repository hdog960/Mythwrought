import assert from 'node:assert/strict';
import test from 'node:test';
import { BLOCK, chunkWindow, collides, meshChunk, raycast } from '../src/voxel.mjs';
import { Pack2LiveWorld } from '../src/pack2-world.mjs';
import { pack2WaterSectionVertices } from '../src/pack2-integration.mjs';
import { runtimeMeshKey, runtimeSectionForY } from '../src/world-height.mjs';
import { validateUpperSectionGeometry, UPPER_GPU_OWNERS, UPPER_RESIDENT_BYTES } from '../src/world-height-budget.mjs';
import { planHeightStream } from '../src/world-height-stream.mjs';
import { ShatteredPeaksStrataWorld } from '../src/manual-biomes/shattered-peaks-strata.mjs';
import { openSkywaterPoolWitness, surveyEmeraldEye, surveySkywaterPool } from '../src/manual-biomes/shattered-peaks-skywater.mjs';
import { openThousandFallsWitness, surveyThousandFalls } from '../src/manual-biomes/shattered-peaks-thousand-falls.mjs';

test('The Thousand Falls uses three connected Pack 2 descents over protected native rock', () => {
  const terrain = new ShatteredPeaksStrataWorld(179), site = { x: -654, z: 136, turn: 2 };
  const plan = surveyThousandFalls(terrain, site), world = openThousandFallsWitness(terrain, plan);
  assert.deepEqual(plan.origin, [-654, 40, 136]);
  assert.equal(plan.cells.length, 39);
  assert.equal(new Set(plan.cells.map(cell => cell.slice(0, 3).join(','))).size, 39);
  assert.equal(plan.banks.length, 21);
  assert.deepEqual(plan.falls.map(({ drop, drops }) => [drop, drops]), [[6, 5], [6, 5], [6, 5]]);
  const owners = new Map();
  for (const [x, y, z, id, state] of plan.cells) {
    assert.equal(terrain.get(x, y, z), BLOCK.AIR);
    assert.equal(terrain.originalNatural(x, y, z), BLOCK.AIR);
    assert.equal(terrain.environmentCaves?.get(x, y, z), undefined);
    assert.equal(world.get(x, y, z), id);
    assert.deepEqual(world.getPack2State(x, y, z), state);
    assert.equal(collides(world, x + .5, y + .002, z + .5), false);
    const cx = Math.floor(x / 16), cz = Math.floor(z / 16), section = runtimeSectionForY(y);
    owners.set(runtimeMeshKey(cx, cz, section), [cx, cz, section]);
  }
  for (const point of plan.banks) assert.equal(world.get(...point), terrain.get(...point));
  const eye = [-664.5, 31.55, 136.5];
  for (const [index, { toe }] of plan.falls.entries()) {
    assert.deepEqual(world.getPack2State(...toe), { id: 76, flow: 'west', level: 2, source: false });
    const point = [[-656, 38, 138], [-658, 36, 136], [-656, 38, 134]][index];
    const hit = raycast(world, eye, point.map((value, i) => value + .5 - eye[i]), 24)?.hit;
    assert.ok(hit && world.get(...hit) === 76 && hit[2] === toe[2]);
  }
  assert.equal(owners.size, 3);
  const active = planHeightStream(world, { x: eye[0], feet: 30, z: eye[2] },
    chunkWindow(eye[0], eye[2], 2).map(row => ({ ...row, section: 0 })));
  const activeKeys = new Set(active.map(({ cx, cz, section }) => runtimeMeshKey(cx, cz, section)));
  assert.ok(active.length <= 25 && [...owners.keys()].every(key => activeKeys.has(key)));
  let bytes = 0;
  for (const coords of owners.values()) {
    const water = pack2WaterSectionVertices(world, ...coords);
    assert.ok(water.length > 0);
    bytes += validateUpperSectionGeometry(new Float32Array(), water);
  }
  const target = plan.falls[1].toe;
  assert.equal(surveyThousandFalls(terrain, { ...site, reservedAt: (x, y, z) =>
    x === target[0] && y === target[1] && z === target[2] }), null);
  assert.equal(terrain.edits.size, 0);
  console.log('SHATTERED PEAKS THOUSAND FALLS ' + JSON.stringify({ seed: terrain.seed, cells: plan.cells.length,
    drops: plan.falls.map(row => row.drop), owners: [...owners.keys()], bytes }));
});

test('Skywater headwater pools use native upper water with a fully sealed rocky bank', () => {
  const results = [];
  for (const [seed, x, z, level] of [[179, -361, 34, 38], [19777, -374, 121, 41]]) {
    const terrain = new ShatteredPeaksStrataWorld(seed), pool = surveySkywaterPool(terrain, x, z);
    assert.ok(pool);
    assert.deepEqual(pool.origin, [x, level, z]);
    assert.equal(pool.cells.length, 9);
    assert.equal(pool.cuts.length, 9);
    assert.equal(pool.sill.length, 5);
    assert.equal(pool.shores.length, 7);
    const world = openSkywaterPoolWitness(terrain, pool), dry = new Pack2LiveWorld(terrain);
    for (const [a, y, b] of pool.cells) {
      assert.equal(world.get(a, y, b), 76);
      assert.deepEqual(world.getPack2State(a, y, b), { id: 76, level: 0, flow: 'still', source: true });
      assert.notEqual(world.get(a, y - 1, b), BLOCK.AIR);
      for (const [dx, dz] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
        assert.notEqual(world.get(a + dx, y, b + dz), BLOCK.AIR);
      }
    }
    assert.equal(collides(dry, x + .5, level + .04, z + .5), true);
    assert.equal(collides(world, x + .5, level + .04, z + .5), false);
    assert.equal(collides(world, x + .5, level - .04, z + .5), true);
    assert.ok(pool.cuts.every(point => terrain.originalNatural(...point) === BLOCK.AIR));
    assert.ok(pool.sill.every(point => terrain.get(...point) === BLOCK.AIR && world.get(...point) !== BLOCK.AIR));

    const [sx, sz] = pool.shores[0], feet = terrain.terraceColumn(sx, sz).topY + 1;
    const player = { x: sx + .5, z: sz + .5, feet };
    assert.equal(collides(world, player.x, feet + .01, player.z), false);
    assert.equal(collides(world, player.x, feet - .02, player.z), true);
    const floor = chunkWindow(player.x, player.z, 2).map(owner => ({ ...owner, section: 0 }));
    const chosen = planHeightStream(world, player, floor);
    const waterKeys = new Set(pool.cells.map(([x, y, z]) =>
      runtimeMeshKey(Math.floor(x / 16), Math.floor(z / 16), runtimeSectionForY(y))));
    assert.ok([...waterKeys].every(key => chosen.some(({ cx, cz, section }) => runtimeMeshKey(cx, cz, section) === key)));
    let waterBytes = 0, upperBytes = 0, upperOwners = 0;
    for (const { cx, cz, section } of chosen.filter(owner => owner.section > 0)) {
      const fluid = pack2WaterSectionVertices(world, cx, cz, section);
      const opaque = meshChunk(world, cx, cz, section);
      const bytes = validateUpperSectionGeometry(opaque, fluid);
      if (bytes) upperOwners++;
      upperBytes += bytes;
      waterBytes += fluid.byteLength;
      if (fluid.length) {
        assert.equal(pack2WaterSectionVertices(dry, cx, cz, section).byteLength, 0);
        assert.notDeepEqual(opaque, meshChunk(dry, cx, cz, section));
      }
    }
    assert.ok(waterBytes > 0 && chosen.length <= 25 && upperOwners <= UPPER_GPU_OWNERS && upperBytes <= UPPER_RESIDENT_BYTES);
    assert.equal(terrain.edits.size, 0);
    assert.throws(() => world.base.save(), /separate world profile/);
    assert.ok(terrain.set(x, level, z, BLOCK.WOOD));
    assert.equal(surveySkywaterPool(terrain, x, z), null);
    results.push({ seed, level, waterCells: pool.cells.length, nativeShore: pool.shores.length,
      upperOwners, upperBytes, waterBytes, waterKeys: [...waterKeys] });
  }
  console.log('SHATTERED PEAKS SKYWATER POOLS ' + JSON.stringify(results));
});

test('the Emerald Eye fits its alpine water lens to either side of a chunk seam', () => {
  const summaries = [];
  for (const [seed, x, z, waterCount, feet, cameraX, cameraZ] of [
    [-743, -388, 63, 23, 62, -391, 63],
    [19777, -388, 93, 13, 63, -387, 91]
  ]) {
    const terrain = new ShatteredPeaksStrataWorld(seed);
    const site = { x, z, axis: 'z', offset: -1 }, pool = surveyEmeraldEye(terrain, site);
    assert.equal(pool?.name, 'The Emerald Eye');
    assert.equal(pool.cells.length, waterCount);
    assert.ok(pool.sill.length <= 12 && pool.shores.length >= 10);
    assert.deepEqual(surveyEmeraldEye(new ShatteredPeaksStrataWorld(seed), site), pool);
    const world = openSkywaterPoolWitness(terrain, pool);
    for (const [a, y, b] of pool.cells) {
      assert.equal(world.get(a, y, b), 76);
      assert.deepEqual(world.getPack2State(a, y, b), { id: 76, level: 0, flow: 'still', source: true });
      assert.notEqual(world.get(a, y - 1, b), BLOCK.AIR);
      for (const [dx, dz] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) assert.notEqual(world.get(a + dx, y, b + dz), BLOCK.AIR);
    }
    for (const point of [...pool.cuts, ...pool.sill]) assert.equal(terrain.originalNatural(...point), BLOCK.AIR);
    const player = { x: cameraX + .5, z: cameraZ + .5, feet };
    assert.ok(!collides(world, player.x, feet + .01, player.z) && collides(world, player.x, feet - .02, player.z));
    const lower = chunkWindow(player.x, player.z, 2).map(owner => ({ ...owner, section: 0 }));
    const plan = planHeightStream(world, player, lower);
    const owners = new Set(pool.cells.map(([a, y, b]) => runtimeMeshKey(Math.floor(a / 16), Math.floor(b / 16), runtimeSectionForY(y))));
    assert.equal(owners.size, 2);
    let waterBytes = 0, upperBytes = 0, upperOwners = 0;
    for (const { cx, cz, section } of plan.filter(row => row.section > 0)) {
      const fluid = pack2WaterSectionVertices(world, cx, cz, section);
      const bytes = validateUpperSectionGeometry(meshChunk(world, cx, cz, section), fluid);
      upperBytes += bytes;
      if (bytes) upperOwners++;
      if (fluid.length) {
        const key = runtimeMeshKey(cx, cz, section);
        assert.ok(owners.delete(key));
        assert.equal(pack2WaterSectionVertices(new Pack2LiveWorld(terrain), cx, cz, section).length, 0);
        waterBytes += fluid.byteLength;
      }
    }
    assert.equal(owners.size, 0);
    assert.ok(waterBytes > 0 && plan.length <= 25 && upperOwners <= UPPER_GPU_OWNERS && upperBytes <= UPPER_RESIDENT_BYTES);
    assert.equal(terrain.edits.size, 0);
    assert.ok(terrain.set(...pool.origin, BLOCK.WOOD));
    assert.equal(surveyEmeraldEye(terrain, site), null);
    summaries.push({ seed, origin: pool.origin, cuts: pool.cuts.length, sill: pool.sill.length, waterCount,
      nativeShore: pool.shores.length, upperOwners, upperBytes, waterBytes });
  }
  console.log('SHATTERED PEAKS EMERALD EYE ' + JSON.stringify(summaries));
});
