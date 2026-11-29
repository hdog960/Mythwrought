import test from 'node:test';
import assert from 'node:assert/strict';
import { ShatteredPeaksColossalWorld } from '../src/manual-biomes/shattered-peaks-colossal.mjs';
import { ShatteredPeaksTerraceWorld, SP2_SLOPE } from '../src/manual-biomes/shattered-peaks-terrace.mjs';
import { ShatteredPeaksStrataWorld } from '../src/manual-biomes/shattered-peaks-strata.mjs';
import { inspectPhysicalMountainRange } from '../src/manual-biomes/shattered-peaks-range-connectivity.mjs';
import { replayShatteredPeaksGroundRoute, surveyShatteredPeaksGroundRoute } from '../src/manual-biomes/shattered-peaks-ground-route.mjs';
import { openForgottenAscentWitness, surveyForgottenAscent } from '../src/manual-biomes/shattered-peaks-forgotten-ascent.mjs';
import { openSkywardShrineWitness, surveySkywardShrine } from '../src/manual-biomes/shattered-peaks-skyward-shrine.mjs';
import { openHeavensCrossingWitness, surveyHeavensCrossing } from '../src/manual-biomes/shattered-peaks-heavens-crossing.mjs';
import { BLOCK, chunkWindow, collides, meshChunk, raycast } from '../src/voxel.mjs';
import { physicalBodyRegions, runtimeMeshKey, runtimeSectionForY } from '../src/world-height.mjs';
import { UPPER_GPU_OWNERS, UPPER_RESIDENT_BYTES, validateUpperSectionGeometry } from '../src/world-height-budget.mjs';
import { planHeightStream } from '../src/world-height-stream.mjs';

test('Heaven’s Crossing keeps both native abutments and a continuous open gully beneath the deck', () => {
  const site = { x: -423, z: -161, axis: 'x', span: 11 };
  for (const [seed, floor, count] of [[179, 29, 74], [-743, 30, 76]]) {
    const source = new ShatteredPeaksStrataWorld(seed), plan = surveyHeavensCrossing(source, site);
    const world = openHeavensCrossingWitness(source, plan), route = plan.route.map(([x, feet, z]) => ({ x, feet, z }));
    assert.deepEqual(plan.deck, [-417, floor, -161]);
    assert.equal(plan.cells.length, count);
    assert.equal(new Set(plan.cells.map(([x, y, z]) => [x, y, z].join(','))).size, count);
    assert.equal(plan.footings.length, 6);
    assert.equal(plan.openings.length, 11);
    for (const [x, y, z, id] of plan.cells) {
      assert.equal(source.get(x, y, z), BLOCK.AIR);
      assert.equal(source.environmentCaves?.get(x, y, z), undefined);
      assert.equal(world.get(x, y, z), id);
    }
    for (const point of plan.footings) assert.equal(world.get(...point), source.get(...point));
    for (const point of plan.openings) assert.equal(world.get(...point), source.get(...point));
    assert.ok(!replayShatteredPeaksGroundRoute(source, route).ok);
    const forward = replayShatteredPeaksGroundRoute(world, route), reverse = replayShatteredPeaksGroundRoute(world, route.toReversed());
    assert.ok(forward.ok && reverse.ok && route.length === 17);
    const [a, y, b] = plan.deck;
    assert.deepEqual(raycast(world, [a + .5, y + 3, b + .5], [0, -1, 0], 5)?.hit, plan.deck);
    assert.equal(surveyHeavensCrossing(source, { ...site, reservedAt: (x, h, z) => x === a && y === h && z === b }), null);
    assert.equal(source.edits.size, 0);
    console.log('HEAVENS CROSSING ' + JSON.stringify({ seed, deck: plan.deck, count, forward, reverse, openings: plan.openings.length }));
  }
});

test('rare connected Y220 crests keep original basal protection and native owner limits', () => {
  const results = [];
  for (const [seed, x, z, originalPeak, crest] of [[19777, -2085, -6157, 217, 221], [33571, -3083, -3049, 212, 220]]) {
    const before = new ShatteredPeaksTerraceWorld(seed), after = new ShatteredPeaksColossalWorld(seed);
    assert.notEqual(before.generationProfile.sourceVersion, after.generationProfile.sourceVersion);
    const baseline = inspectPhysicalMountainRange(before, { x, z });
    const candidate = inspectPhysicalMountainRange(after, { x, z });
    assert.equal(baseline.peak.y, originalPeak);
    assert.equal(candidate.peak.y, crest);
    assert.equal(candidate.protectedChecks, baseline.protectedChecks);
    assert.equal(candidate.admitted, baseline.admitted);
    const high = candidate.components.find(row => row.level === 220);
    assert.equal(high.count, 1);
    assert.ok(high.largest.cells >= 4 && !high.largest.touchesBoundary);
    let raised = 0;
    for (let wz = z - 24; wz <= z + 24; wz++) for (let wx = x - 24; wx <= x + 24; wx++) {
      const old = before.terraceColumn(wx, wz), next = after.terraceColumn(wx, wz);
      if (!old) {
        assert.equal(next, null);
        continue;
      }
      assert.deepEqual([next.cap, next.rawTopY, next.clearance], [old.cap, old.rawTopY, old.clearance]);
      if (next.topY === old.topY) continue;
      raised++;
      assert.ok(next.rawTopY > 202 && next.topY > old.topY && next.topY - old.topY <= 14);
      assert.ok(next.topY <= Math.min(240, next.cap + (next.clearance - 1) * SP2_SLOPE));
    }
    assert.ok(raised >= high.total);

    const { x: px, y, z: pz } = candidate.peak;
    const player = { x: px + .5, feet: y + 1, z: pz + .5 };
    assert.deepEqual(raycast(after, [player.x, y + 3, player.z], [0, -1, 0], 5)?.hit, [px, y, pz]);
    assert.equal(collides(after, player.x, player.feet, player.z), false);
    assert.ok(collides(after, player.x, player.feet - .065, player.z));

    const plan = planHeightStream(after, player, chunkWindow(player.x, player.z, 2).map(owner => ({ ...owner, section: 0 })));
    assert.ok(plan.length <= 25);
    const keys = new Set(plan.map(owner => runtimeMeshKey(owner.cx, owner.cz, owner.section)));
    assert.ok(physicalBodyRegions(player).every(owner => keys.has(owner.key)));
    let upperOwners = 0, upperBytes = 0;
    for (const owner of plan.filter(owner => owner.section > 0)) {
      const vertices = meshChunk(after, owner.cx, owner.cz, owner.section);
      const bytes = validateUpperSectionGeometry(vertices, new Float32Array());
      if (bytes) upperOwners++;
      upperBytes += bytes;
    }
    assert.ok(upperOwners > 0 && upperOwners <= UPPER_GPU_OWNERS && upperBytes <= UPPER_RESIDENT_BYTES);
    assert.throws(() => after.save(), /research requires/);
    results.push({ seed, peak: candidate.peak, previousPeak: baseline.peak.y, raised, connected220: high.largest,
      protectedChecks: candidate.protectedChecks, owners: plan.length, upperOwners, upperBytes });
  }
  console.log('SHATTERED PEAKS COLOSSAL ' + JSON.stringify(results));
});

test('original ground controller climbs and returns across the naturally supported alpine ridge', () => {
  const world = new ShatteredPeaksColossalWorld(33571);
  const report = surveyShatteredPeaksGroundRoute(world, [-3123, -3077], [-3082, -3059], { margin: 10 });
  assert.ok(report.ok, JSON.stringify({ reason: report.reason, forward: report.forward, reverse: report.reverse }));
  assert.equal(report.route[0].feet, 160);
  assert.equal(report.route.at(-1).feet, 205);
  assert.ok(report.route.length > 55 && report.surveyed <= 4096);
  assert.ok(report.forward.rises >= 45);
  assert.equal(world.edits.size, 0);
  console.log('SHATTERED PEAKS ALPINE RIDGE ' + JSON.stringify({ seed: world.seed, surveyed: report.surveyed,
    stations: report.route.length, start: report.route[0], end: report.route.at(-1), forward: report.forward, reverse: report.reverse }));
});

test('the Forgotten Ascent keeps the summit native and connects it with supported stone treads', () => {
  const world = new ShatteredPeaksColossalWorld(33571), from = [-3082, -3059], to = [-3083, -3049];
  const original = surveyShatteredPeaksGroundRoute(world, from, to);
  assert.equal(original.reason, 'NO_WALKING_GRADE');
  const plan = surveyForgottenAscent(world, { from, to });
  assert.ok(plan);
  assert.equal(plan.route[0].feet, 205);
  assert.equal(plan.route.at(-1).feet, 221);
  assert.equal(plan.route.length, 18);
  assert.equal(plan.cells.length, 13);
  assert.equal(new Set(plan.route.map(({ x, z }) => x + ',' + z)).size, plan.route.length);
  assert.ok(plan.forward.ok && plan.reverse.ok && plan.expanded < 12000);
  const patched = openForgottenAscentWitness(world, plan);
  assert.ok(plan.cells.every(([x, y, z, id]) => world.get(x, y, z) === 0 && patched.get(x, y, z) === id));
  assert.ok(plan.footings.every(point => world.get(...point) === patched.get(...point)));
  assert.equal(patched.get(to[0], 220, to[1]), world.get(to[0], 220, to[1]));
  assert.equal(surveyForgottenAscent(world, { from, to, reservedAt: (x, y, z) => x === to[0] && z === to[1] && y === 221 }), null);
  assert.equal(world.edits.size, 0);
  console.log('SHATTERED PEAKS FORGOTTEN ASCENT ' + JSON.stringify({ seed: world.seed, cells: plan.cells.length,
    stations: plan.route.length, original, forward: plan.forward, reverse: plan.reverse, expanded: plan.expanded }));
});

test('the Skyward Shrine joins a natural six-block grade and preserves every alpine footing', () => {
  const terrain = new ShatteredPeaksStrataWorld(33571), site = { x: -3138, z: -3088, axis: 'x' };
  const shrine = surveySkywardShrine(terrain, site), world = openSkywardShrineWitness(terrain, shrine);
  assert.deepEqual(shrine.origin, [-3138, 149, -3088]);
  assert.deepEqual(shrine.crest, [-3138, 156, -3088]);
  assert.equal(shrine.cells.length, 40);
  assert.equal(shrine.footings.length, 9);
  const owners = new Map();
  for (const [x, y, z, id] of shrine.cells) {
    assert.equal(terrain.get(x, y, z), BLOCK.AIR);
    assert.equal(world.get(x, y, z), id);
    const cx = Math.floor(x / 16), cz = Math.floor(z / 16), section = runtimeSectionForY(y);
    owners.set(runtimeMeshKey(cx, cz, section), [cx, cz, section]);
  }
  for (const [x, y, z] of shrine.footings) {
    assert.equal(world.get(x, y, z), terrain.get(x, y, z));
    assert.notEqual(world.get(x, y + 1, z), BLOCK.AIR);
  }
  for (const [x, feet, z] of shrine.route) for (let dy = -1; dy <= 2; dy++) {
    assert.equal(world.get(x, feet + dy, z), terrain.get(x, feet + dy, z));
  }
  for (const point of [shrine.crest, shrine.altar]) {
    const [x, y, z] = point;
    assert.deepEqual(raycast(world, [x + .5, y + 3, z + .5], [0, -1, 0], 7)?.hit, point);
    assert.equal(world.get(...point), BLOCK.CRYSTAL);
  }
  assert.equal(surveySkywardShrine(terrain, { ...site, reservedAt: (x, y, z) => x === -3138 && y === 156 && z === -3088 }), null);
  const route = shrine.route.toReversed().map(([x, feet, z]) => ({ x, feet, z }));
  const forward = replayShatteredPeaksGroundRoute(world, route), reverse = replayShatteredPeaksGroundRoute(world, route.toReversed());
  assert.ok(forward.ok && reverse.ok && forward.rises === 6 && route.length === 11);
  assert.deepEqual(forward, replayShatteredPeaksGroundRoute(terrain, route));
  assert.deepEqual(reverse, replayShatteredPeaksGroundRoute(terrain, route.toReversed()));
  const view = route[5], player = { x: view.x + .5, feet: view.feet, z: view.z + .5 };
  const selected = planHeightStream(world, player, chunkWindow(player.x, player.z, 2).map(owner => ({ ...owner, section: 0 })));
  const keys = selected.map(({ cx, cz, section }) => runtimeMeshKey(cx, cz, section));
  assert.ok(selected.length <= 25 && [...owners.keys()].every(key => keys.includes(key)));
  let changedBytes = 0;
  for (const coords of owners.values()) {
    const mesh = meshChunk(world, ...coords);
    assert.notDeepEqual(mesh, meshChunk(terrain, ...coords));
    changedBytes += validateUpperSectionGeometry(mesh, new Float32Array());
  }
  assert.ok(owners.size <= UPPER_GPU_OWNERS && changedBytes <= UPPER_RESIDENT_BYTES);
  assert.equal(terrain.edits.size, 0);
  console.log('SHATTERED PEAKS SKYWARD SHRINE ' + JSON.stringify({ seed: terrain.seed, origin: shrine.origin,
    crest: shrine.crest, changedBytes, owners: [...owners.keys()], forward, reverse }));
});
