import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { discoverSettlementSite } from '../../src/civilization/site-discovery.mjs';
import { findVillageConnection } from '../../src/civilization/village-connection.mjs';
import { hearthPlotReservation, surveyHearthVillagePlot } from '../../src/civilization/village-plot.mjs';
import { FourRegionWorld, fourRegionProfile } from '../../src/manual-biomes/profile-world.mjs';
import { Pack2LiveWorld } from '../../src/pack2-world.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';
import { replayVillageExtension } from './village-plot-replay.mjs';

const [builder, bundle, stageFlag, ...extra] = process.argv.slice(2);
const stagePath = stageFlag?.startsWith('--stage=') && stageFlag.slice('--stage='.length);
assert.ok(builder && bundle && !extra.length && (stageFlag === undefined || stagePath),
  'Pass the pinned Builder checkout, regional parcels bundle and optionally --stage=PATH');
const hash = value => createHash('sha256').update(value).digest('hex');
const read = async path => JSON.parse(await readFile(path, 'utf8'));
const load = path => import(pathToFileURL(resolve(builder, path)));
const evidence = new URL('../../docs/developer-checkpoints/evidence/2026-12-04/', import.meta.url);
const [{ inherited, builderHead }, { createPlacementContract, planBuildingPlacement },
  { buildHearthsDoorSuccessor, hearthsDoorCrossing }, { traceTradeNavigation }, shortlist, native, prior] = await Promise.all([
  openPinnedBuilderSources(builder), load('src/building-pool/unified/placement.mjs'),
  load('src/building-pool/builder-b-hearths/session08-door-successors.mjs'), load('tools/building-pool/trace-trade-navigation.mjs'),
  read(new URL('v300-woodland-clearing-reconnaissance.json', evidence)),
  read(new URL('v302-woodland-regional-parcels-native.json', evidence)), read(bundle),
]);
assert.equal(hash(prior.placement), native.placementSha256);
assert.equal(hash(prior.extension.record), native.civic.stage.sha256);
const { site: { id }, routes } = native;
const [seed, regionX, regionZ] = id.split(':').slice(2).map(Number);
const generator = shortlist.signedRegionCensus.generator;
const world = new Pack2LiveWorld(new FourRegionWorld(seed, fourRegionProfile(seed, generator)));
const site = discoverSettlementSite(world, regionX, regionZ);
assert.equal(site?.id, id);

async function sourceFor(canonicalId) {
  const accepted = shortlist.pinnedFixturePlotProbes.serviceFirstExactEnvelopes.accepted;
  const plot = accepted.find(candidate => candidate.canonicalId === canonicalId);
  const { blueprint, fixture } = await inherited.inspectPlacementSource(canonicalId, plot.sourceVersion);
  assert.equal(hash(JSON.stringify(blueprint)), plot.sourceVersion);
  assert.equal(fixture.qualification, 'provisional');
  return { plot, blueprint, contract: createPlacementContract(fixture.placement) };
}
const [fernweft, greenbriar] = await Promise.all([
  sourceFor('r1:house:enchanted-forest:small:010'), sourceFor('r1:house:enchanted-forest:small:014'),
]);

function exactHouse(staged, { plot, contract }, isReserved) {
  const [x, y, z] = plot.origin, [width, , depth] = contract.dimensions;
  const [w, d] = plot.turns % 2 ? [depth, width] : [width, depth];
  const { candidate } = surveyHearthVillagePlot(staged, site, contract, planBuildingPlacement, {
    centers: [[x + Math.floor(w / 2), y, z + Math.floor(d / 2)]], radius: 2, stride: 2,
    supportApproach: true, isReserved,
    acceptPlacement: ({ plan }) => plan.turns === plot.turns && plan.origin.every((value, axis) => value === plot.origin[axis]),
  });
  assert.ok(candidate, 'Original woodland house lost eligibility: ' + plot.canonicalId);
  return candidate;
}

const built = [exactHouse(world, fernweft), ...prior.extension.builds.map(build => build.candidate)];
const builtReservations = built.map(hearthPlotReservation);
const reserved = (x, z) => builtReservations.some(check => check(x, z));
const links = [];
let extension;
const replay = replayVillageExtension({ sourceFixture: prior.extension, expectedSourceSha256: native.civic.stage.sha256,
  seed, site, extension: 'woodland-greenbriar', planBuildingPlacement, buildHearthsDoorSuccessor, hearthsDoorCrossing,
  traceTradeNavigation, measureStage: true, captureStage: value => { extension = value; },
  additions(staged) {
    const candidate = exactHouse(staged, greenbriar, reserved);
    const newReservation = hearthPlotReservation(candidate);
    const reserveParcels = (x, z) => reserved(x, z) || newReservation(x, z);
    const cottage = candidate.approaches[0].at(-1);
    const [{ from: house, to: butcher }, { to: theater }] = routes;
    const connections = [[house, theater], [house, cottage], [cottage, butcher]].map(([from, to]) => {
      const connection = findVillageConnection(staged, site, from, to, reserveParcels);
      assert.ok(connection?.forward.ok && connection.reverse.ok, 'Original woodland path');
      links.push({ from, to, positions: connection.route.length });
      return { route: connection.route };
    });
    return [{ ...greenbriar, candidate, supportApproach: true, reserved, links: connections }];
  },
});
if (stagePath) await writeFile(stagePath, JSON.stringify({ previous: prior.extension, extension }), { flag: 'wx' });
console.log(JSON.stringify({ builderHead, site: id, originalPlacement: native.placementSha256,
  priorExtension: native.civic.stage.sha256, plot: greenbriar.plot, links, replay }, null, 2));
