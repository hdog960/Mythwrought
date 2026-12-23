import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { discoverSettlementSite } from '../../src/civilization/site-discovery.mjs';
import { surveySettlementBatched } from '../../src/civilization/settlement-survey.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';
import { openTownService } from './town-service-survey.mjs';
import {
  openPavedSettlementSource, probeNaturalHearthEntrance, probeNaturalTradeEntrance, replaySurveyedSettlement,
} from './village-plot-replay.mjs';

const [builder, predecessorPath, output, ...extra] = process.argv.slice(2);
assert.ok(builder && predecessorPath && output && !extra.length,
  'Pass the pinned Builder, the paved Brookmere stage and a fresh output file.');
const evidence = new URL('../../docs/developer-checkpoints/evidence/2026-12-10/', import.meta.url);
const parse = async path => JSON.parse(await readFile(new URL(path, evidence)));
const [original, { selection }] = await Promise.all([
  parse('v411-duneflute-after-brookmere.json'), parse('v396-seed19-reviewed-catalog.json'),
]);
const { seed, generator } = original;
const scope = { site: original.site, seed, generator };
const { world, priorSave, predecessor } = await openPavedSettlementSource(predecessorPath, scope);
assert.deepEqual(original.predecessor, predecessor);
const regionX = 3, regionZ = 3;
const site = discoverSettlementSite(world, regionX, regionZ);
assert.equal(site.id, scope.site);
assert.equal(site.classification, 'town');
assert.equal(site.biome, 'desert');
const { tavern, residence } = original;
const positions = new Map([tavern, residence].map(plot => [plot.canonicalId, plot]));
const pins = selection.map(({ canonicalId, sourceVersion }) => canonicalId === 'r1:tavern:desert:medium:001' ?
  { canonicalId: tavern.canonicalId, sourceVersion: tavern.sourceVersion } : { canonicalId, sourceVersion });
assert.ok(pins.some(pin => pin.canonicalId === residence.canonicalId && pin.sourceVersion === residence.sourceVersion));
const load = path => import(pathToFileURL(resolve(builder, path)));
const [{ builderHead, inherited }, { createPlacementContract, planBuildingPlacement },
  { buildHearthsDoorSuccessor, hearthsDoorCrossing }, { buildOchreshadeFurnishingRepairOverlay }] = await Promise.all([
  openPinnedBuilderSources(builder), load('src/building-pool/unified/placement.mjs'),
  load('src/building-pool/builder-b-hearths/session08-door-successors.mjs'),
  load('src/building-pool/unified/regional-service-furnishing-repairs.mjs'),
]);
const entries = new Map(), geometry = new Map(), trade = new Map(), overlays = new Map();
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
for (const { canonicalId, sourceVersion } of pins) {
  const { entry, blueprint, fixture } = await inherited.inspectPlacementSource(canonicalId, sourceVersion);
  assert.equal(sha256(JSON.stringify(blueprint)), sourceVersion);
  assert.equal(fixture.qualification, 'provisional');
  const placement = createPlacementContract(fixture.placement);
  entries.set(canonicalId, { ...entry, placement, settlements: ['town'] });
  geometry.set(canonicalId, blueprint);
  if (Array.isArray(blueprint.voxels)) {
    trade.set(canonicalId, await openTownService({ builder, inherited, createPlacementContract }, canonicalId, sourceVersion, 'town'));
  } else {
    const overlay = canonicalId === 'r1:stable:desert:medium:001' ?
      buildOchreshadeFurnishingRepairOverlay() : buildHearthsDoorSuccessor(blueprint);
    assert.deepEqual(overlay.original, blueprint);
    overlays.set(canonicalId, overlay);
  }
}
const catalog = {
  get: id => entries.get(id),
  query: () => [...entries.values()],
  planPlacement: (id, { origin, turns }, terrain) => planBuildingPlacement(entries.get(id).placement, { origin, turns }, terrain),
  loadBlueprint: (id, { settlement, version }) =>
    settlement === 'town' && entries.get(id)?.sourceVersion === version ? geometry.get(id) : null,
};
const [siteX, siteY, siteZ] = site.center;
const districts = [[0, 0], [0, -1], [1, 0], [0, 1], [-1, 1], [-1, 0], [1, -1], [-1, -1]];
const spacing = site.radius * 4;
const centers = districts.map(([dx, dz]) => [siteX + dx * spacing, siteY, siteZ + dz * spacing]);
let withdrawn;
function preferredPlot(entry) {
  const id = entry.canonicalId;
  const isTrade = trade.has(id);
  const pose = positions.get(id);
  const options = { tradeApproach: isTrade, supportApproach: !isTrade };
  if (pose) {
    const [width, , depth] = entry.placement.dimensions;
    const { origin: [x, y, z], turns } = pose;
    return { ...options, centers: [[x + Math.floor((turns % 2 ? depth : width) / 2), y,
        z + Math.floor((turns % 2 ? width : depth) / 2)]], radius: 2, stride: 2,
      acceptPlacement: ({ plan }) => plan.turns === turns && plan.origin.every((value, axis) => value === pose.origin[axis]) };
  }
  return { ...options, centers, radius: 48, stride: 2 };
}
const snapshot = JSON.stringify(world.save());
const result = await surveySettlementBatched({
  getWorld: () => world, regionX, regionZ, catalog,
  isGeographicallyEligible: entry => entry.canonicalId !== withdrawn,
  plotPriority: entry => positions.has(entry.canonicalId) ? 1 : 0,
  plotOptions: preferredPlot,
  verifyPlot(entry, candidate) {
    const id = entry.canonicalId;
    return trade.has(id) ? probeNaturalTradeEntrance(world, trade.get(id), candidate) :
      probeNaturalHearthEntrance(world, overlays.get(id), candidate, hearthsDoorCrossing);
  },
});
assert.ok(result.ok, JSON.stringify(result));
assert.equal(result.plots.length, 12);
const expectedTradePositions = new Map([...trade].map(([id, source]) => [id, source.expectedNavigation]));
const traceTradeNavigation = [...trade.values()][0].traceTradeNavigation;
let placement, paved;
const materialized = await replaySurveyedSettlement({
  world, survey: result, catalog, priorSave, buildHearthsDoorSuccessor: blueprint => overlays.get(blueprint.id), hearthsDoorCrossing,
  traceTradeNavigation, expectedTradePositions, measureUpper: true, retainNaturalApproaches: true,
  nativeWriter: { withdrawEligibility() { withdrawn = result.plots[0].entry.canonicalId; return () => { withdrawn = undefined; }; } },
  capture: record => { placement = record; }, captureRoad: record => { paved = record; },
});
assert.ok(paved, JSON.stringify(materialized.paved));
assert.equal(JSON.stringify(world.save()), snapshot);
materialized.placementSha256 = sha256(placement);
materialized.entrances = materialized.buildings.map(({ id, exteriorWalk, exterior }, index) =>
  ({ id, anchor: result.plots[index].candidate.plan.entrances[0], from: (exteriorWalk ?? exterior[0]).from }));
await writeFile(output, JSON.stringify({ placement, paved, layout: 'natural-duneflute-town' }), { flag: 'wx' });
console.log(JSON.stringify({ builderHead, scope, predecessor, plotted: result.plots.map(({ candidate: { plan } }) =>
  ({ id: plan.canonicalId, version: plan.sourceVersion, origin: plan.origin, turns: plan.turns })),
linkLengths: materialized.linkLengths, materialized }, null, 2));
