import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import test from 'node:test';
import { pathToFileURL } from 'node:url';
import { recipes } from '../src/age-of-artifice/cp/craft.mjs';
import { priceQuote } from '../src/age-of-discovery/commerce-quote.mjs';
import { allowsRegisteredMerchantWare, deliveryStockForPolicy, lastDeliveryCycle } from '../src/age-of-discovery/commerce-settlement.mjs';
import { privateCivilizationActor as actorId } from '../src/age-of-integration/private-inventory-ports.mjs';
import { planSharedMerchantRestock } from '../src/age-of-integration/private-roster-adoption.mjs';
import { fingerprintManual14Rows, openManual14ExpandedStore, prepareManual14Expansion } from '../src/builder-assets/manual14-expanded-store.mjs';
import { createManual14ExpandedBridge } from '../src/builder-assets/manual14-layer.mjs';
import { manual14ChunkKey } from '../src/builder-assets/manual14-mesh.mjs';
import { VoxelWorld } from '../src/voxel.mjs';
import { allowsNewAlphaBuilding } from '../src/civilization/alpha-building-scope.mjs';
import { resolveHearthCell } from '../src/civilization/hearth-materializer.mjs';
import { resolveOriginalManual14Construction } from '../src/civilization/manual14-expanded-world.mjs';
import { openMaterialWorkshop } from '../src/civilization/ordinary-material-workshop.mjs';
import { authorizeOrdinaryInstitutionHill } from '../src/civilization/ordinary-theater-hill.mjs';
import { materialWorkshops, materialWorkshopForPlot, matchesModuleProducer, workshopForProducer } from '../src/civilization/original-material-workshops.mjs';
import { originalModulePlacement } from '../src/civilization/original-module-placement-contract.mjs';
import { openVillagePlacementStage, villageCohortPlacementOutcome, villagePlacementReceiptReference } from '../src/civilization/placement-stage.mjs';
import { redwashTerms } from '../src/civilization/redwash-stock-commerce.mjs';
import { isSettlementSizeEligible } from '../src/civilization/settlement-catalog-offer.mjs';
import { originalModuleStaticPlacements } from '../src/civilization/settlement-materializer.mjs';
import { createM7MobCollisionReader } from '../src/mobs/ecosystem-world-geometry.mjs';
import { FIXED_STEP, MobEngine } from '../src/mobs/engine.mjs';
import { createWorldQuery } from '../src/mobs/world-query.mjs';
import { waterImmersion } from '../src/physics.mjs';
import { runtimeSectionForY } from '../src/world-height.mjs';
import { verifyMaterialWorkshopNative } from '../tools/civilization/material-workshop-native.mjs';
import { authenticatePinnedBlueprint, openPinnedBuilderSources } from '../tools/civilization/pinned-builder-sources.mjs';
import { inspectSavedVillageStage } from '../tools/civilization/village-plot-replay.mjs';
import { nativeJournalDatabases } from './helpers/duplicative-rpg-native-journal-db.mjs';

const hash = value => createHash('sha256').update(typeof value === 'string' ? value : JSON.stringify(value)).digest('hex');
const products = { carpenter: 'splitwood-slat', 'mining-workshop': 'flint-flake' };
const adjacent = ([x, , z], [u, , v]) => Math.abs(x - u) + Math.abs(z - v) === 1;

test('only exact Alpha workshop placements bind a unique worker and stock policy', () => {
  assert.deepEqual(new Set(materialWorkshops.map(r => r.occupation)), new Set(Object.keys(products)));
  for (const field of ['canonicalId', 'key', 'stockPolicyRevision'])
    assert.equal(new Set(materialWorkshops.map(r => r[field])).size, materialWorkshops.length, field);
  for (const row of materialWorkshops) {
    const { canonicalId, sourceVersion, turns, route, publicCell, fixtures } = row;
    const [, occupation, biome, size] = canonicalId.split(':');
    assert.ok(allowsNewAlphaBuilding(row) && isSettlementSizeEligible(row.classification, size), canonicalId);
    assert.deepEqual([row.occupation, row.biome, row.key, turns, row.publicShift],
      [occupation, biome, canonicalId.replaceAll(':', '-'), 0, 0]);
    const plot = { canonicalId, sourceVersion, turns };
    assert.equal(materialWorkshopForPlot(plot), row);
    for (const drift of [{ canonicalId: canonicalId + '0' }, { sourceVersion: '0'.repeat(64) }, { turns: 1 }])
      assert.ok(!materialWorkshopForPlot({ ...plot, ...drift }));
    assert.equal(fixtures.length, 2);
    assert.ok(adjacent(route[0], fixtures[0].at) && adjacent(route.at(-1), fixtures[1].at), canonicalId);
    assert.ok(route.length > 1 && route.slice(1).every((p, i) => adjacent(p, route[i]) && p[1] === route[i][1]));
    assert.ok(adjacent(publicCell, route.at(-1)) && !route.some(p => p.join() === publicCell.join()));
  }
});

test('completed shifts consume exact materials once, including catch-up, and stop after the founding supply', () => {
  for (const { canonicalId, occupation, stockPolicyRevision } of materialWorkshops) {
    const recipe = recipes.find(r => r.id === 'artifice:recipe:' + products[occupation]);
    const [{ itemId, quantity }] = recipe.outputs;
    const supply = deliveryStockForPolicy(stockPolicyRevision);
    const lots = 8 / quantity;
    assert.deepEqual([supply.canonicalId, supply.itemId, supply.crafting, supply.capacity, lastDeliveryCycle(supply)],
      [canonicalId, itemId, recipe, 8, lots], canonicalId);
    const terms = { ...redwashTerms, merchantId: canonicalId, itemId, stockPolicyRevision, stockCapacity: 8, stock: 0 };
    assert.ok(allowsRegisteredMerchantWare(terms));
    assert.deepEqual(['buy', 'sell'].map(side =>
      priceQuote({ ...terms, side, quantity: 1, revision: 1, stock: quantity }, () => true).totalUnits), [120, 80]);
    const restock = (account, cycle, pending = null) => planSharedMerchantRestock({ terms, account, pending,
      request: { actorId, source: 'civ:commerce:restock', attemptId: 'supply:' + cycle + ':restock',
        sourceRevision: '1', evidence: String(cycle) } });
    let account = { revision: 0, stock: 0, wallet: terms.playerFunds, funds: terms.merchantFunds };
    assert.equal(restock(account, 0), null);
    assert.equal(restock(account, 1, { pending: true }), null);
    for (const cycle of [1, 2, lots]) {
      const count = cycle - (account.lastSupplyCycle ?? 0);
      const delivery = restock(account, cycle);
      assert.deepEqual(JSON.parse(delivery.outcome), {
        kind: 'adventure-merchant-restock', merchantId: canonicalId, itemId, cycle, quantity: count * quantity,
        recipeId: recipe.id, consumed: recipe.ingredients.map(i => ({ ...i, quantity: count * i.quantity })),
      });
      account = delivery.account;
      assert.equal(account.stock, cycle * quantity);
      assert.equal(restock(account, cycle), null);
    }
    assert.equal(restock({ ...account, stock: 0 }, lots + 1), null, 'Selling out cannot create more materials');
  }
});

const { BUILDER, MATERIAL_WORKSHOP_SITES } = process.env;
const builder = BUILDER && openPinnedBuilderSources(BUILDER);
const mapped = materialWorkshops.filter(row => row.producerId);
test('distinct producer IDs belong only to exact original workshop contracts', () => {
  assert.equal(mapped.length, 12);
  assert.equal(new Set(mapped.map(row => row.producerId)).size, mapped.length);
  for (const row of mapped) {
    const { canonicalId, producerId, sourceVersion } = row;
    const other = mapped.find(r => r !== row);
    assert.equal(workshopForProducer(producerId, sourceVersion), row);
    assert.equal(workshopForProducer(producerId, other.sourceVersion), undefined);
    assert.equal(materialWorkshopForPlot({ ...row, canonicalId: producerId }), undefined);
    assert.ok(matchesModuleProducer(row, producerId));
    assert.ok(!matchesModuleProducer(row, canonicalId));
    assert.ok(!matchesModuleProducer(row, other.producerId));
    assert.ok(!matchesModuleProducer({ ...row, sourceVersion: other.sourceVersion }, producerId));
    assert.ok(!matchesModuleProducer({ ...row, canonicalId: producerId }, producerId));
    assert.ok(!matchesModuleProducer({ ...row, canonicalId: 'r3:foreign' }, producerId));
  }
  const ordinary = { canonicalId: 'r3:unrelated', sourceVersion: mapped[0].sourceVersion };
  assert.ok(matchesModuleProducer(ordinary, ordinary.canonicalId));
  assert.ok(!matchesModuleProducer(ordinary, 'r3a:unrelated'));
});

async function readOriginal(row) {
  const { inherited } = await builder;
  const { canonicalId, sourceVersion, biome } = row;
  const { blueprint } = await inherited.inspectPlacementSource(canonicalId, sourceVersion);
  assert.equal(hash(blueprint), sourceVersion, canonicalId);
  const { createPlacementContract } = await import(pathToFileURL(resolve(BUILDER, 'src/building-pool/unified/placement.mjs')));
  const contract = createPlacementContract(originalModulePlacement(blueprint, sourceVersion, biome));
  assert.equal(hash(contract), row.placementContractSha256, canonicalId);
  return { blueprint, contract };
}

test('original producer bytes survive canonical placement, hill authorization and expanded construction', {
  skip: !BUILDER && 'Set BUILDER to the frozen Builder checkout',
}, async () => {
  const { inherited, sources } = await builder;
  for (const row of mapped) {
    const { canonicalId, producerId, sourceVersion, classification, biome } = row;
    const source = sources.get(canonicalId), { blueprint, contract } = await readOriginal(row);
    assert.equal(source.producerId, producerId);
    assert.equal(sources.has(producerId), false);
    assert.equal(inherited.get(producerId), inherited.get(canonicalId));
    assert.equal(authenticatePinnedBlueprint(blueprint, source), sourceVersion);
    assert.throws(() => authenticatePinnedBlueprint(blueprint, { ...source, producerId: canonicalId }));
    assert.throws(() => authenticatePinnedBlueprint({ ...blueprint, type: 'foreign' }, source));
    assert.equal(contract.canonicalId, canonicalId);
    const site = { classification, biome };
    const authorized = await authorizeOrdinaryInstitutionHill(site, blueprint, contract);
    assert.equal(authorized?.source, JSON.stringify(blueprint), canonicalId);
    assert.equal(authorized?.contract, JSON.stringify(contract), canonicalId);
    assert.equal(await authorizeOrdinaryInstitutionHill(site, { ...blueprint, id: canonicalId }, contract), null);
    assert.equal(await authorizeOrdinaryInstitutionHill(site, { ...blueprint, type: 'foreign' }, contract), null);
    assert.equal(await authorizeOrdinaryInstitutionHill(site, blueprint, { ...contract, canonicalId: producerId }), null);
    assert.equal(await authorizeOrdinaryInstitutionHill(site, blueprint, { ...contract, orientations: [1] }), null);
    const catalog = { get: () => ({ canonicalId, sourceVersion, placement: contract, settlements: [classification] }),
      loadBlueprint: () => blueprint };
    const original = { canonicalId, sourceVersion, recipeSha256: sourceVersion, origin: [0, 0, 0], turns: 0 };
    const { recipeBytes, rows } = await resolveOriginalManual14Construction(catalog, original);
    assert.equal(createHash('sha256').update(recipeBytes).digest('hex'), sourceVersion);
    assert.ok(rows.length);
    const altered = { ...catalog, loadBlueprint: () => ({ ...blueprint, id: canonicalId }) };
    await assert.rejects(resolveOriginalManual14Construction(altered, original), /exact original module/);
    await assert.rejects(resolveOriginalManual14Construction(catalog, { ...original, turns: 1 }), /placement is unavailable/);
  }
});

test('originals retain the frozen gate, placement and two physical fixtures', {
  skip: !BUILDER && 'Set BUILDER to the frozen Builder checkout',
}, async () => {
  for (const row of materialWorkshops) {
    const { canonicalId, sourceVersion } = row, { blueprint, contract } = await readOriginal(row);
    assert.deepEqual(contract.entrances, [{ at: row.gate, facing: 'south', road: true }]);
    const cells = new Map(originalModuleStaticPlacements(blueprint, sourceVersion).map(c => [c.at.join(), c]));
    for (const fixture of row.fixtures) {
      const cell = cells.get(fixture.at.join()), shape = resolveHearthCell(cell);
      assert.deepEqual([cell.asset, shape.numericId, shape.orientation, shape.sourcePack === 2],
        [fixture.asset, fixture.numericId, fixture.orientation, Boolean(fixture.pack2)], canonicalId);
      if (fixture.variant !== undefined) assert.equal(shape.variant, fixture.variant);
    }
    for (const [x, , z] of [...row.route, row.publicCell]) {
      assert.equal(cells.get([x, 1, z].join())?.asset, row.occupation === 'carpenter' ? 'pack2:013' : 'pack1:007');
      assert.ok(!cells.has([x, 2, z].join()) && !cells.has([x, 3, z].join()), canonicalId);
    }
  }
});

test('Desert Large 3 uses one authenticated recipe without expanding ordinary construction or edit limits', {
  skip: !BUILDER && 'Set BUILDER to the frozen Builder checkout',
}, async () => {
  const row = materialWorkshops.find(r => r.canonicalId === 'r3:mining-workshop:desert:large:3');
  const { canonicalId, sourceVersion, classification, turns, producerId } = row;
  const { blueprint, contract } = await readOriginal(row);
  const catalog = { get: id => id === canonicalId && { canonicalId, sourceVersion, placement: contract, settlements: [classification] },
    loadBlueprint: () => blueprint };
  const resolveSource = ref => resolveOriginalManual14Construction(catalog, ref);
  const source = { canonicalId, sourceVersion, recipeSha256: sourceVersion, origin: [-17941, 8, 14088], turns, count: 9336 };
  const { rows } = await resolveSource(source);
  assert.equal(rows.length, source.count);
  assert.throws(() => fingerprintManual14Rows(rows), /row budget/);
  source.rowsSha256 = await fingerprintManual14Rows(rows, source);
  assert.equal(source.rowsSha256, 'fba08f15bad29fac37fe8c455bd7df1026d645b8ea1344b6e2159caecc61083b');
  const memory = new Map(), storage = { getItem: key => memory.get(key) ?? null,
    setItem: (key, value) => memory.set(key, value), removeItem: key => memory.delete(key) };
  const options = { seed: 1417612859, generator: 'mythwrought-world-ascension-v120', resolveSource, hasWriteAuthority: () => true };
  const { keys, staged } = await prepareManual14Expansion(storage, options);
  for (const key of Object.keys(keys)) storage.setItem(keys[key], staged[key]);
  const store = await openManual14ExpandedStore(storage, options);
  const prepare = (sources, pages = []) => store.prepare({ sources, pages });
  for (const drift of [{ canonicalId: producerId }, { turns: 1 }, { count: 9335 },
    { sourceVersion: '0'.repeat(64) }, { recipeSha256: '0'.repeat(64) }, { rowsSha256: '0'.repeat(64) }])
    await assert.rejects(prepare([{ ...source, ...drift }]), /source reference|rows differ/);
  await assert.rejects(prepare([source, source]), /directory row budget/);
  const preparedOriginal = await prepare([source]);
  assert.equal(preparedOriginal.count, 9336);
  assert.ok([...preparedOriginal.directory.values()].every(r => r.count <= 1024));
  const page = (at, row) => ({ key: manual14ChunkKey(at), changes: [{ at, row }] });
  const [first, ...rest] = rows, extra = [-18000, 10, 14100], remove = page(first.at, null);
  assert.throws(() => preparedOriginal.prepareEdits([remove, page(extra, { ...first, at: extra })]), /logical row budget/);
  const world = new VoxelWorld(options.seed);
  const altered = { ...first, orientation: 1 };
  const overridden = await prepare([source], [page(first.at, altered)]);
  assert.throws(() => createManual14ExpandedBridge(world, store, { preparedOriginal: overridden }), /unmodified/);
  const bridge = createManual14ExpandedBridge(world, store, { preparedOriginal });
  assert.match(bridge.placeMany(rest).reason, /Invalid manual/);
  assert.match(bridge.placeMany([altered, ...rest]).reason, /differs from its source/);
  assert.match(bridge.placeMany([rest[0], ...rest]).reason, /Overlapping/);
  assert.equal(store.view.revision, 0);
  assert.equal(storage.getItem(keys.primary), staged.primary);
  assert.equal(storage.getItem(keys.previousGood), staged.previousGood);
});

// Optional replay of saved native sites. The placement and road come from a verified pair.
// The catalog lookup and browser storage are disposable test ports. No production admission.
test('registered workers complete a physical round trip before serving and retain it across reopen', {
  skip: !(BUILDER && MATERIAL_WORKSHOP_SITES) && 'Set BUILDER and MATERIAL_WORKSHOP_SITES to replay native pairs',
}, async t => {
  const sites = materialWorkshops.filter(row => existsSync(resolve(MATERIAL_WORKSHOP_SITES, row.canonicalId, 'pair.json')));
  assert.ok(sites.length, 'Expected <canonicalId>/pair.json and native.json under MATERIAL_WORKSHOP_SITES');
  for (const row of sites) await t.test(row.canonicalId, async () => {
    const { canonicalId, sourceVersion, occupation, classification, biome, size } = row;
    const file = name => readFile(resolve(MATERIAL_WORKSHOP_SITES, canonicalId, name));
    const bytes = await file('pair.json'), { scope, plot } = verifyMaterialWorkshopNative(await file('native.json'), bytes);
    assert.equal(materialWorkshopForPlot(plot), row);
    const { blueprint, contract } = await readOriginal(row);
    const entry = { canonicalId, sourceVersion, category: occupation, settlements: [classification], biome, size, placement: contract };
    const catalog = { get: id => id === canonicalId ? entry : null,
      loadBlueprint: (id, q) => id === canonicalId && q.version === sourceVersion && q.settlement === classification ? blueprint : null };
    const { placement, paving } = JSON.parse(bytes);
    const { stage } = openVillagePlacementStage(paving, scope), roads = stage.road.map(cell => cell.at.join());
    const ref = villagePlacementReceiptReference(scope, hash(placement));
    const road = villagePlacementReceiptReference(scope, hash(paving), 'road');
    const receipts = { scope, placementSha256: hash(placement), pavedStageSha256: hash(paving),
      placement: { revision: 1, claim: scope.site, request: { source: 'civ:placement', evidence: ref },
        outcome: villageCohortPlacementOutcome(ref, placement) },
      paving: { revision: 2, claim: scope.site + ':road', request: { source: 'civ:road', evidence: road, expectedRevision: 1 }, outcome: road } };
    await inspectSavedVillageStage(paving, async world => {
      const { indexedDB } = nativeJournalDatabases(), memory = new Map();
      const storage = { getItem: k => memory.get(k) ?? null, setItem: (k, value) => memory.set(k, value) };
      const [x, feet, z] = row.publicCell.map((v, axis) => v + plot.origin[axis]);
      const customer = { x: x + .5, feet, z: z + .5, onGround: true };
      let status;
      const ports = { indexedDB, storage, isCurrent: () => true, getWorld: () => world, canTrade: () => true,
        readPlayer: () => customer, readCitizen: id => id === status?.id ? status : null };
      const open = () => openMaterialWorkshop(ports, receipts, { roads, catalog }, occupation);
      assert.equal(await openMaterialWorkshop(ports, receipts, { roads: [], catalog }, occupation), null);
      const { citizen, venue, observe } = await open();
      const query = createWorldQuery(createM7MobCollisionReader(world), { resident: () => true, sectionAt: runtimeSectionForY,
        observe: ([x, feet, z]) => ({ hazard: waterImmersion(world, { x, feet, z }) > 0 }) });
      const work = citizen.createWorkday(), engine = new MobEngine(query, scope.seed, { resolveSpecies: () => citizen.species });
      const id = engine.spawn(citizen.species.id, work.start);
      assert.ok(id && engine.get(id).grounded);
      const duties = new Set();
      for (let tick = 0; tick < 6000; tick++) {
        engine.advance(FIXED_STEP, actor => work.command(actor, FIXED_STEP, () => true, citizen.servesAtWorkplace()), id);
        const actor = engine.get(id);
        status = { id: citizen.id, actor, intent: work.intent, registrationRevision: citizen.registrationRevision,
          placementRevision: citizen.placementRevision };
        duties.add(work.intent);
        if (work.completedCycles !== citizen.readCompletedCycles()) assert.ok(citizen.saveWorkday(work.snapshot(actor.position)));
        if (work.completedCycles && venue.isTradeAvailable()) break;
        if (!work.completedCycles && work.intent === row.intents.rest[0]) assert.equal(venue.isTradeAvailable(), false);
      }
      assert.deepEqual(duties, new Set([...row.intents.travel, ...row.intents.rest]));
      assert.equal(work.completedCycles, 1);
      assert.equal(observe()?.canonicalId, canonicalId);
      assert.equal(venue.isTradeAvailable(), true);
      customer.x += 1;
      assert.equal(venue.isTradeAvailable(), false);
      assert.ok(citizen.saveWorkday(work.snapshot(status.actor.position)));
      const resumed = (await open()).citizen.createWorkday();
      assert.ok(resumed.restored);
      assert.deepEqual([resumed.intent, resumed.completedCycles, resumed.start], [work.intent, 1, status.actor.position]);
    }, { allowCompactPack1: true, resolveManual14Source: source => resolveOriginalManual14Construction(catalog, source) });
  });
});
