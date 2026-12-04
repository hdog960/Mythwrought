import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { discoverSettlementSite } from '../../src/civilization/site-discovery.mjs';
import { findVillageConnection } from '../../src/civilization/village-connection.mjs';
import { hearthPlotReservation, prepareHearthCityPlacement, surveyHearthCityPlot } from '../../src/civilization/village-plot.mjs';
import { WORLD_ASCENSION_LOWEST_STAIR_GENERATOR as generator } from '../../src/environment-ground.mjs';
import { FourRegionWorld, fourRegionProfile } from '../../src/manual-biomes/profile-world.mjs';
import { Pack2LiveWorld } from '../../src/pack2-world.mjs';
import { openVillageGi2ReceiptAudit } from './village-gi2-receipt.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';
import { auditVillageCohortStage, replayVillageCohort, replayVillagePlot } from './village-plot-replay.mjs';

const [builder, mode, uni, ...extra] = process.argv.slice(2);
assert.ok(builder && !extra.length && (mode === undefined ? uni === undefined : mode === '--durable' && uni),
  'Pass the pinned Builder checkout and optional --durable with the detached UNI checkout');
const { builderHead, inherited } = await openPinnedBuilderSources(builder);
const source = path => import(pathToFileURL(resolve(builder, 'src/building-pool', path)));
const [{ createPlacementContract, planBuildingPlacement }, { buildHearthsDoorSuccessor, hearthsDoorCrossing }] =
  await Promise.all([source('unified/placement.mjs'), source('builder-b-hearths/session08-door-successors.mjs')]);
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const pins = [
  ['r1:house:temperate:medium:016', 'd17ee7cac759a3bb70d804be80bb1895b0f729a4f382e59db56830cfd341f859'],
  ['r1:house:temperate:medium:012', 'bb395fc10401ef8f2161badabf276de75dcb4e0c234dda502e2f81ef871f593e'],
  ['r1:house:temperate:medium:011', '841d225a4010f9808d7ffa0531e68ec1ada2a896fdf5978989a1d4350c4df125'],
];
async function readOriginal([id, version]) {
  const { entry, blueprint, fixture } = await inherited.inspectPlacementSource(id, version);
  assert.equal(entry.size, 'medium');
  assert.equal(fixture.qualification, 'provisional');
  assert.equal(hash(JSON.stringify(blueprint)), version);
  assert.equal(await inherited.loadBlueprint(id, { settlement: 'city', version }), null);
  const bytes = await readFile(resolve(builder, 'docs/building-pool/unified', fixture.testedSite.evidence));
  assert.equal(hash(bytes), fixture.testedSite.evidenceSha256);
  assert.equal(JSON.parse(bytes).rows.find(row => row.canonicalId === id).replay.snapshotSha256, fixture.testedSite.snapshotSha256);
  return { id, version, blueprint, contract: createPlacementContract(fixture.placement) };
}
const seed = 2026, world = new Pack2LiveWorld(new FourRegionWorld(seed, fourRegionProfile(seed, generator)));
const site = discoverSettlementSite(world, -3, -2);
assert.equal(site?.id, 'civ:surface-v1:2026:-3:-2');
assert.equal(site.classification, 'city');
assert.equal(site.biome, 'temperate');
const start = { base: world.save(), pack2: world.pack2Snapshot() };
const [x, y, z] = site.center;
const primary = await readOriginal(pins[0]);
const first = surveyHearthCityPlot(world, site, primary.contract, planBuildingPlacement, {
  radius: 32, centers: [site.center, [x - 34, y, z], [x + 34, y, z], [x, y, z - 34], [x, y, z + 34]],
});
assert.ok(first.candidate);
assert.deepEqual(first.candidate.plan.origin, [-1945, 11, -1089]);
assert.ok(prepareHearthCityPlacement(() => world, site, primary.contract, planBuildingPlacement, first.candidate).ok);
const reserveFirst = hearthPlotReservation(first.candidate);
const firstLane = first.candidate.approaches[0];
const position = ({ plan, approaches }) => ({ origin: plan.origin, turns: plan.turns, foundationCells: plan.foundationCells, approaches });
const firstSpec = { id: primary.id, version: primary.version, attempts: first.attempts, refusals: first.refusals, ...position(first.candidate) };
const firstPlot = { plan: first.candidate.plan, approach: firstLane, overlay: buildHearthsDoorSuccessor(primary.blueprint) };
const survey = [];
let district;
for (const pin of mode ? [] : pins.slice(1)) {
  const original = await readOriginal(pin);
  let connection;
  const { candidate, attempts, refusals } = surveyHearthCityPlot(world, site, original.contract, planBuildingPlacement, {
    radius: 32, centers: [[x - 70, y, z + 34], [x - 35, y, z + 55], [x - 59, y, z - 33],
      [x + 20, y, z + 53], [x - 80, y, z + 53], site.center], isReserved: reserveFirst,
    acceptPlacement(plot) {
      const reserveSecond = hearthPlotReservation(plot);
      const route = findVillageConnection(world, site, firstLane.at(-1), plot.approaches[0].at(-1),
        (x, z) => reserveFirst(x, z) || reserveSecond(x, z));
      if (!route?.forward.ok || !route.reverse.ok) return false;
      connection = route.route;
      return true;
    },
  });
  survey.push({ id: original.id, version: original.version, attempts, refusals });
  if (!candidate) continue;
  assert.ok(prepareHearthCityPlacement(() => world, site, original.contract, planBuildingPlacement, candidate,
    { isReserved: reserveFirst }).ok);
  district = { second: { id: original.id, version: original.version, ...position(candidate) }, connection,
    replay: await replayVillageCohort({ world, plots: [firstPlot, { plan: candidate.plan, approach: candidate.approaches[0],
      overlay: buildHearthsDoorSuccessor(original.blueprint) }], connection, doorCrossing: hearthsDoorCrossing }) };
  break;
}
const replay = district || mode ? undefined : await replayVillagePlot({ world, ...firstPlot, doorCrossing: hearthsDoorCrossing });
const durable = mode ? await auditVillageCohortStage({ world, plots: [firstPlot], site: site.id,
  reviewReceipt: await openVillageGi2ReceiptAudit(uni), durably: true }) : null;
assert.deepEqual({ base: world.save(), pack2: world.pack2Snapshot() }, start);
console.log(JSON.stringify({ builderHead, generator, site, first: firstSpec, survey, district,
  ...(replay ? { replay } : {}), ...(durable ? { durable, door: first.candidate.plan.entrances[0].at } : {}), sourceSavePreserved: true, productionAdmitted: false }, null, 2));
