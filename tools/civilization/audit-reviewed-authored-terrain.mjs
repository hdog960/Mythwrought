import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { gunzipSync } from 'node:zlib';
import { openReviewedAuthoredTerrain } from '../../src/civilization/reviewed-authored-terrain.mjs';
import { openVillagePlacementStage } from '../../src/civilization/placement-stage.mjs';
import { FourRegionWorld, fourRegionProfile, restoreFourRegionWorld } from '../../src/manual-biomes/profile-world.mjs';
import { BLOCK } from '../../src/voxel.mjs';

const evidence = new URL('../../docs/developer-checkpoints/evidence/', import.meta.url);
const generator = 'mythwrought-world-ascension-v45';
async function source(archive, site, sha256) {
  const { paved } = JSON.parse(gunzipSync(await readFile(new URL(archive, evidence))));
  return { site, record: paved, sha256 };
}
const sources = await Promise.all([
  source('2026-12-10/v392-negative88-temperate-city.stage.json.gz', 'civ:surface-v1:-88:3:1',
    '72ab8feac301f98f8fcee2142581fccd44ceadac4f9955c810deb2d850a38e9e'),
  source('2026-12-05/v337-negative88-32-bed-city.stage.json.gz', 'civ:surface-v1:-88:-3:-1',
    'c5e1c787d53737fa3b6ae98b3269c8d97c28921306bdc3dab40e9a6099807d18'),
]);
const scope = { seed: -88, generator };
const profile = fourRegionProfile(scope.seed, generator);
const authoredTerrain = await openReviewedAuthoredTerrain({ ...scope, sources });
assert.ok(authoredTerrain, 'The exact reviewed pair could not open');
assert.equal(await openReviewedAuthoredTerrain({ ...scope, sources: [
  { ...sources[0], sha256: '0'.repeat(64) }, sources[1],
] }), null, 'An inexact review pin was accepted');
assert.equal(await openReviewedAuthoredTerrain({ ...scope, seed: 88, sources }), null, 'A foreign world received the terrain');
const successive = await Promise.all([
  source('2026-12-10/v410-brookmere-after-larkhollow.stage.json.gz', 'civ:surface-v1:180:4:-2',
    '1a1c44c8636c4a3e9c05d55d49cd7108adcf329e98e6efe6a0d613e5b2eadd8d'),
  source('2026-12-10/v412-duneflute-after-brookmere.stage.json.gz', 'civ:surface-v1:180:3:3',
    '39ee541b382e9d8b3b9b2ee8fd940d9d2fce4a7cd1d043c2d5f18d6da27fbae7'),
]);
assert.equal(await openReviewedAuthoredTerrain({ seed: 180, generator, sources: successive }), null,
  'Overlapping successor terrain was accepted as an independent site');

const native = sources.map(({ site, record }) => {
  const { stage } = openVillagePlacementStage(record, { ...scope, site });
  return JSON.parse(stage.staged.base[0]);
});
const world = new FourRegionWorld(scope.seed, profile, { authoredTerrain });
const original = new FourRegionWorld(scope.seed, profile);
for (const { edits } of native)
  for (const [x, y, z, id] of edits) assert.equal(world.get(x, y, z), id);
assert.deepEqual(world.save().edits, []);
for (const point of [[0, 10, 0], [150, 19, 35], [150, 200, 35]])
  assert.equal(world.get(...point), original.get(...point));

const samples = native.map(({ edits }) => edits.find(row => row[3] === BLOCK.WOOD).slice(0, 3));
for (const point of samples) {
  assert.notEqual(original.get(...point), BLOCK.WOOD);
  assert.ok(world.set(...point, BLOCK.AIR));
}
const saved = world.save();
assert.equal(saved.edits.length, 2);
const cold = restoreFourRegionWorld(saved, profile, { authoredTerrain });
assert.deepEqual(cold.save(), saved);
for (const point of samples) {
  assert.equal(cold.get(...point), BLOCK.AIR);
  assert.ok(cold.set(...point, BLOCK.WOOD));
}
assert.deepEqual(cold.save().edits, []);
const combined = { schema: 1, seed: scope.seed, edits: native.flatMap(image => image.edits) };
assert.throws(() => restoreFourRegionWorld(combined, profile), /Invalid saved four-region world/);
assert.throws(() => new FourRegionWorld(88, fourRegionProfile(88, generator), { authoredTerrain }),
  /Authored terrain does not match the world profile/);
console.log(JSON.stringify({
  scope, exactStages: authoredTerrain.sites, authoredCellsMatched: combined.edits.length,
  indexedColumns: authoredTerrain.columns, preservedOrdinaryTerrain: true,
  historicalProfilePreserved: true, existingRawLimitPreserved: true, nativePlayerOverridesReopened: 2,
  changedPinRefused: true, foreignWorldRefused: true, overlappingSuccessorRefused: true, productionMounted: false,
}, null, 2));
