import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { housePositions } from '../../src/civilization/hearth-materializer.mjs';
import { openVillagePlacementStage } from '../../src/civilization/placement-stage.mjs';
import { discoverSettlementSite } from '../../src/civilization/site-discovery.mjs';
import { findVillageConnection } from '../../src/civilization/village-connection.mjs';
import { hearthPlotReservation, prepareCityServicePlacement, surveyCityServicePlot } from '../../src/civilization/village-plot.mjs';
import { VILLAGE_ROAD_PAVING_ID } from '../../src/civilization/village-road.mjs';
import { BLOCK } from '../../src/voxel.mjs';
import { prepareOriginalInstitution, verifyOriginalInstitution } from './original-institution-placement.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';
import { inspectSavedVillage, inspectSavedVillageStage, probeNaturalHearthEntrance, replayVillageExtension } from './village-plot-replay.mjs';

const [builder, pavedPath, winterglassPath, northglazePath, flag, ...extra] = process.argv.slice(2);
const output = flag?.startsWith('--stage=') ? flag.slice('--stage='.length) : null;
assert.ok(builder && pavedPath && winterglassPath && northglazePath && !extra.length && (!flag || output),
  'Pass pinned Builder, the paved snow road, Winterglass and Northglaze stages, and optionally --stage=PATH.');
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const load = path => import(pathToFileURL(resolve(builder, path)));
const read = async path => JSON.parse(await readFile(path, 'utf8'));
const evidence = new URL('../../docs/developer-checkpoints/evidence/2026-12-04/', import.meta.url);
const [{ inherited, builderHead }, { createPlacementContract, planBuildingPlacement }, { validateBlueprint }, { hearthsDoorCrossing },
  record, road, winterglass, northglaze, first, second] = await Promise.all([
  openPinnedBuilderSources(builder), load('src/building-pool/unified/placement.mjs'), load('src/building-pool/roadmap-4b/schema.mjs'),
  load('src/building-pool/builder-b-hearths/session08-door-successors.mjs'), readFile(pavedPath, 'utf8'),
  read(new URL('v328-snow-house-road-native.json', evidence)), read(winterglassPath), read(northglazePath),
  read(new URL('v328-winterglass-linked-native.json', evidence)), read(new URL('v328-northglaze-linked-native.json', evidence)),
]);
assert.equal(sha(record), road.stageSha256);
assert.equal(sha(winterglass.extension.record), first.replay.stage.sha256);
assert.equal(sha(northglaze.extension.record), second.replay.stage.sha256);
assert.equal(second.replay.stage.sha256, road.sourceSha256);
const { scope } = road;
const { stage: prior } = openVillagePlacementStage(record, scope);
assert.deepEqual(prior.plots, road.placements);
const world = await inspectSavedVillageStage(record, loaded => loaded);
const site = discoverSettlementSite(world, 3, 4), base = world.save();
assert.equal(site.id, scope.site);

const id = 'r4:healers-house:snow:medium:01', { sourceVersion } = inherited.get(id);
const blueprint = await inherited.inspectBlueprint(id, sourceVersion);
assert.equal(sha(JSON.stringify(blueprint)), sourceVersion);
assert.equal(await inherited.loadBlueprint(id, { settlement: 'city', version: sourceVersion }), null);
validateBlueprint(blueprint);
const institution = prepareOriginalInstitution(blueprint, sourceVersion, createPlacementContract);
const { contract, overlay } = institution, routes = [winterglass.approach, northglaze.approach];
assert.deepEqual(routes.map(route => route.length), road.roadPaths.map(({ length }) => length));
const occupied = new Set([...base.edits, ...world.pack2Snapshot().cells, ...routes.flat()].map(([x, , z]) => x + ',' + z));
const reserved = (x, z) => occupied.has(x + ',' + z);
const origin = [2794, 11, 3425], turns = 2, [width, , depth] = contract.dimensions;
const { candidate } = surveyCityServicePlot(world, site, contract, planBuildingPlacement, {
  centers: [[origin[0] + Math.floor(width / 2), origin[1], origin[2] + Math.floor(depth / 2)]],
  stride: 2, radius: 2, isReserved: reserved,
  acceptPlacement(candidate) {
    return candidate.plan.turns === turns && candidate.plan.origin.every((value, axis) => value === origin[axis]) &&
      probeNaturalHearthEntrance(world, overlay, candidate, hearthsDoorCrossing);
  },
});
assert.ok(candidate);
const junction = [2805, 7, 3468], neighbor = [2805, 7, 3467];
assert.equal(world.get(junction[0], junction[1] - 1, junction[2]), VILLAGE_ROAD_PAVING_ID);
const plot = hearthPlotReservation(candidate);
const approach = findVillageConnection(world, site, neighbor, candidate.approaches[0].at(-1),
  (x, z) => reserved(x, z) || plot(x, z));
assert.ok(approach?.forward.ok && approach.reverse.ok);
const link = [junction, ...approach.route];
assert.equal(link.length, 14);
let fixture;
const replay = replayVillageExtension({ sourceFixture: { record }, expectedSourceSha256: road.stageSha256,
  seed: scope.seed, site, additions: [{ blueprint, contract, candidate, reserved, links: [{ route: link }] }],
  planBuildingPlacement, buildHearthsDoorSuccessor: () => overlay, hearthsDoorCrossing, preparePlot: prepareCityServicePlacement,
  extension: 'snow-district-infirmary', retainedRoutes: routes, measureStage: true, captureStage: value => { fixture = value; } });
assert.equal(replay.stage.sha256, 'a0e7d5eb9f9ced8cfe2e2d32636d4cb2ff12b3e0e050d7972456a45fe36d3173');
assert.deepEqual(world.save(), base);
const { rooms, fixtures, nativeDeepstone } = await inspectSavedVillage(fixture, reopened => {
  const verified = verifyOriginalInstitution(reopened, blueprint, institution, candidate.plan, hearthsDoorCrossing);
  const { at } = housePositions(overlay, candidate.plan);
  const nativeDeepstone = blueprint.cells.filter(cell => cell.asset === 'live:deepstone');
  assert.ok(nativeDeepstone.every(cell => reopened.get(...at(cell.at)) === BLOCK.DEEPSTONE));
  return { ...verified, nativeDeepstone: nativeDeepstone.length };
});
if (output) await writeFile(output, JSON.stringify({ ...fixture, scope }), { flag: 'wx' });
console.log(JSON.stringify({ builderHead, scope, id, sourceVersion, title: blueprint.provenance.originalPlan, origin, turns, link, rooms, fixtures,
  nativeDeepstone, stockEntrance: { anchor: candidate.plan.entrances[0], from: fixture.access.from },
  sourceSha256: road.stageSha256, productionAdmitted: false, replay }, null, 2));
