import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { openVillagePlacementStage } from '../../src/civilization/placement-stage.mjs';
import { discoverSettlementSite } from '../../src/civilization/site-discovery.mjs';
import { findVillageConnection } from '../../src/civilization/village-connection.mjs';
import { hearthPlotReservation, prepareCityServicePlacement, prepareHearthCityPlacement, surveyCityServicePlot,
  surveyHearthCityPlot } from '../../src/civilization/village-plot.mjs';
import { VILLAGE_ROAD_PAVING_ID } from '../../src/civilization/village-road.mjs';
import { prepareOriginalInstitution, verifyOriginalInstitution } from './original-institution-placement.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';
import { inspectSavedVillage, inspectSavedVillageStage, probeNaturalHearthEntrance, replayVillageExtension } from './village-plot-replay.mjs';

const [builder, streetsPath, ...flags] = process.argv.slice(2);
const option = name => flags.find(flag => flag.startsWith(name + '='))?.slice(name.length + 1);
const output = option('--stage'), libraryPath = option('--after-library');
assert.ok(builder && streetsPath && flags.length === Number(Boolean(output)) + Number(Boolean(libraryPath)),
  'Pass pinned Builder, the northern street bundle, and optionally --after-library=PATH and --stage=PATH.');
const read = async path => JSON.parse(await readFile(path, 'utf8'));
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const load = path => import(pathToFileURL(resolve(builder, path)));
const evidence = new URL('../../docs/developer-checkpoints/evidence/2026-12-04/', import.meta.url);
const [{ inherited, builderHead }, { createPlacementContract, planBuildingPlacement }, { hearthsDoorCrossing }, { createHearthFixtureContract },
  { records, scope }, streets, district, tavern, inn, shortlist, library, libraryProof] = await Promise.all([
  openPinnedBuilderSources(builder), load('src/building-pool/unified/placement.mjs'),
  load('src/building-pool/builder-b-hearths/session08-door-successors.mjs'), load('tools/building-pool/fixture-placement-contracts.mjs'),
  read(streetsPath),
  ...['v331-signed-snow-streets-native.json', 'v330-signed-snow-institutions-native.json', 'v330-signed-snow-tavern-native.json',
    'v331-signed-snow-inn-native.json', 'v327-seed19777-snow-city-survey.json'].map(name => read(new URL(name, evidence))),
  libraryPath ? read(libraryPath) : null,
  libraryPath ? read(new URL('v331-signed-snow-library-native.json', evidence)) : null,
]);
assert.deepEqual(scope, streets.scope);
assert.deepEqual(records.map(hash), streets.streets.map(({ stageSha256 }) => stageSha256));
const record = library?.record ?? records.at(-1);
const expectedSourceSha256 = libraryProof?.native.stage.sha256 ?? streets.streets.at(-1).stageSha256;
assert.equal(hash(record), expectedSourceSha256);
const { stage: previous } = openVillagePlacementStage(record, scope);
const world = await inspectSavedVillageStage(record, loaded => loaded);
const site = discoverSettlementSite(world, 7, 5), before = world.save();
assert.deepEqual(site, shortlist.site);
const { id, sourceVersion, origin, turns } = shortlist.selected.find(row => row.category === (library ? 'farm-barn' : 'library'));
const { blueprint, fixture } = await inherited.inspectPlacementSource(id, sourceVersion);
assert.equal(hash(JSON.stringify(blueprint)), sourceVersion);
assert.equal(await inherited.loadBlueprint(id, { settlement: 'city', version: sourceVersion }), null);
const institution = library ? null : prepareOriginalInstitution(blueprint, sourceVersion, createPlacementContract);
const contract = institution?.contract ?? (fixture ? createPlacementContract(fixture.placement) : createHearthFixtureContract(blueprint, {
  sourceVersion, turns, maxFoundationCells: blueprint.placements.filter(cell => cell.role === 'foundation').length * 4,
}));
const overlay = institution?.overlay ?? { original: blueprint, staticPlacements: blueprint.placements, doors: [] };
if (library) assert.ok(blueprint.portals.every(portal => portal.passable) && blueprint.placements.every(cell => cell.role !== 'door'));
const routes = [district.link, tavern.link, inn.link, ...(libraryProof ? [libraryProof.link] : [])];
const occupied = new Set([...before.edits, ...world.pack2Snapshot().cells, ...routes.flat()].map(([x, , z]) => x + ',' + z));
const reserved = (x, z) => occupied.has(x + ',' + z);
const [width, , depth] = contract.dimensions, [x, y, z] = origin;
const survey = library ? surveyHearthCityPlot : surveyCityServicePlot;
const { candidate } = survey(world, site, contract, planBuildingPlacement, {
  centers: [[x + Math.floor(width / 2), y, z + Math.floor(depth / 2)]], radius: 2, stride: 2, isReserved: reserved,
  ...(library ? { supportApproach: true } : {}),
  acceptPlacement(row) {
    return row.plan.turns === turns && row.plan.origin.every((coordinate, axis) => coordinate === origin[axis]) &&
      probeNaturalHearthEntrance(world, overlay, row, hearthsDoorCrossing);
  },
});
assert.ok(candidate);
const junction = library ? [5347, 8, 4318] : [5484, 7, 4314];
const neighbor = library ? [5347, 8, 4319] : [5484, 7, 4315];
const parcel = hearthPlotReservation(candidate);
if (library) assert.ok(libraryProof.link.some(point => point.every((coordinate, axis) => coordinate === junction[axis])));
else assert.equal(world.get(junction[0], junction[1] - 1, junction[2]), VILLAGE_ROAD_PAVING_ID);
const connected = findVillageConnection(world, site, neighbor, candidate.approaches[0].at(-1), (x, z) => reserved(x, z) || parcel(x, z));
assert.ok(connected?.forward.ok && connected.reverse.ok);
const link = [junction, ...connected.route];
assert.equal(link.length, library ? 153 : 193);
let witness;
const native = replayVillageExtension({ sourceFixture: { record }, expectedSourceSha256, seed: scope.seed, site,
  additions: [{ blueprint, contract, candidate, reserved, links: [{ route: link }], ...(library ? { supportApproach: true } : {}) }],
  planBuildingPlacement, buildHearthsDoorSuccessor: () => overlay, hearthsDoorCrossing,
  preparePlot: library ? prepareHearthCityPlacement : prepareCityServicePlacement,
  extension: library ? 'snow-signed-farm-barn' : 'snow-signed-library', retainedRoutes: routes,
  measureStage: true, captureStage: value => { witness = value; } });
assert.equal(native.stage.sha256, library ? 'ac3b185e72fe76acf034388492f8f97f08b2b987e2cde0e381eb48c72aff2c15' :
  '65393ad9df944f7c1a4cb915d4f92c3c7b890708109547cd38d417d02573d6fc');
const { stage } = openVillagePlacementStage(witness.record, scope);
assert.deepEqual(stage.before, previous.staged);
assert.deepEqual(stage.plots, [...previous.plots, { canonicalId: id, sourceVersion, origin, turns }]);
assert.deepEqual(world.save(), before);
const materials = institution ? await inspectSavedVillage(witness, reopened =>
  verifyOriginalInstitution(reopened, blueprint, institution, candidate.plan, hearthsDoorCrossing)) : null;
const stockEntrance = { canonicalId: id, anchor: candidate.plan.entrances[0], from: witness.access.from, ...(library ? { openPortal: true } : {}) };
if (output) await writeFile(output, JSON.stringify({ ...witness, scope }), { flag: 'wx' });
console.log(JSON.stringify({ builderHead, scope, id, sourceVersion, origin, turns,
  ...(library ? { title: blueprint.title } : {}), link, stockEntrance, native, ...(materials ? { materials } : {}),
  saveSha256: hash(JSON.stringify(stage.staged)), productionAdmitted: false }, null, 2));
