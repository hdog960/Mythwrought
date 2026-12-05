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

const [builder, bundle, stageFlag, ...extra] = process.argv.slice(2);
const stagePath = stageFlag?.startsWith('--stage=') ? stageFlag.slice('--stage='.length) : null;
assert.ok(builder && bundle && !extra.length && (stageFlag === undefined || stagePath),
  'Pass the pinned Builder checkout, the exact Snow road bundle and optionally --stage=PATH');
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const parse = async path => JSON.parse(await readFile(path, 'utf8'));
const load = path => import(pathToFileURL(resolve(builder, path)));
const evidence = new URL('../../docs/developer-checkpoints/evidence/2026-12-04/', import.meta.url);
const [{ inherited, builderHead }, { createHearthFixtureContract }, { planBuildingPlacement }, { hearthsDoorCrossing },
  { paved, route }, cottage, { tavern }, predecessor] = await Promise.all([
  openPinnedBuilderSources(builder), load('tools/building-pool/fixture-placement-contracts.mjs'),
  load('src/building-pool/unified/placement.mjs'), load('src/building-pool/builder-b-hearths/session08-door-successors.mjs'),
  parse(bundle), parse(new URL('v311-snow-cottage-native.json', evidence)),
  parse(new URL('v312-snow-tavern-native.json', evidence)), parse(new URL('v313-snow-village-road-native.json', evidence)),
]);
assert.equal(hash(paved), predecessor.road.stage.sha256);
assert.deepEqual(route, predecessor.road.witness.connection.route);
const scope = villagePlacementStageScope(paved);
const { site } = predecessor, { seed } = scope;
const { stage: prior } = openVillagePlacementStage(paved, scope);
const id = 'r1:bathhouse:snow:small:001', { sourceVersion } = inherited.get(id);
const { blueprint } = await inherited.inspectPlacementSource(id, sourceVersion);
assert.equal(hash(JSON.stringify(blueprint)), sourceVersion);
assert.ok(blueprint.portals.every(portal => portal.passable) && blueprint.placements.every(cell => cell.role !== 'door'));
const overlay = { original: blueprint, staticPlacements: blueprint.placements, doors: [] };
const contract = createHearthFixtureContract(blueprint, { sourceVersion, turns: 0,
  maxFoundationCells: blueprint.placements.filter(cell => cell.role === 'foundation').length * 4 });
const retained = [hearthPlotReservation({ plan: cottage.plan, approaches: cottage.approach }),
  hearthPlotReservation({ plan: tavern.plan, approaches: [tavern.approach] })];
const street = new Set(route.map(([x, , z]) => x + ',' + z));
const reserved = (x, z) => street.has(x + ',' + z) || retained.some(check => check(x, z));
const origin = [-1838, 11, 477], [x, y, z] = origin, [width, , depth] = contract.dimensions;
let candidate, connected, extension;
const replay = replayVillageExtension({ sourceFixture: { record: paved }, expectedSourceSha256: predecessor.road.stage.sha256,
  seed, site, extension: 'snow-bathhouse', planBuildingPlacement, hearthsDoorCrossing,
  buildHearthsDoorSuccessor: () => overlay, measureStage: true, retainedRoutes: [route],
  captureStage: value => { extension = value; },
  additions(staged) {
    candidate = surveyHearthVillagePlot(staged, site, contract, planBuildingPlacement, {
      centers: [[x + Math.floor(width / 2), y, z + Math.floor(depth / 2)]],
      radius: 2, stride: 2, supportApproach: true, isReserved: reserved,
      acceptPlacement: ({ plan }) => plan.origin.every((value, axis) => value === origin[axis]),
    }).candidate;
    assert.ok(candidate);
    const bath = hearthPlotReservation(candidate);
    const connection = findVillageConnection(staged, site, tavern.approach.at(-1), candidate.approaches[0].at(-1),
      (x, z) => reserved(x, z) || bath(x, z));
    assert.ok(connection?.forward.ok && connection.reverse.ok);
    connected = connection.route;
    return [{ blueprint, contract, candidate, reserved, supportApproach: true, links: [connection] }];
  },
});
const { stage } = openVillagePlacementStage(extension.record, scope);
assert.deepEqual(stage.before, prior.staged);
assert.deepEqual(stage.staged.pack3, prior.staged.pack3);
assert.equal(stage.plots.length, 3);
assert.equal(connected.length, 78);
assert.equal(replay.buildings[0].walkableCellsChecked, blueprint.walkable.length);
if (stagePath) await writeFile(stagePath, JSON.stringify({ predecessor: paved, extension, approach: connected }), { flag: 'wx' });
console.log(JSON.stringify({ builderHead, scope, id, sourceVersion, title: blueprint.title, plan: candidate.plan,
  approach: candidate.approaches[0], approachFill: candidate.approachFill, route: connected,
  originalOpenPortals: blueprint.portals.length, priorRoofsExact: true, replay }, null, 2));
