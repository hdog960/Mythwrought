import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { inspectVillageWorkplaces } from '../../src/civilization/desert-village-workplaces.mjs';
import { forestLumberyardWorkday } from '../../src/civilization/original-forest-lumberyard.mjs';
import { consecutiveVillageRoadStages, openVillagePlacementStage, villagePlacementStageScope } from '../../src/civilization/placement-stage.mjs';
import { mountSettlementConstruction } from '../../src/civilization/settlement-materializer.mjs';
import { proceduralSettlementSites, settlementBiomeAt, settlementClassAtRegion, settlementRegionContains }
  from '../../src/civilization/site-discovery.mjs';
import { pavedRoadPosition, VILLAGE_ROAD_PAVING_ID } from '../../src/civilization/village-road.mjs';
import { traverseRetainedDescent } from '../../src/living-underworld/retained-switchback-descent-route.mjs';
import { openM2World, planM2WorldChoice } from '../../src/manual-biomes/m2-runtime-bridge.mjs';
import { collides } from '../../src/voxel.mjs';
import { storageForVillageImage } from './village-plot-replay.mjs';

const { canonicalId, sourceVersion, turns, extents, key, occupation, intents, route } = forestLumberyardWorkday;
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const generator = 'mythwrought-world-ascension-v120', biome = 'enchanted-forest';

/** The frozen original as the pinned Builder authenticates it. Only a Town takes a small craft building. */
export const forestLumberyardSource = Object.freeze({ canonicalId, sourceVersion, turns, biome, category: 'lumberyard', settlement: 'town',
  path: 'src/building-pool/roadmap-3b/m2-hinterland.mjs', blob: '2043f2602298c5c5c88a36fbc7fbe7331457bb49',
  placementContractSha256: '9d46f3d4d3d97f4cece84c1036883371dd73c1bd4aba03e1c61f14d9ecebb51b' });
/** Where a customer stands: beside the worker's freight stop, in the Builder's two-wide freight lane. */
export const forestLumberyardCounter = Object.freeze([19, 2, 19]);

/**
 * Authenticate one detached v120 Forest Town placement and road for this exact yard, from its bytes alone.
 * `heldLots` are [minX, minZ, maxX, maxZ] columns that belong to other buildings. The result admits nothing and signs nothing.
 */
export function receiveForestLumberyardTown(bytes, { pairSha256, heldLots = [] } = {}) {
  assert.equal(sha(bytes), pairSha256, 'These are not the pinned pair bytes');
  assert.ok(heldLots.every(lot => lot.length === 4 && lot.every(Number.isSafeInteger) && lot[0] < lot[2] && lot[1] < lot[3]), 'Invalid held lot');
  const pair = JSON.parse(bytes), scope = villagePlacementStageScope(pair.placement);
  assert.deepEqual(pair.scope, scope, 'The pair names a different site than its placement');
  const [, , seed, regionX, regionZ] = scope.site.split(':').map(Number);
  assert.deepEqual([scope.seed, scope.generator, settlementClassAtRegion(seed, regionX, regionZ)], [seed, generator, 'town'],
    'This yard needs a stock v120 Town region');
  assert.ok(consecutiveVillageRoadStages(pair.placement, pair.paving, scope), 'The road must follow this exact placement');
  const { stage: placed } = openVillagePlacementStage(pair.placement, scope), { stage: paved } = openVillagePlacementStage(pair.paving, scope);
  const [plot, ...others] = placed.plots;
  assert.deepEqual([plot.canonicalId, plot.sourceVersion, plot.turns, others], [canonicalId, sourceVersion, turns, []], 'The pair must hold only this exact yard');
  const { base, profile, ...construction } = placed.before;
  assert.ok(JSON.parse(base[0]).edits.length === 0 && Object.values(construction).flat().every(value => value === null), 'The yard must start from untouched ground');

  const open = image => {
    const storage = storageForVillageImage(seed, image), { world, source } = openM2World(storage, planM2WorldChoice(String(seed)));
    assert.equal(source, 'primary');
    mountSettlementConstruction(world, storage, { includePack3: true, allowCompactPack1: true });
    return world;
  };
  const [site] = proceduralSettlementSites(open(placed.before), regionX, regionZ);
  assert.deepEqual([site?.id, site?.classification, site?.biome], [scope.site, 'town', biome], 'Stock discovery must find this Forest Town');

  const world = open(paved.staged), at = local => local.map((value, axis) => value + plot.origin[axis]), road = paved.road.map(cell => cell.at);
  const columns = new Set([...world.base.edits.keys()].map(cell => { const [x, , z] = cell.split(','); return x + ',' + z; }));
  for (let x = -1; x <= extents.x; x++) for (let z = -1; z <= extents.z; z++) columns.add([plot.origin[0] + x, plot.origin[2] + z].join(','));
  for (const [x, , z] of road) columns.add(x + ',' + z);
  for (const column of columns) {
    const [x, z] = column.split(',').map(Number);
    assert.ok(settlementRegionContains(regionX, regionZ, x, z) && settlementBiomeAt(x, z, seed) === biome, 'The yard leaves its Forest Town at ' + column);
    assert.ok(!heldLots.some(([minX, minZ, maxX, maxZ]) => x >= minX && x < maxX && z >= minZ && z < maxZ), 'The yard touches a held lot at ' + column);
  }

  const [lane] = inspectVillageWorkplaces(world, placed.plots, [{ ...forestLumberyardWorkday, publicCell: forestLumberyardCounter }]);
  assert.ok(lane, 'The authored worker route, fixtures and counter must all be intact here');
  assert.ok(road.length > 1 && road.every(cell => world.get(...cell) === VILLAGE_ROAD_PAVING_ID), 'Every road cell must be real paving');
  // Walk a player from the far end of the road, through the material gate, to the counter and back.
  const walk = [[12, 2, 24]].map(at), [gateX, , gateZ] = walk[0], end = road.at(-1), next = road.at(-2);
  const paving = new Map(road.map(([x, y, z]) => [x + ',' + z, y]));
  const stand = (x, z, from) => paving.has(x + ',' + z) ? pavedRoadPosition(world, x, paving.get(x + ',' + z) + 1, z).feet :
    [0, -1, 1].map(step => from + step).find(feet => !collides(world, x + .5, feet, z + .5) && collides(world, x + .5, feet - .002, z + .5));
  const outside = [];
  for (let z = gateZ + 1; z <= road[0][2]; z++) outside.push([gateX, z]);
  outside.push(...road.map(([x, , z]) => [x, z]), [2 * end[0] - next[0], 2 * end[2] - next[2]]);
  for (const [x, z] of outside) {
    const feet = stand(x, z, Math.round(walk.at(-1)[1]));
    assert.ok(feet !== undefined, 'The road has no footing at ' + [x, z]);
    walk.push([x, feet, z]);
  }
  const inside = [...Array.from({ length: 5 }, (_, i) => [12, 2, 23 - i]), ...Array.from({ length: 7 }, (_, i) => [13 + i, 2, 19])].map(at);
  const course = [...walk.toReversed(), ...inside].map(([x, feet, z]) => ({ x, feet, z }));
  for (const path of [course, course.toReversed()]) {
    const { ok, reached, reason } = traverseRetainedDescent(world, path);
    assert.ok(ok, 'A player cannot walk the road to the counter: ' + JSON.stringify({ reason, at: path[reached] }));
  }
  return Object.freeze({ scope, site, plot, pairSha256, placementSha256: sha(pair.placement), pavedStageSha256: sha(pair.paving),
    road, counter: at(forestLumberyardCounter), station: lane.route.at(-1), workerId: [scope.site, key, occupation].join(':'),
    pair, admitted: false, grantsAuthority: false });
}

/** Check one installed purchase report and its raw ledger against an authenticated site and the game's own lumber terms. */
export function verifyForestLumberyardPurchase({ report, ledger, received, terms }) {
  const { scope, plot, placementSha256, pavedStageSha256, pairSha256, counter, station, workerId } = received;
  assert.deepEqual([report.scope, report.plot, report.pairSha256, report.errors, report.candidateOnly, report.installed, report.admitted],
    [scope, plot, pairSha256, [], true, true, false], 'A detached installed run of this exact site is required');
  assert.match(report.manifestSha256, /^[a-f0-9]{64}$/);
  const receipt = { placementSha256, pavedStageSha256, plots: [plot] };
  assert.deepEqual([report.warm.receipt, report.cold.receipt], [receipt, receipt], 'The signed placement and road must not change');
  const worker = ({ id, registrationRevision, placementRevision, intent, completedCycles, actor }) => {
    assert.deepEqual([id, registrationRevision, placementRevision, intent, completedCycles, actor?.grounded], [workerId, 1, 1, intents.rest[0], 1, true]);
    assert.ok(Math.hypot(actor.position[0] - station[0], actor.position[2] - station[2]) <= .18 && Math.abs(actor.position[1] - station[1]) <= .025,
      'The lumber worker must stand at the authored freight stop');
  };
  const customer = pose => assert.ok(pose.onGround && pose.creative === false && pose.seed === scope.seed && Math.floor(pose.x) === counter[0] &&
    Math.floor(pose.z) === counter[2] && Math.abs(pose.feet - counter[1]) <= .025, 'The customer must stand at the counter in Survival');
  worker(report.warm.worker); worker(report.cold.worker); customer(report.warm.pose); customer(report.cold.pose);

  assert.equal(sha(ledger), report.warm.ledgerSha256, 'The report must match its raw ledger');
  const { receipts, state: encoded } = JSON.parse(ledger), state = JSON.parse(encoded);
  assert.deepEqual(receipts.map(({ request }) => request.source), ['civ:placement', 'civ:road', 'civ:merchant-offer', 'civ:commerce:restock',
    'civ:commerce:reserve', 'civ:commerce:action', 'civ:commerce:clear'], 'Exactly one delivery and one purchase');
  const [restock, purchase] = [receipts[3], receipts[5]].map(({ outcome }) => JSON.parse(outcome));
  assert.deepEqual(restock, { kind: 'adventure-merchant-restock', merchantId: canonicalId, itemId: terms.itemId, cycle: 1, quantity: 1 });
  assert.deepEqual([purchase.kind, purchase.merchantId, purchase.itemId, purchase.side, purchase.quantity, purchase.totalUnits],
    ['adventure-trade', canonicalId, terms.itemId, 'buy', 1, 120]);
  assert.deepEqual([state.merchantAccount, state.inventory.stock], [{ wallet: 880, funds: 1120, stock: 0, revision: 2, lastSupplyCycle: 1 }, { [terms.itemId]: 1 }]);

  assert.equal(report.saved, 'World edits verified and saved', 'The normal Settings Save must confirm');
  assert.equal(report.originClosed, 'ECONNREFUSED', 'The second browser must start with the origin stopped');
  assert.deepEqual([report.cold.ledgerSha256, report.cold.workdaySha256, report.cold.fromServiceWorker, report.cold.glError, report.cold.contextLost],
    [report.warm.ledgerSha256, report.warm.workdaySha256, true, 0, false], 'The separate offline browser must recover the same purchase and workday');
  assert.ok(report.cold.startedMs > report.warm.closedMs, 'The offline browser must be a separate later process');
  return true;
}
