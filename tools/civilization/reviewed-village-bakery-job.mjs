// Recheck one Village bakery from the raw files. This does not open a world, write to the catalog, or grant a second site.
// node tools/civilization/reviewed-village-bakery-job.mjs NATIVE_REPORT PAIR RUN_DIRECTORY MANIFEST > job-ready-receipt.json
import assert, { deepStrictEqual as equal } from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { alphaBuildingScope } from '../../assets/civilization/alpha-1515-scope.mjs';
import { resolvePack2BuilderAsset } from '../../src/builder-assets/pack2.mjs';
import { deliveryStockForPolicy, planCommerceSettlement } from '../../src/age-of-discovery/commerce-settlement.mjs';
import { gameplayTransition } from '../../src/age-of-integration/gameplay-transactions.mjs';
import { privateCivilizationActor as actorId, privateCommerceInventoryCapacity, readPrivateInventory,
  replayPrivateCommerceInventory, replayPrivateCommercePending } from '../../src/age-of-integration/private-inventory-ports.mjs';
import { planSharedMerchantRestock, validPrivateCivilizationState } from '../../src/age-of-integration/private-roster-adoption.mjs';
import { requireNewAlphaBuilding } from '../../src/civilization/alpha-building-scope.mjs';
import { villageBakeryTerms } from '../../src/civilization/ordinary-village-bakery.mjs';
import { villageBakeryWares } from '../../src/civilization/original-shop-wares.mjs';
import { villageBakeryForPlot } from '../../src/civilization/original-village-bakeries.mjs';
import { consecutiveVillageRoadStages, openVillagePlacementStage, villagePlacementStageScope,
  villagePlacementReceiptReference, villageCohortPlacementOutcome } from '../../src/civilization/placement-stage.mjs';
import { combinedVillagePlacementScope } from '../../src/civilization/service-placement.mjs';
import { describeProceduralSettlement } from '../../src/civilization/settlement-identity.mjs';
import { routePosition } from '../../src/civilization/workplace-citizen.mjs';
import { saveFingerprint } from '../../src/persistence.mjs';
import { checkColdCustody } from '../../tests/helpers/civ-prestige-cold-custody.mjs';
import { readBakeryManual14, bakeryFixtureExpectedAt } from './village-bakery-construction.mjs';
import { verifyCompanionPins } from './read-tracked-pool-receipt.mjs';
import {historicalBakeryReports} from './reviewed-bakery-historical-reports.mjs';

const sha = value => createHash('sha256').update(typeof value === 'string' || Buffer.isBuffer(value) ? value : JSON.stringify(value)).digest('hex');
const readCode = path => readFileSync(new URL('../../' + path, import.meta.url));
const pin = /^[a-f0-9]{64}$/;
// Earlier builds had different bakery registrations. Require the entire original receipt,
// including all raw companion hashes, before accepting any historic asset digest.
const archivedReceipt = Object.freeze({
  dunemillet: '340c77bf7920f06246041455289f35d55066b9465296e3f1940520f9f4d83acb',
  honeybrook: 'a445aebde2fc23bce7a9a0673604b3f33d784318484067a9a746c41afb262cae',
  saffronflint: 'f4c0ed3c6b59eb03a23acaa9f9ab0797687f3c52189ecd46b5c06b2cf7c2b028',
  rimegrain: '23c33c9f6ca776bf33db8dd2e9e041ded163f1e4a6559e61a49a66d170b0b2a1',
  frostloaf: '7abcd40d389e06650c18720f2177af2736218c1e7b1777cf4bc0449caa0d8395',
  slatecrust: '04a2fe6f1508a0a6affd7d3eafffa591f5dcad3fe732de49979d57920f1277dd',
  frostmill: 'a7f7d82c015b1911d7e7cf49705d6a3fade7940892fe20e908e9d96c76790ea2',
  honeygrain: 'b84d98d1d15f580a161b777b8eff9825f2a64dfd3d1328b3e75cd8b1bbe0a529',
  mossgrain: '210605e8f68c67e58d1508f858f842c093a28e318aefbcdd914440a2314d3f50',
});
const archivedBuild = key => {
  const originalRunner = 'da1cba6978a25c7db95882e0e892a2850560aaf0943daf2aa2ab549700943646';
  switch (key) {
    case 'saffronflint':
      return { runner: originalRunner, registry: '28c889e654cde77a395b866659ab688f3cece3261d44ddb70459e38d054c9a85', wares: '1f7f3ddf430595b3d8604e6452716e68108fe6c1d799622c355446f44e6ac325', commerce: '274285d48e1b8673b6dc245c7e44936f78e2fcd7db751d8f640de4c0585f09c8' };
    case 'dunemillet': case 'honeybrook':
      return { runner: originalRunner, registry: '28c889e654cde77a395b866659ab688f3cece3261d44ddb70459e38d054c9a85', commerce: '274285d48e1b8673b6dc245c7e44936f78e2fcd7db751d8f640de4c0585f09c8' };
    case 'rimegrain': case 'frostloaf':
      return { runner: originalRunner, registry: 'f2d39190064da41d3a0d2cb9d8fabce42d458ddf649659f03fdf8db3a2ad07fe',
        wares: 'fdb525e3748117091faedada19379df878f06832afc8ee6691abc3a762f6eb6e', commerce: '274285d48e1b8673b6dc245c7e44936f78e2fcd7db751d8f640de4c0585f09c8' };
    case 'slatecrust':
      return { runner: '00924e5aca36f6da8c25c80c55d5bfa355a2619339b76490fd29e094371faaca',
        registry: '7d0981f2c5f7f38bc1f9a6f5faf74707b3c9369138d050f7c774240db4d7c32d', wares: '1f7f3ddf430595b3d8604e6452716e68108fe6c1d799622c355446f44e6ac325', commerce: '274285d48e1b8673b6dc245c7e44936f78e2fcd7db751d8f640de4c0585f09c8' };
    case 'frostmill':
      return { runner: originalRunner, registry: 'ddf2733ba46d7672b10930eb0b599999b03baf87fcf98837bc5a3056d96772f6', wares: '1f7f3ddf430595b3d8604e6452716e68108fe6c1d799622c355446f44e6ac325', commerce: '274285d48e1b8673b6dc245c7e44936f78e2fcd7db751d8f640de4c0585f09c8' };
    case 'honeygrain': case 'mossgrain':
      return { runner: 'bd49985d3c99f965a247481430e1b108166f1e949e89c152e3f33b3d529d1772',
        registry: '5cdbda86775e3b38f42a9c22d9c6c2458725bc2ba4553fee568494241d02f8bd', wares: '1f7f3ddf430595b3d8604e6452716e68108fe6c1d799622c355446f44e6ac325', commerce: '274285d48e1b8673b6dc245c7e44936f78e2fcd7db751d8f640de4c0585f09c8' };
  }
};
const pictures = ['front.png', 'counter.png', 'buy-quote.png', 'sell-quote.png', 'trade.png', 'restocked.png', 'saved.png', 'cold-counter.png'];
const center = ([x, y, z]) => [x + .5, y, z + .5];
const near = (position, [x, y, z]) => Math.hypot(position[0] - x, position[2] - z) <= .18 && Math.abs(position[1] - y) <= .025;

// The stock doorway fitter can offset only a straight three-cell crossing
// laterally, on its 1/40-cell grid. No other part of the route may change.
function checkDoorwayFits(doors, path, route, at, publicWalk) {
  equal(path.length, route.length);
  const expected = route.map(at);
  for (const door of doors) {
    const i = route.findIndex(p => p.join() === door.at.join());
    if (i < 0) continue;
    const axis = ['west', 'east'].includes(door.facing) ? 2 : 0;
    const start = door.external ? 0 : i - 1;
    assert.ok(door.external ? publicWalk && i === 0 : i >= 2 && i + 2 < path.length);
    const shift = path[i][axis] - expected[i][axis];
    assert.ok(Math.abs(shift) <= .2500001 && Math.abs(shift * 40 - Math.round(shift * 40)) < 1e-7);
    for (let j = start; j < start + 3; j++) expected[j][axis] += shift;
  }
  equal(path, expected);
}

function verifyNative(survey, pair, run) {
  const { placement, paving } = JSON.parse(pair), scope = villagePlacementStageScope(placement);
  assert.ok(consecutiveVillageRoadStages(placement, paving, scope), 'Placement and paving must be consecutive');
  const placed = openVillagePlacementStage(placement, scope).stage, paved = openVillagePlacementStage(paving, scope).stage;
  const [plot] = placed.plots, row = villageBakeryForPlot(plot);
  assert.ok(row && !placed.road && !placed.service && !placed.extension && !paved.extension && !paved.service);
  requireNewAlphaBuilding(row);
  equal(placed.plots, [plot]);
  equal(paved.plots, [plot]);
  equal(placed.staged, paved.before);
  assert.ok(paved.road.length && paved.road.every(cell => cell.state.id === 71));
  const [result] = survey.results, accepted = result.accepted, at = local => local.map((v, axis) => v + plot.origin[axis]);
  equal([survey.builderHead, survey.builderTree, survey.seed, survey.generator, survey.site.id, survey.site.classification,
    survey.site.biome, survey.results.length, survey.saveUnchanged, survey.productionQualified, result.canonicalId, result.sourceVersion,
    result.state, accepted.origin, accepted.turns, accepted.stageSha256, accepted.pavedStageSha256],
  [alphaBuildingScope.builderHead, alphaBuildingScope.builderTree, scope.seed, scope.generator, scope.site, 'village',
    row.biome, 1, true, false, row.canonicalId, row.sourceVersion, 'native-placement', plot.origin, 0, sha(placement), sha(paving)]);
  equal(run.settlement, describeProceduralSettlement(survey.site).name);
  const counter = at(row.publicCell);
  const { nativeWorkday, publicCourse, pairedPublicCourses, role } = accepted.interiors;
  const course = nativeWorkday.route;
  checkDoorwayFits(row.paired.doors, course, row.route, point => center(at(point)), false);
  equal([role, nativeWorkday.route, nativeWorkday.publicCell, nativeWorkday.fixtures], ['baker', course, counter, row.fixtures]);
  equal([run.scope, run.plot, run.route, run.counter, run.fixtures], [scope, plot, course, counter, row.fixtures]);
  const entrance = accepted.publicApproachCourse;
  equal([entrance.scope, entrance.classification, entrance.plot, entrance.contractSha256, entrance.placementSha256,
    entrance.companionPavingSha256, entrance.mountedImageSha256],
  [scope, 'village', plot, row.placementContractSha256, sha(placement), sha(paving), sha(placed.staged)]);
  equal(accepted.mountedEntrances, row.paired.entrances.map(e => ({ ...e, at: at(e.at) })));
  const { index, ...winner } = entrance.winner.entrance;
  const { at: entry, facing } = accepted.mountedEntrances[index];
  equal(winner, { at: entry, facing });
  equal(pairedPublicCourses.length, 2);
  equal(publicCourse, pairedPublicCourses[0]);
  for (const walk of [entrance.winner, ...pairedPublicCourses]) {
    assert.ok(walk.course.length > 1 && [walk.forward, walk.reverse].every(dir =>
      dir.ok && dir.frames > 0 && dir.reached === walk.course.length), 'Incomplete two-way street or doorway proof');
  }
  for (const [i, { course: path }] of pairedPublicCourses.entries()) {
    const { route } = row.paired.publicCourses[i];
    checkDoorwayFits(row.paired.doors, path.map(({x, feet, z}) => [x, feet, z]), route, at, true);
    equal(at(route.at(-1)), counter);
  }

  // Check all physical owners independently of the browser's fixture summary.
  const base = JSON.parse(paved.staged.base[0]);
  base.edits.sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2] || a[3] - b[3]);
  const banks = Object.fromEntries(Object.entries(paved.staged).map(([key, bytes]) => [key, sha(key === 'base' ? base : bytes)]));
  const blocks = new Map(JSON.parse(paved.staged.pack2[0]).cells.map(cell => [cell.slice(0, 3).join(), cell]));
  for (const cell of paved.road) equal(blocks.get(cell.at.join()), [...cell.at, 71, cell.state]);
  const doors = row.paired.doors.map(({ at: local, facing }) => {
    const point = at(local), rotation = ['north', 'east', 'south', 'west'].indexOf(facing);
    const [, , , block, state] = blocks.get(point.join());
    const asset = resolvePack2BuilderAsset('pack2:020', rotation, {open: true});
    equal([block, state], [asset.blockId, asset.state]);
    equal(blocks.get([point[0], point[1] + 1, point[2]].join()).slice(3), [block, state]);
    return { point, block, state };
  });
  const pack5 = JSON.parse(paved.staged.pack5[0]).entries, manual = readBakeryManual14(plot, paved.staged, scope);
  const fixtures = row.fixtures.map(f => {
    const point = at(f.at);
    if (f.asset?.startsWith('pack5:')) {
      equal(pack5.find(cell => cell.slice(0, 3).join() === point.join()), [...point, f.asset, f.orientation, f.variant]);
      return bakeryFixtureExpectedAt(f, point);
    }
    const cell = manual.find(cell => cell.at.join() === point.join());
    equal([cell.numericId, cell.orientation], [f.numericId, f.orientation]);
    if (f.asset) equal(cell.asset, f.asset);
    return bakeryFixtureExpectedAt(f, point);
  });
  if (row.hearth) {
    const [x, y, z] = at(row.hearth);
    equal(fixtures.find(f => f.numericId === 177), {at: [x, y, z], numericId: 177, orientation: 0});
    equal(course[0], center([x, y, z - 1]));
    const wall = manual.find(cell => cell.at.join() === [x, y, z + 1].join());
    equal([wall?.asset, wall?.numericId, wall?.orientation, wall?.variant], {
      slatecrust: ['pack1:004', 12, 0, 'lower'], honeygrain: ['pack1:003', 11, 0, 'lower'], mossgrain: ['pack1:005', 13, 0, 'lower'],
    }[row.key]);
  } else {
    const oven = fixtures.find(f => f.asset === 'pack5:090');
    assert.ok(oven && oven.variant === 'ashstone-bake-oven' && Math.hypot(...center(oven.at).map((v, i) => v - course[0][i])) === 1);
  }
  assert.ok(fixtures.some(f => f.asset === 'pack5:086' && f.variant === 'ledger-service'));
  equal(run.held, { receipt: { placementSha256: sha(placement), pavedStageSha256: sha(paving), plots: [plot] },
    road: paved.road.map(() => 71), fixtures, doors, banks });
  return { scope, plot, row, course, counter, at, road: paved.road, placement, paving };
}

export function verifyBakerCounterVisit(run, { scope, row, course, counter, at, road }) {
  const id = scope.site + ':' + row.key + ':baker', station = course.at(-1);
  equal(run.workerId, id);
  const staffed = (worker, cycle) => {
    equal([worker.id, worker.registrationRevision, worker.placementRevision, worker.intent, worker.completedCycles, worker.actor.grounded],
      [id, 1, 1, row.intents.rest[row.publicShift], cycle, true]);
    assert.ok(near(worker.actor.position, station), 'Baker must be grounded at the actual counter');
  };
  const visitor = (p, tile = counter) => {
    equal([p.seed, p.onGround, p.creative, Math.floor(p.x), Math.floor(p.z)], [scope.seed, true, false, tile[0], tile[2]]);
    assert.ok(Math.abs(p.feet - tile[1]) <= .025);
  };
  const walk = run.customerWalk, side = at(row.publicCourse.at(-2));
  assert.ok(walk.blocked === null && walk.completed === walk.stops && walk.steps.length === walk.stops && walk.stops >= 2);
  if (walk.fullWalk) assert.ok(road.some(({ at: [x, y, z] }) => [x, y + 1, z].join() === walk.from.join()));
  else equal([walk.from, walk.stops], [at(row.publicCourse.at(-3)), 2]);
  for (const { point, reached } of walk.steps) {
    assert.ok(reached.onGround && !reached.creative && Math.abs(reached.feet - point[1]) < .045 &&
      Math.hypot(reached.x - point[0], reached.z - point[2]) < .14);
  }
  equal(walk.steps.slice(-2).map(s => s.point), [center(side), center(counter)]);
  equal(walk.arrived, walk.steps.at(-1).reached);
  visitor(walk.arrived);
  const first = run.firstShift.completedCycles, next = first + 1;
  assert.ok(Number.isSafeInteger(first) && first >= 1);
  staffed(run.firstShift, first);
  equal(run.firstShift.restored, false);
  for (const trade of run.trades) { staffed(trade.worker, first); visitor(trade.customer); }
  const { out, off, back } = run.restockMovement;
  equal([out.completed.length, back.completed.length, off.tradeAvailable], [1, 1, false]);
  assert.ok(!out.blocked && !back.blocked);
  visitor(out.completed[0].reached, side);
  visitor(off.customer, side);
  equal([off.worker.id, off.worker.completedCycles, off.worker.actor.grounded], [id, next, true]);
  visitor(back.completed[0].reached);
  staffed(run.refill.worker, next);
  const { travel, rest } = row.intents;
  const observed = run.warmTrace.filter(p => p.grounded && p.position);
  let cursor = 0;
  for (const [intent, cycles, point] of [[rest[0], first, station], [travel[1], first], [rest[1], first, course[0]],
    [travel[0], next], [rest[0], next, station]]) {
    const index = observed.findIndex((p, i) => i >= cursor && p.intent === intent && p.completedCycles === cycles &&
      (!point || near(p.position, point)));
    assert.ok(index >= 0, 'Missing observed duty ' + intent + ' for cycle ' + cycles);
    cursor = index + 1;
  }
  return { first, next, id, staffed, visitor };
}

function verifyService(run, workday, context) {
  const { course, placement } = context;
  const { first, next, id, staffed, visitor } = verifyBakerCounterVisit(run, context);
  const envelope = JSON.parse(workday), day = JSON.parse(envelope.payload);
  equal(saveFingerprint(envelope.payload), envelope.checksum);
  equal([day.version, day.id, day.placement, day.movement.completedCycles, run.warm.completedCycles], [1, id, sha(placement), next, next]);
  assert.ok(routePosition(day.movement, course[0], [course.slice(1), course.slice(0, -1).reverse()]), 'Invalid saved workday route');
  staffed(run.cold.worker, next);
  equal(run.cold.worker.restored, true);
  visitor(run.cold.customer);
  return { first, next };
}

// Replay every reservation, action, clearance and delivery with the game's actual policy and inventory readers.
function verifyLedger(run, ledger, { scope, row, placement, paving }, { first, next }) {
  const owner = combinedVillagePlacementScope(scope), raw = ledger.toString('utf8');
  const { result } = gameplayTransition(raw, { kind: 'snapshot' }, {
    scope: owner, validateState: validPrivateCivilizationState,
    readContext: () => ({ ...owner, actorId, mode: 'survival', active: true, writable: true }),
  });
  assert.ok(result.ok && result.raw === raw, 'Invalid gameplay ledger or receipt chain');
  const doc = JSON.parse(raw), { receipts } = doc, state = JSON.parse(doc.state);
  const triplet = ['civ:commerce:reserve', 'civ:commerce:action', 'civ:commerce:clear'];
  equal(receipts.map(r => r.request.source), ['civ:placement', 'civ:road', 'civ:merchant-offer', 'civ:commerce:restock',
    ...triplet, ...triplet, ...triplet, 'civ:commerce:restock']);
  assert.ok(receipts.every(r => r.request.actorId === actorId && r.request.attemptId === r.claim));
  const placementReference = villagePlacementReceiptReference(scope, sha(placement), 'placement');
  const roadReference = villagePlacementReceiptReference(scope, sha(paving), 'road');
  equal([receipts[0].claim, receipts[0].request.evidence, receipts[0].outcome],
    [scope.site, placementReference, villageCohortPlacementOutcome(placementReference, placement)]);
  equal([receipts[1].claim, receipts[1].request.evidence, receipts[1].outcome], [scope.site + ':road', roadReference, roadReference]);
  const terms = villageBakeryTerms(row), supply = deliveryStockForPolicy(row.stockPolicyRevision);
  const { item } = villageBakeryWares.find(ware => ware.canonicalId === row.canonicalId);
  equal([item.id, item.name, run.item, run.capacity, run.policy, supply.canonicalId, supply.itemId, supply.recurringLot, supply.capacity],
    ['artifice:material:bread', 'Bread', item, 8, row.stockPolicyRevision, row.canonicalId, item.id, true, 8]);
  equal([terms.itemId, terms.stock, terms.stockCapacity, terms.currencyRef], [item.id, 0, 8, 'adventure:coin']);
  const binding = { terms, placementReference };
  equal([state.settlement, state.merchantOffer, receipts[2].claim, JSON.parse(receipts[2].request.evidence), JSON.parse(receipts[2].outcome)],
    [scope.site, binding, 'offer:' + row.canonicalId, binding, { kind: 'civ-merchant-offer', binding }]);
  let account = { wallet: terms.playerFunds, funds: terms.merchantFunds, stock: 0, revision: 0 };
  let inventory = readPrivateInventory('{}', actorId), pending = null;
  const balances = () => ({ wallet: account.wallet, funds: account.funds, stock: account.stock, bread: inventory.stock[item.id] ?? 0,
    cycle: account.lastSupplyCycle });
  const restock = (receipt, cycle, quantity) => {
    const delivery = planSharedMerchantRestock({ terms, account, pending, request: receipt.request });
    assert.ok(delivery, 'Unrecognized restock or invalid supply cycle');
    equal([receipt.outcome, receipt.claim], [delivery.outcome, delivery.claim]);
    const lot = JSON.parse(receipt.outcome);
    equal(lot, { kind: 'adventure-merchant-restock', merchantId: row.canonicalId, itemId: item.id, cycle, quantity });
    account = delivery.account;
    assert.ok(account.stock <= 8);
    return lot;
  };
  const initial = restock(receipts[3], first, first);
  equal(run.initial, balances());
  equal(run.trades.length, 3);
  for (const [i, [side, units]] of [['buy', 120], ['sell', 80], ['buy', 120]].entries()) {
    const trade = run.trades[i], [reserve, action, clear] = receipts.slice(4 + i * 3, 7 + i * 3);
    equal(trade.before, balances());
    const actual = JSON.parse(action.outcome);
    equal(trade.actual, actual);
    equal([actual.kind, actual.merchantId, actual.itemId, actual.currencyRef, actual.side, actual.quantity, actual.totalUnits],
      ['adventure-trade', row.canonicalId, item.id, 'adventure:coin', side, 1, units]);
    equal(trade.quote, units + ' coins');
    assert.ok(trade.text.includes(units + ' coins — confirm to trade.') && trade.text.includes((side === 'buy' ? 'Buy' : 'Sell') + ' Bread'));
    for (const receipt of [reserve, action, clear]) {
      const replay = replayPrivateCommercePending(pending, receipt, receipts[receipt.revision - 2], owner);
      assert.ok(replay, 'Invalid trade reservation or settlement');
      pending = replay.pending;
    }
    equal(pending, null);
    const quote = JSON.parse(action.request.evidence);
    const proposal = planCommerceSettlement(quote, {
      scope: { ...owner, actorId }, accessId: row.canonicalId, currencyRef: terms.currencyRef,
      catalogRevision: terms.catalogRevision, valuationRevision: terms.valuationRevision, stockPolicyRevision: terms.stockPolicyRevision,
      mode: 'survival', active: true, inReach: true, authorized: true, aggregateRevision: action.request.expectedRevision,
      stockCapacity: terms.stockCapacity, balance: account.wallet, merchantFunds: account.funds,
      inventoryQuantity: inventory.stock[item.id] ?? 0, inventoryCapacity: privateCommerceInventoryCapacity(inventory, item.id, true),
      quoteInput: { ...terms, side, quantity: 1, revision: account.revision, stock: account.stock },
    }, request => request === quote);
    assert.ok(proposal.ok, proposal.reason);
    const { playerCurrencyDelta, merchantCurrencyDelta, merchantStockDelta } = proposal.plan;
    account = { ...account, wallet: account.wallet + playerCurrencyDelta, funds: account.funds + merchantCurrencyDelta,
      stock: account.stock + merchantStockDelta, revision: account.revision + 1 };
    inventory = replayPrivateCommerceInventory(inventory, action, terms, owner, reserve);
    assert.ok(inventory, 'Inventory did not replay');
    equal(trade.after, balances());
    // Reproduce the exact IndexedDB bytes the runner saw after each confirmation, including the earlier receipt prefix.
    const prefix = { ...doc, revision: clear.revision, receipts: receipts.slice(0, clear.revision),
      state: JSON.stringify({ ...state, merchantAccount: account, inventory }) };
    equal(sha(prefix), trade.ledgerSha256, 'Changed intermediate paid ledger');
  }
  equal(run.refill.before, balances());
  const delivered = restock(receipts.at(-1), next, 1);
  equal(run.restocks, [initial, delivered]);
  equal([run.refill.after, run.refill.receipt, run.refill.ledgerSha256, run.cold.balances], [balances(), delivered, sha(ledger), balances()]);
  equal([run.account, state.merchantAccount, state.inventory, run.inventory, state.adventure],
    [account, account, inventory, inventory.stock, { pendingTrade: null }]);
  equal([account.wallet, account.funds, account.stock, account.revision, account.lastSupplyCycle, inventory.stock],
    [840, 1160, first, 5, next, { [item.id]: 1 }]);
  return { account, inventory: inventory.stock, item };
}

export function verifyVillageBakerySite({ native, pair, manifest, report, ledger, workday, coldLedger, coldWorkday, visitAudit, screenshots }) {
  const input = { native, pair, manifest, report, ledger, workday, coldLedger, coldWorkday, visitAudit };
  for (const [name, bytes] of Object.entries(input)) assert.ok(Buffer.isBuffer(bytes) && bytes.length, 'Missing raw ' + name);
  const hashes = Object.fromEntries(Object.entries(input).map(([name, bytes]) => [name, sha(bytes)]));
  const run = JSON.parse(report), build = JSON.parse(manifest), survey = JSON.parse(native);
  const context = verifyNative(survey, pair, run), { row, scope, plot } = context;
  equal([run.schema, run.canonicalId, run.sourceVersion, run.placementContractSha256, run.building, run.occupation,
    run.pairSha256, run.nativeReportSha256, run.manifestSha256, run.candidateOnly, run.admitted, run.installed,
    run.verified, run.jobReady, run.errors, run.failure, run.saved],
  ['mythwrought.village-bakery-installed-job.v1', row.canonicalId, row.sourceVersion, row.placementContractSha256, row.building, 'baker',
    hashes.pair, hashes.native, hashes.manifest, true, false, true, true, true, [], undefined, 'World edits verified and saved']);
  // Resolve the original registry from the sealed manifest. An older build must
  // match the source's own runner, dependencies and entire regenerated receipt.
  const registry = 'src/civilization/original-village-bakeries.mjs';
  const archived = build.assets['./' + registry] !== sha(readCode(registry));
  const historical = archived && archivedBuild(row.key);
  const exactHistorical=Object.hasOwn(historicalBakeryReports,hashes.report)?historicalBakeryReports[hashes.report]:null;
  if(exactHistorical){
    equal([row.key,hashes.manifest,run.runnerSha256],[exactHistorical.key,exactHistorical.manifest,exactHistorical.runner],'Changed pinned historical bakery identity');
  } else if (archived) {
    assert.ok(historical && Object.hasOwn(archivedReceipt, row.key), 'Unknown archived bakery');
    equal(run.runnerSha256, historical.runner, 'Changed archived bakery runner');
  } else if (run.runnerSha256 === '88d3df920ddd0fc53c4f89c5cd6989b152f224983af99c3ca81fcec30c366b20') {
    // The prior launcher is limited to its exact published reports. Each report
    // binds the pair, native, seal, saved hashes, custody and screenshots.
    // Keep all downstream service, ledger and dependency replays mandatory.
    assert.ok([
      '9c8afb390c26ee431f222d1ec79a7bec9bfc563a33d0bc29058aeed1c78a07e2', // #538 seed 27193
      'd53ee39d785bad2fcb77c315ceacca356a665386f5618bedd638980cccf9f9d8', // #558 seed 180
      'dd9d4b86660acc891813b5b04e8d813854184542eed34da71574f6a4a6f4f10f', // #547 seed 43
      '292941527c52457429e24509c13dc08544eecf5096e235248fddf632eef2fb16', // #547 seed 27194
      '3fad55285b78961065e6adffb278f633c90b4694aae16f025321dcf01f0c7b32', // #559 seed 27611
      'b073add69c0976d617ae55b71fd5373b3f868d9ba3cf8f860de40f52ed2d39b6', // #560 seed 27051
    ].includes(hashes.report), 'Unpublished prior bakery runner report');
  } else if (run.runnerSha256 === '4b6c33e26d7e92d9493d2b4b8b374971915769e5d490eb65938cf14483a24e31') {
    // Exact admitted-candidate launcher adds scope-only ecology and the actual
    // foreground visual union. Keep native, service, ledger, cold and image checks.
    assert.equal(row.key, 'honeygrain');
    assert.equal(hashes.report, '82daf2c4dac3fdf0a7f33a8faed916085f706156393d2660ec8178a817caa2a6', 'Unreviewed scoped bakery runner report');
  } else if (run.runnerSha256 === '0389521e7508d02fae89619514704afbcb1497248053ce39331aba44c9ffb701') {
    // Mossgrain's real role completed and passed current stock verification before the
    // controlled-launch/pose-capture fix. Keep the exact raw run and all downstream checks.
    assert.equal(row.key, 'mossgrain');
    assert.ok(Object.entries({
      native:'4d5c59be453d8895dfc7e5025deec33adc4374f6e4faa25f02e33b83747eb39e',
      pair:'93e640a3aec3a7d25549c6db7f09cb48e6e54c3d7e0b439f03fc06a7f6b47d8d',
      manifest:'7a32489819cedfbe8797eeb499ef13a77667219b88ee4a69c5f29e2d3e41a636',
      report:'e8b4980c469e2b0eeea0fb514b94f9ccd4829aae4edaa6a2a3bc9b595704d050',
      ledger:'45f24e2a580cadbe5051374156cb0602cbf37c406bda27125fc612083636c047',
      workday:'0a99231737f49761d078ea59db0054b5c1862ccea557ead36c27ec5f8a1be8c6',
      coldLedger:'45f24e2a580cadbe5051374156cb0602cbf37c406bda27125fc612083636c047',
      coldWorkday:'0a99231737f49761d078ea59db0054b5c1862ccea557ead36c27ec5f8a1be8c6',
      visitAudit:'1a24039132d4f1920110588ff7697e063cb334e06f79ed1ca9b857020cae20bb'
    }).every(([key,pin])=>hashes[key]===pin), 'Unreviewed retained Mossgrain bakery role or custody');
  } else if (run.runnerSha256 !== sha(readCode('tests/civ-village-bakery-browser.mjs'))) {
    // The first two installed runs used level travel and a shorter boot timeout.
    assert.ok(['dunemillet', 'honeybrook'].includes(row.key));
    equal(run.runnerSha256, '170a248f01882f6dd8181130f8adf381da272e517a2fd655cad77f7ede8aa633');
  }
  // A retained actual Rimegrain second-site run predates additions of unrelated
  // butcher ware rows. Its exact native, role, ledger, custody and manifest
  // bytes must all match; current service and inventory replay still runs.
  const retainedWares = row.key === 'rimegrain' && !archived && Object.entries({
    native:'18e30af9b5f4839fde1282397ed1fe064a0a43d333ff15ed57ba21e2057214dc',
    pair:'9bce823a901808ff508cb6a304252636208cc2329b9a2bd86ba26e80a3913dbe',
    manifest:'bc23d90719891209dc7a80c2199e35efb5410bd7172e999e1594ce4c3f9fa5d3',
    report:'3fad55285b78961065e6adffb278f633c90b4694aae16f025321dcf01f0c7b32',
    ledger:'633da65aece4fd9aab3c644f9ade249940db053f7a95ed3211abdde84e7577f2',
    coldLedger:'633da65aece4fd9aab3c644f9ade249940db053f7a95ed3211abdde84e7577f2',
    workday:'a5683aaa9d829b049315992376d79994391fdef5a9e363ea4aa78b103cd042bb',
    coldWorkday:'a5683aaa9d829b049315992376d79994391fdef5a9e363ea4aa78b103cd042bb',
    visitAudit:'5b274944b3808bb0c51491734e64275d5084457c51b0add11356dbf1c7494dbf'
  }).every(([k,v])=>hashes[k]===v);
  for (const path of ['assets/civilization/alpha-1515-scope.mjs', registry,
    'src/civilization/ordinary-village-bakery.mjs', 'src/civilization/original-shop-wares.mjs',
    'src/civilization/stock-settlement-commerce.mjs', 'src/age-of-discovery/commerce-settlement.mjs']) {
    let expected = sha(readCode(path));
    if (archived && path === registry) expected = historical.registry;
    if (historical?.wares && path === 'src/civilization/original-shop-wares.mjs') expected = historical.wares;
    if (retainedWares && path === 'src/civilization/original-shop-wares.mjs') expected = '1f7f3ddf430595b3d8604e6452716e68108fe6c1d799622c355446f44e6ac325';
    // Exact archived receipt and historical delivery implementation are both pinned; later workshop-only additions preserve Bread behavior.
    if (historical?.commerce && path === 'src/age-of-discovery/commerce-settlement.mjs') expected = historical.commerce;
    if(exactHistorical){assert.ok(Object.hasOwn(exactHistorical.dependencies,path),'Missing pinned historical dependency');expected=exactHistorical.dependencies[path];}
    equal(build.assets['./' + path], expected, 'Changed sealed dependency ' + path);
  }
  const cycles = verifyService(run, workday, context);
  const { account, inventory, item } = verifyLedger(run, ledger, context, cycles);
  assert.ok(coldLedger.equals(ledger) && coldWorkday.equals(workday), 'Cold ledger or workday differs from the saved data');
  equal([run.warm.ledgerSha256, run.warm.workdaySha256, run.cold.origin, run.cold.fromServiceWorker, run.cold.ledgerSha256,
    run.cold.workdaySha256, run.cold.exactOwners, run.cold.glError, run.cold.contextLost],
  [hashes.ledger, hashes.workday, 'ECONNREFUSED', true, hashes.coldLedger, hashes.coldWorkday, true, 0, false]);
  assert.match(build.assets['./'], pin);
  equal(run.boots, [false, true].map(originStopped => ({ fromServiceWorker: true, offline: true, originStopped, htmlSha256: build.assets['./'] })));
  checkColdCustody(run.custody, JSON.parse(visitAudit));
  const [warm, cold] = run.custody.launches;
  assert.ok(cold.startedMs > warm.closedMs && run.wallSeconds > 0);
  equal(Object.keys(run.screenshots).sort(), pictures.toSorted());
  equal(Object.keys(screenshots).sort(), pictures.toSorted());
  for (const name of pictures) {
    const image = screenshots[name];
    assert.ok(Buffer.isBuffer(image) && image.length > 1000 && image.subarray(0, 8).toString('hex') === '89504e470d0a1a0a' &&
      image.toString('ascii', 12, 16) === 'IHDR' && image.readUInt32BE(16) >= 640 && image.readUInt32BE(20) >= 360 &&
      image.toString('ascii', -8 + image.length, image.length - 4) === 'IEND', 'Invalid screenshot ' + name);
    equal(sha(image), run.screenshots[name], 'Changed screenshot ' + name);
  }
  assert.notEqual(run.screenshots['buy-quote.png'], run.screenshots['sell-quote.png']);
  const receipt = {
    schema: 'mythwrought.verified-village-bakery-job-site.v1', verifiedFunctional: true, installedFunctional: true,
    candidateOnly: true, admitted: false, cataloged: false, independentPixelCredit: false,
    source: row.canonicalId, version: row.sourceVersion, contract: row.placementContractSha256,
    placementContractSha256: row.placementContractSha256, building: row.building, occupation: row.occupation, worker: run.workerId,
    scope, plot, name: run.settlement, origin: plot.origin, fixtures: row.fixtures, stockPolicyRevision: row.stockPolicyRevision,
    itemId: item.id, itemName: item.name, prices: { buy: 120, sell: 80 }, capacity: 8, account, inventory, cycles,
    reportSha256: hashes.report, nativeReportSha256: hashes.native, nativePairSha256: hashes.pair, pairSha256: hashes.pair,
    manifestSha256: hashes.manifest, ledgerSha256: hashes.ledger, workdaySha256: hashes.workday,
    pins: { ...hashes, runner: run.runnerSha256, counter: run.screenshots['counter.png'], coldCounter: run.screenshots['cold-counter.png'] },
    screenshots: run.screenshots, wallSeconds: run.wallSeconds, ordinarySitesVerified: 1, catalogSitesRequired: 2,
  };
  const companions = { 'report.json': report, 'pair.json': pair, 'private-manifest.json': manifest };
  assert.ok(verifyCompanionPins(receipt, name => companions[name]));
  if(exactHistorical?.receipt)equal(sha(JSON.stringify(receipt,null,2)+'\n'),exactHistorical.receipt,'Changed pinned historical bakery proof');
  else if(archived&&!exactHistorical) equal(sha(JSON.stringify(receipt, null, 2) + '\n'), archivedReceipt[row.key], 'Changed archived bakery proof');
  return receipt;
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const [native, pair, directory, manifest, ...extra] = process.argv.slice(2);
  assert.ok(native && pair && directory && manifest && !extra.length, 'Pass NATIVE_REPORT PAIR RUN_DIRECTORY MANIFEST');
  const read = name => readFileSync(join(directory, name));
  const receipt = verifyVillageBakerySite({ native: readFileSync(native), pair: readFileSync(pair), manifest: readFileSync(manifest),
    report: read('report.json'), ledger: read('ledger.json'), workday: read('workday.json'), coldLedger: read('cold-ledger.json'),
    coldWorkday: read('cold-workday.json'), visitAudit: read('visit-audit.json'),
    screenshots: Object.fromEntries(pictures.map(name => [name, read(name)])) });
  console.log(JSON.stringify(receipt, null, 2));
}
