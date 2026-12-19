import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { openVillagePlacementStage, villagePlacementStageScope } from '../../src/civilization/placement-stage.mjs';
import { findVillageConnection } from '../../src/civilization/village-connection.mjs';
import { hearthPlotReservation, surveyHearthVillagePlot } from '../../src/civilization/village-plot.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';
import { replayVillageExtension } from './village-plot-replay.mjs';

const [builder, bundle, ...flags] = process.argv.slice(2);
const flag = name => flags.find(value => value.startsWith(name + '='))?.slice(name.length + 1);
const stagePath = flag('--stage'), bathsPath = flag('--after-bathhouse'), barnPath = flag('--after-barn'), stablePath = flag('--after-stable');
assert.ok(builder && bundle && flags.length === [stagePath, bathsPath, barnPath, stablePath].filter(Boolean).length &&
  (!barnPath || bathsPath) && (!stablePath || barnPath),
  'Pass pinned Builder and the Snow road bundle with optional --stage=PATH, --after-bathhouse=PATH, --after-barn=PATH and --after-stable=PATH');
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const parse = async path => JSON.parse(await readFile(path, 'utf8'));
const load = path => import(pathToFileURL(resolve(builder, path)));
const evidence = new URL('../../docs/developer-checkpoints/evidence/2026-12-04/', import.meta.url);
const [{ inherited, builderHead }, { createHearthFixtureContract }, { planBuildingPlacement }, { hearthsDoorCrossing },
  { paved, route }, cottage, { tavern }, predecessor, previous] = await Promise.all([
  openPinnedBuilderSources(builder), load('tools/building-pool/fixture-placement-contracts.mjs'),
  load('src/building-pool/unified/placement.mjs'), load('src/building-pool/builder-b-hearths/session08-door-successors.mjs'),
  parse(bundle), parse(new URL('v311-snow-cottage-native.json', evidence)),
  parse(new URL('v312-snow-tavern-native.json', evidence)), parse(new URL('v313-snow-village-road-native.json', evidence)),
  Promise.all([
    { path: bathsPath, name: 'v315-snow-bathhouse-native.json' },
    { path: barnPath, name: 'v315-snow-farm-barn-native.json' },
    { path: stablePath, name: 'v315-snow-stable-native.json' },
  ].filter(row => row.path).map(async ({ path, name }) => {
    const [bundle, proof] = await Promise.all([parse(path), parse(new URL(name, evidence))]);
    return { bundle, proof };
  })),
]);
assert.equal(hash(paved), predecessor.road.stage.sha256);
assert.deepEqual(route, predecessor.road.witness.connection.route);
const scope = villagePlacementStageScope(paved);
const { site } = predecessor, { seed } = scope;
let sourceRecord = paved, expectedSourceSha256 = predecessor.road.stage.sha256;
for (const { bundle, proof } of previous) {
  assert.equal(bundle.predecessor, sourceRecord);
  assert.deepEqual(bundle.approach, proof.route);
  sourceRecord = bundle.extension.record;
  expectedSourceSha256 = proof.replay.stage.sha256;
  assert.equal(hash(sourceRecord), expectedSourceSha256);
}
const { stage: prior } = openVillagePlacementStage(sourceRecord, scope);
const { id, extensionId, origin, junction, length } = [
  { id: 'r1:bathhouse:snow:small:001', extensionId: 'snow-bathhouse', origin: [-1838, 11, 477],
    junction: tavern.approach.at(-1), length: 78 },
  { id: 'r1:farm-barn:snow:small:001', extensionId: 'snow-farm-barn', origin: [-1830, 8, 524],
    junction: [-1836, 9, 457], length: 115 },
  { id: 'r1:stable:snow:small:004', extensionId: 'snow-stable', origin: [-1841, 10, 621],
    junction: [-1822, 7, 519], length: 124 },
  { id: 'r1:greenhouse:snow:small:001', extensionId: 'snow-greenhouse', origin: [-1837, 10, 653],
    junction: [-1832, 8, 616], length: 49 },
][previous.length];
const { sourceVersion } = inherited.get(id);
const { blueprint } = await inherited.inspectPlacementSource(id, sourceVersion);
assert.equal(hash(JSON.stringify(blueprint)), sourceVersion);
assert.ok(blueprint.portals.every(portal => portal.passable) && blueprint.placements.every(cell => cell.role !== 'door'));
const overlay = { original: blueprint, staticPlacements: blueprint.placements, doors: [] };
const contract = createHearthFixtureContract(blueprint, { sourceVersion, turns: 0,
  maxFoundationCells: blueprint.placements.filter(cell => cell.role === 'foundation').length * 4 });
const retained = [hearthPlotReservation({ plan: cottage.plan, approaches: cottage.approach }),
  hearthPlotReservation({ plan: tavern.plan, approaches: [tavern.approach] }),
  ...previous.map(({ proof }) => hearthPlotReservation({ plan: proof.plan, approaches: [proof.approach] }))];
const street = new Set(route.map(([x, , z]) => x + ',' + z));
const occupied = (x, z) => street.has(x + ',' + z) || retained.some(check => check(x, z));
const trails = previous.map(({ bundle }) => bundle.approach);
const trailCells = trails.flat();
const footpath = new Set(trailCells.map(([x, , z]) => x + ',' + z));
const reserved = (x, z) => occupied(x, z) || footpath.has(x + ',' + z);
const [x, y, z] = origin, [width, , depth] = contract.dimensions;
if (previous.length) assert.ok(trailCells.some(point => point.every((value, axis) => value === junction[axis])));
let candidate, connected, extension;
const replay = replayVillageExtension({ sourceFixture: { record: sourceRecord }, expectedSourceSha256,
  seed, site, extension: extensionId, planBuildingPlacement, hearthsDoorCrossing,
  buildHearthsDoorSuccessor: () => overlay, measureStage: true, retainedRoutes: [route, ...trails],
  captureStage: value => { extension = value; },
  additions(staged) {
    candidate = surveyHearthVillagePlot(staged, site, contract, planBuildingPlacement, {
      centers: [[x + Math.floor(width / 2), y, z + Math.floor(depth / 2)]],
      radius: 2, stride: 2, supportApproach: true, isReserved: reserved,
      acceptPlacement: ({ plan }) => plan.origin.every((value, axis) => value === origin[axis]),
    }).candidate;
    assert.ok(candidate);
    const parcel = hearthPlotReservation(candidate);
    const connection = findVillageConnection(staged, site, junction, candidate.approaches[0].at(-1),
      (x, z) => occupied(x, z) || parcel(x, z));
    assert.ok(connection?.forward.ok && connection.reverse.ok);
    connected = connection.route;
    return [{ blueprint, contract, candidate, reserved, supportApproach: true, links: [connection] }];
  },
});
const { stage } = openVillagePlacementStage(extension.record, scope);
assert.deepEqual(stage.before, prior.staged);
assert.deepEqual(stage.staged.pack3, prior.staged.pack3);
assert.equal(stage.plots.length, previous.length + 3);
assert.equal(connected.length, length);
assert.equal(replay.buildings[0].walkableCellsChecked, blueprint.walkable.length);
if (stagePath) await writeFile(stagePath, JSON.stringify({ predecessor: sourceRecord, extension, approach: connected }), { flag: 'wx' });
console.log(JSON.stringify({ builderHead, scope, id, sourceVersion, title: blueprint.title, plan: candidate.plan,
  approach: candidate.approaches[0], approachFill: candidate.approachFill, route: connected,
  originalOpenPortals: blueprint.portals.length, priorRoofsExact: true, replay }, null, 2));
