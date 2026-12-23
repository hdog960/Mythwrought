import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { gunzipSync } from 'node:zlib';
import { createHearthRoofScreen } from '../../src/civilization/hearth-materializer.mjs';
import { openOrdinaryDesertProduction } from '../../src/civilization/ordinary-desert-production.mjs';
import { openVillagePlacementStage, villagePlacementStageScope } from '../../src/civilization/placement-stage.mjs';
import { mountSettlementConstruction } from '../../src/civilization/settlement-materializer.mjs';
import { discoverProceduralSettlementSite, readSettlementPlotBearing, settlementBiomeAt, settlementRegionContains }
  from '../../src/civilization/site-discovery.mjs';
import { surveyHearthVillagePlot } from '../../src/civilization/village-plot.mjs';
import { openM2World, planM2WorldChoice } from '../../src/manual-biomes/m2-runtime-bridge.mjs';
import { storageForVillageImage } from './village-plot-replay.mjs';

const [output, ...extra] = process.argv.slice(2);
assert.ok(output && !extra.length, 'Supply a fresh output JSON path');
const evidence = new URL('../../docs/developer-checkpoints/evidence/2026-12-14/screeledge-craggrove-v120-native/', import.meta.url);
const bytes = await readFile(new URL('native-stage-pair.json.gz', evidence));
assert.equal(createHash('sha256').update(bytes).digest('hex'), '485cded643a14ce5e4aad96ff00741a314cddc68e87ec7772d0591b1a22f3d00');
const { placement } = JSON.parse(gunzipSync(bytes));
const scope = villagePlacementStageScope(placement);
const signed = openVillagePlacementStage(placement, scope).stage;
const held = JSON.parse(await readFile(new URL('craggrove-private-disjoint-scope.json', evidence))).plannedDisjointLots;
assert.equal(held.length, 5);
const storage = storageForVillageImage(scope.seed, signed.before);
const { world, source } = openM2World(storage, planM2WorldChoice(String(scope.seed)));
assert.equal(source, 'primary');
assert.equal(world.base.generationProfile.generator, scope.generator);
mountSettlementConstruction(world, storage, { includePack3: true, allowCompactPack1: true });
const site = discoverProceduralSettlementSite(world, 9, 8);
assert.equal(site.id, scope.site);
const before = JSON.stringify([world.save(), world.pack2Snapshot()]);

const assets = new URL('../../assets/civilization/', import.meta.url);
const base = new URL('http://localhost/assets/civilization/');
const production = await openOrdinaryDesertProduction({ assets: base, async fetcher(url) {
  return new Response(await readFile(new URL(new URL(url).pathname.slice(base.pathname.length), assets)));
} });
const { catalog, buildHearthsDoorSuccessor, residentCapacity } = production;
const roof = createHearthRoofScreen(catalog, buildHearthsDoorSuccessor);
const bounds = held.map(({ canonicalId, sourceVersion, origin: [x, , z], turns }) => {
  const original = catalog.get(canonicalId);
  if (original?.sourceVersion) assert.equal(original.sourceVersion, sourceVersion);
  else assert.deepEqual([canonicalId, sourceVersion, turns], ['r1:bathhouse:mountain:small:001',
    '72b718a23a1af251611d8a5e80ca8efcb51be3059e800c04b4656e67bce28954', 0]);
  // The earlier independent signed bath retains its original 19 by 23 footprint.
  const [width, , depth] = original?.placement?.dimensions ?? [19, 15, 23];
  const setback = original?.placement?.setbacks ?? 1;
  const [w, d] = turns % 2 ? [depth, width] : [width, depth];
  return [x - setback, z - setback, x + w + setback, z + d + setback];
});
const reserved = (x, z) => !settlementRegionContains(9, 8, x, z) ||
  bounds.some(([left, north, right, south]) => x >= left && x < right && z >= north && z < south);
const heights = new Map();
function bearingColumnAt(x, z) {
  const key = x + ',' + z;
  if (!heights.has(key)) heights.set(key, settlementBiomeAt(x, z, world.seed) === site.biome ?
    readSettlementPlotBearing(world, x, z, site.biome) : null);
  return heights.get(key);
}
const centers = [[7410, 6516], [7417, 6553], [7368, 6545], [7310, 6515]];
const observations = [];
for (const id of ['r1:house:mountain:small:017', 'r1:house:mountain:small:013']) {
  const entry = catalog.get(id);
  await roof.preparePlot(entry, site);
  const plan = (_contract, pose, terrain) => catalog.planPlacement(id, { ...pose, settlement: 'village',
    version: entry.sourceVersion }, terrain);
  const { candidate, attempts, refusals } = surveyHearthVillagePlot(world, site, entry.placement, plan, {
    centers: centers.map(([x, z]) => [x, site.center[1], z]), radius: 6, stride: 2,
    supportApproach: true, detourApproach: true, bearingColumnAt, isReserved: reserved,
    screenPose: pose => roof.screenPose(entry, pose), adaptEntranceTerrain: true, adaptFootprintTerrain: true,
  });
  observations.push({ id, sourceVersion: entry.sourceVersion, centers, beds: residentCapacity(entry), attempts, refusals,
    result: candidate && { origin: candidate.plan.origin, turns: candidate.plan.turns, bounds: candidate.plan.bounds,
      approaches: candidate.approaches, footprintCuts: candidate.footprintCuts } });
}
assert.equal(JSON.stringify([world.save(), world.pack2Snapshot()]), before);
await writeFile(output, JSON.stringify({ scope, held, bounds, columns: heights.size, catalog: production.qualifiedVersions,
  untouched: true, observations }, null, 2) + '\n', { flag: 'wx' });
