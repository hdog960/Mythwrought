import { strict as assert } from 'node:assert';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import test from 'node:test';
import { pathToFileURL } from 'node:url';
import { alphaBuildingScope } from '../assets/civilization/alpha-1515-scope.mjs';
import { FourRegionWorld, fourRegionProfile, M7_ENVIRONMENT_GENERATOR } from '../src/manual-biomes/profile-world.mjs';
import { PAIRED_STONE_SLAB } from '../src/block-packs/pack-1/stone-shapes.mjs';
import { createManual14Layer } from '../src/builder-assets/manual14-layer.mjs';
import { createPack5ConstructionLayer } from '../src/pack5-integration/construction-layer.mjs';
import { inspectVillageWorkplaces } from '../src/civilization/desert-village-workplaces.mjs';
import { resolveHearthCell } from '../src/civilization/hearth-materializer.mjs';
import { matchesModuleProducer, workshopForProducer } from '../src/civilization/original-material-workshops.mjs';
import { priceQuote } from '../src/age-of-discovery/commerce-quote.mjs';
import { deliveryStockForPolicy, lastDeliveryCycle } from '../src/age-of-discovery/commerce-settlement.mjs';
import { privateCivilizationActor, privateHandcraftRecipe } from '../src/age-of-integration/private-inventory-ports.mjs';
import { planSharedMerchantRestock } from '../src/age-of-integration/private-roster-adoption.mjs';
import { allowsNewAlphaBuilding } from '../src/civilization/alpha-building-scope.mjs';
import { authorizeOrdinaryInstitutionHill } from '../src/civilization/ordinary-theater-hill.mjs';
import { originalModulePlacement } from '../src/civilization/original-module-placement-contract.mjs';
import { originalModuleStaticPlacements } from '../src/civilization/settlement-materializer.mjs';
import{approvedArmorerRoofSuccessor,deriveApprovedArmorerRoofSuccessor}from'../tools/civilization/pending-armorer-roof-successor.mjs';
import { armorers, armorerForPlot } from '../src/civilization/original-armorers.mjs';
import { openArmorer, armorerStreet } from '../src/civilization/ordinary-armorer.mjs';
import { redwashTerms } from '../src/civilization/redwash-stock-commerce.mjs';

const hash = v => createHash('sha256').update(JSON.stringify(v)).digest('hex');

const held = 'r3a:armorer:temperate:small:1';
const alpha = alphaBuildingScope.originals.filter(([id, , status]) => status === 'alpha' && id.split(':')[1] === 'armorer');

test('only exact Alpha Town sources can use the registered workplace and street', async () => {
  const offline = readFileSync(new URL('../sw-m5.js', import.meta.url), 'utf8');
  for (const file of ['ordinary-armorer', 'original-armorers'])
    assert.ok(offline.includes('"./src/civilization/' + file + '.mjs"'));
  assert.equal(alpha.length, 30);
  assert.equal(armorers.length, 29);
  assert.equal(armorers.filter(r => r.producerId).length, 9);
  assert.equal(armorers.filter(r => r.canonicalId.endsWith(':1')).length, 14);
  for (const [canonicalId, sourceVersion] of alpha) {
    const row = armorerForPlot({ canonicalId, sourceVersion, turns: 0 });
    if (canonicalId === held) {
      assert.equal(row, undefined);
      continue;
    }
    assert.ok(row);
    const producer = canonicalId.replace(/^r3:/, 'r3a:');
    assert.equal(row.producerId ?? canonicalId, producer);
    assert.ok(matchesModuleProducer(row, producer));
    if (canonicalId !== producer) {
      assert.equal(workshopForProducer(producer, sourceVersion), row);
      assert.ok(!matchesModuleProducer(row, canonicalId));
      assert.ok(!matchesModuleProducer({ ...row, sourceVersion: '0'.repeat(64) }, producer));
      assert.equal(armorerForPlot({ ...row, canonicalId: producer }), undefined);
    } else {
      assert.equal(row.producerId, undefined);
      assert.equal(workshopForProducer(producer, sourceVersion), undefined);
    }
  }
  // Independent digest of the 29 source-specific stock-to-anvil courses and customer cells.
  assert.equal(hash(armorers.map(r => [r.canonicalId, r.route, r.publicCell]).sort()),
    '457619f9068543f9c95b05123c2fa296a48aba81360d9b77ed30c162672cf33f');
  const world = { get: () => assert.fail('read an unverified street') };
  for (const key of ['canonicalId', 'sourceVersion', 'registryGeneration', 'stockPolicyRevision'])
    assert.equal(new Set(armorers.map(row => row[key])).size, armorers.length);
  for (const row of armorers) {
    assert.ok(allowsNewAlphaBuilding(row));
    assert.equal(row.classification, 'town');
    assert.equal(armorerForPlot(row), row);
    for (const change of [{ turns: 1 }, { sourceVersion: '0'.repeat(64) },
      { canonicalId: row.canonicalId.replace('armorer', 'blacksmith') }]) {
      assert.ok(!armorerForPlot({ ...row, ...change }));
      assert.equal(armorerStreet(world, {}, { ...row, ...change }, ['0,0,0']), false);
    }
    assert.equal(armorerStreet(world, {}, row, []), false);
  }
  const ports = { getWorld: () => world, isCurrent: () => true };
  assert.equal(await openArmorer(ports, {}, {}), null);
});

test('completed shifts consume finite lots, including catch-up, with no replay or overproduction', () => {
  const jobs = {
    1: ['stone-grit', 3, 'flint-shard', 1],
    2: ['stone-grit', 3, 'flint-shard', 1],
    4: ['flint-flake', 2, 'flint-shard', 1],
    5: ['fiber-mat', 1, 'plant-fiber', 4],
  };
  const counts = {};
  for (const { stockPolicyRevision, canonicalId, itemId: output, recipeId } of armorers) {
    const [product, yieldCount, ingredient, input] = jobs[canonicalId.at(-1)];
    const recipe = privateHandcraftRecipe('artifice:recipe:' + product);
    assert.deepEqual(recipe.ingredients, [{ itemId: 'artifice:material:' + ingredient, quantity: input }]);
    assert.deepEqual(recipe.outputs, [{ itemId: 'artifice:material:' + product, quantity: yieldCount }]);
    const supply = deliveryStockForPolicy(stockPolicyRevision);
    const { itemId, capacity } = supply;
    counts[product] = (counts[product] ?? 0) + 1;
    assert.equal(supply.crafting, recipe);
    assert.deepEqual([recipeId, output, supply.foundingLots], [recipe.id, itemId, 4]);
    assert.deepEqual([supply.canonicalId, itemId, capacity, lastDeliveryCycle(supply)],
      [canonicalId, 'artifice:material:' + product, 4 * yieldCount, 4]);
    const terms = { ...redwashTerms, itemId, merchantId: canonicalId, stockPolicyRevision, stockCapacity: capacity, stock: 0 };
    const deliver = (cycle, account, pending) => planSharedMerchantRestock({
      account, terms, pending, request: {
        actorId: privateCivilizationActor, source: 'civ:commerce:restock', sourceRevision: String(account.revision),
        attemptId: 'supply:' + cycle + ':restock', evidence: String(cycle),
      },
    });
    const empty = { stock: 0, revision: 0 };
    assert.equal(deliver(0, empty), null);
    assert.equal(deliver(1, empty, true), null);
    assert.equal(deliver(5, empty), null);
    let account = empty;
    for (let cycle = 1; cycle <= 4; cycle++) {
      const next = deliver(cycle, account);
      const result = JSON.parse(next.outcome);
      assert.deepEqual([result.merchantId, result.itemId, result.recipeId, result.quantity, result.consumed],
        [canonicalId, itemId, recipe.id, yieldCount, recipe.ingredients]);
      account = next.account;
      assert.deepEqual([account.stock, account.lastSupplyCycle], [cycle * yieldCount, cycle]);
      assert.equal(deliver(cycle, account), null);
    }
    assert.equal(deliver(5, { ...account, stock: 0 }), null);
    const first = deliver(1, empty);
    assert.deepEqual(JSON.parse(first.outcome).consumed, recipe.ingredients);
    assert.equal(first.account.stock, recipe.outputs[0].quantity);
    assert.equal(deliver(1, first.account), null);
    const final = deliver(4, first.account);
    assert.equal(final.account.stock, capacity);
    assert.equal(JSON.parse(final.outcome).quantity, 3 * yieldCount);
    assert.deepEqual(JSON.parse(final.outcome).consumed, [{ itemId: 'artifice:material:' + ingredient, quantity: 3 * input }]);
    assert.equal(deliver(5, { ...final.account, stock: 0 }), null);
    const quotes = ['buy', 'sell'].map(side =>
      priceQuote({ ...terms, side, quantity: 1, stock: first.account.stock, revision: 1 }, () => true).totalUnits);
    assert.deepEqual(quotes, [120, 80]);
  }
  assert.deepEqual(counts, { 'stone-grit': 24, 'flint-flake': 3, 'fiber-mat': 2 });
});

// Unit test only. Mount the original fixture columns and aisle in the stock
// layers, then exercise the real bidirectional workplace reader after restore.
function inspectStoneCourse(row, cells) {
  const origin = [545, 16, 545], plot = { ...row, origin };
  const at = point => point.map((n, i) => n + origin[i]);
  const world = new FourRegionWorld(179, fourRegionProfile(179, M7_ENVIRONMENT_GENERATOR));
  const points = [...row.route, row.publicCell].flatMap(([x, , z]) => [[x, 0, z], [x, 1, z]]);
  const manual = [...points, ...row.fixtures.filter(f => f.asset.startsWith('pack1:')).map(f => f.at)].map(point => {
    const cell = cells.get(point.join());
    const { numericId, orientation, variant } = resolveHearthCell(cell);
    return { at: at(point), asset: cell.asset, numericId, orientation, variant,
      ...(cell.supportAt && { supportAt: at(cell.supportAt) }) };
  });
  const mount = rows => {
    const layer = createManual14Layer(world);
    assert.equal(layer.placeMany(rows), rows.length);
    world.manual14Layer = layer;
    world.pack5Layer = createPack5ConstructionLayer(world);
    world.pack5Collision = box => world.pack5Layer.collidesPack5(box);
  };
  const anvil = cells.get(row.anvil.join());
  const place = () => world.pack5Layer.place(anvil.asset, at(anvil.at), 0, anvil.variant);
  mount(manual.map(r => r.supportAt ? { ...r, variant: 'lower', supportAt: null } : r));
  assert.deepEqual(place(), { ok: false, reason: 'Missing world attachment' });
  mount(manual);
  const saved = JSON.parse(JSON.stringify(world.manual14Layer.snapshot()));
  world.manual14Layer = createManual14Layer(world);
  assert.equal(world.manual14Layer.restore(saved), manual.length);
  world.manual14Collision = world.manual14Layer.collision;
  assert.ok(place().ok);
  for (const r of manual.filter(r => r.supportAt)) {
    assert.deepEqual(world.manual14Layer.get(r.at).supportAt, r.supportAt);
    assert.throws(() => world.manual14Layer.remove(r.supportAt), /mounted dependent/);
  }
  const inspect = () => inspectVillageWorkplaces(world, [plot], [row]);
  const [work] = inspect();
  assert.ok(work, row.canonicalId);
  assert.deepEqual(work.publicCell, at(row.publicCell));
  assert.deepEqual(work.route, row.route.map(p => at(p).map((n, i) => i === 1 ? n : n + .5)));
  assert.ok(world.manual14Layer.remove(at(row.stock)));
  assert.deepEqual(inspect(), []);
}

test('exact producer, passive fixtures, supported route and trade cell match each original', { skip: !process.env.BUILDER }, async () => {
  const { openPinnedBuilderSources } = await import('../tools/civilization/pinned-builder-sources.mjs');
  const { createPlacementContract } = await import(pathToFileURL(resolve(process.env.BUILDER, 'src/building-pool/unified/placement.mjs')));
  const { inherited } = await openPinnedBuilderSources(process.env.BUILDER);
  const display = await inherited.inspectBlueprint(held, alpha.find(([id]) => id === held)[1]);
  assert.ok(!originalModuleStaticPlacements(display, hash(display)).some(c => c.variant === PAIRED_STONE_SLAB));
  let paired = 0;
  for (const row of armorers) {
    const successor=approvedArmorerRoofSuccessor(row.canonicalId),frozen=await inherited.inspectBlueprint(row.canonicalId, successor?.predecessor??row.sourceVersion);
    const original=successor?deriveApprovedArmorerRoofSuccessor(row.canonicalId,frozen):frozen;
    assert.equal(hash(original), row.sourceVersion);
    const placement = createPlacementContract(originalModulePlacement(original, row.sourceVersion, row.biome));
    assert.equal(hash(placement), row.placementContractSha256);
    const site = { classification: 'town', biome: row.biome };
    assert.equal(original.id, row.producerId ?? row.canonicalId);
    assert.throws(() => originalModulePlacement(original, '0'.repeat(64), row.biome));
    if (row.producerId) assert.throws(() => originalModulePlacement({ ...original, id: row.canonicalId }, row.sourceVersion, row.biome));
    assert.ok(await authorizeOrdinaryInstitutionHill(site, original, placement));
    assert.equal(await authorizeOrdinaryInstitutionHill({ ...site, classification: 'city' }, original, placement), null);
    assert.equal(await authorizeOrdinaryInstitutionHill(site, { ...original, modules: [] }, placement), null);
    assert.equal(await authorizeOrdinaryInstitutionHill(site, original, { ...placement, dimensions: [1, 1, 1] }), null);
    assert.deepEqual(placement.entrances, [{ at: row.gate, facing: 'south', road: true }]);
    assert.deepEqual([placement.dimensions[0], placement.dimensions[2]], [row.extents.x, row.extents.z]);
    const stone = original.variant === 1;
    const placements = originalModuleStaticPlacements(original, row.sourceVersion);
    const cells = new Map(placements.map(c => [c.at.join(), c]));
    assert.equal(cells.size, placements.length);
    const expected = original.modules.flatMap(m => m.cells.map(([x, y, z, asset, state]) =>
      ({ at: [x, y, z], asset, orientation: state?.orientation, variant: state?.variant })));
    const under = new Set(original.features.map(({ position: [x, , z] }) => [x, 1, z].join()));
    for (const c of expected) if (stone && under.has(c.at.join())) {
      assert.equal(c.asset, 'pack1:007');
      assert.equal(c.variant, undefined);
      c.variant = PAIRED_STONE_SLAB;
      c.supportAt = [c.at[0], 0, c.at[2]];
    }
    assert.deepEqual(placements, expected);
    const changes = placements.filter(c => c.variant === PAIRED_STONE_SLAB);
    assert.equal(changes.length, stone ? 2 : 0);
    paired += changes.length;
    assert.deepEqual(original.features.map(f => [f.position, f.assetRef, f.active]).sort(),
      [[row.anvil, 'pack5:088', false], [row.stock, stone ? row.stockAsset : 'pack4:057', false]].sort());
    assert.equal(row.fixtures.length, stone ? 6 : 2);
    for (const fixture of row.fixtures) {
      const cell = cells.get(fixture.at.join()), shape = resolveHearthCell(cell);
      assert.deepEqual([cell.asset, shape.orientation, shape.variant], [fixture.asset, fixture.orientation, fixture.variant]);
      if (!cell.asset.startsWith('pack5:')) assert.equal(shape.numericId, fixture.numericId);
    }
    for (const [x, , z] of [row.anvil, row.stock]) {
      assert.equal(cells.get([x, 1, z].join()).asset, stone ? 'pack1:007' : 'pack2:013');
      if (stone) assert.equal(cells.get([x, 0, z].join()).asset, 'pack1:002');
    }
    const beside = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[2] - b[2]) === 1;
    assert.ok(beside(row.route[0], row.stock) && beside(row.route.at(-1), row.anvil));
    assert.ok(row.route.slice(1).every((point, i) => beside(point, row.route[i])));
    assert.ok(beside(row.route.at(-1), row.publicCell) && row.route.every(p => p.join() !== row.publicCell.join()));
    for (const [x, feet, z] of [...row.route, row.publicCell]) {
      const floor = cells.get([x, 1, z].join());
      assert.equal(floor.asset, stone ? 'pack1:007' : 'pack2:013');
      assert.equal(feet, 1 + Math.max(...resolveHearthCell(floor).collisionBoxes.map(b => b[4])));
      assert.ok(!cells.has([x, 2, z].join()) && !cells.has([x, 3, z].join()));
    }
    if (stone) {
      assert.throws(() => originalModuleStaticPlacements(original, '0'.repeat(64)), /bearing source/);
      const changed = structuredClone(original);
      changed.features[1].active = true;
      assert.throws(() => originalModuleStaticPlacements(changed, row.sourceVersion), /bearing source/);
      inspectStoneCourse(row, cells);
    }
  }
  assert.equal(paired, 28);
});
