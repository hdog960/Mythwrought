import assert from 'node:assert/strict';
import test from 'node:test';
import { BLOCK, chunkWindow, collides, meshChunk, raycast } from '../src/voxel.mjs';
import { stepPlayer } from '../src/physics.mjs';
import { runtimeMeshKey, runtimeSectionForY } from '../src/world-height.mjs';
import { validateUpperSectionGeometry, UPPER_GPU_OWNERS, UPPER_RESIDENT_BYTES } from '../src/world-height-budget.mjs';
import { planHeightStream } from '../src/world-height-stream.mjs';
import { ShatteredPeaksStrataWorld } from '../src/manual-biomes/shattered-peaks-strata.mjs';
import { openTitansArchWitness, surveyTitansArch } from '../src/manual-biomes/shattered-peaks-titans-arch.mjs';
import { openKingsCairnWitness, surveyKingsCairn } from '../src/manual-biomes/shattered-peaks-kings-cairn.mjs';
import { openFallenBellWitness, surveyFallenBell } from '../src/manual-biomes/shattered-peaks-fallen-bell.mjs';
import { replayShatteredPeaksGroundRoute } from '../src/manual-biomes/shattered-peaks-ground-route.mjs';
import { openThreeSentinelsWitness, surveyThreeSentinels } from '../src/manual-biomes/shattered-peaks-three-sentinels.mjs';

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

test('the Three Sentinels stay separated, grounded and visible above an unchanged ridge', () => {
  const results = [];
  for (const [seed, x, z, count] of [[179, -658, 105, 88], [-743, -662, 115, 90]]) {
    const terrain = new ShatteredPeaksStrataWorld(seed), site = { x, z, axis: 'z' };
    const plan = surveyThreeSentinels(terrain, site), world = openThreeSentinelsWitness(terrain, plan);
    assert.equal(plan.cells.length, count);
    assert.equal(plan.footings.length, 15);
    assert.equal(new Set(plan.cells.map(cell => cell.slice(0, 3).join(','))).size, count);
    const remaining = new Set(plan.cells.map(cell => cell.slice(0, 3).join(','))), owners = new Map();
    for (const [a, y, b, id] of plan.cells) {
      assert.equal(terrain.get(a, y, b), BLOCK.AIR);
      assert.equal(world.get(a, y, b), id);
      const cx = Math.floor(a / 16), cz = Math.floor(b / 16), section = runtimeSectionForY(y);
      owners.set(runtimeMeshKey(cx, cz, section), [cx, cz, section]);
    }
    for (const point of plan.footings) assert.equal(world.get(...point), terrain.get(...point));
    const groups = [];
    for (const head of plan.heads) {
      const [a, y, b] = head;
      assert.deepEqual(raycast(world, [a + .5, y + 3, b + .5], [0, -1, 0], 5)?.hit, head);
      assert.ok(remaining.delete(head.join(',')));
      const queue = [head];
      for (const cell of queue) for (const delta of cardinal) {
        const next = cell.map((value, i) => value + delta[i]);
        if (remaining.delete(next.join(','))) queue.push(next);
      }
      assert.ok(queue.length >= 14);
      groups.push(queue.length);
    }
    assert.equal(remaining.size, 0);
    const forward = replayShatteredPeaksGroundRoute(world, plan.route), reverse = replayShatteredPeaksGroundRoute(world, [...plan.route].reverse());
    assert.ok(forward.ok && reverse.ok && forward.reached === 17 && reverse.reached === 17);
    const peak = plan.heads[1];
    assert.equal(surveyThreeSentinels(terrain, { ...site, reservedAt: (...point) => point.join(',') === peak.join(',') }), null);
    let bytes = 0;
    for (const coords of owners.values()) {
      const verts = meshChunk(world, ...coords);
      assert.notDeepEqual(verts, meshChunk(terrain, ...coords));
      bytes += validateUpperSectionGeometry(verts, new Float32Array());
    }
    assert.equal(terrain.edits.size, 0);
    results.push({ seed, origin: plan.origin, heads: plan.heads, count, groups, owners: [...owners.keys()], bytes, forward, reverse });
  }
  console.log('SHATTERED PEAKS THREE SENTINELS ' + JSON.stringify(results));
});

test('the King’s Cairn retains thirteen original footings and a walkable mountain shoulder', () => {
  const terrain = new ShatteredPeaksStrataWorld(179), results = [];
  for (const [site, count] of [[{ x: -661, z: 109, axis: 'z' }, 48], [{ x: -663, z: 127, axis: 'z' }, 44]]) {
    const cairn = surveyKingsCairn(terrain, site);
    assert.equal(cairn?.cells.length, count);
    assert.equal(cairn.footings.length, 13);
    const world = openKingsCairnWitness(terrain, cairn), owners = new Map();
    for (const [x, y, z, id] of cairn.cells) {
      assert.equal(terrain.get(x, y, z), BLOCK.AIR);
      assert.equal(world.get(x, y, z), id);
      const a = Math.floor(x / 16), b = Math.floor(z / 16), section = runtimeSectionForY(y);
      owners.set(runtimeMeshKey(a, b, section), [a, b, section]);
    }
    for (const [x, y, z] of cairn.footings) {
      assert.equal(world.get(x, y, z), terrain.get(x, y, z));
      assert.equal(world.get(x, y + 1, z), 506);
    }
    const [x, y, z] = cairn.crown;
    assert.deepEqual(raycast(world, [x + .5, y + 4, z + .5], [0, -1, 0], 7)?.hit, cairn.crown);
    assert.equal(surveyKingsCairn(terrain, { ...site, reservedAt: (a, b, c) => a === x && b === y && c === z }), null);
    const forward = walk(world, cairn.route, false), reverse = walk(world, [...cairn.route].reverse(), false);
    const [a, feet, b] = cairn.route[5], pose = { x: a + .5, feet, z: b + .5 };
    const streaming = planHeightStream(world, pose, chunkWindow(pose.x, pose.z, 2).map(row => ({ ...row, section: 0 })));
    assert.ok([...owners.keys()].every(key => streaming.some(row => runtimeMeshKey(row.cx, row.cz, row.section) === key)));
    let upperBytes = 0;
    for (const coords of owners.values()) {
      const mesh = meshChunk(world, ...coords);
      assert.notDeepEqual(mesh, meshChunk(terrain, ...coords));
      upperBytes += validateUpperSectionGeometry(mesh, new Float32Array());
    }
    assert.equal(terrain.edits.size, 0);
    assert.throws(() => world.save(), /separate save profile/);
    results.push({ origin: cairn.origin, crown: cairn.crown, footings: cairn.footings.length, cells: count,
      owners: owners.size, upperBytes, forward, reverse });
  }
  console.log('SHATTERED PEAKS KING’S CAIRNS ' + JSON.stringify(results));
});

test('the Fallen Bell is a connected hollow shell with an unchanged mountain passage', () => {
  const terrain = new ShatteredPeaksStrataWorld(179), site = { x: -662, z: 103, axis: 'z' };
  const plan = surveyFallenBell(terrain, site), world = openFallenBellWitness(terrain, plan);
  assert.deepEqual(plan.origin, [-662, 35, 103]);
  assert.equal(plan.cells.length, 124);
  assert.equal(plan.footings.length, 14);
  const occupied = new Set(plan.cells.map(row => row.slice(0, 3).join(','))), owners = new Map();
  assert.equal(occupied.size, plan.cells.length);
  const queue = [plan.crown];
  occupied.delete(plan.crown.join(','));
  for (const cell of queue) for (const delta of cardinal) {
    const point = cell.map((value, index) => value + delta[index]);
    if (occupied.delete(point.join(','))) queue.push(point);
  }
  assert.equal(occupied.size, 0);
  for (const [x, y, z, id] of plan.cells) {
    assert.equal(terrain.get(x, y, z), BLOCK.AIR);
    assert.equal(world.get(x, y, z), id);
    const cx = Math.floor(x / 16), cz = Math.floor(z / 16), section = runtimeSectionForY(y);
    owners.set(runtimeMeshKey(cx, cz, section), [cx, cz, section]);
  }
  for (const [x, y, z] of plan.footings) {
    assert.equal(world.get(x, y, z), terrain.get(x, y, z));
    assert.notEqual(world.get(x, y + 1, z), BLOCK.AIR);
  }
  for (const [x, feet, z] of plan.route) for (let dy = -1; dy <= 2; dy++) {
    assert.equal(world.get(x, feet + dy, z), terrain.get(x, feet + dy, z));
  }
  const [x, y, z] = plan.crown;
  assert.deepEqual(raycast(world, [x + .5, y + 4, z + .5], [0, -1, 0], 7)?.hit, plan.crown);
  assert.equal(surveyFallenBell(terrain, { ...site, reservedAt: (...point) => point.join(',') === plan.lip.join(',') }), null);
  const route = plan.route.map(([x, feet, z]) => ({ x, feet, z }));
  const forward = replayShatteredPeaksGroundRoute(world, route), reverse = replayShatteredPeaksGroundRoute(world, route.toReversed());
  assert.ok(forward.ok && reverse.ok && forward.reached === 15 && reverse.reached === 15);
  assert.deepEqual(forward, replayShatteredPeaksGroundRoute(terrain, route));
  assert.deepEqual(reverse, replayShatteredPeaksGroundRoute(terrain, route.toReversed()));
  const actor = { x: route[2].x + .5, feet: route[2].feet, z: route[2].z + .5 };
  const stream = planHeightStream(world, actor, chunkWindow(actor.x, actor.z, 2).map(owner => ({ ...owner, section: 0 })));
  const keys = stream.map(({ cx, cz, section }) => runtimeMeshKey(cx, cz, section));
  assert.ok(stream.length <= 25 && [...owners.keys()].every(key => keys.includes(key)));
  let bytes = 0;
  for (const coords of owners.values()) {
    const mesh = meshChunk(world, ...coords);
    assert.notDeepEqual(mesh, meshChunk(terrain, ...coords));
    bytes += validateUpperSectionGeometry(mesh, new Float32Array());
  }
  assert.ok(owners.size <= UPPER_GPU_OWNERS && bytes <= UPPER_RESIDENT_BYTES);
  assert.equal(terrain.edits.size, 0);
  assert.throws(() => world.save(), /separate save profile/);
  console.log('SHATTERED PEAKS FALLEN BELL ' + JSON.stringify({ origin: plan.origin, owners: [...owners.keys()], bytes, forward, reverse }));
});
