import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { discoverSettlementSite } from '../../src/civilization/site-discovery.mjs';
import { prepareHearthVillagePlacement, surveyHearthVillagePlot } from '../../src/civilization/village-plot.mjs';
import { WORLD_ASCENSION_AETHERWILDS_RELIC_GENERATOR, WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR,
  WORLD_ASCENSION_PEAKS_GENERATOR } from '../../src/environment-ground.mjs';
import { FourRegionWorld, fourRegionProfile } from '../../src/manual-biomes/profile-world.mjs';
import { Pack2LiveWorld } from '../../src/pack2-world.mjs';
import { privateRedwashPlacement } from '../../src/civilization/redwash-counter.mjs';
import { findVillageConnection } from '../../src/civilization/village-connection.mjs';
import { findVillageOasisWalk, surveyVillageOases } from './village-oasis-survey.mjs';
import { replaySavedVillageFishingShore, replayVillageOasis, replayVillageRoad, surveySavedVillageOases } from './village-plot-replay.mjs';

const [builder, ...options] = process.argv.slice(2);
const connectedGalleries = options[0] === '--connected-galleries';
const alphaProfile = connectedGalleries || options[0] === '--alpha-profile';
const [extensionPath, mode, stageFlag, ...extra] = alphaProfile ? [null, ...options.slice(1)] : options;
const stagePath = stageFlag?.startsWith('--stage=') && stageFlag.slice('--stage='.length);
assert.ok(builder && !extra.length && (alphaProfile ? mode === '--cohort-service' && stagePath :
  extensionPath && [undefined, '--cohort', '--cohort-service', '--fishing-source', '--same-world-shore'].includes(mode) &&
  (!stageFlag || mode === '--cohort-service' && stagePath)),
  'Pass pinned Builder followed by the original six-building fixture, or --alpha-profile or --connected-galleries followed by --cohort-service --stage=PATH');
const generator = connectedGalleries ? WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR :
  alphaProfile ? WORLD_ASCENSION_AETHERWILDS_RELIC_GENERATOR : WORLD_ASCENSION_PEAKS_GENERATOR;
const sourceHead = 'adcdef7351e4c18a0129c50624cad4f7889e828b';
const extensionSha256 = 'c873dd1374f13e92429fb89f6dc70804b00cffafe63fc8b5b12f9ec445462673';
const canonicalId = 'r1:house:desert:small:015', sourceVersion = '691d7d7e1fe302524fa500d5f71c9a0a4f19af5bdeef15dfd86a7575ff1a8c78';
const git = (...args) => execFileSync('git', args, { cwd: builder, encoding: 'utf8' }).trim();
const json = async path => JSON.parse(await readFile(path, 'utf8'));
const hash = value => createHash('sha256').update(value).digest('hex');
assert.equal(git('rev-parse', 'HEAD'), sourceHead);
assert.equal(git('status', '--porcelain'), '');
const original = alphaProfile ? null : await json(extensionPath);
let redwash;
if (original) {
  assert.equal(hash(original.record), extensionSha256);
  redwash = surveySavedVillageOases(original, privateRedwashPlacement.point);
  assert.equal(redwash.oases.length, 0);
  assert.ok(redwash.trials.some(trial => trial.state === 'source-refused'));
}

if (mode === '--same-world-shore') {
  const route = [[2596, 8, 509], [2596, 8, 508], [2596, 8, 507], [2596, 8, 506]];
  const shore = replaySavedVillageFishingShore(original, route, [2601, 6, 508]);
  const { source } = shore.fishingSource;
  assert.equal(source.seed, 180);
  assert.equal(source.generator, generator);
  assert.equal(source.units, 8);
  const report = JSON.stringify({ sourceHead, extensionSha256, ...shore, nativeSavePreserved: true }, null, 2);
  await new Promise(resolve => process.stdout.write(report + '\n', resolve));
  process.exit(0);
}

const load = file => import(pathToFileURL(resolve(builder, 'src/building-pool', file)));
const [{ openUnifiedBuildingCatalog }, { createPlacementContract, planBuildingPlacement },
  { buildHearthsDoorSuccessor, hearthsDoorCrossing }] = await Promise.all([
  load('unified/catalog.mjs'), load('unified/placement.mjs'), load('builder-b-hearths/session08-door-successors.mjs'),
]);
const catalog = await openUnifiedBuildingCatalog({ readJson: json });
async function readHouse(id, version) {
  const { blueprint, fixture } = await catalog.inspectPlacementSource(id, version);
  assert.equal(hash(JSON.stringify(blueprint)), version);
  assert.equal(fixture.qualification, 'provisional');
  assert.equal(await catalog.loadBlueprint(id, { settlement: 'village', version }), null);
  assert.equal(hash(await readFile(resolve(builder, 'docs/building-pool/unified', fixture.testedSite.evidence))),
    fixture.testedSite.evidenceSha256);
  return { contract: createPlacementContract(fixture.placement), overlay: buildHearthsDoorSuccessor(blueprint) };
}
const { contract, overlay } = await readHouse(canonicalId, sourceVersion);
const stableApproach = ({ approaches: [lane] }) => lane.slice(0, 3).every(([, feet]) => feet === lane[0][1]);
function coversColumn({ bounds: { min: [x0, , z0], max: [x1, , z1] } }, x, z) {
  return x >= x0 && x < x1 && z >= z0 && z < z1;
}

const seed = 42, world = new Pack2LiveWorld(new FourRegionWorld(seed, fourRegionProfile(seed, generator)));
const site = discoverSettlementSite(world, 2, -1);
assert.equal(site?.id, 'civ:surface-v1:42:2:-1');
const originalWorld = { base: world.save(), pack2: world.pack2Snapshot() };
const { candidate } = surveyHearthVillagePlot(world, site, contract, planBuildingPlacement, {
  radius: 32,
  acceptPlacement: stableApproach,
});
assert.ok(candidate);
const { plan, approaches: [approach] } = candidate;
assert.deepEqual(plan.origin, [2026, 14, -468]);
assert.ok(prepareHearthVillagePlacement(() => world, site, contract, planBuildingPlacement, candidate).ok);
const start = approach.at(-1);
const { searchDistance, trials, oases: [oasis] } = surveyVillageOases(world, start);
assert.deepEqual(oasis?.center, [2002, 7, -527]);
const walk = findVillageOasisWalk(world, site, start, oasis, (x, z) => coversColumn(plan, x, z));
assert.ok(walk);
const water = new Set(oasis.water.map(({ at: [x, , z] }) => x + ',' + z));
assert.ok(walk.route.every(([x, , z]) => !water.has(x + ',' + z)));
const firstPlot = { plan, overlay, approach };
let result;
if (mode === '--cohort' || mode === '--cohort-service') {
  const secondId = 'r1:house:desert:small:016', secondVersion = '79e083fd2342bf54a9c97452cbe8b031ac0e837e9d75b2662b1ddae211e7aef9';
  const secondSource = await readHouse(secondId, secondVersion);
  const protectedPath = new Set([...walk.route, ...approach].map(([x, , z]) => x + ',' + z));
  const reserved = (x, z) => protectedPath.has(x + ',' + z) || coversColumn(plan, x, z);
  let road;
  const second = surveyHearthVillagePlot(world, site, secondSource.contract, planBuildingPlacement, {
    radius: 48, centers: [site.center, [2026, 14, -420], [2074, 14, -468]], isReserved: reserved,
    acceptPlacement(candidate) {
      if (!stableApproach(candidate)) return false;
      const end = candidate.approaches[0].at(-1);
      const link = findVillageConnection(world, site, end, start, (x, z) => reserved(x, z) || coversColumn(candidate.plan, x, z));
      if (!link?.forward.ok || !link.reverse.ok) return false;
      road = link.route;
      return true;
    },
  });
  assert.ok(second.candidate && road);
  const { plan: otherPlan, approaches: [otherApproach] } = second.candidate;
  assert.deepEqual(otherPlan.origin, [1983, 10, -414]);
  assert.ok(prepareHearthVillagePlacement(() => world, site, secondSource.contract, planBuildingPlacement, second.candidate,
    { isReserved: reserved }).ok);
  assert.deepEqual(road[0], otherApproach.at(-1));
  assert.deepEqual(road.at(-1), start);
  assert.ok(road.slice(1, -1).every(([x, , z]) => !reserved(x, z) && !coversColumn(otherPlan, x, z)));
  const protectedOther = new Set(otherApproach.map(([x, , z]) => x + ',' + z));
  const roadReserved = (x, z) => reserved(x, z) || coversColumn(otherPlan, x, z) || protectedOther.has(x + ',' + z);
  let service;
  const stages = {};
  const capture = stagePath ? records => Object.assign(stages, records) : null;
  if (mode === '--cohort-service') {
    const { service: id } = privateRedwashPlacement;
    const version = 'dcd051ff6f13170ca43d229caecd41381a3ee0523fc66f7c98000eedd94f885b';
    const { blueprint, fixture } = await catalog.inspectPlacementSource(id, version);
    assert.equal(hash(JSON.stringify(blueprint)), version);
    assert.equal(fixture.qualification, 'provisional');
    assert.equal(await catalog.loadBlueprint(id, { settlement: 'village', version }), null);
    assert.equal(hash(await readFile(resolve(builder, 'docs/building-pool/unified', fixture.testedSite.evidence))),
      fixture.testedSite.evidenceSha256);
    const placement = createPlacementContract(fixture.placement);
    const roadIndex = Math.floor(road.length / 2), anchor = road[roadIndex];
    const occupiedRoad = new Set(road.map(([x, , z]) => x + ',' + z));
    const isReserved = (x, z) => roadReserved(x, z) || occupiedRoad.has(x + ',' + z) || water.has(x + ',' + z);
    let connection;
    const survey = surveyHearthVillagePlot(world, site, placement, planBuildingPlacement, {
      radius: 40, centers: [[2032, 10, -435], [2045, 10, -418], [2055, 10, -485],
        [2010, 9, -385], [1980, 10, -478], [2030, 10, -533]], isReserved, tradeApproach: true,
      acceptPlacement({ plan: servicePlan, approaches: [lane] }) {
        const link = findVillageConnection(world, site, anchor, lane.at(-1),
          (x, z) => isReserved(x, z) || coversColumn(servicePlan, x, z));
        if (!link?.forward.ok || !link.reverse.ok) return false;
        connection = link.route;
        return true;
      },
    });
    assert.ok(survey.candidate, JSON.stringify(survey.refusals));
    assert.deepEqual(survey.candidate.plan.origin, [2027, 13, -397]);
    assert.equal(survey.candidate.plan.turns, 1);
    assert.equal(connection.length, 83);
    const { traceTradeNavigation } = await import(pathToFileURL(resolve(builder, 'tools/building-pool/trace-trade-navigation.mjs')));
    service = { blueprint, candidate: survey.candidate, connections: [{ roadIndex, route: connection }],
      traceTradeNavigation, expectedNavigation: 355,
      prepare: getWorld => prepareHearthVillagePlacement(getWorld, site, placement, planBuildingPlacement, survey.candidate,
        { isReserved, tradeApproach: true }) };
  }
  const replay = await replayVillageRoad({ world, site, route: road, plots: [firstPlot,
    { plan: otherPlan, overlay: secondSource.overlay, approach: otherApproach }],
    reserved: roadReserved, doorCrossing: hearthsDoorCrossing, waterAccess: { route: walk.route, oasis }, service, capture });
  if (stagePath) {
    await writeFile(stagePath, JSON.stringify(stages) + '\n', { flag: 'wx' });
    assert.ok(stages.placement && stages.road && stages.service);
  }
  result = { secondPlot: { canonicalId: secondId, sourceVersion: secondVersion, origin: otherPlan.origin,
    approach: otherApproach, foundationCells: otherPlan.foundationCells }, road, replay,
    ...(alphaProfile ? { stageHashes: { placement: hash(stages.placement), road: hash(JSON.stringify(stages.road)),
      service: hash(stages.service.record) } } : {}) };
} else {
  result = { replay: await replayVillageOasis({ world, ...firstPlot, doorCrossing: hearthsDoorCrossing, route: walk.route, oasis,
    fishingSource: mode === '--fishing-source' }) };
}
assert.deepEqual({ base: world.save(), pack2: world.pack2Snapshot() }, originalWorld);
console.log(JSON.stringify({ sourceHead, generator, canonicalId, sourceVersion,
  ...(redwash ? { sixBuildingVillage: { site: privateRedwashPlacement.scope.site, point: privateRedwashPlacement.point,
    extensionSha256, searchDistance: redwash.searchDistance, trials: redwash.trials, naturalOases: 0, saveBytesPreserved: true } } : {}),
  candidate: { site, plot: plan.origin, foundationCells: plan.foundationCells, approach, searchDistance, trials, oasis: oasis.center,
    retainedWater: oasis.water.length, route: walk.route, ...result }, productionAdmitted: false }, null, 2));
