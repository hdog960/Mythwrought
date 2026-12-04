import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { WORLD_ASCENSION_FROSTBOUND_BROKEN_CROWN_GENERATOR as current,
  WORLD_ASCENSION_WILDS_STARFALL_GENERATOR as previous } from '../../src/environment-ground.mjs';
import { FourRegionWorld, fourRegionProfile, restoreFourRegionWorld } from '../../src/manual-biomes/profile-world.mjs';
import { traverseRetainedDescent } from '../../src/living-underworld/retained-switchback-descent-route.mjs';
import { BLOCK, chunkWindow, meshChunk } from '../../src/voxel.mjs';
import { physicalRegionAt, runtimeMeshKey } from '../../src/world-height.mjs';
import { UPPER_GPU_OWNERS, UPPER_STAGE_BYTES, validateUpperSectionGeometry } from '../../src/world-height-budget.mjs';
import { planHeightStream } from '../../src/world-height-stream.mjs';

const [source, ...extra] = process.argv.slice(2);
assert.ok(source && extra.length === 0, 'Pass the clean detached Frostbound checkout');
const sourceHead = '9546093f7681f1dafc960318e369d0b9af0b43e2';
const git = (...args) => execFileSync('git', args, { cwd: source, encoding: 'utf8' }).trim();
assert.equal(git('rev-parse', 'HEAD'), sourceHead);
assert.equal(git('status', '--porcelain'), '');
const load = path => import(pathToFileURL(resolve(source, 'src/frostbound', path)).href);
const [{ FrostboundSixRegionsCandidate }, { surveyFrostboundLandmarkTile }] =
  await Promise.all([load('s4-silverwood-barrens.mjs'), load('s9-landmark-tiles.mjs')]);
const digest = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
function scan(world, tile) {
  let result, cursor, probes = 0;
  do {
    result = surveyFrostboundLandmarkTile(world, ...tile, { cursor, limit: 64, version: 5 });
    cursor = result.cursor;
    probes += result.probes;
  } while (cursor);
  return { ...result, probes };
}

const cases = [];
for (const [seed, tile, origin, probes, cells] of [
  [179, [-4, 13], [-456, 8, 1691], 49, 58],
  [-2026, [12, 13], [1614, 9, 1680], 75, 64],
]) {
  const exact = scan(new FrostboundSixRegionsCandidate(seed), tile);
  assert.equal(exact.family, 'Broken Crown');
  assert.equal(exact.state, 'admitted');
  assert.equal(exact.probes, probes);
  assert.deepEqual(exact.walk, { forward: 172, reverse: 172 });
  const { formation } = exact;
  assert.deepEqual(formation.origin, origin);
  assert.equal(formation.cells.length, cells);
  assert.equal(formation.route.length, 13);
  const profile = fourRegionProfile(seed, current);
  const old = new FourRegionWorld(seed, fourRegionProfile(seed, previous)), world = new FourRegionWorld(seed, profile);
  const initial = world.save(), historical = old.save();
  for (const [x, y, z, id] of formation.cells) {
    assert.equal(old.get(x, y, z), BLOCK.AIR);
    assert.equal(world.get(x, y, z), id);
    assert.equal(world.naturalUnderworldCutAt(x, y, z), false);
    assert.equal(world.environmentCaves.get(x, y, z), undefined);
  }
  for (const cell of formation.footings) assert.equal(world.get(...cell), old.get(...cell));
  const route = formation.route.map(([x, feet, z]) => ({ x, feet, z }));
  const forward = traverseRetainedDescent(world, route), reverse = traverseRetainedDescent(world, route.toReversed());
  assert.equal(forward.reached, route.length);
  assert.equal(reverse.reached, route.length);
  const { x, feet, z } = route[0];
  const ground = chunkWindow(x, z, 2).map(owner => ({ ...owner, section: 0 }));
  const resident = planHeightStream(world, { x: x + .5, feet, z: z + .5 }, ground);
  assert.equal(resident.length, 25);
  assert.ok(resident.filter(owner => owner.section > 0 && owner.occupied).length <= UPPER_GPU_OWNERS);
  const physical = new Set(formation.cells.map(([x, y, z]) => physicalRegionAt(x, y, z).key));
  const meshes = resident.filter(({ cx, cz, section }) => physical.has(runtimeMeshKey(cx, cz, section)))
    .map(({ cx, cz, section }) => {
      const mesh = meshChunk(world, cx, cz, section);
      assert.notEqual(digest(mesh), digest(meshChunk(old, cx, cz, section)));
      return { owner: runtimeMeshKey(cx, cz, section), section, sha256: digest(mesh),
        bytes: section > 0 ? validateUpperSectionGeometry(mesh, new Float32Array()) : mesh.byteLength };
    });
  assert.equal(meshes.length, physical.size);
  assert.ok(meshes.filter(mesh => mesh.section > 0).reduce((total, mesh) => total + mesh.bytes, 0) <= UPPER_STAGE_BYTES);
  const [a, y, b, id] = formation.cells[0];
  assert.equal(world.set(a, y, b, BLOCK.AIR), true);
  const reopened = restoreFourRegionWorld(world.save(), profile);
  assert.deepEqual(reopened.save().edits, [[a, y, b, BLOCK.AIR]]);
  assert.equal(reopened.get(a, y, b), BLOCK.AIR);
  assert.equal(reopened.set(a, y, b, id), true);
  assert.deepEqual(reopened.save(), initial);
  assert.deepEqual(old.save(), historical);
  cases.push({ seed, tile, origin, probes, cells, layoutSha256: digest(formation), inheritedWalk: exact.walk,
    route: formation.route, forward, reverse, meshes, residents: resident.length, removedAndRestored: [a, y, b, id] });
}
const retainedFiles = [
  '../2026-12-03/frostbound-landmark-mount.json',
  '../2026-12-03/frostbound-atlas-v7-audit.json',
];
const retained = [];
for (const file of retainedFiles) {
  const { cases } = JSON.parse(await readFile(new URL('../../docs/developer-checkpoints/evidence/2026-12-04/' + file, import.meta.url)));
  for (const { seed, family, mounted } of cases) {
    const [x, y, z, id] = mounted.removedAndRestored;
    const successor = new FourRegionWorld(seed, fourRegionProfile(seed, current));
    assert.equal(successor.get(x, y, z), id);
    retained.push({ seed, family, cell: [x, y, z, id] });
  }
}
const wilds = JSON.parse(await readFile(new URL(
  '../../docs/developer-checkpoints/evidence/2026-12-04/wilds-starfall-v17-native.json', import.meta.url)));
const [x, y, z, id] = wilds.minedAndRestored;
assert.equal(new FourRegionWorld(wilds.seed, fourRegionProfile(wilds.seed, current)).get(x, y, z), id);
console.log(JSON.stringify({ sourceHead, sourceTree: git('rev-parse', 'HEAD^{tree}'), previous, current,
  cases, retained, retainedStarfall: [x, y, z, id], historicalSavesPreserved: true }, null, 2));
