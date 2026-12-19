import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import test from 'node:test';
import { gunzipSync, gzipSync } from 'node:zlib';
import { createHearthRoofScreen, placeHouses } from '../src/civilization/hearth-materializer.mjs';
import { openOrdinaryDesertProduction } from '../src/civilization/ordinary-desert-production.mjs';
import { withVillagePlacementOwner } from '../src/civilization/placement-owner.mjs';
import { openVillagePlacementStage, villagePlacementStageScope } from '../src/civilization/placement-stage.mjs';
import { readVillagePlacementSave, villagePlacementSaveKeys } from '../src/civilization/placement-save-repair.mjs';
import { rankExactVillageFoundationCenters, scanVillageBearingTerrain } from '../src/civilization/settlement-foundation-centers.mjs';
import { prepareSettlementVegetationColumn } from '../src/civilization/settlement-footprint-cuts.mjs';
import { applyPreparedSettlementTerrain, mountSettlementConstruction, prepareSettlementMaterializer }
  from '../src/civilization/settlement-materializer.mjs';
import { discoverProceduralSettlementSite, readSettlementPlotBearing } from '../src/civilization/site-discovery.mjs';
import { inspectSettlementVegetation, inspectTerrainPreparationCell } from '../src/civilization/terrain-preparation-protection.mjs';
import { hasWalkableSettlementEntrance } from '../src/civilization/village-connection.mjs';
import { prepareHearthVillagePlacement, surveyHearthVillagePlot } from '../src/civilization/village-plot.mjs';
import { openM2World, planM2WorldChoice } from '../src/manual-biomes/m2-runtime-bridge.mjs';
import { worldSlotKey } from '../src/seeds.mjs';
import { BLOCK, VoxelWorld, worldKey } from '../src/voxel.mjs';
import { storageForVillageImage } from '../tools/civilization/village-plot-replay.mjs';

const sha = bytes => createHash('sha256').update(bytes).digest('hex');

test('a Hearth footing rejects an unrelated dug AIR edit before changing its native save', () => {
  const world = new VoxelWorld(179), coordinate = [0, 0, 0];
  assert.notEqual(world.get(...coordinate), BLOCK.AIR);
  assert.ok(world.set(...coordinate, BLOCK.AIR));
  const before = world.save();
  const plan = { foundation: [{ x: 0, z: 0, fromY: 0, toYExclusive: 1 }], foundationCells: 1 };
  assert.throws(() => placeHouses(world, {}, [{ overlay: { staticPlacements: [], doors: [] }, plan, writePack5: false }]),
    /unrelated saved edit/);
  assert.deepEqual(world.save(), before);
});
test('one original Craggrove house reuses its terrain witness after clearing an intact natural alpine flower', async () => {
  const fixture = await readFile(new URL('../docs/developer-checkpoints/evidence/2026-12-14/screeledge-craggrove-v120-native/native-stage-pair.json.gz', import.meta.url));
  assert.equal(sha(fixture), '485cded643a14ce5e4aad96ff00741a314cddc68e87ec7772d0591b1a22f3d00');
  const { placement } = JSON.parse(gunzipSync(fixture));
  const scope = villagePlacementStageScope(placement);
  assert.deepEqual(scope, { seed: 167826651, generator: 'mythwrought-world-ascension-v120', site: 'civ:surface-v1:167826651:9:8' });
  const { seed } = scope;
  const { stage } = openVillagePlacementStage(placement, scope);
  const storage = storageForVillageImage(seed, stage.before);
  const options = { includePack3: true, allowCompactPack1: true };
  const choice = planM2WorldChoice(String(seed));
  const { world, source } = openM2World(storage, choice);
  assert.equal(source, 'primary');
  const historyKey = worldSlotKey(179), history = '{"schema":1,"seed":179,"edits":[[42,64,-42,3]]}';
  storage.setItem(historyKey, history);
  mountSettlementConstruction(world, storage, options);
  const site = discoverProceduralSettlementSite(world, 9, 8);
  assert.deepEqual([site.id, site.classification, site.biome], [scope.site, 'village', 'mountain']);
  const ownerImages = () => readVillagePlacementSave(storage, seed, options);
  const before = ownerImages(), worldBefore = world.save();
  const assetOrigin = new URL('http://localhost/assets/civilization/');
  const localAssets = new URL('../assets/civilization/', import.meta.url);
  const { catalog, buildHearthsDoorSuccessor } = await openOrdinaryDesertProduction({ assets: assetOrigin, async fetcher(url) {
    return new Response(await readFile(new URL(new URL(url).pathname.slice(assetOrigin.pathname.length), localAssets)));
  } });
  const id = 'r1:house:mountain:small:001';
  const version = '29b522fed7503c16f9c05ee64a3aec13c7372cdfaee849d475f8353965583542';
  const entry = catalog.get(id), contract = entry.placement;
  assert.equal(entry.sourceVersion, version);
  const blueprint = await catalog.inspectBlueprint(id, version);
  assert.equal(sha(JSON.stringify(blueprint)), version);
  const roof = createHearthRoofScreen(catalog, buildHearthsDoorSuccessor);
  await roof.preparePlot(entry, site);
  const fit = (_contract, pose, terrain) => catalog.planPlacement(id, { ...pose, settlement: site.classification, version }, terrain);
  const origin = [7365, 13, 6527], stem = [7371, 12, 6533], bloom = [7371, 13, 6533], ground = [7371, 11, 6533];
  const cuts = [{ at: stem, material: 507 }, { at: bloom, material: 508 }];
  const held = JSON.parse(await readFile(new URL(
    '../docs/developer-checkpoints/evidence/2026-12-14/screeledge-craggrove-v120-native/craggrove-held-two-bed-candidates.json', import.meta.url)));
  const reserved = (x, z) => held.bounds.some(([left, front, right, back]) => x >= left && x < right && z >= front && z < back);
  const geometryChecks = { centers: [[7371, 13, 6533]], radius: 1, stride: 1, supportApproach: true, detourApproach: true,
    isReserved: reserved,
    screenFoundation: (x, z) => x === origin[0] && z === origin[2] ? 'plot-surface' : 'other-pose',
    screenPose: pose => roof.screenPose(entry, pose) };
  const survey = settings => surveyHearthVillagePlot(world, site, contract, fit, settings);
  assert.equal(readSettlementPlotBearing(world, stem[0], stem[2], 'mountain'), null);
  assert.deepEqual(inspectSettlementVegetation(world, stem), { ok: true, cuts });
  assert.equal(inspectTerrainPreparationCell(world, stem, 'cut').reason, 'not-ordinary-solid');
  assert.equal(survey(geometryChecks).refusals['plot-surface'], 1);
  const rankSite = { ...site, center: geometryChecks.centers[0] };
  const naturalBearing = (x, z) => readSettlementPlotBearing(world, x, z, site.biome);
  const controlNearbyCenter = (x, z) => x !== stem[0] || z !== stem[2];
  function rank(readBearing) {
    const scan = scanVillageBearingTerrain(world, rankSite, readBearing, () => true, 12);
    let step = scan.next();
    while (!step.done) step = scan.next();
    return rankExactVillageFoundationCenters(rankSite, contract, step.value, controlNearbyCenter);
  }
  assert.deepEqual(rank(naturalBearing), []);
  assert.deepEqual(rank((x, z) => naturalBearing(x, z) ?? prepareSettlementVegetationColumn(world, site, x, z,
    { reservedAt: (x, _y, z) => reserved(x, z) })?.bearing), [[stem[0], ground[1] + 1, stem[2]]]);
  assert.equal(naturalBearing(stem[0], stem[2]), null);
  const direct = { ...geometryChecks, screenFoundation: (x, z) => x === origin[0] && z === origin[2] ? undefined : 'other-pose' };
  assert.equal(survey(direct).refusals['plot-surface'], 1);
  const settings = { ...geometryChecks, adaptFootprintTerrain: true };
  assert.equal(survey({ ...settings, maxFootprintCuts: 1 }).candidate, null);
  const { candidate, footprintAdaptationProbes } = survey(settings);
  assert.equal(footprintAdaptationProbes, 1);
  assert.deepEqual(candidate?.plan.origin, origin);
  assert.deepEqual(candidate.footprintCuts, cuts);
  assert.equal(candidate.footprintVegetation, true);
  assert.ok(candidate.plan.foundation.some(row => row.x === stem[0] && row.z === stem[2] &&
    stem[1] >= row.fromY && stem[1] < row.toYExclusive));
  assert.equal(candidate.totalFoundationCells, candidate.plan.foundationCells + cuts.length);
  assert.equal(candidate.footingBudget, contract.maxFoundationCells);
  assert.deepEqual(world.save(), worldBefore);
  assert.deepEqual(ownerImages(), before);
  const prepared = prepareHearthVillagePlacement(() => world, site, contract, fit, candidate, settings);
  assert.ok(prepared.ok && prepared.recheck().ok);
  const forWriter = { ...candidate, footprintSource: { width: contract.dimensions[0], depth: contract.dimensions[2],
    maxFoundationCells: candidate.footingBudget } };
  assert.throws(() => applyPreparedSettlementTerrain(world, site, [{ ...forWriter, footprintCuts: cuts.slice(0, 1),
    totalFoundationCells: candidate.totalFoundationCells - 1 }]), /extent or source changed/);
  for (const protectedAt of [bloom, ground, [7372, 13, 6533]]) {
    const original = world.get(...protectedAt);
    assert.ok(world.set(...protectedAt, BLOCK.WOOD));
    const protectedBefore = world.save();
    assert.throws(() => applyPreparedSettlementTerrain(world, site, [forWriter]), /vegetation source changed: saved-edit/);
    assert.deepEqual(world.save(), protectedBefore);
    assert.equal(world.get(...stem), 507);
    assert.ok(world.set(...protectedAt, original));
  }
  assert.equal(prepared.recheck().reason, 'stale-world-revision');
  assert.deepEqual(world.save(), worldBefore);
  assert.deepEqual(ownerImages(), before);
  const isCurrent = () => JSON.stringify(world.save()) === JSON.stringify(worldBefore);
  const materializer = await prepareSettlementMaterializer({ world, survey: { site, plots: [{ candidate }], isCurrent },
    catalog, buildHearthsDoorSuccessor });
  const draft = materializer.stage(storage);
  assert.ok(draft.ok, draft.state);
  const { stage: verified } = openVillagePlacementStage(draft.record, scope);
  assert.deepEqual(verified.plots, [{ canonicalId: id, sourceVersion: version, origin, turns: 0 }]);
  assert.deepEqual(verified.before, before);
  assert.deepEqual(ownerImages(), before);

  const owner = { storage, isolated: false, scope, verifyWriteAuthority: identity =>
    identity.seed === seed && identity.generator === scope.generator && identity.site === scope.site };
  const writes = [];
  await withVillagePlacementOwner(owner, async writer => {
    assert.equal((await writer.prepare(draft.record)).state, 'prior');
    await assert.rejects(writer.apply(port => {
      const [primary] = villagePlacementSaveKeys(seed).base;
      materializer.writeNative({ ...port, setItem(key, raw) {
        if (key === primary) throw Error('Interrupted native terrain primary');
        port.setItem(key, raw);
        writes.push([key, raw]);
      } });
    }), /Settlement native save failed/);
    assert.equal(writer.read().state, 'journal-recoverable');
  });
  const interrupted = ownerImages();
  await withVillagePlacementOwner(owner, async writer => {
    assert.deepEqual(writer.repair(), { ok: true, state: 'staged', repaired: true });
  });
  assert.deepEqual(ownerImages(), verified.staged);
  const cold = openM2World(storage, choice);
  assert.equal(cold.source, 'primary');
  mountSettlementConstruction(cold.world, storage, options);
  assert.equal(cold.world.get(...ground), world.get(...ground));
  assert.equal(cold.world.get(origin[0] - 1, 13, origin[2]), world.get(origin[0] - 1, 13, origin[2]));
  const coldCells = cuts.map(({ at }) => {
    assert.ok(cold.world.edits.has(worldKey(...at)));
    return cold.world.get(...at);
  });
  assert.equal(coldCells[0], BLOCK.STONE);
  assert.ok(hasWalkableSettlementEntrance(cold.world, candidate));
  assert.deepEqual(world.save(), worldBefore);
  assert.equal(storage.getItem(historyKey), history);
  if (process.env.CRAGGROVE_VEGETATION_EXPORT) {
    const archivedStage = '33d46fb5f0ce04d4b307bba464e71dd11b7868e1dccd57c838c19a29d94f5781';
    assert.equal(sha(draft.record), archivedStage, 'Reproduce the native commissioning witness before exporting it');
    await writeFile(process.env.CRAGGROVE_VEGETATION_EXPORT, gzipSync(JSON.stringify({
      identity: scope, record: draft.record, candidate, journal: { writes, interrupted }, controls: { ground, historyKey, history },
    })), { flag: 'wx' });
  }
  console.log(JSON.stringify({ scope, origin, cuts, foundation: candidate.plan.foundationCells, recovery: sha(draft.record),
    stageVersion: JSON.parse(draft.record).version, coldCells, terrainBytes: [before.base[0].length, verified.staged.base[0].length] }));
});
