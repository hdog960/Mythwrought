import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { resolveManualFivePackAsset } from '../../src/builder-assets/manual-five-pack.mjs';
import { createPack3RuntimeStage, PACK3_RUNTIME_CHUNK_VERTEX_LIMIT } from '../../src/builder-assets/pack3-runtime.mjs';
import { getMasterBuilderSession3Houses } from '../../src/building-pool/master-builder/session3-regional-houses.mjs';
import { buildFrostwillowNativeDoorOverlay } from '../../src/building-pool/unified/frostwillow-native-repair.mjs';
import { FourRegionWorld, fourRegionProfile, M6_BALANCED_GENERATOR } from '../../src/manual-biomes/profile-world.mjs';
import { planHearthTerrain, replayHearthFixture, stageHearthFoundation } from './native-hearth-fixture.mjs';

const docs = new URL('../../docs/building-pool/unified/', import.meta.url);
const byId = row => row.id === 'r1:house:snow:small:018';
const original = getMasterBuilderSession3Houses().find(byId);
const successor = buildFrostwillowNativeDoorOverlay();
const inherited = JSON.parse(await readFile(new URL('bound-roadmap-1a.json', docs)));
const source = inherited.rows.find(row => row.canonicalId === original.id);
assert.equal(createHash('sha256').update(JSON.stringify(original)).digest('hex'), source.version);
assert.deepEqual(successor.original.rooms, original.rooms);
assert.deepEqual(successor.original.portals, original.portals);
const oldRoof = original.placements.filter(cell => cell.role === 'roof');
const newRoof = successor.original.placements.filter(cell => cell.role === 'roof');
assert.deepEqual(newRoof.map(cell => cell.at), oldRoof.map(cell => cell.at));
assert.ok(newRoof.every(cell => cell.asset === 'live:wood' && cell.occupancy.kind === 'full-cell'));
const originalMount = original.placements.find(cell => cell.asset === 'pack4:064');
const mount = successor.original.placements.find(cell => cell.asset === 'pack4:064');
const shape = resolveManualFivePackAsset(mount.asset, { orientation: mount.orientation });
const mountTarget = fixture => fixture.at.map((value, axis) => value + shape.supportOffsets[0][axis]);
const at = (blueprint, cell) => blueprint.placements.find(row => row.at.join(',') === cell.join(','));
assert.equal(at(original, mountTarget(originalMount)), undefined);
assert.equal(at(successor.original, mountTarget(mount)).asset, 'live:wood');
const originalShelf = original.placements.find(cell => cell.asset === 'pack5:084');
const shelf = successor.original.placements.find(cell => cell.asset === 'pack5:084');
assert.throws(() => resolveManualFivePackAsset(originalShelf.asset, { orientation: originalShelf.orientation }),
  /requires an explicit authored variant/);
assert.equal(resolveManualFivePackAsset(shelf.asset, { orientation: shelf.orientation, variant: shelf.variant }).variant,
  'scholar-oak-stack');

const profile = fourRegionProfile(179, M6_BALANCED_GENERATOR);
const world = new FourRegionWorld(profile.seed, profile);
const baseline = world.save();
const origin = [-164, 11, 610];
const turns = 0;
const { plan, contactColumns, approach } = planHearthTerrain(world, successor.original, {
  sourceVersion: source.version, origin, turns, maxFoundationCells: 2600,
});
assert.equal(plan.foundationCells, 1576);
assert.deepEqual(plan.entrances, [{ at: [-142, 12, 611], facing: 'north', road: true }]);
const pack3 = createPack3RuntimeStage(world, { worldId: 'unified-frostwillow-native-audit' });
const roofStage = oldRoof.map(({ asset, orientation, at }) => ({
  asset, orientation, at: at.map((value, axis) => value + origin[axis]),
}));
assert.throws(() => pack3.placeMany(roofStage), /Pack 3 physical chunk GPU budget exceeded/);
assert.equal(pack3.size(), 0);
const staged = stageHearthFoundation(baseline, profile, plan);
const replay = replayHearthFixture(staged, profile, successor, plan);
assert.equal(replay.reachableFromEntrance, 582);
assert.deepEqual(world.save(), baseline);

const output = {
  scope: 'Isolated native whole-house replay on generated snow terrain with real Pack2, Pack4 and Pack5 collision and sidecar restore.',
  canonicalId: original.id, originalVersion: source.version, profile, origin, turns,
  foundation: { contactColumns, fillColumns: plan.foundation.length, fillVoxels: plan.foundationCells },
  entrances: plan.entrances, naturalRoadApproach: approach,
  predecessorRoofHold: { roofCells: oldRoof.length, chunkVertexLimit: PACK3_RUNTIME_CHUNK_VERTEX_LIMIT, registeredRoofCells: pack3.size() },
  mount: { previous: originalMount.at, oldBacking: mountTarget(originalMount), position: mount.at, newBacking: mountTarget(mount) },
  shelfVariant: shelf.variant,
  nativeSuccessor: replay,
};
const target = new URL('qualification/frostwillow-native-audit.json', docs);
const contents = JSON.stringify(output, null, 2) + '\n';
if (process.argv.includes('--check')) {
  assert.equal(contents, await readFile(target, 'utf8'));
} else await writeFile(target, contents);
console.log(`Frostwillow native replay reached ${replay.reachableFromEntrance} walk positions on natural snow terrain.`);
