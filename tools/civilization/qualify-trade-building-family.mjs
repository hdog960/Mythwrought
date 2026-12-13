import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { mountSettlementConstruction } from '../../src/civilization/settlement-materializer.mjs';
import { placeVillageTrade, tradePlacementTransform } from '../../src/civilization/trade-materializer.mjs';
import { FourRegionWorld, fourRegionProfile, M7_ENVIRONMENT_GENERATOR } from '../../src/manual-biomes/profile-world.mjs';
import { loadPack2LiveWorld, Pack2LiveWorld, savePack2LiveWorld } from '../../src/pack2-world.mjs';
import { BLOCK, collides } from '../../src/voxel.mjs';
import { authoredServiceWorkdayCategories, verifyAuthoredServiceWorkday } from './original-service-workday.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';

const [builder, output, startText = '0', limitText = '20', roleFlag, ...exceptionFlags] = process.argv.slice(2);
const start = Number(startText), limit = Number(limitText);
const role = roleFlag?.match(/^--workday=([a-z-]+)$/)?.[1];
const exceptionPaths = exceptionFlags.map(flag => flag.match(/^--exceptions=(.+)$/)?.[1]);
assert.ok(builder && output && Number.isSafeInteger(start) && start >= 0 && Number.isSafeInteger(limit) && limit > 0 &&
  limit <= 24 && (!roleFlag || authoredServiceWorkdayCategories.includes(role)) && exceptionPaths.every(Boolean) && (!exceptionPaths.length || role));
const sha = value => createHash('sha256').update(value).digest('hex');
const { builderHead, builderTree, git, inherited, sources } = await openPinnedBuilderSources(builder);
const originalIndex = await readFile(resolve(builder, 'docs/building-pool/unified/qualification/fixture-placement-candidates.json'));
const retries = new Set();
for (const path of exceptionPaths) {
  const prior = JSON.parse(await readFile(path));
  assert.deepEqual([prior.builderHead, prior.builderTree, prior.workdayRole, prior.originalIndexSha256],
    [builderHead, builderTree, role, sha(originalIndex)]);
  for (const row of prior.results) if (row.workdayRefusal) retries.add(row.canonicalId);
}
const trade = JSON.parse(originalIndex).rows.filter(row => row.canonicalId.startsWith('r2:') &&
  (!role || inherited.get(row.canonicalId).category === role) && (!exceptionPaths.length || retries.has(row.canonicalId)));
const batch = trade.slice(start, start + limit);
assert.ok(batch.length > 0);
const load = path => import(pathToFileURL(resolve(builder, path)));
const [{ createPlacementContract, planBuildingPlacement }, { traceTradeNavigation }] = await Promise.all([
  load('src/building-pool/unified/placement.mjs'), load('tools/building-pool/trace-trade-navigation.mjs'),
]);
const began = performance.now();
const witnesses = new Map(), producerBlobs = new Map(), results = [];
let geometryReads = 0;

for (const { canonicalId, sourceVersion, placement, testedSite } of batch) {
  const original = sources.get(canonicalId), entry = inherited.get(canonicalId);
  const row = { canonicalId, sourceVersion, biome: entry.biome, category: entry.category, size: entry.size,
    producer: { path: original.sourcePath, blob: original.sourceBlob } };
  let check = 'source-provenance';
  try {
    if (!producerBlobs.has(original.sourcePath)) producerBlobs.set(original.sourcePath, git('rev-parse', builderHead + ':' + original.sourcePath));
    assert.equal(producerBlobs.get(original.sourcePath), original.sourceBlob);
    if (!witnesses.has(testedSite.evidence)) {
      const source = await readFile(resolve(builder, 'docs/building-pool/unified', testedSite.evidence));
      witnesses.set(testedSite.evidence, { digest: sha(source), byId: new Map(JSON.parse(source).rows.map(row => [row.canonicalId, row])) });
    }
    const witness = witnesses.get(testedSite.evidence), prior = witness.byId.get(canonicalId);
    assert.equal(witness.digest, testedSite.evidenceSha256);
    assert.equal(prior.version, sourceVersion);
    assert.equal(prior.replay.snapshotDigest, testedSite.snapshotSha256);
    const blueprint = await inherited.inspectBlueprint(canonicalId, sourceVersion);
    geometryReads++;
    assert.equal(sha(JSON.stringify(blueprint)), sourceVersion);
    assert.equal(blueprint.id, canonicalId);
    row.originalWitness = { file: testedSite.evidence, digest: witness.digest, snapshot: testedSite.snapshotSha256 };

    check = 'native-bearing-and-materials';
    const contract = createPlacementContract(placement), turns = testedSite.turns;
    const phase = coordinate => (coordinate % 16 + 16) % 16;
    const origin = [phase(testedSite.origin[0]), testedSite.origin[1], phase(testedSite.origin[2])];
    const fresh = () => {
      const base = new FourRegionWorld(179, fourRegionProfile(179, M7_ENVIRONMENT_GENERATOR));
      base.legacyBlockAt = (_x, y, _z) => y < origin[1] ? BLOCK.STONE : BLOCK.AIR;
      base.naturalAndLandmarkBlock = base.legacyBlockAt;
      base.environmentWaterState = () => null;
      return base;
    };
    const plan = planBuildingPlacement(contract, { origin, turns }, {
      surfaceAt: () => ({ kind: contract.surfaceKinds[0], topY: origin[1] - 1, bearing: true }),
      isClear: ({ min, max }) => min[1] >= origin[1] && max[1] > min[1],
      canUseEntrance: () => true, canConnectRoad: () => true,
    });
    assert.ok(plan.ok, plan.reason);
    const orient = tradePlacementTransform(blueprint, plan);
    const values = new Map();
    const storage = { getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, String(value)),
      removeItem: key => values.delete(key) };
    const world = new Pack2LiveWorld(fresh()), layers = mountSettlementConstruction(world, storage);
    const { doors, doorCells } = placeVillageTrade(world, layers, blueprint, { plan, approachFill: [] }, orient);
    assert.equal(doors.length, plan.entrances.length);

    check = 'native-cold-save';
    assert.ok(savePack2LiveWorld(storage, world).ok);
    const base = fresh(), edits = world.save();
    for (const [x, y, z, material, rotation] of edits.edits) assert.ok(base.set(x, y, z, material, rotation ?? 0));
    const { world: cold } = loadPack2LiveWorld(storage, base), restored = mountSettlementConstruction(cold, storage);
    const snapshot = [cold.save(), cold.pack2Snapshot(), restored.manual14.snapshot(), restored.pack5.snapshot()];
    assert.deepEqual(snapshot, [edits, world.pack2Snapshot(), layers.manual14.snapshot(), layers.pack5.snapshot()]);
    row.nativeSnapshot = sha(JSON.stringify(snapshot));

    check = 'original-physical-circulation';
    const clear = point => !collides(cold, ...orient(point, 0));
    const navigation = traceTradeNavigation(blueprint, clear);
    assert.equal(navigation.reachedPositions, prior.replay.navigation.reachedPositions);
    for (const open of [false, true]) {
      for (const at of doorCells) assert.ok(cold.updatePack2State(...at, { ...cold.getPack2State(...at), open }));
      for (const { x, y, z } of doors) assert.equal(clear([x + .6, y, z + .5]), open);
    }
    row.intrinsic = { turns, dimensions: contract.dimensions, entrances: plan.entrances.length, navigation,
      targets: blueprint.routeTargets.map(({ name, x, y, z }) => ({ name, local: [x, y, z] })) };
    if (role) {
      try { row.workday = verifyAuthoredServiceWorkday(cold, blueprint, plan); }
      catch (error) { row.workdayRefusal = String(error.message).split('\n')[0]; }
    }
    row.state = 'native-compatible';
  } catch (error) {
    row.state = 'exception';
    row.failedCheck = check;
    row.reason = String(error.message).split('\n')[0];
  }
  results.push(row);
}

const report = { scope: 'Native source and original circulation of R2 service buildings', builderHead, builderTree,
  originalIndexSha256: sha(originalIndex), available: trade.length, checked: results.length, geometryReads,
  ...(role ? { workdayRole: role, workdays: results.filter(row => row.workday).length } : {}),
  nativeCompatible: results.filter(row => row.state === 'native-compatible').length,
  exceptions: Object.groupBy(results.filter(row => row.state === 'exception').map(row => row.canonicalId),
    id => results.find(row => row.canonicalId === id).failedCheck),
  milliseconds: Math.round(performance.now() - began), results };
await writeFile(output, JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
console.log(JSON.stringify({ ...report, results: undefined }));
