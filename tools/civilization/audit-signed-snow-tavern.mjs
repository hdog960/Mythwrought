import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { openVillagePlacementStage } from '../../src/civilization/placement-stage.mjs';
import { discoverSettlementSite } from '../../src/civilization/site-discovery.mjs';
import { findVillageConnection } from '../../src/civilization/village-connection.mjs';
import { hearthPlotReservation, prepareHearthCityPlacement, surveyHearthCityPlot } from '../../src/civilization/village-plot.mjs';
import { VILLAGE_ROAD_PAVING_ID } from '../../src/civilization/village-road.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';
import { inspectSavedVillageStage, probeNaturalHearthEntrance, replayVillageExtension } from './village-plot-replay.mjs';

const [builder, districtPath, ...flags] = process.argv.slice(2);
const option = name => flags.find(flag => flag.startsWith(name + '='))?.slice(name.length + 1);
const output = option('--stage'), tavernPath = option('--after-tavern');
assert.ok(builder && districtPath && flags.length === Number(Boolean(output)) + Number(Boolean(tavernPath)),
  'Pass pinned Builder, the signed two-institution district, and optionally --after-tavern=PATH and --stage=PATH.');
const read = async path => JSON.parse(await readFile(path, 'utf8'));
const load = path => import(pathToFileURL(resolve(builder, path)));
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const evidence = new URL('../../docs/developer-checkpoints/evidence/2026-12-04/', import.meta.url);
const [{ inherited, builderHead }, { createPlacementContract, planBuildingPlacement }, { createHearthFixtureContract },
  { buildHearthsDoorSuccessor, hearthsDoorCrossing }, { paved }, district, shortlist, tavern, tavernEvidence] = await Promise.all([
  openPinnedBuilderSources(builder), load('src/building-pool/unified/placement.mjs'),
  load('tools/building-pool/fixture-placement-contracts.mjs'), load('src/building-pool/builder-b-hearths/session08-door-successors.mjs'),
  read(districtPath), read(new URL('v330-signed-snow-institutions-native.json', evidence)),
  read(new URL('v327-seed19777-snow-city-survey.json', evidence)),
  tavernPath ? read(tavernPath) : null,
  tavernPath ? read(new URL('v330-signed-snow-tavern-native.json', evidence)) : null,
]);
assert.equal(hash(paved), district.native.paved.stageSha256);
const { scope } = district;
const record = tavern?.record ?? paved;
const expectedSourceSha256 = tavernEvidence?.native.stage.sha256 ?? district.native.paved.stageSha256;
const retainedRoutes = tavernEvidence ? [district.link, tavernEvidence.link] : [district.link];
assert.equal(hash(record), expectedSourceSha256);
const { stage: previous } = openVillagePlacementStage(record, scope);
const world = await inspectSavedVillageStage(record, loaded => loaded);
const site = discoverSettlementSite(world, 7, 5), before = world.save();
assert.deepEqual(site, shortlist.site);
const { id, sourceVersion, origin, turns } = shortlist.selected.find(row => row.category === (tavern ? 'inn' : 'tavern'));
const { blueprint, fixture } = await inherited.inspectPlacementSource(id, sourceVersion);
assert.equal(hash(JSON.stringify(blueprint)), sourceVersion);
assert.equal(await inherited.loadBlueprint(id, { settlement: 'city', version: sourceVersion }), null);
const overlay = buildHearthsDoorSuccessor(blueprint);
const contract = fixture ? createPlacementContract(fixture.placement) : createHearthFixtureContract(blueprint, {
  sourceVersion, turns, maxFoundationCells: blueprint.placements.filter(row => row.role === 'foundation').length * 4,
});
const occupied = new Set([...before.edits, ...world.pack2Snapshot().cells, ...retainedRoutes.flat()].map(([x, , z]) => x + ',' + z));
const reserved = (x, z) => occupied.has(x + ',' + z);
const [width, , depth] = contract.dimensions, [x, y, z] = origin;
const { candidate } = surveyHearthCityPlot(world, site, contract, planBuildingPlacement, {
  centers: [[x + Math.floor(width / 2), y, z + Math.floor(depth / 2)]], radius: 2, stride: 2,
  supportApproach: true, isReserved: reserved,
  acceptPlacement(row) {
    return row.plan.turns === turns && row.plan.origin.every((coordinate, axis) => coordinate === origin[axis]) &&
      probeNaturalHearthEntrance(world, overlay, row, hearthsDoorCrossing);
  },
});
assert.ok(candidate);
const junction = tavern ? [5620, 8, 4306] : [5716, 11, 4327];
const neighbor = tavern ? [5619, 8, 4306] : [5715, 11, 4327];
if (tavern) assert.deepEqual(tavernEvidence.link.at(-1), junction);
else assert.equal(world.get(junction[0], junction[1] - 1, junction[2]), VILLAGE_ROAD_PAVING_ID);
const parcel = hearthPlotReservation(candidate);
const path = findVillageConnection(world, site, neighbor, candidate.approaches[0].at(-1), (x, z) => reserved(x, z) || parcel(x, z));
assert.ok(path?.forward.ok && path.reverse.ok);
const link = [junction, ...path.route];
assert.equal(link.length, tavern ? 150 : 118);
let witness;
const native = replayVillageExtension({ sourceFixture: { record }, expectedSourceSha256, seed: scope.seed, site,
  additions: [{ blueprint, contract, candidate, reserved, links: [{ route: link }], supportApproach: true }],
  planBuildingPlacement, buildHearthsDoorSuccessor: () => overlay, hearthsDoorCrossing, preparePlot: prepareHearthCityPlacement,
  extension: tavern ? 'snow-signed-inn' : 'snow-signed-tavern', retainedRoutes, measureStage: true, captureStage: value => { witness = value; } });
assert.equal(native.stage.sha256, tavern ? 'f39dfbded773182acf7def54771567d95f4510ca465fab762d37a0925350c8a2' :
  '506306d7086d3685dd5c20caaf1a4f9236ad34670ad8310e8de680e1a3ca3420');
const { stage } = openVillagePlacementStage(witness.record, scope);
assert.deepEqual(stage.before, previous.staged);
assert.deepEqual(stage.plots, [...previous.plots, { canonicalId: id, sourceVersion, origin, turns }]);
assert.deepEqual(world.save(), before);
const stockEntrance = { canonicalId: id, anchor: candidate.plan.entrances[0], from: witness.access.from };
if (output) await writeFile(output, JSON.stringify(witness), { flag: 'wx' });
console.log(JSON.stringify({ builderHead, scope, id, title: blueprint.title, sourceVersion, origin, turns, link, stockEntrance, native,
  ...(tavern ? { sourceSha256: expectedSourceSha256 } : { pavedSourceSha256: expectedSourceSha256 }),
  saveSha256: hash(JSON.stringify(stage.staged)), productionAdmitted: false }, null, 2));
