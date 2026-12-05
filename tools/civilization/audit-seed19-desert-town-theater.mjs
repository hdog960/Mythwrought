import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { hearthPlotReservation, prepareHearthTownPlacement } from '../../src/civilization/village-plot.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';
import { connectTownService, openTownService } from './town-service-survey.mjs';
import { replayVillageExtension } from './village-plot-replay.mjs';

const [builder, fixturePath, residencePath, secondResidencePath, stageFlag, ...extra] = process.argv.slice(2);
const stagePath = stageFlag?.slice('--stage='.length);
assert.ok(builder && fixturePath && residencePath && secondResidencePath && !extra.length &&
  (!stageFlag || stageFlag.startsWith('--stage=') && stagePath),
  'Pass pinned Builder, the seed-19 provision town stage, then both residence stages, optionally with --stage=PATH.');
const evidence = file => new URL('../../docs/developer-checkpoints/evidence/2026-12-04/' + file, import.meta.url);
const parse = async file => JSON.parse(await readFile(file, 'utf8'));
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const load = file => import(pathToFileURL(resolve(builder, 'src/building-pool', file)));
const [{ builderHead, inherited }, bundle, first, second, qualification, firstEvidence, secondEvidence,
  { createPlacementContract, planBuildingPlacement }] = await Promise.all([
  openPinnedBuilderSources(builder), parse(fixturePath), parse(residencePath), parse(secondResidencePath),
  parse(evidence('civ-v45-seed19-desert-town-provision-native.json')),
  parse(evidence('civ-v45-seed19-desert-town-residence-native.json')),
  parse(evidence('civ-v45-seed19-desert-town-second-residence-native.json')), load('unified/placement.mjs'),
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
const canonicalId = 'r2:theater:desert:small:01';
const sourceVersion = 'd7bb48c36fb0d6ddcd626468380217b9741044378cda9f87a2831b3257ba1cc4';
const source = await openTownService({ builder, inherited, createPlacementContract }, canonicalId, sourceVersion);

const retainedRoutes = [road, ...[qualification.replay.service, qualification.replay.extension]
  .flatMap(({ connection, otherLinks }) => [connection, ...otherLinks.map(link => link.connection)]),
  ...[first, second].flatMap(stage => stage.neighborhood.flatMap(({ routes }) => routes))];
const routeCells = new Map(retainedRoutes.flat().map(point => [point[0] + ',' + point[2], point]));
const reservations = [...buildings, bundle.service.candidate, bundle.secondService.candidate,
  ...first.neighborhood, ...second.neighborhood].map(hearthPlotReservation);
const reserved = (x, z) => routeCells.has(x + ',' + z) || reservations.some(contains => contains(x, z));
const predecessor = secondEvidence.replay.stage.sha256;
const origin = [2694, 11, 3497];
let captured, theaterRoutes;
const replay = replayVillageExtension({
  sourceFixture: second, expectedSourceSha256: predecessor, seed, site, retainedRoutes,
  planBuildingPlacement, traceTradeNavigation: source.traceTradeNavigation, preparePlot: prepareHearthTownPlacement,
  extension: 'desert-town-third-service', measureStage: true, captureStage: value => { captured = value; },
  additions(terrain) {
    const { candidate, connections } = connectTownService({
      terrain, site, source, road, anchors: [...routeCells.values()], centers: [[2710, 11, 3513]], radius: 4,
      isReserved: reserved, planBuildingPlacement, reserveApproaches: true,
    });
    assert.deepEqual(candidate?.plan.origin, origin);
    assert.equal(candidate.plan.turns, 2);
    theaterRoutes = connections.map(({ route }) => route);
    return [{ blueprint: source.blueprint, contract: source.contract, candidate, reserved, tradeApproach: true,
      links: connections, expectedNavigation: source.expectedNavigation }];
  },
});
assert.ok(captured, 'The theater must pass the native placement and save gates.');
if (stagePath) await writeFile(stagePath, JSON.stringify(captured) + '\n', { flag: 'wx' });
console.log(JSON.stringify({
  builderHead, seed, generator, site: site.id, profile: source.blueprint.title,
  canonicalId, sourceVersion, origin, predecessor, theaterRoutes, replay, productionAdmitted: false,
}, null, 2));
