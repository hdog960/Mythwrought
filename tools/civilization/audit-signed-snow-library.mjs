import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { openVillagePlacementStage } from '../../src/civilization/placement-stage.mjs';
import { discoverSettlementSite } from '../../src/civilization/site-discovery.mjs';
import { findVillageConnection } from '../../src/civilization/village-connection.mjs';
import { hearthPlotReservation, prepareCityServicePlacement, surveyCityServicePlot } from '../../src/civilization/village-plot.mjs';
import { VILLAGE_ROAD_PAVING_ID } from '../../src/civilization/village-road.mjs';
import { prepareOriginalInstitution, verifyOriginalInstitution } from './original-institution-placement.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';
import { inspectSavedVillage, inspectSavedVillageStage, probeNaturalHearthEntrance, replayVillageExtension } from './village-plot-replay.mjs';

const [builder, streetsPath, flag, ...extra] = process.argv.slice(2);
const output = flag?.startsWith('--stage=') ? flag.slice('--stage='.length) : null;
assert.ok(builder && streetsPath && !extra.length && (!flag || output), 'Pass pinned Builder, the northern street bundle, and optionally --stage=PATH.');
const read = async path => JSON.parse(await readFile(path, 'utf8'));
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const load = path => import(pathToFileURL(resolve(builder, path)));
const evidence = new URL('../../docs/developer-checkpoints/evidence/2026-12-04/', import.meta.url);
const [{ inherited, builderHead }, { createPlacementContract, planBuildingPlacement }, { hearthsDoorCrossing },
  { records, scope }, streets, district, tavern, inn, shortlist] = await Promise.all([
  openPinnedBuilderSources(builder), load('src/building-pool/unified/placement.mjs'),
  load('src/building-pool/builder-b-hearths/session08-door-successors.mjs'), read(streetsPath),
  ...['v331-signed-snow-streets-native.json', 'v330-signed-snow-institutions-native.json', 'v330-signed-snow-tavern-native.json',
    'v331-signed-snow-inn-native.json', 'v327-seed19777-snow-city-survey.json'].map(name => read(new URL(name, evidence))),
]);
assert.deepEqual(scope, streets.scope);
assert.deepEqual(records.map(hash), streets.streets.map(({ stageSha256 }) => stageSha256));
const record = records.at(-1), expectedSourceSha256 = streets.streets.at(-1).stageSha256;
const { stage: previous } = openVillagePlacementStage(record, scope);
const world = await inspectSavedVillageStage(record, loaded => loaded);
const site = discoverSettlementSite(world, 7, 5), before = world.save();
assert.deepEqual(site, shortlist.site);
const { id, sourceVersion, origin, turns } = shortlist.selected.find(row => row.category === 'library');
const blueprint = await inherited.inspectBlueprint(id, sourceVersion);
assert.equal(hash(JSON.stringify(blueprint)), sourceVersion);
assert.equal(await inherited.loadBlueprint(id, { settlement: 'city', version: sourceVersion }), null);
const institution = prepareOriginalInstitution(blueprint, sourceVersion, createPlacementContract);
const { contract, overlay } = institution;
const routes = [district.link, tavern.link, inn.link];
const occupied = new Set([...before.edits, ...world.pack2Snapshot().cells, ...routes.flat()].map(([x, , z]) => x + ',' + z));
const reserved = (x, z) => occupied.has(x + ',' + z);
const [width, , depth] = contract.dimensions, [x, y, z] = origin;
const { candidate } = surveyCityServicePlot(world, site, contract, planBuildingPlacement, {
  centers: [[x + Math.floor(width / 2), y, z + Math.floor(depth / 2)]], radius: 2, stride: 2, isReserved: reserved,
  acceptPlacement(row) {
    return row.plan.turns === turns && row.plan.origin.every((coordinate, axis) => coordinate === origin[axis]) &&
      probeNaturalHearthEntrance(world, overlay, row, hearthsDoorCrossing);
  },
});
assert.ok(candidate);
const junction = [5484, 7, 4314], neighbor = [5484, 7, 4315], parcel = hearthPlotReservation(candidate);
assert.equal(world.get(junction[0], junction[1] - 1, junction[2]), VILLAGE_ROAD_PAVING_ID);
const connected = findVillageConnection(world, site, neighbor, candidate.approaches[0].at(-1), (x, z) => reserved(x, z) || parcel(x, z));
assert.ok(connected?.forward.ok && connected.reverse.ok);
const link = [junction, ...connected.route];
assert.equal(link.length, 193);
let witness;
const native = replayVillageExtension({ sourceFixture: { record }, expectedSourceSha256, seed: scope.seed, site,
  additions: [{ blueprint, contract, candidate, reserved, links: [{ route: link }] }], planBuildingPlacement,
  buildHearthsDoorSuccessor: () => overlay, hearthsDoorCrossing, preparePlot: prepareCityServicePlacement,
  extension: 'snow-signed-library', retainedRoutes: routes, measureStage: true, captureStage: value => { witness = value; } });
assert.equal(native.stage.sha256, '65393ad9df944f7c1a4cb915d4f92c3c7b890708109547cd38d417d02573d6fc');
const { stage } = openVillagePlacementStage(witness.record, scope);
assert.deepEqual(stage.before, previous.staged);
assert.deepEqual(stage.plots, [...previous.plots, { canonicalId: id, sourceVersion, origin, turns }]);
assert.deepEqual(world.save(), before);
const materials = await inspectSavedVillage(witness, reopened =>
  verifyOriginalInstitution(reopened, blueprint, institution, candidate.plan, hearthsDoorCrossing));
const stockEntrance = { canonicalId: id, anchor: candidate.plan.entrances[0], from: witness.access.from };
if (output) await writeFile(output, JSON.stringify({ ...witness, scope }), { flag: 'wx' });
console.log(JSON.stringify({ builderHead, scope, id, sourceVersion, origin, turns,
  link, stockEntrance, native, materials, saveSha256: hash(JSON.stringify(stage.staged)), productionAdmitted: false }, null, 2));
