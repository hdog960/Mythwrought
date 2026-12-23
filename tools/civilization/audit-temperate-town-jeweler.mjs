import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { hearthPlotReservation, prepareHearthTownPlacement } from '../../src/civilization/village-plot.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';
import { connectTownService, openTownService } from './town-service-survey.mjs';
import { auditSavedTradeMaterials, replayVillageExtension } from './village-plot-replay.mjs';

const [builder, townPath, residencePath, followupPath, outputPath, ...extra] = process.argv.slice(2);
assert.ok(builder && townPath && residencePath && followupPath && !extra.length,
  'Pass the pinned Builder checkout, original v43 town, residence and sixth-building fixtures, and an optional output path.');
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
async function loadWitness(path, digest) {
  const bytes = await readFile(path);
  assert.equal(sha256(bytes), digest, 'Unexpected town witness bytes for ' + path);
  return JSON.parse(bytes);
}
const [{ builderHead, inherited }, town, residence, followup, { createPlacementContract, planBuildingPlacement }] =
  await Promise.all([
    openPinnedBuilderSources(builder),
    loadWitness(townPath, 'ef5fd23ab2a0b51c30f533a57d0bd512a2c4b6111901f281aee36bd8aba828dd'),
    loadWitness(residencePath, 'dcd467952d51324c37801a3ba56ccb0367957c869910a1bab87970f878a0a70f'),
    loadWitness(followupPath, '7c5b8134d552b8cb8c3dde070f3c8892d9513bf5c736f16dd3efddb51f68fe21'),
    import(pathToFileURL(resolve(builder, 'src/building-pool/unified/placement.mjs'))),
  ]);

const id = 'r2:jeweler:temperate:large:04';
const sourceVersion = '094fbb7d616b5d7451a1ada86973a271a245551142e60d910e87848c374ed5ed';
const source = await openTownService({ builder, inherited, createPlacementContract }, id, sourceVersion);
const { site, buildings, connection: { route: road } } = town.road;
const houses = [...residence.neighborhood, ...followup.neighborhood];
const priorPlots = [...buildings, town.service.candidate, town.secondService.candidate, ...houses];
const temple = JSON.parse(await readFile(new URL(
  '../../docs/developer-checkpoints/evidence/2026-12-04/civ-v43-town-temple-native.json', import.meta.url), 'utf8'));
const retainedRoutes = [road, ...[temple.replay.service, temple.replay.extension]
  .flatMap(service => [service.connection, ...service.otherLinks.map(link => link.connection)]),
  ...houses.flatMap(house => house.routes)];
const routeCells = new Map(retainedRoutes.flat().map(point => [[point[0], point[2]].join(','), point]));
const reserves = priorPlots.map(hearthPlotReservation);
const reserved = (x, z) => routeCells.has([x, z].join(',')) || reserves.some(contains => contains(x, z));

let fixture, survey;
const replay = replayVillageExtension({
  sourceFixture: followup,
  expectedSourceSha256: 'eedb08cd95a1a2c2bdf6f6c0336edd7875972491f8ae599e4ed0a229be2d27ed',
  seed: 180, site, planBuildingPlacement,
  preparePlot: prepareHearthTownPlacement, traceTradeNavigation: source.traceTradeNavigation,
  extension: 'town-commerce-hall', measureStage: true, retainedRoutes,
  captureStage: stage => { fixture = stage; },
  additions(terrain) {
    const { candidate, connections, attempts, refusals } = connectTownService({
      terrain, site, source, road, isReserved: reserved, planBuildingPlacement, reserveApproaches: true,
      centers: [[3400, 8, 524]], radius: 4, anchors: [...routeCells.values()],
    });
    assert.ok(candidate, JSON.stringify({ attempts, refusals }));
    assert.deepEqual(candidate.plan.origin, [3379, 10, 505]);
    assert.equal(candidate.plan.turns, 2);
    survey = { origin: candidate.plan.origin, turns: candidate.plan.turns,
      foundationCells: candidate.plan.foundationCells, connections: connections.map(link => link.route) };
    return [{ blueprint: source.blueprint, contract: source.contract, candidate, reserved,
      links: connections, expectedNavigation: source.expectedNavigation, tradeApproach: true }];
  },
});
assert.ok(replay.stage.exactJournalRepair);
const [materials] = auditSavedTradeMaterials(fixture);
assert.deepEqual([materials.id, materials.sourceVersion], [id, sourceVersion]);
if (outputPath) await writeFile(outputPath, JSON.stringify(fixture) + '\n', { flag: 'wx' });
console.log(JSON.stringify({
  builderHead, seed: 180, generator: temple.generator, site: site.id, id, sourceVersion,
  buildings: priorPlots.length + replay.buildings.length, survey, replay, materials, productionAdmitted: false,
}, null, 2));
