import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { discoverSettlementSite } from '../../src/civilization/site-discovery.mjs';
import { findVillageConnection } from '../../src/civilization/village-connection.mjs';
import { findTownPavingRoute, surveyTownResidenceLayout } from '../../src/civilization/town-residence-layout.mjs';
import { hearthPlotReservation, prepareHearthTownPlacement, surveyHearthTownPlot } from '../../src/civilization/village-plot.mjs';
import { prepareTownRoad } from '../../src/civilization/village-road.mjs';
import { WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR as generator } from '../../src/environment-ground.mjs';
import { FourRegionWorld, fourRegionProfile } from '../../src/manual-biomes/profile-world.mjs';
import { Pack2LiveWorld } from '../../src/pack2-world.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';
import { connectTownService, hasDescendingApproaches, openTownService, townServiceCenters } from './town-service-survey.mjs';
import { replayVillageRoad } from './village-plot-replay.mjs';

const [builder, ...flags] = process.argv.slice(2);
const provisionHouse = flags.includes('--provision-house');
const market = provisionHouse || flags.includes('--market');
const generated = flags.includes('--generated-residences');
const stageFlag = flags.find(flag => flag.startsWith('--stage='));
const stagePath = stageFlag?.slice('--stage='.length);
assert.ok(builder && (!stageFlag || stagePath) && new Set(flags).size === flags.length &&
  flags.every(flag => [stageFlag, '--market', '--provision-house', '--generated-residences'].includes(flag)),
  'Pass the pinned Builder checkout. Add --generated-residences for site-led placement, --market or --provision-house to include services, and --stage=PATH to export.');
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
const residences = [];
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
  residences.push({ id, sourceVersion, blueprint, contract, origin, turns });
}
const layout = generated ? surveyTownResidenceLayout(world, site,
  residences.map(({ contract }) => contract), planBuildingPlacement) : null;
if (layout) assert.ok(layout.ok, JSON.stringify(layout.surveys));
for (const [index, { id, sourceVersion, blueprint, contract, origin, turns }] of residences.entries()) {
  const [w, , d] = contract.dimensions;
  const [width, depth] = turns % 2 ? [d, w] : [w, d];
  const center = [origin[0] + Math.floor(width / 2), origin[1], origin[2] + Math.floor(depth / 2)];
  const candidate = layout?.plots[index] ?? surveyHearthTownPlot(world, site, contract, planBuildingPlacement, {
    radius: 4, centers: [center], isReserved: reserved,
    acceptPlacement: ({ plan }) => plan.turns === turns && origin.every((value, i) => value === plan.origin[i]),
  }).candidate;
  assert.ok(candidate);
  const checked = prepareHearthTownPlacement(() => world, site, contract, planBuildingPlacement, candidate, { isReserved: reserved });
  assert.ok(checked.ok, checked.reason);
  plots.push({ plan: candidate.plan, approach: candidate.approaches[0], overlay: buildHearthsDoorSuccessor(blueprint) });
  sources.push({ canonicalId: id, title: blueprint.title, sourceVersion, origin: candidate.plan.origin,
    turns: candidate.plan.turns, foundationCells: candidate.plan.foundationCells });
  reservations.push(hearthPlotReservation(candidate));
}
const [start, end] = plots.map(({ approach }) => approach.at(-1));
const natural = layout?.links[0] ?? findVillageConnection(world, site, start, end, reserved);
assert.ok(natural?.forward.ok && natural.reverse.ok, 'The direct natural connection must remain walkable.');
if (!layout) assert.equal(prepareTownRoad(world, { site, route: natural.route, reserved }), null);
const paved = layout ? natural : findTownPavingRoute(world, site, start, end, reserved);
assert.ok(paved?.forward.ok && paved.reverse.ok, 'The alternate connection must retain both natural approaches.');
const roadCells = new Set(paved.route.map(([x, , z]) => x + ',' + z));
const roadReserved = (x, z) => reserved(x, z) || roadCells.has(x + ',' + z);
let service, extendService, provisionSurvey;
if (market) {
  const source = await openTownService({ builder, inherited, createPlacementContract },
    'r2:market-square:desert:medium:04', '24773dc5d7bb6dffa2fcc0d5332cf88555d07a05dd18af671bf8fbd7874abe38');
  const centers = layout ? townServiceCenters(site, paved.route) : [[2690, 12, 3413]];
  service = connectTownService({
    terrain: world, site, source, road: paved.route, centers, radius: layout ? 12 : 4, stride: layout ? 2 : undefined,
    isReserved: roadReserved, planBuildingPlacement, reserveApproaches: true,
    acceptApproaches: layout ? hasDescendingApproaches : undefined,
  });
  if (layout) assert.ok(service.candidate, JSON.stringify(service.refusals));
  else {
    assert.deepEqual(service.candidate?.plan.origin, [2671, 12, 3396]);
    assert.equal(service.candidate.plan.turns, 2);
  }
}
if (provisionHouse) {
  const source = await openTownService({ builder, inherited, createPlacementContract },
    'r2:butcher:desert:small:01', 'dcd051ff6f13170ca43d229caecd41381a3ee0523fc66f7c98000eedd94f885b');
  extendService = (terrain, prior) => {
    const plot = hearthPlotReservation(prior.candidate);
    const links = new Set(prior.connections.flatMap(({ route }) => route.map(([x, , z]) => x + ',' + z)));
    const centers = layout ? townServiceCenters(site, paved.route.slice(Math.floor(paved.route.length / 2))) :
      [[2729, 13, 3571]];
    const result = connectTownService({
      terrain, site, source, road: paved.route, centers, radius: layout ? 16 : 4, stride: layout ? 2 : undefined,
      isReserved: (x, z) => roadReserved(x, z) || plot(x, z) || links.has(x + ',' + z),
      planBuildingPlacement, reserveApproaches: true, acceptApproaches: layout ? hasDescendingApproaches : undefined,
    });
    if (layout) {
      assert.ok(result.candidate, JSON.stringify(result.refusals));
      provisionSurvey = { searchCenters: centers, attempts: result.attempts, refusals: result.refusals };
    } else {
      assert.deepEqual(result.candidate?.plan.origin, [2715, 13, 3556]);
      assert.equal(result.candidate.plan.turns, 1);
    }
    return result;
  };
}
const stages = {};
const replay = await replayVillageRoad({ world, site, plots, route: paved.route, reserved, prepareRoad: prepareTownRoad,
  doorCrossing: hearthsDoorCrossing, service, extendService, capture: records => Object.assign(stages, records) });
assert.deepEqual(world.save(), original);
if (stagePath) await writeFile(stagePath, JSON.stringify(stages) + '\n', { flag: 'wx' });
console.log(JSON.stringify({
  builderHead, generator, seed, site: site.id, sources,
  ...(layout ? { siteGeneratedLayout: { center: site.center, searchCenters: layout.centers, surveys: layout.surveys,
    walking: { positions: natural.route.length, forward: natural.forward, reverse: natural.reverse },
    ...(service ? { market: { searchCenters: townServiceCenters(site, paved.route),
      attempts: service.attempts, refusals: service.refusals } } : {}),
    ...(provisionSurvey ? { provision: provisionSurvey } : {}) } } :
    { refusedNaturalLink: { positions: natural.route.length, first: natural.route.slice(0, 2), last: natural.route.slice(-2) } }),
  stageHashes: { placement: hash(stages.placement), road: hash(JSON.stringify(stages.road)),
    ...(market ? { service: hash(stages.service.record) } : {}),
    ...(provisionHouse ? { secondService: hash(stages.secondService.record) } : {}) },
  replay, productionAdmitted: false,
}, null, 2));
