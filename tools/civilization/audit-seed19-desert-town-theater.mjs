import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { hearthPlotReservation, prepareHearthTownPlacement } from '../../src/civilization/village-plot.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';
import { connectTownService, openTownService } from './town-service-survey.mjs';
import { replayVillageExtension } from './village-plot-replay.mjs';

const [builder, fixturePath, residencePath, secondResidencePath, ...flags] = process.argv.slice(2);
const stageFlag = flags.find(flag => flag.startsWith('--stage='));
const stagePath = stageFlag?.slice('--stage='.length);
const theaterFlag = flags.find(flag => flag.startsWith('--after-theater='));
const theaterPath = theaterFlag?.slice('--after-theater='.length);
assert.ok(builder && fixturePath && residencePath && secondResidencePath && (!stageFlag || stagePath) &&
  (!theaterFlag || theaterPath) && new Set(flags).size === flags.length && flags.every(flag => flag === stageFlag || flag === theaterFlag),
  'Pass pinned Builder, the seed-19 provision town stage and both residences. Use --after-theater=PATH to add the Temple and --stage=PATH to export.');
const evidence = file => new URL('../../docs/developer-checkpoints/evidence/2026-12-04/' + file, import.meta.url);
const parse = async file => JSON.parse(await readFile(file, 'utf8'));
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const load = file => import(pathToFileURL(resolve(builder, 'src/building-pool', file)));
const [{ builderHead, inherited }, bundle, first, second, qualification, firstEvidence, secondEvidence,
  { createPlacementContract, planBuildingPlacement }, theater, theaterEvidence] = await Promise.all([
  openPinnedBuilderSources(builder), parse(fixturePath), parse(residencePath), parse(secondResidencePath),
  parse(evidence('civ-v45-seed19-desert-town-provision-native.json')),
  parse(evidence('civ-v45-seed19-desert-town-residence-native.json')),
  parse(evidence('civ-v45-seed19-desert-town-second-residence-native.json')), load('unified/placement.mjs'),
  theaterPath ? parse(theaterPath) : null,
  theaterPath ? parse(evidence('civ-v45-seed19-desert-town-theater-native.json')) : null,
]);
const { seed, generator, stageHashes } = qualification;
const { site, buildings, connection: { route: road } } = bundle.road;
assert.equal(builderHead, qualification.builderHead);
assert.equal(site.id, qualification.site);
assert.equal(hash(bundle.placement), stageHashes.placement);
assert.equal(hash(JSON.stringify(bundle.road)), stageHashes.road);
assert.equal(hash(bundle.service.record), stageHashes.service);
assert.equal(hash(bundle.secondService.record), stageHashes.secondService);
for (const [stage, proof] of [[first, firstEvidence], [second, secondEvidence]]) {
  assert.equal(hash(stage.record), proof.replay.stage.sha256);
  assert.equal(stage.neighborhood.length, 1);
  const { plan, routes } = stage.neighborhood[0];
  assert.equal(plan.canonicalId, proof.canonicalId);
  assert.deepEqual(plan.origin, proof.origin);
  assert.equal(routes[0].length, proof.replay.buildings[0].links[0].forward.reached);
}
if (theater) {
  assert.equal(hash(theater.record), theaterEvidence.replay.stage.sha256);
  assert.equal(theater.builds.length, 1);
  const { candidate: { plan } } = theater.builds[0];
  assert.equal(plan.canonicalId, theaterEvidence.canonicalId);
  assert.deepEqual(plan.origin, theaterEvidence.origin);
  assert.deepEqual(theaterEvidence.theaterRoutes.map(route => route.length),
    theaterEvidence.replay.buildings[0].links.map(({ forward }) => forward.reached));
}
const [canonicalId, sourceVersion, origin, turns, center] = theater ? [
  'r2:temple:desert:small:03', 'd5e3680e2e4f388ac9e639deddfb076de5eea070258547847331330bea515ff0',
  [2737, 11, 3610], 1, [2755, 11, 3628],
] : [
  'r2:theater:desert:small:01', 'd7bb48c36fb0d6ddcd626468380217b9741044378cda9f87a2831b3257ba1cc4',
  [2694, 11, 3497], 2, [2710, 11, 3513],
];
const source = await openTownService({ builder, inherited, createPlacementContract }, canonicalId, sourceVersion);

const retainedRoutes = [road, ...[qualification.replay.service, qualification.replay.extension]
  .flatMap(({ connection, otherLinks }) => [connection, ...otherLinks.map(link => link.connection)]),
  ...[first, second].flatMap(stage => stage.neighborhood.flatMap(({ routes }) => routes)),
  ...(theaterEvidence?.theaterRoutes ?? [])];
const routeCells = new Map(retainedRoutes.flat().map(point => [point[0] + ',' + point[2], point]));
const reservations = [...buildings, bundle.service.candidate, bundle.secondService.candidate,
  ...first.neighborhood, ...second.neighborhood,
  ...(theater?.builds.map(({ candidate }) => candidate) ?? [])].map(hearthPlotReservation);
const reserved = (x, z) => routeCells.has(x + ',' + z) || reservations.some(contains => contains(x, z));
const predecessor = theaterEvidence?.replay.stage.sha256 ?? secondEvidence.replay.stage.sha256;
let captured, serviceRoutes;
const replay = replayVillageExtension({
  sourceFixture: theater ?? second, expectedSourceSha256: predecessor, seed, site, retainedRoutes,
  planBuildingPlacement, traceTradeNavigation: source.traceTradeNavigation, preparePlot: prepareHearthTownPlacement,
  extension: theater ? 'desert-town-fourth-service' : 'desert-town-third-service',
  measureStage: true, captureStage: value => { captured = value; },
  additions(terrain) {
    const { candidate, connections } = connectTownService({
      terrain, site, source, road, anchors: [...routeCells.values()], centers: [center], radius: 4,
      isReserved: reserved, planBuildingPlacement, reserveApproaches: true,
      ...(theater ? { acceptApproaches: lanes => lanes.every(lane => lane.every(([, feet], i) => !i || feet <= lane[i - 1][1])) } : {}),
    });
    assert.deepEqual(candidate?.plan.origin, origin);
    assert.equal(candidate.plan.turns, turns);
    serviceRoutes = connections.map(({ route }) => route);
    return [{ blueprint: source.blueprint, contract: source.contract, candidate, reserved, tradeApproach: true,
      links: connections, expectedNavigation: source.expectedNavigation }];
  },
});
assert.ok(captured, 'The original service must pass the native placement and save gates.');
if (stagePath) await writeFile(stagePath, JSON.stringify(captured) + '\n', { flag: 'wx' });
console.log(JSON.stringify({
  builderHead, seed, generator, site: site.id, profile: source.blueprint.title,
  canonicalId, sourceVersion, origin, predecessor, ...(theater ? { templeRoutes: serviceRoutes } : { theaterRoutes: serviceRoutes }),
  replay, productionAdmitted: false,
}, null, 2));
