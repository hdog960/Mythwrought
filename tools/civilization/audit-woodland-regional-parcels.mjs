import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { discoverSettlementSite } from '../../src/civilization/site-discovery.mjs';
import { findVillageConnection } from '../../src/civilization/village-connection.mjs';
import { hearthPlotReservation, surveyHearthVillagePlot } from '../../src/civilization/village-plot.mjs';
import { WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR as generator } from '../../src/environment-ground.mjs';
import { FourRegionWorld, fourRegionProfile } from '../../src/manual-biomes/profile-world.mjs';
import { Pack2LiveWorld } from '../../src/pack2-world.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';
import { replayVillageExtension, replayVillagePlot } from './village-plot-replay.mjs';

const [builder, stageFlag, ...extra] = process.argv.slice(2);
const stagePath = stageFlag?.startsWith('--stage=') && stageFlag.slice('--stage='.length);
assert.ok(builder && !extra.length && (stageFlag === undefined || stagePath),
  'Pass the pinned Builder checkout and optionally --stage=PATH');
const hash = value => createHash('sha256').update(value).digest('hex');
const load = path => import(pathToFileURL(resolve(builder, path)));
const evidence = new URL('../../docs/developer-checkpoints/evidence/2026-12-04/v300-woodland-clearing-reconnaissance.json', import.meta.url);
const [{ inherited, builderHead }, { createPlacementContract, planBuildingPlacement },
  { buildHearthsDoorSuccessor, hearthsDoorCrossing }, { traceTradeNavigation }, shortlist] = await Promise.all([
  openPinnedBuilderSources(builder), load('src/building-pool/unified/placement.mjs'),
  load('src/building-pool/builder-b-hearths/session08-door-successors.mjs'),
  load('tools/building-pool/trace-trade-navigation.mjs'), readFile(evidence, 'utf8').then(JSON.parse),
]);
const qualified = shortlist.pinnedFixturePlotProbes.serviceFirstExactEnvelopes;
const [seed, regionX, regionZ] = qualified.site.split(':').slice(2).map(Number);
const world = new Pack2LiveWorld(new FourRegionWorld(seed, fourRegionProfile(seed, generator)));
const site = discoverSettlementSite(world, regionX, regionZ);
assert.equal(site?.id, qualified.site);
const before = JSON.stringify([world.save(), world.pack2Snapshot()]);

async function sourceFor(canonicalId) {
  const plot = qualified.accepted.find(row => row.canonicalId === canonicalId);
  const { blueprint, fixture } = await inherited.inspectPlacementSource(canonicalId, plot.sourceVersion);
  assert.equal(hash(JSON.stringify(blueprint)), plot.sourceVersion);
  assert.equal(fixture.qualification, 'provisional');
  const original = await readFile(resolve(builder, 'docs/building-pool/unified', fixture.testedSite.evidence));
  assert.equal(hash(original), fixture.testedSite.evidenceSha256);
  const { replay } = JSON.parse(original).rows.find(row => row.canonicalId === canonicalId);
  return { plot, blueprint, contract: createPlacementContract(fixture.placement), expectedNavigation: replay.navigation?.reachedPositions };
}
const [house, butcher] = await Promise.all([
  sourceFor('r1:house:enchanted-forest:small:010'),
  sourceFor('r2:butcher:enchanted-forest:small:03'),
]);
const theater = await sourceFor('r2:theater:enchanted-forest:small:03');

function exactPlot(staged, { plot, contract }, { isReserved, tradeApproach, supportApproach }) {
  const [x, y, z] = plot.origin, [w, , d] = contract.dimensions;
  const [width, depth] = plot.turns % 2 ? [d, w] : [w, d];
  const { candidate } = surveyHearthVillagePlot(staged, site, contract, planBuildingPlacement, {
    centers: [[x + Math.floor(width / 2), y, z + Math.floor(depth / 2)]], radius: 2, stride: 2,
    isReserved, tradeApproach, supportApproach,
    acceptPlacement: ({ plan }) => plan.turns === plot.turns && plan.origin.every((point, i) => point === plot.origin[i]),
  });
  assert.ok(candidate, 'Original woodland plot is no longer eligible: ' + plot.canonicalId);
  return candidate;
}

const residence = exactPlot(world, house, { tradeApproach: false, supportApproach: true });
const predecessorHouse = { overlay: buildHearthsDoorSuccessor(house.blueprint), plan: residence.plan,
  approach: residence.approaches[0], approachFill: residence.approachFill };
let placement, extension, supportedStep;
const first = await replayVillagePlot({ world, site, ...predecessorHouse,
  doorCrossing: hearthsDoorCrossing, measureUpper: true, capture: record => { placement = record; } });
const routes = [];
const civic = replayVillageExtension({ sourceFixture: { record: placement }, expectedSourceSha256: hash(placement), seed, site,
  predecessorHouse, extension: 'woodland-civic-parcels', planBuildingPlacement, buildHearthsDoorSuccessor,
  hearthsDoorCrossing, traceTradeNavigation, measureStage: true, captureStage: value => { extension = value; },
  additions(staged) {
    const reservations = [hearthPlotReservation(residence)];
    const additions = [butcher, theater].map(source => {
      const prior = [...reservations];
      const reserved = (x, z) => prior.some(check => check(x, z));
      const supportApproach = source === theater;
      const candidate = exactPlot(staged, source, { isReserved: reserved, tradeApproach: true, supportApproach });
      if (supportApproach) {
        const natural = exactPlot(staged, source, { isReserved: reserved, tradeApproach: true, supportApproach: false });
        supportedStep = candidate.approachFill.find(fill => !natural.approachFill.some(row => row.x === fill.x && row.z === fill.z));
        assert.deepEqual(supportedStep, { x: 2785, z: -289, fromY: 10, toYExclusive: 11 });
      }
      reservations.push(hearthPlotReservation(candidate));
      return { ...source, candidate, reserved, tradeApproach: true, supportApproach, links: [] };
    });
    const reserved = (x, z) => reservations.some(check => check(x, z));
    const from = residence.approaches[0].at(-1);
    for (const addition of additions) {
      const to = addition.candidate.approaches[0].at(-1);
      const connection = findVillageConnection(staged, site, from, to, reserved);
      assert.ok(connection?.forward.ok && connection.reverse.ok, 'Original woodland civic route');
      routes.push({ id: addition.plot.canonicalId, from, to, positions: connection.route.length });
      addition.links.push({ route: connection.route });
    }
    return additions;
  },
});
assert.equal(JSON.stringify([world.save(), world.pack2Snapshot()]), before);
if (stagePath) await writeFile(stagePath, JSON.stringify({ placement, extension }), { flag: 'wx' });
console.log(JSON.stringify({ builderHead, site, house: first, civic, supportedStep, routes,
  placementSha256: hash(placement), sourceSavePreserved: true }, null, 2));
