import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { WORLD_ASCENSION_FROSTBOUND_CATHEDRAL_GENERATOR as previous,
  WORLD_ASCENSION_FROSTBOUND_TEMPLE_GLACIER_GENERATOR as current } from '../../src/environment-ground.mjs';
import { inspectSunkenTempleSwim, SUNKEN_TEMPLE_WATER } from '../../src/frostbound/sunken-temple.mjs';
import { traverseRetainedDescent } from '../../src/living-underworld/retained-switchback-descent-route.mjs';
import { FourRegionWorld, fourRegionProfile, restoreFourRegionWorld } from '../../src/manual-biomes/profile-world.mjs';
import { pack2WaterSectionVertices } from '../../src/pack2-integration.mjs';
import { Pack2LiveWorld } from '../../src/pack2-world.mjs';
import { BLOCK, chunkCoord, chunkWindow, meshChunk, worldKey } from '../../src/voxel.mjs';
import { physicalRegionAt, runtimeMeshKey } from '../../src/world-height.mjs';
import { UPPER_GPU_OWNERS, UPPER_STAGE_BYTES, validateUpperSectionGeometry } from '../../src/world-height-budget.mjs';
import { planHeightStream } from '../../src/world-height-stream.mjs';

const source = process.argv[2];
const sourceHead = '9546093f7681f1dafc960318e369d0b9af0b43e2';
assert.ok(source, 'Pass the pinned Frostbound source checkout');
const git = (...args) => execFileSync('git', args, { cwd: source, encoding: 'utf8' }).trim();
assert.equal(git('rev-parse', 'HEAD'), sourceHead);
assert.equal(git('status', '--porcelain'), '');
const load = path => import(pathToFileURL(resolve(source, 'src/frostbound', path)).href);
const [{ FrostboundSixRegionsCandidate }, { surveyFrostboundLandmarkTile }] =
  await Promise.all([load('s4-silverwood-barrens.mjs'), load('s9-landmark-tiles.mjs')]);
const digest = bytes => createHash('sha256').update(bytes).digest('hex');

const cases = [];
for (const { version, seed, tile, origin, probes, cells, water } of [
  { version: 16, seed: 86, tile: [0, 3], origin: [112, 7, 406], probes: 95, cells: 39, water: 60 },
  { version: 16, seed: -31, tile: [1, 3], origin: [154, 9, 440], probes: 569, cells: 32, water: 19 },
  { version: 17, seed: 5, tile: [-1, 2], origin: [-108, 9, 363], probes: 417, cells: 513 },
  { version: 17, seed: -84, tile: [-2, 3], origin: [-183, 11, 471], probes: 142, cells: 531 },
]) {
  const donor = new FrostboundSixRegionsCandidate(seed);
  let scan, cursor, examined = 0;
  do {
    scan = surveyFrostboundLandmarkTile(donor, ...tile, { version, limit: 64, cursor });
    examined += scan.probes;
    cursor = scan.cursor;
  } while (cursor);
  assert.equal(scan.state, 'admitted');
  assert.equal(examined, probes);
  const { formation } = scan;
  assert.equal(formation.name, water ? 'Sunken Temple' : 'Hollow Glacier');
  assert.deepEqual(formation.origin, origin);
  assert.equal(formation.cells.length, cells);

  const profile = fourRegionProfile(seed, current);
  const oldProfile = fourRegionProfile(seed, previous);
  const old = new FourRegionWorld(seed, oldProfile);
  const world = new FourRegionWorld(seed, profile);
  const live = new Pack2LiveWorld(world);
  const initial = world.save(), previousBytes = JSON.stringify(old.save());
  for (const [x, y, z, id] of formation.cells) {
    assert.equal(old.get(x, y, z), BLOCK.AIR);
    assert.equal(live.get(x, y, z), id);
    assert.equal(world.naturalUnderworldCutAt(x, y, z), false);
    assert.equal(world.environmentCaves.get(x, y, z), undefined);
  }
  for (const footing of formation.footings) assert.equal(live.get(...footing), old.get(...footing));

  let traversal;
  if (water) {
    const { pond, bankSteps } = formation;
    const shelves = new Set(bankSteps.map(point => worldKey(...point)));
    assert.equal(shelves.size, 2);
    for (const point of bankSteps) {
      assert.equal(live.get(...point), old.get(...point));
      assert.equal(live.get(...point), donor.get(...point));
      assert.notEqual(live.get(...point), BLOCK.AIR);
      assert.equal(live.getPack2State(...point), null);
    }
    const waterByChunk = new Map(), wet = pond.water.filter(point => !shelves.has(worldKey(...point)));
    assert.equal(wet.length, water);
    for (const [x, y, z] of wet) {
      assert.equal(live.get(x, y, z), SUNKEN_TEMPLE_WATER.id);
      assert.deepEqual(live.getPack2State(x, y, z), SUNKEN_TEMPLE_WATER);
      assert.equal(old.environmentWaterState(x, y, z), null);
      assert.equal(world.naturalUnderworldCutAt(x, y, z), false);
      assert.equal(world.environmentCaves.get(x, y, z), undefined);
      const key = chunkCoord(x) + ',' + chunkCoord(z);
      if (!waterByChunk.has(key)) waterByChunk.set(key, []);
      waterByChunk.get(key).push(worldKey(x, y, z));
    }
    for (const point of pond.ice) assert.equal(live.get(...point), old.get(...point));
    const waterMeshes = [];
    for (const [owner, expected] of waterByChunk) {
      const [cx, cz] = owner.split(',').map(Number);
      const entries = live.pack2WaterSectionEntries(cx, cz, 0);
      assert.deepEqual(entries.map(([key]) => key).sort(), expected.sort());
      const mesh = pack2WaterSectionVertices(live, cx, cz, 0);
      assert.ok(mesh.length > 0 && mesh.every(Number.isFinite));
      waterMeshes.push({ owner, cells: entries.length, bytes: mesh.byteLength, sha256: digest(new Uint8Array(mesh.buffer)) });
    }
    const swims = inspectSunkenTempleSwim(live, formation);
    assert.ok(swims);
    const removed = wet[0], chunk = [chunkCoord(removed[0]), chunkCoord(removed[2]), 0];
    const edited = restoreFourRegionWorld(initial, profile);
    assert.equal(edited.set(...removed, BLOCK.AIR), true);
    const reopened = new Pack2LiveWorld(restoreFourRegionWorld(edited.save(), profile));
    assert.deepEqual(reopened.base.save().edits, [[...removed, BLOCK.AIR]]);
    assert.equal(reopened.get(...removed), BLOCK.AIR);
    assert.equal(reopened.getPack2State(...removed), null);
    assert.ok(!reopened.pack2WaterSectionEntries(...chunk).some(([key]) => key === worldKey(...removed)));
    traversal = { swims, water, waterMeshes, bankSteps, persistedWaterRemoval: removed };
  } else {
    const route = formation.route.map(([x, feet, z]) => ({ x, feet, z }));
    const forward = traverseRetainedDescent(live, route), reverse = traverseRetainedDescent(live, route.toReversed());
    assert.equal(route.length, 21);
    assert.equal(forward.reached, route.length);
    assert.equal(reverse.reached, route.length);
    traversal = { route: formation.route, forward, reverse };
  }
  const [x, feet, z] = formation.route[0];
  const ground = chunkWindow(x, z, 2).map(owner => ({ ...owner, section: 0 }));
  const resident = planHeightStream(live, { x: x + .5, feet, z: z + .5 }, ground);
  assert.equal(resident.length, 25);
  assert.ok(resident.filter(owner => owner.section > 0 && owner.occupied).length <= UPPER_GPU_OWNERS);
  const owners = new Set(formation.cells.map(([x, y, z]) => physicalRegionAt(x, y, z).key));
  const meshes = [];
  for (const { cx, cz, section } of resident) {
    const owner = runtimeMeshKey(cx, cz, section);
    if (!owners.has(owner)) continue;
    const mesh = meshChunk(live, cx, cz, section);
    const sha256 = digest(new Uint8Array(mesh.buffer));
    assert.notEqual(sha256, digest(new Uint8Array(meshChunk(old, cx, cz, section).buffer)));
    const bytes = section > 0 ? validateUpperSectionGeometry(mesh, new Float32Array()) : mesh.byteLength;
    meshes.push({ owner, section, bytes, sha256 });
  }
  assert.equal(meshes.length, owners.size);
  assert.ok(meshes.filter(mesh => mesh.section > 0).reduce((sum, mesh) => sum + mesh.bytes, 0) <= UPPER_STAGE_BYTES);

  const crest = [...formation.crest, live.get(...formation.crest)];
  assert.equal(live.set(...formation.crest, BLOCK.AIR), true);
  const reopened = restoreFourRegionWorld(world.save(), profile);
  assert.deepEqual(reopened.save().edits, [[...formation.crest, BLOCK.AIR]]);
  assert.equal(reopened.get(...formation.crest), BLOCK.AIR);
  assert.equal(reopened.set(...crest), true);
  assert.deepEqual(reopened.save(), initial);
  assert.equal(JSON.stringify(restoreFourRegionWorld(old.save(), oldProfile).save()), previousBytes);
  cases.push({ family: formation.name, version, seed, tile, origin, probes, cells, crest,
    layoutSha256: digest(JSON.stringify(formation)), originalWalk: scan.walk, ...traversal, meshes, residents: resident.length });
}

const retained = [[24, 65, 10, 620, 276], [20, 113, 14, 606, 276]];
for (const [seed, x, y, z, id] of retained)
  assert.equal(new FourRegionWorld(seed, fourRegionProfile(seed, current)).get(x, y, z), id);
console.log(JSON.stringify({ sourceHead, generator: current, previous, retained, cases }, null, 2));
