import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { discoverProceduralSettlementSite, discoverSettlementSite, readSettlementBearingColumn,
  settlementBiomeAt, surveyMountainSettlementAlternate } from '../../src/civilization/site-discovery.mjs';
import { surveyTownResidenceLayout } from '../../src/civilization/town-residence-layout.mjs';
import { hearthPlotReservation, prepareHearthTownPlacement } from '../../src/civilization/village-plot.mjs';
import { prepareTownRoad } from '../../src/civilization/village-road.mjs';
import { WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR, WORLD_ASCENSION_GLEAMSTEP_ECOLOGY_GENERATOR } from '../../src/environment-ground.mjs';
import { FourRegionWorld, fourRegionProfile } from '../../src/manual-biomes/profile-world.mjs';
import { Pack2LiveWorld } from '../../src/pack2-world.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';
import { connectTownService, hasDescendingApproaches, openTownService, townServiceCenters } from './town-service-survey.mjs';
import { replayTownRoadNetwork, replayVillageRoad } from './village-plot-replay.mjs';

const [builder, ...flags] = process.argv.slice(2);
const stageFlag = flags.find(flag => flag.startsWith('--stage='));
const stagePath = stageFlag?.slice('--stage='.length);
const provisionHouse = flags.includes('--provision-house');
const roadNetwork = flags.includes('--road-network');
const currentMountainTown = flags.includes('--v55-mountain-town');
const mountainFoothill = currentMountainTown || flags.includes('--mountain-foothill');
const temperateJeweler = flags.includes('--temperate-jeweler');
const rankMountainPlots = flags.includes('--rank-mountain-plots');
const mountainButcher = flags.includes('--mountain-butcher');
const mountainTailor = flags.includes('--mountain-tailor');
const mountainService = mountainButcher || mountainTailor;
assert.ok(builder && (!stageFlag || stagePath) && (!rankMountainPlots || currentMountainTown) && (!mountainService || rankMountainPlots && !(mountainButcher && mountainTailor)) && (!roadNetwork || provisionHouse || temperateJeweler) && new Set(flags).size === flags.length &&
  [currentMountainTown, flags.includes('--mountain-foothill'), provisionHouse, temperateJeweler].filter(Boolean).length <= 1 &&
  flags.every(flag => [stageFlag, '--provision-house', '--road-network', '--mountain-foothill', '--v55-mountain-town', '--temperate-jeweler', '--rank-mountain-plots', '--mountain-butcher', '--mountain-tailor'].includes(flag)),
  'Pass the pinned Builder checkout and choose at most one of --mountain-foothill, --v55-mountain-town, --provision-house or --temperate-jeweler.');
const load = file => import(pathToFileURL(resolve(builder, 'src/building-pool', file)));
const [{ builderHead, inherited, readSourceBlob }, { createPlacementContract, planBuildingPlacement },
  { buildHearthsDoorSuccessor, hearthsDoorCrossing }] = await Promise.all([
  openPinnedBuilderSources(builder), load('unified/placement.mjs'), load('builder-b-hearths/session08-door-successors.mjs'),
]);
const pins = mountainFoothill ? [
  ['r1:house:mountain:small:016', 'e447bb6f0de9743facd1fb2b43540a5cadee45ce51ba2efb3d26ac2529d21c6b'],
  ['r1:house:mountain:small:013', '198bfea2f9ed967a6ca5aae2333def7f1038257688db859838e7bf99222961da'],
] : temperateJeweler ? [
  ['r1:house:temperate:medium:015', 'a016cb6a9f1da45d9a0cd4880896dffbd9c9f4c9f8fc27908bf5d9d2662682eb'],
  ['r1:house:temperate:small:016', 'f92764ab8b901e96edb7f0f5835e2566e8fa87118edab4213685e8762e982ac7'],
  ...(roadNetwork ? [['r1:house:temperate:small:009', 'e4f0fa10104fe8f78bef2f4c31d0ddd94c8b8b95b4a3187f497e2ccbd201075d']] : []),
] : [
  ['r1:house:desert:medium:011', '912ba45cad6d17792ed1cd0dfcfb7e36754c425335ee8650f6cc94a46eb7bcf4'],
  ['r1:house:desert:small:015', '691d7d7e1fe302524fa500d5f71c9a0a4f19af5bdeef15dfd86a7575ff1a8c78'],
];
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
async function openResidence([id, version]) {
  const { blueprint, fixture } = await inherited.inspectPlacementSource(id, version);
  assert.equal(hash(JSON.stringify(blueprint)), version);
  assert.equal(fixture.qualification, 'provisional');
  assert.equal(await inherited.loadBlueprint(id, { settlement: 'town', version }), null);
  const native = readSourceBlob('docs/building-pool/unified/' + fixture.testedSite.evidence);
  assert.equal(hash(native), fixture.testedSite.evidenceSha256);
  assert.equal(JSON.parse(native).rows.find(row => row.canonicalId === id).replay.snapshotSha256,
    fixture.testedSite.snapshotSha256);
  return { blueprint, contract: createPlacementContract(fixture.placement) };
}
const sources = [];
for (let index = 0; index < pins.length; index += 2) {
  sources.push(...await Promise.all(pins.slice(index, index + 2).map(openResidence)));
}

const generator = currentMountainTown ? WORLD_ASCENSION_GLEAMSTEP_ECOLOGY_GENERATOR : WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR;
const seed = currentMountainTown ? -757 : mountainFoothill ? -2026 : temperateJeweler ? -743 : 42;
const world = new Pack2LiveWorld(new FourRegionWorld(seed, fourRegionProfile(seed, generator)));
const before = { base: world.save(), pack2: world.pack2Snapshot() };
const site = currentMountainTown ? discoverProceduralSettlementSite(world, 1, -1) :
  mountainFoothill ? surveyMountainSettlementAlternate(world, 0, 10) :
  temperateJeweler ? discoverSettlementSite(world, 2, 0) : discoverSettlementSite(world, 4, 4);
assert.equal(site?.classification, 'town');
assert.equal(site.biome, mountainFoothill ? 'mountain' : temperateJeweler ? 'temperate' : 'desert');
if (mountainFoothill) assert.deepEqual(site.center, currentMountainTown ? [1201, 10, -314] : [264, 10, 7944]);
const plotSamples = new Map(), rankedCenters = new Map();
function rankNativeFootprints(contract) {
  const [width, , depth] = contract.dimensions;
  const [cx, cy, cz] = site.center;
  const reach = site.radius * 5, stride = 16;
  const ranked = [];
  const sample = (x, z) => {
    const key = x + ',' + z;
    if (!plotSamples.has(key)) {
      plotSamples.set(key, settlementBiomeAt(x, z, seed) === site.biome ? readSettlementBearingColumn(world, x, z) : null);
    }
    return plotSamples.get(key);
  };
  const foundations = contract.foundations;
  const extrema = [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) =>
    foundations.reduce((best, next) => a * next[0] + b * next[1] > a * best[0] + b * best[1] ? next : best));
  const shapes = contract.orientations.map(turns => {
    const [w, d] = turns % 2 ? [depth, width] : [width, depth];
    const contacts = extrema.map(([x, z]) => {
      const [a, b] = [[x, z], [depth - 1 - z, x], [width - 1 - x, depth - 1 - z], [z, width - 1 - x]][turns];
      return [a - Math.floor(w / 2), b - Math.floor(d / 2)];
    });
    return contacts;
  });
  for (let dz = -reach; dz <= reach; dz += stride) {
    for (let dx = -reach; dx <= reach; dx += stride) {
      const x = cx + dx, z = cz + dz;
      const center = sample(x, z);
      if (!center || center.water) continue;
      let relief = Infinity;
      for (const contacts of shapes) {
        const bearing = [center, ...contacts.map(([a, b]) => sample(x + a, z + b))];
        if (!bearing.every(point => point && !point.water)) continue;
        const heights = bearing.map(point => point.topY);
        relief = Math.min(relief, Math.max(...heights) - Math.min(...heights));
      }
      if (Number.isFinite(relief)) ranked.push({ center: [x, cy, z], relief, distance: Math.abs(dx) + Math.abs(dz) });
    }
  }
  const centers = ranked.sort((a, b) => a.relief - b.relief || a.distance - b.distance).slice(0, 8).map(row => row.center);
  rankedCenters.set(contract.canonicalId, centers);
  return centers;
}
const layout = surveyTownResidenceLayout(world, site, sources.map(({ contract }) => contract), planBuildingPlacement,
  { supportApproach: true, ...(rankMountainPlots ? { plotCenters: rankNativeFootprints } : {}) });
if (!layout.ok && currentMountainTown) {
  assert.deepEqual({ base: world.save(), pack2: world.pack2Snapshot() }, before);
  const report = JSON.stringify({ builderHead, generator, seed, site: site.id, center: site.center,
    ...layout, ...(rankMountainPlots ? { rankedCenters: Object.fromEntries(rankedCenters), observedColumns: plotSamples.size } : {}),
    productionAdmitted: false, originalSavePreserved: true }, null, 2);
  await new Promise(resolve => process.stdout.write(report + '\n', resolve));
  process.exit(1);
}
assert.ok(layout.ok, JSON.stringify(layout.surveys));

const reservations = layout.plots.map(hearthPlotReservation);
const plots = layout.plots.map((candidate, index) => {
  const { blueprint, contract } = sources[index];
  const isReserved = (x, z) => reservations.some((check, other) => index !== other && check(x, z));
  const checked = prepareHearthTownPlacement(() => world, site, contract, planBuildingPlacement, candidate,
    { isReserved, supportApproach: true });
  assert.ok(checked.ok && checked.recheck().ok);
  const { plan, approaches, approachFill } = candidate;
  return { plan, approach: approaches[0], approachFill, overlay: buildHearthsDoorSuccessor(blueprint) };
});

const stages = {};
const residenceRoutes = layout.links.map(({ route }) => route);
const [route] = residenceRoutes;
const reserved = (x, z) => reservations.some(check => check(x, z));
let service, centers;
if (provisionHouse || temperateJeweler || mountainService) {
  let pin = ['r2:butcher:desert:small:01', 'dcd051ff6f13170ca43d229caecd41381a3ee0523fc66f7c98000eedd94f885b'];
  if (temperateJeweler) pin = ['r2:jeweler:temperate:large:04', '094fbb7d616b5d7451a1ada86973a271a245551142e60d910e87848c374ed5ed'];
  if (mountainButcher) pin = ['r2:butcher:mountain:medium:01', 'dc3373dbcd1268021da85c0bfb4bf01f0d459149338d5470cd0f8564933303e9'];
  if (mountainTailor) pin = ['r2:tailor:mountain:medium:01', '7fab3091f79d3946e1f8f7dfd081ffdbd471f2bba7184e91c9f17f424dea788b'];
  const source = await openTownService({ builder, inherited, createPlacementContract }, ...pin);
  centers = mountainService ? rankNativeFootprints(source.contract) : townServiceCenters(site, route);
  const roadCells = new Set(residenceRoutes.flat().map(([x, , z]) => x + ',' + z));
  service = connectTownService({ terrain: world, site, source, road: route, centers, radius: temperateJeweler ? 20 : 16, stride: 2,
    isReserved: (x, z) => reserved(x, z) || roadCells.has(x + ',' + z), planBuildingPlacement,
    reserveApproaches: true, ...(provisionHouse ? { acceptApproaches: hasDescendingApproaches } : {}) });
  if (mountainService && !service.candidate) {
    assert.deepEqual({ base: world.save(), pack2: world.pack2Snapshot() }, before);
    const report = JSON.stringify({ builderHead, generator, seed, site: site.id,
      stagedResidentialPlots: plots.map(plot => plot.plan.canonicalId),
      service: source.contract.canonicalId, centers, attempts: service.attempts, refusals: service.refusals,
      originalSavePreserved: true, productionAdmitted: false }, null, 2);
    await new Promise(resolve => process.stdout.write(report + '\n', resolve));
    process.exit(1);
  }
  assert.ok(service.candidate, JSON.stringify(service.refusals));
}
const supportedCohort = temperateJeweler && roadNetwork ? { planBuildingPlacement,
  plots: layout.plots.map((candidate, i) => ({ candidate, contract: sources[i].contract })) } : undefined;
const replay = await replayVillageRoad({ world, plots, site, route, reserved, prepareRoad: prepareTownRoad,
  doorCrossing: hearthsDoorCrossing, service, supportedCohort, capture: records => Object.assign(stages, records) });
const serviceReserved = roadNetwork ? hearthPlotReservation(service.candidate) : null;
let network;
if (roadNetwork) {
  const routes = [...residenceRoutes, ...service.connections.map(link => link.route)];
  network = await replayTownRoadNetwork({ sourceRecord: stages.placement, site,
    plots: plots.map(plot => plot.plan), routes, service,
    reserved: (x, z) => reserved(x, z) || serviceReserved(x, z),
    capture: record => { stages.roadNetwork = record; }, captureService: records => Object.assign(stages, records),
  });
  stages.road.routes = routes;
}
assert.deepEqual({ base: world.save(), pack2: world.pack2Snapshot() }, before);
if (stagePath) await writeFile(stagePath, JSON.stringify(stages) + '\n', { flag: 'wx' });
console.log(JSON.stringify({ builderHead, generator, seed, site: site.id, center: site.center,
  surveys: layout.surveys, sources: plots.map(({ plan, approachFill }) => ({
    canonicalId: plan.canonicalId, sourceVersion: plan.sourceVersion, origin: plan.origin, turns: plan.turns, approachFill,
  })), stageHashes: { placement: hash(stages.placement), road: hash(JSON.stringify(stages.road)),
    ...(service ? { service: hash(stages.service.record) } : {}) },
  ...(service ? { [mountainService ? 'mountainServiceSurvey' : provisionHouse ? 'provisionSurvey' : 'jewelerSurvey']: { centers, attempts: service.attempts, refusals: service.refusals } } : {}),
  replay, ...(network ? { network } : {}), ...(rankMountainPlots ? { rankedCenters: Object.fromEntries(rankedCenters), observedColumns: plotSamples.size } : {}),
  productionAdmitted: false, originalSavePreserved: true }, null, 2));
