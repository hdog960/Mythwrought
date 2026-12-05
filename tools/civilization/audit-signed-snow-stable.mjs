import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { openVillagePlacementStage } from '../../src/civilization/placement-stage.mjs';
import { discoverSettlementSite } from '../../src/civilization/site-discovery.mjs';
import { findVillageConnection } from '../../src/civilization/village-connection.mjs';
import { hearthPlotReservation, prepareHearthCityPlacement, surveyHearthCityPlot } from '../../src/civilization/village-plot.mjs';
import { pavedRoadPosition, VILLAGE_ROAD_PAVING_ID } from '../../src/civilization/village-road.mjs';
import { traverseRetainedDescent } from '../../src/living-underworld/retained-switchback-descent-route.mjs';
import { replayCityStreetExtension } from './city-street-replay.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';
import { inspectSavedVillageStage, probeNaturalHearthEntrance, replayVillageExtension } from './village-plot-replay.mjs';

const [builder, streets, output, ...extra] = process.argv.slice(2);
const stagePath = output?.startsWith('--stage=') ? output.slice('--stage='.length) : null;
assert.ok(builder && streets && !extra.length && (!output || stagePath),
  'Pass pinned Builder, the western Snow street bundle and optionally --stage=PATH.');
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const read = async path => JSON.parse(await readFile(path, 'utf8'));
const load = path => import(pathToFileURL(resolve(builder, path)));
const archive = new URL('../../docs/developer-checkpoints/evidence/2026-12-04/', import.meta.url);
const [{ inherited, builderHead }, { planBuildingPlacement }, { createHearthFixtureContract }, { hearthsDoorCrossing },
  { records, scope }, western, district, ...buildings] = await Promise.all([
  openPinnedBuilderSources(builder), load('src/building-pool/unified/placement.mjs'),
  load('tools/building-pool/fixture-placement-contracts.mjs'), load('src/building-pool/builder-b-hearths/session08-door-successors.mjs'),
  read(streets), ...['v331-signed-snow-western-streets-native.json', 'v330-signed-snow-institutions-native.json',
    'v330-signed-snow-tavern-native.json', 'v331-signed-snow-inn-native.json', 'v331-signed-snow-library-native.json',
    'v331-signed-snow-barn-native.json'].map(file => read(new URL(file, archive))),
]);
assert.deepEqual(scope, western.scope);
assert.deepEqual(records.map(hash), western.streets.map(street => street.stageSha256));
const record = records.at(-1), expectedSourceSha256 = hash(record);
const { stage: previous } = openVillagePlacementStage(record, scope);
const world = await inspectSavedVillageStage(record, loaded => loaded);
const site = discoverSettlementSite(world, 7, 5), before = world.save();
assert.equal(site.id, scope.site);
const id = 'r1:stable:snow:medium:004', sourceVersion = '7508ef429649a24477819797183164711adc93d7f2a697adbcb6091215687f81';
const origin = [5327, 9, 4331], turns = 0;
const blueprint = await inherited.inspectBlueprint(id, sourceVersion);
assert.equal(hash(JSON.stringify(blueprint)), sourceVersion);
assert.equal(await inherited.loadBlueprint(id, { settlement: 'city', version: sourceVersion }), null);
assert.ok(blueprint.portals.every(portal => portal.passable) && blueprint.placements.every(cell => cell.role !== 'door'));
const overlay = { original: blueprint, staticPlacements: blueprint.placements, doors: [] };
const contract = createHearthFixtureContract(blueprint, {
  sourceVersion, turns, maxFoundationCells: blueprint.placements.filter(cell => cell.role === 'foundation').length * 4,
});
const routes = [district.link, ...buildings.map(({ link }) => link)];
const occupied = new Set([...before.edits, ...world.pack2Snapshot().cells, ...routes.flat()].map(([x, , z]) => x + ',' + z));
const reserved = (x, z) => occupied.has(x + ',' + z);
const [width, , depth] = contract.dimensions;
const [x, y, z] = origin;
const { candidate } = surveyHearthCityPlot(world, site, contract, planBuildingPlacement, {
  centers: [[x + Math.floor(width / 2), y, z + Math.floor(depth / 2)]],
  radius: 2, stride: 2, supportApproach: true, isReserved: reserved,
  acceptPlacement(row) {
    return row.plan.origin.every((value, axis) => value === origin[axis]) &&
      probeNaturalHearthEntrance(world, overlay, row, hearthsDoorCrossing);
  },
});
assert.ok(candidate);
const junction = [5338, 8, 4318], adjacent = [5338, 8, 4319];
assert.equal(world.get(junction[0], junction[1] - 1, junction[2]), VILLAGE_ROAD_PAVING_ID);
const cobble = pavedRoadPosition(world, ...junction);
const neighborPose = { x: adjacent[0], feet: adjacent[1], z: adjacent[2] };
assert.ok(traverseRetainedDescent(world, [cobble, neighborPose]).ok && traverseRetainedDescent(world, [neighborPose, cobble]).ok);
const parcel = hearthPlotReservation(candidate);
const approach = findVillageConnection(world, site, adjacent, candidate.approaches[0].at(-1), (x, z) => reserved(x, z) || parcel(x, z));
assert.ok(approach?.forward.ok && approach.reverse.ok);
const link = [junction, ...approach.route];
assert.equal(link.length, 9);
let witness;
const native = replayVillageExtension({ sourceFixture: { record }, expectedSourceSha256, seed: scope.seed, site,
  additions: [{ blueprint, contract, candidate, reserved, links: [{ route: link }], supportApproach: true }],
  planBuildingPlacement, buildHearthsDoorSuccessor: () => overlay, hearthsDoorCrossing,
  preparePlot: prepareHearthCityPlacement, extension: 'snow-signed-stable', retainedRoutes: routes,
  measureStage: true, captureStage: value => { witness = value; } });
assert.equal(native.stage.sha256, 'c498482ae6053315ca33df6ae5ea390ce69e7df710c4cf1ae87c9ad5592e7009');
const { stage } = openVillagePlacementStage(witness.record, scope);
assert.deepEqual(stage.before, previous.staged);
assert.deepEqual(stage.plots, [...previous.plots, { canonicalId: id, sourceVersion, origin, turns }]);
assert.deepEqual(world.save(), before);
const { record: paved, ...paving } = await replayCityStreetExtension(witness.record, scope, link);
const retainedRoutes = await inspectSavedVillageStage(paved, loaded => [...routes, link].map(path => {
  const poses = path.map(([x, feet, z]) => loaded.get(x, feet - 1, z) === VILLAGE_ROAD_PAVING_ID ?
    pavedRoadPosition(loaded, x, feet, z) : { x, feet, z });
  const forward = traverseRetainedDescent(loaded, poses), reverse = traverseRetainedDescent(loaded, poses.toReversed());
  assert.ok(forward.ok && reverse.ok, JSON.stringify({ forward, reverse }));
  return { length: path.length, forward, reverse };
}));
const stockEntrance = { canonicalId: id, anchor: candidate.plan.entrances[0], from: witness.access.from, openPortal: true };
if (stagePath) await writeFile(stagePath, JSON.stringify({ scope, record: witness.record, street: paved }), { flag: 'wx' });
console.log(JSON.stringify({ builderHead, scope, id, title: blueprint.title, sourceVersion, origin, turns, link, stockEntrance,
  native, paving, retainedRoutes, productionAdmitted: false }, null, 2));
