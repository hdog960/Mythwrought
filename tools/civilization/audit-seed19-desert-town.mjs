import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { discoverSettlementSite, readSettlementBearingColumn } from '../../src/civilization/site-discovery.mjs';
import { findVillageConnection } from '../../src/civilization/village-connection.mjs';
import { hearthPlotReservation, prepareHearthTownPlacement, surveyHearthTownPlot } from '../../src/civilization/village-plot.mjs';
import { canStepFromPaving, prepareTownRoad } from '../../src/civilization/village-road.mjs';
import { WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR as generator } from '../../src/environment-ground.mjs';
import { FourRegionWorld, fourRegionProfile } from '../../src/manual-biomes/profile-world.mjs';
import { Pack2LiveWorld } from '../../src/pack2-world.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';
import { replayVillageRoad } from './village-plot-replay.mjs';

const [builder, stageFlag, ...extra] = process.argv.slice(2);
const stagePath = stageFlag?.slice('--stage='.length);
assert.ok(builder && !extra.length && (!stageFlag || stageFlag.startsWith('--stage=') && stagePath),
  'Pass the pinned Builder checkout and optionally --stage=PATH.');
const load = file => import(pathToFileURL(resolve(builder, 'src/building-pool', file)));
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const [{ builderHead, inherited }, { createPlacementContract, planBuildingPlacement },
  { buildHearthsDoorSuccessor, hearthsDoorCrossing }] = await Promise.all([
  openPinnedBuilderSources(builder), load('unified/placement.mjs'), load('builder-b-hearths/session08-door-successors.mjs'),
]);
const seed = 19;
const world = new Pack2LiveWorld(new FourRegionWorld(seed, fourRegionProfile(seed, generator)));
const site = discoverSettlementSite(world, 3, 4);
assert.equal(site?.id, 'civ:surface-v1:19:3:4');
assert.equal(site.classification, 'town');
assert.equal(site.biome, 'desert');
const original = world.save();
const pins = [
  ['r1:house:desert:medium:011', '912ba45cad6d17792ed1cd0dfcfb7e36754c425335ee8650f6cc94a46eb7bcf4', [2781, 12, 3442], 2],
  ['r1:house:desert:medium:018', 'f19234c4a3b8a02add27c44b236ceefb8c8a87f24fe20a54b0080262e37dc3dd', [2739, 11, 3506], 3],
];
const plots = [], reservations = [], sources = [];
const reserved = (x, z) => reservations.some(contains => contains(x, z));
for (const [id, sourceVersion, origin, turns] of pins) {
  const { blueprint, fixture } = await inherited.inspectPlacementSource(id, sourceVersion);
  assert.equal(hash(JSON.stringify(blueprint)), sourceVersion);
  assert.equal(fixture.qualification, 'provisional');
  assert.equal(await inherited.loadBlueprint(id, { settlement: 'town', version: sourceVersion }), null);
  const bytes = await readFile(resolve(builder, 'docs/building-pool/unified', fixture.testedSite.evidence));
  assert.equal(hash(bytes), fixture.testedSite.evidenceSha256);
  const proof = JSON.parse(bytes).rows.find(row => row.canonicalId === id);
  assert.equal(proof.replay.snapshotSha256, fixture.testedSite.snapshotSha256);
  const contract = createPlacementContract(fixture.placement);
  const [w, , d] = contract.dimensions;
  const [width, depth] = turns % 2 ? [d, w] : [w, d];
  const center = [origin[0] + Math.floor(width / 2), origin[1], origin[2] + Math.floor(depth / 2)];
  const { candidate } = surveyHearthTownPlot(world, site, contract, planBuildingPlacement, {
    radius: 4, centers: [center], isReserved: reserved,
    acceptPlacement: ({ plan }) => plan.turns === turns && origin.every((value, i) => value === plan.origin[i]),
  });
  assert.ok(candidate);
  const checked = prepareHearthTownPlacement(() => world, site, contract, planBuildingPlacement, candidate, { isReserved: reserved });
  assert.ok(checked.ok, checked.reason);
  plots.push({ plan: candidate.plan, approach: candidate.approaches[0], overlay: buildHearthsDoorSuccessor(blueprint) });
  sources.push({ canonicalId: id, title: blueprint.title, sourceVersion, origin, turns, foundationCells: candidate.plan.foundationCells });
  reservations.push(hearthPlotReservation(candidate));
}
const [start, end] = plots.map(({ approach }) => approach.at(-1));
const natural = findVillageConnection(world, site, start, end, reserved);
assert.ok(natural?.forward.ok && natural.reverse.ok, 'The direct natural connection must remain walkable.');
assert.equal(prepareTownRoad(world, { site, route: natural.route, reserved }), null);
const endpoints = [start, end];
const avoidsExcessiveStep = (x, z) => {
  if (reserved(x, z)) return true;
  const nearby = endpoints.filter(([ex, , ez]) => Math.abs(ex - x) + Math.abs(ez - z) === 1);
  if (!nearby.length) return false;
  const column = readSettlementBearingColumn(world, x, z);
  return !column || column.water || nearby.some(([, feet]) => !canStepFromPaving(column.topY + 1, feet));
};
const paved = findVillageConnection(world, site, start, end, avoidsExcessiveStep);
assert.ok(paved?.forward.ok && paved.reverse.ok, 'The alternate connection must retain both natural approaches.');
const stages = {};
const replay = await replayVillageRoad({ world, site, plots, route: paved.route, reserved, prepareRoad: prepareTownRoad,
  doorCrossing: hearthsDoorCrossing, capture: records => Object.assign(stages, records) });
assert.deepEqual(world.save(), original);
if (stagePath) await writeFile(stagePath, JSON.stringify(stages) + '\n', { flag: 'wx' });
console.log(JSON.stringify({
  builderHead, generator, seed, site: site.id, sources,
  refusedNaturalLink: { positions: natural.route.length, first: natural.route.slice(0, 2), last: natural.route.slice(-2) },
  stageHashes: { placement: hash(stages.placement), road: hash(JSON.stringify(stages.road)) },
  replay, productionAdmitted: false,
}, null, 2));
