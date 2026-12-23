import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { gunzipSync, gzipSync } from 'node:zlib';
import { composeTerrainMesh } from '../../src/terrain-mesh-composition.mjs';
import { meshChunk } from '../../src/voxel.mjs';
import { meshManual14Chunk } from '../../src/builder-assets/manual14-mesh.mjs';
import { prepareSurveyedRoadPlacement } from '../../src/civilization/combined-settlement-region.mjs';
import { inspectOriginalBlacksmithWorkplace } from '../../src/civilization/original-blacksmith-workplace.mjs';
import { consecutiveVillageRoadStages, encodeVillagePlacementStage, openVillagePlacementStage, villagePlacementStageScope }
  from '../../src/civilization/placement-stage.mjs';
import { settlementFootprintBounds } from '../../src/civilization/settlement-footprint-cuts.mjs';
import { mountSettlementConstruction, prepareSettlementMaterializer } from '../../src/civilization/settlement-materializer.mjs';
import { discoverProceduralSettlementSite, settlementRegionContains } from '../../src/civilization/site-discovery.mjs';
import { findVillageConnection, hasWalkableSettlementEntrance } from '../../src/civilization/village-connection.mjs';
import { hearthPlotReservation, prepareHearthTownPlacement, surveyHearthTownPlot } from '../../src/civilization/village-plot.mjs';
import { openM2World, planM2WorldChoice } from '../../src/manual-biomes/m2-runtime-bridge.mjs';
import { createM7MobCollisionReader } from '../../src/mobs/ecosystem-world-geometry.mjs';
import { createWorldQuery } from '../../src/mobs/world-query.mjs';
import { ELDERWOOD_WORKERS } from '../../src/world-ascension/aetherwilds-workplace-actors.mjs';
import { originalModulePlacement, verifyOriginalModuleNavigation } from './original-module-placement.mjs';
import { openPinnedBuilderSources, readPinnedBlueprint } from './pinned-builder-sources.mjs';
import { walkResidentRoute } from './resident-route-traversal.mjs';
import { storageForVillageImage } from './village-plot-replay.mjs';

const [source, output] = process.argv.slice(2);
assert.ok(source && output, 'Pass frozen Builder checkout and a fresh portable fixture path');
const start = performance.now(), hash = value => createHash('sha256').update(value).digest('hex');
const path = 'docs/developer-checkpoints/evidence/2026-12-14/ordinary-desert-town-v1080-native-stages.json.gz';
const archive = await readFile(path);
assert.equal(hash(archive), '7912aba8044b526e5ba86ecc575b1197f0893c3c130f6b65485f7588712f72ef');
const { placement: oldPlacement, paving: oldPaving } = JSON.parse(gunzipSync(archive));
const scope = villagePlacementStageScope(oldPlacement);
assert.deepEqual(scope, { site: 'civ:surface-v1:1467945716:5:1', seed: 1467945716, generator: 'mythwrought-world-ascension-v120' });
assert.ok(consecutiveVillageRoadStages(oldPlacement, oldPaving, scope));
const { stage: previous } = openVillagePlacementStage(oldPaving, scope);
assert.deepEqual([previous.plots.length, previous.road.length], [12, 803]);
const { seed } = scope;
const origin = [4153, 14, 1175], turns = 0, canonicalId = 'r3:blacksmith:desert:small:1';
const builder = resolve(source);
const pins = await openPinnedBuilderSources(builder);
const pin = pins.sources.get(canonicalId);
assert.equal(pin.version, '0b2d65cc23c3045dc02b445046d416c82ea754823b2e784d01511c4e4ffa18ea');
const { blueprint } = await readPinnedBlueprint(pins.inherited, pin);
const { createPlacementContract, planBuildingPlacement } =
  await import(pathToFileURL(builder + '/src/building-pool/unified/placement.mjs'));
const contract = createPlacementContract(originalModulePlacement(blueprint, pin.version, 'desert'));
const storage = storageForVillageImage(seed, previous.staged);
const loadWorld = store => {
  const { source, world } = openM2World(store, planM2WorldChoice(String(seed)));
  assert.equal(source, 'primary');
  mountSettlementConstruction(world, store, { includePack3: Object.hasOwn(previous.staged, 'pack3'), allowCompactPack1: true });
  return world;
};
const world = loadWorld(storage);
const site = discoverProceduralSettlementSite(world, 5, 1);
assert.deepEqual([site.id, site.classification, site.biome], [scope.site, 'town', 'desert']);
const { admissions } = JSON.parse(gunzipSync(await readFile('assets/civilization/ordinary-desert-production/production-approvals.json.gz')));
assert.equal(admissions.length, 208);
assert.equal(admissions.some(row => row.canonicalId === canonicalId), false);
const used = new Set(JSON.parse(previous.staged.base[0]).edits.map(([x, , z]) => x + ',' + z));
for (const { at: [x, , z] } of previous.road) used.add(x + ',' + z);
for (const plot of previous.plots) {
  const row = admissions.find(entry => entry.canonicalId === plot.canonicalId && entry.sourceVersion === plot.sourceVersion);
  assert.ok(row, plot.canonicalId);
  const [width, , depth] = row.placement.dimensions;
  const { min, max } = settlementFootprintBounds({ width, depth }, plot), pad = row.placement.setbacks;
  for (let x = min[0] - pad; x < max[0] + pad; x++)
    for (let z = min[1] - pad; z < max[1] + pad; z++) used.add(x + ',' + z);
}
const isReserved = (x, z) => used.has(x + ',' + z) || !settlementRegionContains(5, 1, x, z);
const [width, , depth] = contract.dimensions;
const options = { isReserved, tradeApproach: true, supportApproach: true,
  centers: [[origin[0] + Math.floor(width / 2), origin[1], origin[2] + Math.floor(depth / 2)]],
  stride: 1, radius: 1, screenFoundation: (x, z) => x === origin[0] && z === origin[2] ? null : 'other-pose',
  acceptPlacement: ({ plan }) => plan.origin.every((value, axis) => value === origin[axis]) && plan.turns === turns };
const { candidate, refusals } = surveyHearthTownPlot(world, site, contract, planBuildingPlacement, options);
assert.ok(candidate, JSON.stringify(refusals));
assert.equal(prepareHearthTownPlacement(() => world, site, contract, planBuildingPlacement, candidate, options).ok, true);
const plots = [{ candidate }];
const survey = { site, plots, isCurrent: () => true };
const materializer = await prepareSettlementMaterializer({world, survey, priorSave: previous.staged,
  catalog: { loadBlueprint: (id, query) => id === canonicalId && query.version === pin.version && query.settlement === 'town' ? blueprint : null }});
let mounted;
const result = materializer.stage(storage, value => { mounted = value; });
assert.equal(result.ok, true, JSON.stringify({ state: result.state, reason: result.reason }));
const { stage: placed } = openVillagePlacementStage(result.record, scope);
const placedWorld = loadWorld(mounted.storage);
const workday = inspectOriginalBlacksmithWorkplace(placedWorld, blueprint, candidate.plan);
assert.ok(workday);
const entrance = hasWalkableSettlementEntrance(placedWorld, candidate);
assert.ok(entrance);
const navigation = verifyOriginalModuleNavigation(placedWorld, blueprint, candidate.plan);
const { species } = ELDERWOOD_WORKERS.find(({ id }) => id === 'aw:seed-trader');
const smith = { ...species, movement: { ...species.movement, stepHeight: 0 } };
const query = createWorldQuery(createM7MobCollisionReader(placedWorld), { resident: () => true });
const workForward = walkResidentRoute(query, workday.route, seed, smith);
const workReverse = walkResidentRoute(query, workday.route.toReversed(), seed, smith);
assert.ok(workForward.ok && workReverse.ok);
assert.deepEqual([workForward.ticks, workReverse.ticks], [388, 388]);
const report = { scope, origin, turns, source: pin, entrance, approaches: candidate.approaches, workday, workForward, workReverse,
  navigation, predecessor: { placement: hash(oldPlacement), paving: hash(oldPaving), originalPlots: 12, originalPavers: 803 },
  placement: hash(result.record), originalFixturePlacement: 'f14bddea70ac56b3f1597e32dc04ee08f8eedde9ff3cb6256685e319eadcee48' };
const end = candidate.approaches[0].at(-1);
const anchor = [4174, 13, 1194];
assert.ok(previous.road.some(({ at: [x, y, z] }) => x === anchor[0] && y + 1 === anchor[1] && z === anchor[2]));
const own = hearthPlotReservation(candidate);
const link = findVillageConnection(placedWorld, site, anchor, end, (x, z) => own(x, z) || isReserved(x, z));
assert.ok(link?.forward.ok && link.reverse.ok, 'Exact reviewed spur requires grounded movement in both directions');
const { plan } = prepareSurveyedRoadPlacement({ survey: { ...survey, links: [link.route] },
  world: placedWorld, storage: mounted.storage, retainNaturalApproaches: true, verifyNavigation: true, isReserved });
assert.ok(plan.ok, plan.state);
const { stage } = openVillagePlacementStage(plan.record, scope);
assert.equal(stage.road.length, 13);
const finalWorld = loadWorld(storageForVillageImage(seed, stage.staged));
for (const { at, state } of previous.road) assert.deepEqual(finalWorld.getPack2State(...at), state);
assert.deepEqual(inspectOriginalBlacksmithWorkplace(finalWorld, blueprint, candidate.plan), workday);
const section = [259, 74, 0], fittings = meshManual14Chunk(finalWorld.manual14Layer, ...section);
const draw = composeTerrainMesh(meshChunk(finalWorld, ...section), finalWorld.pack3Runtime, fittings.opaque,
  null, ...section, fittings.packedOpaque, fittings.indexedOpaque);
const drawProof = { section, vertexBytes: draw.vertices.byteLength, count: draw.vertices.length / 9,
  indexCount: draw.indices?.length ?? 0, vertexSha256: hash(Buffer.from(draw.vertices.buffer,
    draw.vertices.byteOffset, draw.vertices.byteLength)) };
assert.deepEqual([drawProof.count, drawProof.indexCount], [9864, 0]);
const extension = 'small-forge';
const record = encodeVillagePlacementStage({ ...scope, plans: [...previous.plots, ...placed.plots],
  before: previous.staged, staged: stage.staged, extension });
const out = { ...report, paving: hash(plan.record), extension, digest: hash(record), addedPavers: stage.road.length,
  anchor, route: link.route, draw: drawProof, elapsedMs: Math.round(performance.now() - start) };
assert.deepEqual([out.placement, out.paving, out.digest], [
  '2365b81de31e69d7df24fb283516f0b28548980581a0e8750aed59ab2f48d0fe',
  '5f43aab4552f46d8adb3a55361588bae532efa74e2b8edddc1bda11e9cc34454',
  'b115df126589afb9212175e5cb0828330d55fc8d00dc5abfd4fc78ba220e548b',
]);
console.log(JSON.stringify(out));
await writeFile(output, gzipSync(JSON.stringify({ report: out, placement: result.record, paving: plan.record, record })),
  { flag: 'wx' });
