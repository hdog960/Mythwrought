// Re-derive one installed Village butcher job from its raw evidence. One verified site is job-ready only: it is never an
// admission, and a catalog row still needs a second independent site and owner review.
// node tools/civilization/reviewed-village-butcher-job.mjs NATIVE_REPORT PAIR RUN_DIRECTORY MANIFEST
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { deliveryStockForPolicy } from '../../src/age-of-discovery/commerce-settlement.mjs';
import { villageButcherForPlot } from '../../src/civilization/original-village-butchers.mjs';
import { consecutiveVillageRoadStages, openVillagePlacementStage, villagePlacementStageScope } from '../../src/civilization/placement-stage.mjs';

const sha = value => createHash('sha256').update(typeof value === 'string' || Buffer.isBuffer(value) ? value : JSON.stringify(value)).digest('hex');
const saved = 'World edits verified and saved', paver = 71;

export function verifyVillageButcherSite({ native, pair, report, ledger, workday, manifest }) {
  const survey = JSON.parse(native), run = JSON.parse(report), { placement, paving } = JSON.parse(pair);
  const scope = villagePlacementStageScope(placement);
  assert.ok(consecutiveVillageRoadStages(placement, paving, scope), 'Placement and road are not one consecutive pair');
  const { stage } = openVillagePlacementStage(paving, scope), [plot] = stage.plots, row = villageButcherForPlot(plot);
  assert.ok(stage.plots.length === 1 && row && !stage.extension, 'Expected one registered butcher at an ordinary site');
  const at = local => local.map((value, axis) => value + plot.origin[axis]);

  // The native survey placed, reopened and walked this exact pair.
  const [result] = survey.results, { accepted } = result ?? {};
  assert.deepEqual([survey.results.length, result.canonicalId, result.sourceVersion, result.state, survey.saveUnchanged, survey.site.id,
    survey.site.classification, survey.site.biome, accepted.stageSha256, accepted.pavedStageSha256, accepted.origin, accepted.turns],
  [1, row.canonicalId, row.sourceVersion, 'native-placement', true, scope.site, 'village', row.biome, sha(placement), sha(paving), plot.origin, 0]);
  const course = row.route.map(local => at(local).map((value, axis) => axis === 1 ? value : value + .5)), counter = at(row.publicCell);
  const { nativeWorkday, publicCourse, role } = accepted.interiors;
  assert.deepEqual([role, nativeWorkday.route, nativeWorkday.publicCell, nativeWorkday.fixtures], ['butcher', course, counter, row.fixtures]);
  assert.ok(publicCourse.forward.ok && publicCourse.reverse.ok && accepted.publicApproachCourse.winner.forward.ok &&
    accepted.publicApproachCourse.winner.reverse.ok && accepted.publicApproachCourse.contractSha256 === row.placementContractSha256);

  // The sealed candidate-only build ran that pair and nothing else.
  assert.deepEqual([run.schema, run.canonicalId, run.sourceVersion, run.placementContractSha256, run.scope, run.plot, run.pairSha256,
    run.nativeReportSha256, run.manifestSha256, run.candidateOnly, run.admitted, run.verified, run.jobReady, run.errors, run.failure],
  ['mythwrought.village-butcher-installed-job.v1', row.canonicalId, row.sourceVersion, row.placementContractSha256, scope, plot, sha(pair),
    sha(native), sha(manifest), true, false, true, true, [], undefined]);
  const base = raw => { const save = JSON.parse(raw); return { ...save, edits: [...save.edits].sort((a, b) =>
    a[0] - b[0] || a[1] - b[1] || a[2] - b[2] || a[3] - b[3]) }; };
  assert.deepEqual(run.held, { receipt: { placementSha256: sha(placement), pavedStageSha256: sha(paving), plots: [plot] },
    road: stage.road.map(() => paver), fixtures: row.fixtures.map(({ at: _, ...fixture }) => fixture),
    banks: Object.fromEntries(Object.entries(stage.staged).map(([owner, value]) => [owner, sha(owner === 'base' ? base(value[0]) : value)])) });
  const walk = run.customerWalk;
  assert.ok(stage.road.some(({ at: cell }) => cell.join() === walk.from.join()) && walk.blocked === null && walk.completed === walk.stops &&
    walk.stops === accepted.publicApproachCourse.winner.course.length + row.publicCourse.length - 2, 'The customer walk is incomplete');

  // Every quote was served by the registered butcher at its station to a grounded customer at the public cell.
  const station = course.at(-1), workerId = scope.site + ':' + row.key + ':butcher', supply = deliveryStockForPolicy(row.stockPolicyRevision);
  const staffed = worker => assert.ok(worker.id === workerId && worker.registrationRevision === 1 && worker.placementRevision === 1 &&
    worker.intent === row.intents.rest[row.publicShift] && worker.completedCycles >= 1 && worker.actor.grounded &&
    Math.hypot(worker.actor.position[0] - station[0], worker.actor.position[2] - station[2]) <= .18 &&
    Math.abs(worker.actor.position[1] - station[1]) <= .025, 'The counter was not staffed');
  const visiting = pose => assert.ok(pose.onGround && !pose.creative && pose.seed === scope.seed && Math.floor(pose.x) === counter[0] &&
    Math.floor(pose.z) === counter[2] && Math.abs(pose.feet - counter[1]) <= .025, 'The customer was not at the public cell');
  staffed(run.firstShift); visiting(walk.arrived);
  for (const trade of run.trades) { staffed(trade.worker); visiting(trade.customer); }

  // The saved ledger holds one approved item at the shared 120 and 80 coin terms, stocked only by completed shifts.
  const { receipts, state: stateText } = JSON.parse(ledger), state = JSON.parse(stateText);
  const trade = ['civ:commerce:reserve', 'civ:commerce:action', 'civ:commerce:clear'];
  assert.deepEqual(receipts.map(({ request }) => request.source), ['civ:placement', 'civ:road', 'civ:merchant-offer', 'civ:commerce:restock',
    ...trade, ...trade, ...trade]);
  const outcomes = kind => receipts.filter(({ request }) => request.source === 'civ:commerce:' + kind).map(({ outcome }) => JSON.parse(outcome));
  const actions = outcomes('action'), [lot] = outcomes('restock');
  assert.deepEqual(actions.map(({ kind, merchantId, itemId, side, quantity, totalUnits }) => [kind, merchantId, itemId, side, quantity, totalUnits]),
    [['buy', 120], ['sell', 80], ['buy', 120]].map(([side, units]) => ['adventure-trade', row.canonicalId, supply.itemId, side, 1, units]));
  assert.deepEqual(run.trades.map(({ actual }) => actual), actions);
  const { terms } = state.merchantOffer, account = state.merchantAccount;
  assert.deepEqual([terms.merchantId, terms.itemId, terms.placementVersion, terms.stockPolicyRevision, terms.stockCapacity, terms.stock,
    terms.baseUnits, terms.playerFunds, terms.merchantFunds],
  [row.canonicalId, supply.itemId, row.sourceVersion, row.stockPolicyRevision, supply.capacity, 0, 100, 1000, 1000]);
  assert.deepEqual([lot.kind, lot.merchantId, lot.itemId, lot.quantity], ['adventure-merchant-restock', row.canonicalId, supply.itemId, lot.cycle]);
  assert.ok(lot.cycle >= 1 && lot.cycle <= supply.capacity, 'One lot arrives for each completed workday');
  assert.deepEqual([account.wallet, account.funds, account.stock, account.lastSupplyCycle, state.inventory.stock],
    [840, 1160, lot.quantity - 1, lot.cycle, { [supply.itemId]: 1 }]);
  const day = JSON.parse(JSON.parse(workday).payload);
  assert.deepEqual([day.id, day.placement], [workerId, sha(placement)]);
  assert.ok(day.movement.completedCycles >= lot.cycle);

  // Settings Save, a stopped origin and a service-worker boot kept the same bytes.
  assert.deepEqual([run.saved, run.warm.ledgerSha256, run.warm.workdaySha256, run.cold.origin, run.cold.fromServiceWorker, run.cold.ledgerSha256,
    run.cold.workdaySha256, run.cold.exactOwners, run.cold.glError, run.cold.contextLost],
  [saved, sha(ledger), sha(workday), 'ECONNREFUSED', true, sha(ledger), sha(workday), true, 0, false]);
  staffed(run.cold.worker); visiting(run.cold.customer);
  assert.ok(run.cold.worker.restored && run.cold.worker.completedCycles >= day.movement.completedCycles, 'The cold worker is not the saved one');
  const [warm, cold] = run.custody.launches;
  assert.ok(run.custody.launches.length === 2 && cold.startedMs > warm.closedMs, 'Expected two separate browser processes');
  return { schema: 'mythwrought.verified-village-butcher-job-site.v1', verifiedFunctional: true, admitted: false, independentPixelCredit: false,
    source: row.canonicalId, version: row.sourceVersion, placementContractSha256: row.placementContractSha256, scope, origin: plot.origin,
    stockPolicyRevision: row.stockPolicyRevision, itemId: supply.itemId, reportSha256: sha(report), pairSha256: sha(pair),
    nativeReportSha256: sha(native), manifestSha256: sha(manifest), ledgerSha256: sha(ledger), workdaySha256: sha(workday),
    wallSeconds: run.wallSeconds, ordinarySitesVerified: 1, catalogSitesRequired: 2 };
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const [native, pair, directory, manifest] = process.argv.slice(2);
  const [report, ledger, workday] = await Promise.all(['report.json', 'ledger.json', 'workday.json'].map(name => readFile(join(directory, name))));
  console.log(JSON.stringify(verifyVillageButcherSite({ native: await readFile(native), pair: await readFile(pair), report, ledger, workday,
    manifest: await readFile(manifest) }), null, 2));
}
