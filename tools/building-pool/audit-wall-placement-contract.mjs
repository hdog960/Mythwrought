import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { openUnifiedBuildingCatalog } from '../../src/building-pool/unified/catalog.mjs';
import { createWallPlacementContract, planWallPlacement } from '../../src/building-pool/unified/wall-placement.mjs';
import { FourRegionWorld, restoreFourRegionWorld } from '../../src/manual-biomes/profile-world.mjs';
import { BLOCK } from '../../src/voxel.mjs';
import { planNativeWallSite } from './native-wall-site.mjs';

const hash = value => createHash('sha256').update(value).digest('hex');
const file = name => new URL(`../../docs/building-pool/unified/qualification/${name}.json`, import.meta.url);
const catalog = await openUnifiedBuildingCatalog({ readJson: async url => JSON.parse(await readFile(url)) });
const siteEvidence = await readFile(file('duneclasp-natural-wall-site'));
const [prior] = JSON.parse(siteEvidence).rows;
const { origin, turns, version, canonicalId, terrain } = prior;
const { profile, contactColumns, foundationFill, maximumFillDepth } = terrain;
const site = { origin, turns, profile, maximumFillDepth, foundationFill };
const blueprint = await catalog.inspectBlueprint(canonicalId, version);
assert.equal(hash(JSON.stringify(blueprint)), version);
assert.equal(catalog.get(canonicalId).placement, null);
const natural = new FourRegionWorld(profile.seed, profile);
const baseline = natural.save();

const { contract, plan, approaches, approachFill } = planNativeWallSite(blueprint, version, site, natural);
assert.equal(plan.ok, true);
assert.equal(plan.foundationCells, foundationFill);
assert.equal(contract.placement.foundations.length, contactColumns);
assert.deepEqual(approaches, terrain.approaches);
assert.equal(approachFill.reduce((sum, span) => sum + span.toYExclusive - span.fromY, 0), terrain.approachFill);
assert.deepEqual(natural.save(), baseline);

const inside = (cell, bounds) => cell.every((value, axis) => value >= bounds.min[axis] && value < bounds.max[axis]);
const [localX, localZ] = blueprint.fortification.interiorWitness;
const [width, , depth] = contract.placement.dimensions;
const courtyardCell = [origin[0] + width - 1 - localX, origin[1] + 3, origin[2] + depth - 1 - localZ];
assert.ok(inside(courtyardCell, plan.envelope));
assert.ok(plan.reservations.every(bounds => !inside(courtyardCell, bounds)));
const occupied = plan.reservations.slice(0, contract.occupiedSpanCount);
const pathOnly = plan.reservations.slice(contract.occupiedSpanCount)
  .map(bounds => bounds.min).find(cell => occupied.every(bounds => !inside(cell, bounds)));
assert.ok(pathOnly);

function withObstruction(at) {
  const edited = restoreFourRegionWorld(baseline, profile);
  assert.equal(edited.get(...at), BLOCK.AIR);
  assert.ok(edited.set(...at, BLOCK.STONE));
  const before = edited.save();
  const { plan: result } = planNativeWallSite(blueprint, version, site, edited);
  assert.deepEqual(edited.save(), before);
  return result;
}

assert.deepEqual(withObstruction(courtyardCell), plan);
assert.deepEqual(withObstruction(occupied[0].min), { ok: false, reason: 'clearance' });
assert.deepEqual(withObstruction(pathOnly), { ok: false, reason: 'clearance' });

const dryRuns = [];
for (const id of [canonicalId, 'r3:city-wall:enchanted-forest:large:1']) {
  const entry = catalog.get(id);
  const source = await catalog.inspectBlueprint(id, entry.sourceVersion);
  assert.equal(hash(JSON.stringify(source)), entry.sourceVersion);
  const origin = [1024, 80, 1024];
  const draft = createWallPlacementContract(source, {
    sourceVersion: entry.sourceVersion, orientations: [0, 1, 2, 3], surfaceKinds: [entry.biome],
    maxFoundationDepth: 1, maxFoundationCells: source.modules.find(module => module.role === 'foundation').cells.length,
    maxSurfaceRise: 0,
  });
  const flat = {
    surfaceAt: () => ({ bearing: true, kind: entry.biome, topY: origin[1] - 2 }),
    isClear: () => true, canUseEntrance: () => true, canConnectRoad: () => true,
  };
  for (const [turns, facing] of ['north', 'east', 'south', 'west'].entries()) {
    const result = planWallPlacement(draft, { origin, turns }, flat);
    assert.equal(result.ok, true);
    assert.equal(result.foundationCells, draft.placement.foundations.length);
    assert.ok(result.reservations.every(bounds => inside(bounds.min, result.envelope)));
    assert.ok(result.reservations.every(bounds => inside(bounds.max.map(value => value - 1), result.envelope)));
    assert.ok(result.entrances.every(anchor => anchor.facing === facing));
    const limit = result.foundation[0].fromY;
    assert.deepEqual(planWallPlacement(draft, { origin, turns }, {
      ...flat, isClear: ({ min }) => min[1] !== limit,
    }), { ok: false, reason: 'foundation-clearance' });
    assert.deepEqual(planWallPlacement(draft, { origin, turns }, {
      ...flat, canConnectRoad: () => false,
    }), { ok: false, reason: 'road' });
    dryRuns.push({
      canonicalId: id, sourceVersion: entry.sourceVersion, turns, facing,
      reservations: result.reservations.length, foundationCells: result.foundationCells,
      entranceLanes: result.entrances.length, blockedFillAndRoadRefused: true,
    });
  }
}

const evidence = {
  scope: 'Read-only wall placement contracts for the exact catalog geometry. The Duneclasp result uses its authenticated V7 desert fixture and the orientation references use disposable flat adapters.',
  natural: {
    canonicalId, sourceVersion: version, profile, origin, turns,
    nativeEvidenceSha256: hash(siteEvidence), envelope: plan.envelope,
    occupiedSpans: contract.occupiedSpanCount, routeClearances: contract.clearance.length - contract.occupiedSpanCount,
    contactColumns, foundationCells: plan.foundationCells, maximumFillDepth,
    reservationsSha256: hash(JSON.stringify(plan.reservations)),
    fillSha256: hash(JSON.stringify(plan.foundation)),
    entrances: plan.entrances, courtyardObstructionAllowed: courtyardCell,
    structureObstructionRefused: occupied[0].min, routeObstructionRefused: pathOnly,
  },
  dryRuns,
};
const contents = JSON.stringify(evidence, null, 2) + '\n';
const output = file('large-city-wall-placement-contract');
if (process.argv.includes('--check')) assert.equal(contents, await readFile(output, 'utf8'));
else await writeFile(output, contents);
console.log(`Verified Duneclasp's generated site and ${dryRuns.length} wall and orientation fixtures.`);
