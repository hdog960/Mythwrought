import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { resolveManualFivePackAsset } from '../../src/builder-assets/manual-five-pack.mjs';
import { MANUAL14_MAX_CELLS } from '../../src/builder-assets/manual14-layer.mjs';
import { Manual14ChunkBudgetExceeded, meshManual14Chunk, validateManual14ChunkBudgets } from '../../src/builder-assets/manual14-mesh.mjs';
import { biome130Block } from '../../src/biome130-registry.mjs';
import { mountSettlementConstruction } from '../../src/civilization/settlement-materializer.mjs';
import { SettlementLayoutRefusal } from '../../src/civilization/settlement-fit.mjs';
import { placeVillageTrade, readOriginalTradeRouteTargets, tradeNativeMaterialOverrides,
  tradePlacementTransform } from '../../src/civilization/trade-materializer.mjs';
import { FourRegionWorld, fourRegionProfile, M7_ENVIRONMENT_GENERATOR } from '../../src/manual-biomes/profile-world.mjs';
import { pack2WaterSectionVertices } from '../../src/pack2-integration.mjs';
import { loadPack2LiveWorld, Pack2LiveWorld, savePack2LiveWorld } from '../../src/pack2-world.mjs';
import { combineTerrainVertices, composeTerrainMesh } from '../../src/terrain-mesh-composition.mjs';
import { BLOCK, chunkCoord, collides, meshChunk } from '../../src/voxel.mjs';
import { validateUpperSectionGeometry } from '../../src/world-height-budget.mjs';
import { runtimeMeshKey, runtimeSectionForY } from '../../src/world-height.mjs';
import { authoredServiceWorkdayCategories, verifyAuthoredServiceWorkday } from './original-service-workday.mjs';
import { chooseNorthRoofOrigin } from './north-roof-budget.mjs';
import { authenticatePinnedBlueprint, openPinnedBuilderSources } from './pinned-builder-sources.mjs';
import { reuseFrozenBuilderCohorts } from './frozen-builder-cohorts.mjs';

const [builder, output, startText = '0', limitText = '20', roleFlag, ...flags] = process.argv.slice(2);
const start = Number(startText), limit = Number(limitText);
const role = roleFlag?.match(/^--workday=([a-z-]+)$/)?.[1];
const derived = flags.includes('--derived');
const marketStalls = flags.includes('--all-market-stalls');
const sourceList = flags.find(flag => flag.startsWith('--sources='))?.slice('--sources='.length);
const selectedSources = new Set(sourceList?.split(','));
const originFlag = flags.find(flag => flag.startsWith('--fixture-origin='));
const requestedOrigin = originFlag?.match(/^--fixture-origin=(\d+),(\d+),(\d+)$/)?.slice(1).map(Number);
const exceptionPaths = flags.filter(flag => flag !== '--derived' && flag !== '--all-market-stalls' &&
  !flag.startsWith('--sources=') && flag !== originFlag)
  .map(flag => flag.match(/^--exceptions=(.+)$/)?.[1]);
assert.ok(builder && output && Number.isSafeInteger(start) && start >= 0 && Number.isSafeInteger(limit) && limit > 0 &&
  limit <= 24 && (!roleFlag || authoredServiceWorkdayCategories.includes(role)) && exceptionPaths.every(Boolean) &&
  (exceptionPaths.length === flags.length - Number(derived) - Number(marketStalls) - Number(Boolean(sourceList)) - Number(Boolean(originFlag))) &&
  (!originFlag || derived && limit === 1 && selectedSources.size === 1 && requestedOrigin &&
    requestedOrigin[0] < 16 && requestedOrigin[1] >= 4 && requestedOrigin[1] <= 22 && requestedOrigin[2] < 16) &&
  (!marketStalls || role === 'market-square') &&
  (!(derived || exceptionPaths.length) || role) && !(derived && exceptionPaths.length));
const sha = value => createHash('sha256').update(value).digest('hex');

function manual14OriginScreen(blueprint, report) {
  let placements, localHeights;
  const alignments = new Map();
  return ([x, y, z]) => {
    if (!placements) {
      const overrides = tradeNativeMaterialOverrides(blueprint);
      placements = blueprint.voxels.flatMap(({ x, y, z, material, orientation = 0, physicalVariant }) => {
        const at = [x, y, z];
        if (!/^pack[14]:/.test(material) || overrides.get(at.join(','))) return [];
        const shape = resolveManualFivePackAsset(material, { orientation, variant: physicalVariant });
        return [{ at, asset: material, numericId: shape.numericId, sourcePack: shape.sourcePack,
          orientation: shape.orientation, variant: shape.variant, shape }];
      });
      report.manual14RequiredCells = placements.length;
      assert.ok(placements.length <= MANUAL14_MAX_CELLS, 'Pack 1/4 overlay placement limit');
      localHeights = [...new Set(placements.map(row => row.at[1]))];
    }
    const key = [x, z, ...localHeights.map(height => runtimeSectionForY(y + height))].join(',');
    if (alignments.has(key)) return alignments.get(key);
    const positioned = placements.map(row => ({ ...row, at: [row.at[0] + x, row.at[1] + y, row.at[2] + z] }));
    try {
      validateManual14ChunkBudgets(positioned, { allowCompactPack1: true });
      alignments.set(key, true);
    } catch (error) {
      if (!(error instanceof Manual14ChunkBudgetExceeded)) throw error;
      alignments.set(key, false);
    }
    return alignments.get(key);
  };
}
function measureTouchedUpperSections(world, layers, blueprint, orient, measured) {
  // Explicit fixture probes also cover touched sections containing only sparse
  // manual shapes or native Pack 2 cells, using the stock mesh composition.
  const sections = new Map();
  for (const { x, y, z } of blueprint.voxels) {
    const [wx, wy, wz] = orient([x, y, z]);
    const section = runtimeSectionForY(wy);
    if (section <= 0) continue;
    const cx = chunkCoord(wx), cz = chunkCoord(wz);
    sections.set(runtimeMeshKey(cx, cz, section), [cx, cz, section]);
  }
  for (const { key } of measured) sections.delete(key);
  for (const [key, [cx, cz, section]] of sections) {
    try {
      const { opaque, transparent, packedOpaque } = meshManual14Chunk(layers.manual14.layer, cx, cz, section);
      const { vertices, indices } = composeTerrainMesh(meshChunk(world, cx, cz, section), layers.pack3?.runtime,
        opaque, layers.pack5.layer.upperMesh(key), cx, cz, section, packedOpaque);
      const water = combineTerrainVertices(pack2WaterSectionVertices(world, cx, cz, section), transparent);
      measured.push({ key, bytes: validateUpperSectionGeometry(vertices, water, indices, packedOpaque) });
    } catch (error) {
      if (!(error instanceof RangeError)) throw error;
      throw new SettlementLayoutRefusal(error.message, key);
    }
  }
  measured.sort((a, b) => a.key.localeCompare(b.key));
}

const { builderHead, builderTree, git, inherited, sources } = await openPinnedBuilderSources(builder);
const originalIndex = await readFile(resolve(builder, 'docs/building-pool/unified/qualification/fixture-placement-candidates.json'));
const retries = new Set();
for (const path of exceptionPaths) {
  const prior = JSON.parse(await readFile(path));
  assert.deepEqual([prior.builderHead, prior.builderTree, prior.workdayRole, prior.originalIndexSha256],
    [builderHead, builderTree, role, sha(originalIndex)]);
  for (const row of prior.results) if (row.workdayRefusal) retries.add(row.canonicalId);
}
const fixtures = JSON.parse(originalIndex).rows;
const fixtureIds = new Set(fixtures.map(row => row.canonicalId));
let trade = derived ? inherited.query().filter(row => row.canonicalId.startsWith('r2:') && row.category === role && !fixtureIds.has(row.canonicalId)) :
  fixtures.filter(row => row.canonicalId.startsWith('r2:') &&
    (!role || inherited.get(row.canonicalId).category === role) && (!exceptionPaths.length || retries.has(row.canonicalId)));
if (sourceList) {
  trade = trade.filter(row => selectedSources.has(row.canonicalId));
  assert.equal(trade.length, selectedSources.size, 'Requested sources must match the chosen qualification scope');
}
const batch = trade.slice(start, start + limit);
assert.ok(batch.length > 0);
const producer = reuseFrozenBuilderCohorts({ builder, builderHead, git, inherited, sources, candidates: batch });
const load = path => import(pathToFileURL(resolve(builder, path)));
const [{ createPlacementContract, planBuildingPlacement }, { traceTradeNavigation }, { createTradeFixtureContract }] = await Promise.all([
  load('src/building-pool/unified/placement.mjs'), load('tools/building-pool/trace-trade-navigation.mjs'),
  load('tools/building-pool/fixture-placement-contracts.mjs'),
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
    assert.equal(producerBlobs.get(original.sourcePath), original.sourceBlob, 'Original producer blob differs from the authenticated catalog');
    let prior;
    if (testedSite) {
      if (!witnesses.has(testedSite.evidence)) {
        const source = await readFile(resolve(builder, 'docs/building-pool/unified', testedSite.evidence));
        witnesses.set(testedSite.evidence, { digest: sha(source), byId: new Map(JSON.parse(source).rows.map(row => [row.canonicalId, row])) });
      }
      const witness = witnesses.get(testedSite.evidence);
      prior = witness.byId.get(canonicalId);
      assert.equal(witness.digest, testedSite.evidenceSha256);
      assert.equal(prior.version, sourceVersion);
      assert.equal(prior.replay.snapshotDigest, testedSite.snapshotSha256);
      row.originalWitness = { file: testedSite.evidence, digest: witness.digest, snapshot: testedSite.snapshotSha256 };
    }
    const blueprint = await producer.catalog.inspectBlueprint(canonicalId, sourceVersion);
    geometryReads++;
    assert.equal(original.version, sourceVersion);
    row.payloadSha256 = authenticatePinnedBlueprint(blueprint, original);

    check = 'native-bearing-and-materials';
    const turns = testedSite?.turns ?? 0;
    const contract = placement ? createPlacementContract(placement) :
      createTradeFixtureContract(blueprint, { sourceVersion, turns, maxFoundationCells: 3000 });
    if (derived) assert.deepEqual(contract.dimensions, entry.dimensions);
    const phase = coordinate => (coordinate % 16 + 16) % 16;
    const authoredRoof = blueprint.voxels.filter(cell => cell.material.startsWith('pack3:'));
    let origin;
    if (testedSite) origin = [phase(testedSite.origin[0]), testedSite.origin[1], phase(testedSite.origin[2])];
    else {
      check = 'native-roof-alignment';
      const roof = authoredRoof.map(({ x, y, z, material, orientation = 0 }) =>
        ({ at: [x, y, z], asset: material, orientation: ['north', 'east', 'south', 'west'][orientation] }));
      const manual14Fits = manual14OriginScreen(blueprint, row);
      row.roofAlignment = chooseNorthRoofOrigin(roof, requestedOrigin ?? [0, 17, 0], origin =>
        (!requestedOrigin || origin.every((value, axis) => value === requestedOrigin[axis])) && manual14Fits(origin));
      assert.ok(row.roofAlignment.origin, row.roofAlignment.failure);
      origin = row.roofAlignment.origin;
    }
    check = 'native-bearing-and-materials';
    const footing = new Set(contract.foundations.map(([x, z]) => `${x + origin[0]},${z + origin[2]}`));
    const surfaceHeight = (x, z) => origin[1] - 1 - Number(derived && footing.has(`${x},${z}`) && (x + z) % 4 === 0);
    const fresh = () => {
      const base = new FourRegionWorld(179, fourRegionProfile(179, M7_ENVIRONMENT_GENERATOR));
      base.legacyBlockAt = (x, y, z) => y <= surfaceHeight(x, z) ? BLOCK.STONE : BLOCK.AIR;
      base.naturalAndLandmarkBlock = base.legacyBlockAt;
      base.environmentWaterState = () => null;
      return base;
    };
    const plan = planBuildingPlacement(contract, { origin, turns }, {
      surfaceAt: (x, z) => ({ kind: contract.surfaceKinds[0], topY: surfaceHeight(x, z), bearing: true }),
      isClear: ({ min: [x, y, z], max }) => max[1] > y && (y >= origin[1] ||
        max[0] === x + 1 && max[2] === z + 1 && y > surfaceHeight(x, z)),
      canUseEntrance: () => true, canConnectRoad: () => true,
    });
    assert.ok(plan.ok, plan.reason);
    if (derived) {
      assert.ok(plan.foundation.length > 0, 'The mounted source foundation did not exercise natural bearing adaptation');
      row.structuralBasis = { placement: contract, exercisedFoundationCells: plan.foundation.length };
    }
    const orient = tradePlacementTransform(blueprint, plan);
    const values = new Map();
    const storage = { getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, String(value)),
      removeItem: key => values.delete(key) };
    const construction = { allowCompactPack1: derived, includePack3: authoredRoof.length > 0 };
    const world = new Pack2LiveWorld(fresh()), layers = mountSettlementConstruction(world, storage, construction);
    const { doors, doorCells, fixtureChoices } = placeVillageTrade(world, layers, blueprint, { plan, approachFill: [] }, orient);
    assert.equal(doors.length, plan.entrances.length);
    if (fixtureChoices.length) row.fixtureChoices = fixtureChoices;

    row.manual14Cells = layers.manual14.layer.size();
    check = 'native-upper-section-budget';
    const upper = layers.validateUpperFurnishings();
    if (requestedOrigin) {
      check = 'native-touched-upper-section-budget';
      measureTouchedUpperSections(world, layers, blueprint, orient, upper);
    }
    if (upper.length) row.upperSections = upper;

    check = 'native-cold-save';
    assert.ok(savePack2LiveWorld(storage, world).ok);
    const base = fresh(), edits = world.save();
    for (const [x, y, z, material, rotation] of edits.edits) assert.ok(base.set(x, y, z, material, rotation ?? 0));
    const { world: cold } = loadPack2LiveWorld(storage, base), restored = mountSettlementConstruction(cold, storage, construction);
    const snapshot = [cold.save(), cold.pack2Snapshot(), restored.manual14.snapshot(), restored.pack5.snapshot()];
    const originalSnapshot = [edits, world.pack2Snapshot(), layers.manual14.snapshot(), layers.pack5.snapshot()];
    if (construction.includePack3) {
      snapshot.push(restored.pack3.runtime.serialize());
      originalSnapshot.push(layers.pack3.runtime.serialize());
    }
    assert.deepEqual(snapshot, originalSnapshot);
    check = 'native-cold-upper-section-budget';
    const coldUpper = restored.validateUpperFurnishings();
    if (requestedOrigin) {
      check = 'native-cold-touched-upper-section-budget';
      measureTouchedUpperSections(cold, restored, blueprint, orient, coldUpper);
      assert.deepEqual(coldUpper, upper, 'Original upper section sizes changed on cold restore');
    }
    if (coldUpper.length) row.coldUpperSections = coldUpper;

    check = 'native-cold-save';
    const regionalMaterials = {};
    for (const { x, y, z, material, orientation = 0 } of blueprint.voxels) {
      if (!material.startsWith('biome130:')) continue;
      const at = orient([x, y, z]);
      const { blockId } = biome130Block(material);
      assert.equal(cold.get(...at), blockId);
      assert.equal(cold.rotationAt(...at), (turns + orientation) % 4);
      regionalMaterials[material] = (regionalMaterials[material] ?? 0) + 1;
    }
    if (Object.keys(regionalMaterials).length) row.regionalMaterials = regionalMaterials;
    for (const choice of fixtureChoices) {
      const fixture = cold.pack5Layer.cell(orient(choice.at));
      assert.deepEqual([fixture?.symbolicId, fixture?.variant, fixture?.rotation],
        [choice.asset, choice.variant, (choice.orientation + turns) % 4]);
    }
    row.nativeSnapshot = sha(JSON.stringify(snapshot));

    check = 'original-physical-circulation';
    const clear = point => !collides(cold, ...orient(point, 0));
    const routeTargets = readOriginalTradeRouteTargets(blueprint);
    if (routeTargets !== blueprint.routeTargets) row.authoredFloorTargets = routeTargets.filter((target, index) => target !== blueprint.routeTargets[index]);
    let navigation;
    try { navigation = traceTradeNavigation({ ...blueprint, routeTargets }, clear); }
    catch (error) {
      if (derived) {
        const offsets = [[0, 0], [0, -.2], [0, .2], [-.2, 0], [.2, 0]];
        row.routeTargetStances = routeTargets.map(({ x, y, z, name }) => ({ name, at: [x, y, z],
          groundedOffsets: offsets.filter(([dx, dz]) => clear([x + .5 + dx, y, z + .5 + dz]) &&
            !clear([x + .5 + dx, y - .002, z + .5 + dz])),
        }));
      }
      throw error;
    }
    if (prior) assert.equal(navigation.reachedPositions, prior.replay.navigation.reachedPositions);
    else assert.ok(navigation.reachedPositions > 0 && blueprint.routeTargets.length > 0);
    for (const open of [false, true]) {
      for (const at of doorCells) assert.ok(cold.updatePack2State(...at, { ...cold.getPack2State(...at), open }));
      for (const { x, y, z } of doors) assert.equal(clear([x + .6, y, z + .5]), open);
    }
    row.intrinsic = { turns, dimensions: contract.dimensions, entrances: plan.entrances.length, navigation,
      targets: routeTargets.map(({ name, x, y, z }) => ({ name, local: [x, y, z] })) };
    if (role) {
      try { row.workday = verifyAuthoredServiceWorkday(cold, blueprint, plan); }
      catch (error) { row.workdayRefusal = String(error.message).split('\n')[0]; }
    }
    if (marketStalls) row.marketStalls = verifyAuthoredServiceWorkday(cold, blueprint, plan, { marketStalls: true });
    row.state = 'native-compatible';
  } catch (error) {
    row.state = 'exception';
    row.failedCheck = check;
    row.reason = String(error.message).split('\n')[0];
    if (error.sectionKey) row.sectionKey = error.sectionKey;
  }
  results.push(row);
}

const report = { scope: derived ? 'Source-derived intrinsic R2 contracts on bounded footing fixtures' :
  'Native source and original circulation of R2 service buildings', builderHead, builderTree,
  originalIndexSha256: sha(originalIndex), available: trade.length, checked: results.length, geometryReads, producerReuse: producer.stats(),
  ...(requestedOrigin && { requestedOrigin }),
  ...(role ? { workdayRole: role, workdays: results.filter(row => row.workday).length } : {}),
  nativeCompatible: results.filter(row => row.state === 'native-compatible').length,
  exceptions: Object.groupBy(results.filter(row => row.state === 'exception').map(row => row.canonicalId),
    id => results.find(row => row.canonicalId === id).failedCheck),
  milliseconds: Math.round(performance.now() - began), results };
await writeFile(output, JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
console.log(JSON.stringify({ ...report, results: undefined }));
