import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { housePositions } from '../../src/civilization/hearth-materializer.mjs';
import { openVillagePlacementStage } from '../../src/civilization/placement-stage.mjs';
import { discoverSettlementSite } from '../../src/civilization/site-discovery.mjs';
import { findVillageConnection } from '../../src/civilization/village-connection.mjs';
import { hearthPlotReservation, prepareHearthCityPlacement, surveyHearthCityPlot } from '../../src/civilization/village-plot.mjs';
import { pavedRoadPosition, VILLAGE_ROAD_PAVING_ID } from '../../src/civilization/village-road.mjs';
import { traverseRetainedDescent } from '../../src/living-underworld/retained-switchback-descent-route.mjs';
import { BLOCK } from '../../src/voxel.mjs';
import { replayCityStreetExtension } from './city-street-replay.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';
import { prepareProposedSnowHouse } from './proposed-snow-house-repair.mjs';
import { inspectSavedVillage, inspectSavedVillageStage, probeNaturalHearthEntrance, replayVillageExtension } from './village-plot-replay.mjs';

const [builder, streets, ...flags] = process.argv.slice(2);
const option = name => flags.find(flag => flag.startsWith(name + '='))?.slice(name.length + 1);
const stagePath = option('--stage');
const predecessorNames = ['stable', 'frostpine', 'winterglass'];
const predecessorPaths = predecessorNames.map(name => option('--after-' + name));
const predecessors = predecessorPaths.filter(Boolean);
assert.ok(builder && streets && predecessorPaths.slice(0, predecessors.length).every(Boolean) &&
  flags.length === predecessors.length + Number(Boolean(stagePath)),
  'Pass pinned Builder and western Snow streets, followed by any consecutive --after-stable, --after-frostpine and --after-winterglass stages and an optional --stage=PATH.');
const locations = [
  { id: 'r1:stable:snow:medium:004', sourceVersion: '7508ef429649a24477819797183164711adc93d7f2a697adbcb6091215687f81',
    origin: [5327, 9, 4331], junction: [5338, 8, 4318], adjacent: [5338, 8, 4319], linkLength: 9, extension: 'snow-signed-stable',
    placementSha256: 'c498482ae6053315ca33df6ae5ea390ce69e7df710c4cf1ae87c9ad5592e7009' },
  { id: 'r1:house:snow:medium:004', sourceVersion: '3e4cefa2b7c4e6ca8ad8ac84892a145d94a1efe933ed3de0ba9a1629d5c46270',
    origin: [5407, 5, 4340], junction: [5416, 6, 4317], adjacent: [5416, 5, 4318], linkLength: 21, extension: 'snow-signed-frostpine-proposal',
    placementSha256: '8c47a2762d283b9fa6a1921acfc4012936e473e120a20da8d632edda83bb542f' },
  { id: 'r1:house:snow:medium:003', sourceVersion: '7e54ae979037a9ecb556f011cc2ab05b136cd3d03a239b07874174b2bf381612',
    origin: [5273, 8, 4339], junction: [5307, 9, 4328], adjacent: [5307, 9, 4329], linkLength: 30, extension: 'snow-signed-winterglass-proposal',
    placementSha256: '359d385d7a40ce5f0053b32483c0f123b3604291f0c7bd1ffce1211e551cf2f3' },
  { id: 'r1:house:snow:medium:005', sourceVersion: '3f0ff99c7f1b4f22002f89f6d037ebf016d375018c0c91241fa89a603bd61ca7',
    origin: [5248, 7, 4341], junction: [5284, 8, 4333], adjacent: [5285, 8, 4333], linkLength: 41, extension: 'snow-signed-northglaze-proposal',
    placementSha256: '091abc489daef81cd25d57435de5004479450388b645110ce26d2d36804e83db' },
];
const { id, sourceVersion, origin, junction, adjacent, linkLength, extension, placementSha256 } =
  locations[predecessors.length];
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const read = async path => JSON.parse(await readFile(path, 'utf8'));
const load = path => import(pathToFileURL(resolve(builder, path)));
const archive = new URL('../../docs/developer-checkpoints/evidence/2026-12-04/', import.meta.url);
const [{ inherited, builderHead }, { planBuildingPlacement }, { createHearthFixtureContract },
  { hearthsDoorCrossing, buildHearthsDoorSuccessor }, { records, scope }, western, district,
  priorStages, legacy, ...buildings] = await Promise.all([
  openPinnedBuilderSources(builder), load('src/building-pool/unified/placement.mjs'),
  load('tools/building-pool/fixture-placement-contracts.mjs'), load('src/building-pool/builder-b-hearths/session08-door-successors.mjs'),
  read(streets), read(new URL('v331-signed-snow-western-streets-native.json', archive)), read(new URL('v330-signed-snow-institutions-native.json', archive)),
  Promise.all(predecessors.map((path, index) => Promise.all([
    read(path), read(new URL('v333-signed-snow-' + predecessorNames[index] + '-native.json', archive)),
  ]))),
  predecessors.length ? load('src/building-pool/roadmap-1a/legacy-schema.mjs') : null,
  ...['v330-signed-snow-tavern-native.json', 'v331-signed-snow-inn-native.json', 'v331-signed-snow-library-native.json',
    'v331-signed-snow-barn-native.json'].map(file => read(new URL(file, archive))),
]);
assert.deepEqual(scope, western.scope);
assert.deepEqual(records.map(hash), western.streets.map(street => street.stageSha256));
for (const [witness, proof] of priorStages) {
  assert.deepEqual(witness.scope, scope);
  assert.equal(hash(witness.record), proof.native.stage.sha256);
  assert.equal(hash(witness.street), proof.paving.stageSha256);
}
const record = priorStages.at(-1)?.[0].street ?? records.at(-1), expectedSourceSha256 = hash(record);
const { stage: previous } = openVillagePlacementStage(record, scope);
const world = await inspectSavedVillageStage(record, loaded => loaded);
const site = discoverSettlementSite(world, 7, 5), before = world.save();
assert.equal(site.id, scope.site);
const turns = 0;
const proposal = predecessors.length ? await prepareProposedSnowHouse(inherited, id, legacy.validateBlueprint) : null;
const placementVersion = proposal?.version ?? sourceVersion;
const blueprint = proposal?.successor ?? await inherited.inspectBlueprint(id, sourceVersion);
assert.equal(hash(JSON.stringify(blueprint)), placementVersion);
assert.equal(await inherited.loadBlueprint(id, { settlement: 'city', version: sourceVersion }), null);
if (!proposal) assert.ok(blueprint.portals.every(portal => portal.passable) && blueprint.placements.every(cell => cell.role !== 'door'));
const overlay = proposal ? buildHearthsDoorSuccessor(blueprint) : { original: blueprint, staticPlacements: blueprint.placements, doors: [] };
const contract = createHearthFixtureContract(blueprint, {
  sourceVersion: placementVersion, turns, maxFoundationCells: blueprint.placements.filter(cell => cell.role === 'foundation').length * 4,
});
const routes = [district.link, ...buildings.map(({ link }) => link), ...priorStages.map(([, { link }]) => link)];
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
assert.equal(world.get(junction[0], junction[1] - 1, junction[2]), VILLAGE_ROAD_PAVING_ID);
const cobble = pavedRoadPosition(world, ...junction);
const neighborPose = { x: adjacent[0], feet: adjacent[1], z: adjacent[2] };
assert.ok(traverseRetainedDescent(world, [cobble, neighborPose]).ok && traverseRetainedDescent(world, [neighborPose, cobble]).ok);
const parcel = hearthPlotReservation(candidate);
const approach = findVillageConnection(world, site, adjacent, candidate.approaches[0].at(-1), (x, z) => reserved(x, z) || parcel(x, z));
assert.ok(approach?.forward.ok && approach.reverse.ok);
const link = [junction, ...approach.route];
assert.equal(link.length, linkLength);
let witness;
const native = replayVillageExtension({ sourceFixture: { record }, expectedSourceSha256, seed: scope.seed, site,
  additions: [{ blueprint, contract, candidate, reserved, links: [{ route: link }], supportApproach: true }],
  planBuildingPlacement, buildHearthsDoorSuccessor: () => overlay, hearthsDoorCrossing,
  preparePlot: prepareHearthCityPlacement, extension, retainedRoutes: routes,
  measureStage: true, captureStage: value => { witness = value; } });
assert.equal(native.stage.sha256, placementSha256);
const { stage } = openVillagePlacementStage(witness.record, scope);
assert.deepEqual(stage.before, previous.staged);
assert.deepEqual(stage.plots, [...previous.plots, { canonicalId: id, sourceVersion: placementVersion, origin, turns }]);
assert.deepEqual(world.save(), before);
const { record: paved, ...paving } = await replayCityStreetExtension(witness.record, scope, link);
const retainedRoutes = await inspectSavedVillageStage(paved, loaded => [...routes, link].map(path => {
  const poses = path.map(([x, feet, z]) => loaded.get(x, feet - 1, z) === VILLAGE_ROAD_PAVING_ID ?
    pavedRoadPosition(loaded, x, feet, z) : { x, feet, z });
  const forward = traverseRetainedDescent(loaded, poses), reverse = traverseRetainedDescent(loaded, poses.toReversed());
  assert.ok(forward.ok && reverse.ok, JSON.stringify({ forward, reverse }));
  return { length: path.length, forward, reverse };
}));
const fixtures = proposal ? await inspectSavedVillage(witness, reopened => {
  const { at } = housePositions(overlay, candidate.plan);
  for (const cell of proposal.roof) assert.equal(reopened.get(...at(cell.at)), BLOCK.WOOD);
  const shelf = reopened.pack5Layer.cell(at(proposal.shelf.at)), mount = reopened.manual14Layer.get(at(proposal.mountAt));
  assert.equal(shelf.variant, 'scholar-oak-stack');
  assert.deepEqual(mount.supports, [at(proposal.backingAt)]);
  assert.equal(reopened.get(...at(proposal.backingAt)), BLOCK.WOOD);
  return { shelf: shelf.anchor, mount: mount.at, backing: mount.supports[0], timberRoofCells: proposal.roof.length };
}) : null;
const stockEntrance = { canonicalId: id, anchor: candidate.plan.entrances[0], from: witness.access.from, openPortal: !proposal };
if (stagePath) await writeFile(stagePath, JSON.stringify({ scope, record: witness.record, street: paved }), { flag: 'wx' });
console.log(JSON.stringify({ builderHead, scope, id, title: blueprint.title, sourceVersion, origin, turns, link, stockEntrance,
  native, paving, retainedRoutes, ...(proposal ? { proposedVersion: proposal.version, fixtures } : {}), productionAdmitted: false }, null, 2));
