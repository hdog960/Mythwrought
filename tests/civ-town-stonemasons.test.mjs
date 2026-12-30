import { strict as assert } from 'node:assert';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import test from 'node:test';
import { pathToFileURL } from 'node:url';
import { priceQuote } from '../src/age-of-discovery/commerce-quote.mjs';
import { deliveryStockForPolicy, lastDeliveryCycle } from '../src/age-of-discovery/commerce-settlement.mjs';
import { privateCivilizationActor, privateHandcraftRecipe } from '../src/age-of-integration/private-inventory-ports.mjs';
import { planSharedMerchantRestock } from '../src/age-of-integration/private-roster-adoption.mjs';
import { allowsNewAlphaBuilding } from '../src/civilization/alpha-building-scope.mjs';
import { PAIRED_STONE_SLAB } from '../src/block-packs/pack-1/stone-shapes.mjs';
import { resolveHearthCell } from '../src/civilization/hearth-materializer.mjs';
import { isAlternateMasonId } from '../src/civilization/stonemason-identities.mjs';
import { authorizeOrdinaryInstitutionHill, exactTownMasonHill } from '../src/civilization/ordinary-theater-hill.mjs';
import { originalModulePlacement } from '../src/civilization/original-module-placement-contract.mjs';
import { originalModuleStaticPlacements } from '../src/civilization/settlement-materializer.mjs';
import { stonemasons, stonemasonForPlot } from '../src/civilization/original-stonemasons.mjs';
import { openStonemason, stonemasonStreet } from '../src/civilization/ordinary-stonemason.mjs';
import { redwashTerms } from '../src/civilization/redwash-stock-commerce.mjs';

const hash = v => createHash('sha256').update(JSON.stringify(v)).digest('hex');

test('only exact Alpha Town sources can use the registered workplace and street', async () => {
  const offline = readFileSync(new URL('../sw-m5.js', import.meta.url), 'utf8');
  for (const file of ['ordinary-stonemason', 'original-stonemasons', 'stonemason-identities'])
    assert.ok(offline.includes('"./src/civilization/' + file + '.mjs"'));
  const world = { get: () => assert.fail('read an unverified street') };
  assert.equal(stonemasons.filter(row => !isAlternateMasonId(row.canonicalId)).length, 15);
  assert.equal(stonemasons.filter(row => isAlternateMasonId(row.canonicalId)).length, 15);
  for (const key of ['canonicalId', 'sourceVersion', 'registryGeneration', 'stockPolicyRevision'])
    assert.equal(new Set(stonemasons.map(row => row[key])).size, stonemasons.length);
  for (const row of stonemasons) {
    assert.ok(allowsNewAlphaBuilding(row));
    assert.equal(row.classification, 'town');
    assert.equal(stonemasonForPlot(row), row);
    for (const change of [{ turns: 1 }, { sourceVersion: '0'.repeat(64) },
      { canonicalId: row.canonicalId.replace('stonemason', 'armorer') }]) {
      assert.ok(!stonemasonForPlot({ ...row, ...change }));
      assert.equal(stonemasonStreet(world, {}, { ...row, ...change }, ['0,0,0']), false);
    }
    assert.equal(stonemasonStreet(world, {}, row, []), false);
  }
  const ports = { getWorld: () => world, isCurrent: () => true };
  assert.equal(await openStonemason(ports, {}, {}), null);
});

test('completed shifts consume finite lots, including catch-up, with no replay or overproduction', () => {
  const recipe = privateHandcraftRecipe('artifice:recipe:stone-grit');
  for (const { stockPolicyRevision, canonicalId } of stonemasons) {
    const supply = deliveryStockForPolicy(stockPolicyRevision);
    const { itemId, capacity } = supply;
    assert.equal(supply.crafting, recipe);
    assert.deepEqual([supply.canonicalId, itemId, capacity, lastDeliveryCycle(supply)],
      [canonicalId, 'artifice:material:stone-grit', 12, 4]);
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
    const first = deliver(1, empty);
    assert.deepEqual(JSON.parse(first.outcome).consumed, recipe.ingredients);
    assert.equal(first.account.stock, recipe.outputs[0].quantity);
    assert.equal(deliver(1, first.account), null);
    const final = deliver(4, first.account);
    assert.equal(final.account.stock, capacity);
    assert.equal(JSON.parse(final.outcome).quantity, 9);
    assert.deepEqual(JSON.parse(final.outcome).consumed, [{ itemId: 'artifice:material:flint-shard', quantity: 3 }]);
    assert.equal(deliver(5, { ...final.account, stock: 0 }), null);
    const quotes = ['buy', 'sell'].map(side =>
      priceQuote({ ...terms, side, quantity: 1, stock: first.account.stock, revision: 1 }, () => true).totalUnits);
    assert.deepEqual(quotes, [120, 80]);
  }
});

test('authored benches, finishing fixtures and aisle are unchanged', { skip: !process.env.BUILDER }, async () => {
  const { openPinnedBuilderSources } = await import('../tools/civilization/pinned-builder-sources.mjs');
  const { createPlacementContract } = await import(pathToFileURL(resolve(process.env.BUILDER, 'src/building-pool/unified/placement.mjs')));
  const { inherited } = await openPinnedBuilderSources(process.env.BUILDER);
  for (const row of stonemasons.filter(row => !isAlternateMasonId(row.canonicalId))) {
    const { exactWorkshop } = await import('../src/civilization/exact-workshop-lineage.mjs');
    const { deriveWorkshop } = await import('../tools/civilization/exact-workshop.mjs');
    const repair = exactWorkshop(row.canonicalId);
    const frozen = repair ? (await inherited.inspectPlacementSource(row.canonicalId, repair.old)).blueprint : await inherited.inspectBlueprint(row.canonicalId, row.sourceVersion);
    if (repair) assert.equal(hash(frozen), repair.old);
    const original = repair ? deriveWorkshop(row.canonicalId, frozen) : frozen;
    assert.equal(hash(original), row.sourceVersion);
    const placement = createPlacementContract(originalModulePlacement(original, row.sourceVersion, row.biome));
    assert.equal(hash(placement), row.placementContractSha256);
    const site = { classification: 'town', biome: row.biome };
    // Every exact registered current Town workshop is source-authenticated.
    assert.equal(Boolean(await authorizeOrdinaryInstitutionHill(site, original, placement)), true);
    assert.equal(exactTownMasonHill(site, { canonicalId: row.canonicalId, sourceVersion: row.sourceVersion, origin: [0, 2, 0], turns: 0 }), true);
    assert.equal(exactTownMasonHill(site, { canonicalId: row.canonicalId, sourceVersion: row.sourceVersion, origin: [0, 2, 0], turns: 1 }), false);
    {
      assert.equal(await authorizeOrdinaryInstitutionHill({ ...site, classification: 'city' }, original, placement), null);
      assert.equal(await authorizeOrdinaryInstitutionHill(site, { ...original, modules: [] }, placement), null);
      assert.equal(await authorizeOrdinaryInstitutionHill(site, original, { ...placement, dimensions: [1, 1, 1] }), null);
    }
    assert.deepEqual(placement.entrances, [{ at: row.gate, facing: 'south', road: true }]);
    assert.deepEqual([placement.dimensions[0], placement.dimensions[2]], [row.extents.x, row.extents.z]);
    const cells = new Map(originalModuleStaticPlacements(original, row.sourceVersion).map(c => [c.at.join(), c.asset]));
    const beside = (a,b) => Math.abs(a[0] - b[0]) + Math.abs(a[2] - b[2]) === 1;
    assert.deepEqual(original.features.map(f => f.position), row.fixtures.map(f => f.at));
    for (const fixture of row.fixtures)
      assert.equal(cells.get(fixture.at.join()), fixture.numericId === 15 ? 'pack1:007' : 'pack1:010');
    assert.ok(beside(row.route[0], row.bench) && beside(row.route.at(-1), row.finish));
    assert.ok(row.route.slice(1).every((point, i) => beside(point, row.route[i])));
    assert.ok(beside(row.route.at(-1), row.publicCell) && row.route.every(p => p.join() !== row.publicCell.join()));
    for (const [x,y,z] of [...row.route, row.publicCell]) {
      assert.equal(cells.get([x,y-1,z].join()), 'pack2:013');
      assert.ok(!cells.has([x,y,z].join()) && !cells.has([x,y+1,z].join()));
    }
  }
});

test('only the two original fixture columns receive paired bearings, with a clear lower-slab aisle',
  { skip: !process.env.BUILDER }, async () => {
    const { openPinnedBuilderSources } = await import('../tools/civilization/pinned-builder-sources.mjs');
    const { createPlacementContract } = await import(pathToFileURL(resolve(process.env.BUILDER, 'src/building-pool/unified/placement.mjs')));
    const { inherited } = await openPinnedBuilderSources(process.env.BUILDER);
    const beside = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[2] - b[2]) === 1;
    const alternates = stonemasons.filter(row => isAlternateMasonId(row.canonicalId));
    for (const row of alternates) {
      const { canonicalId, sourceVersion, biome, crate, carving, route, publicCell } = row;
      const original = await inherited.inspectBlueprint(canonicalId, sourceVersion);
      assert.equal(hash(original), sourceVersion);
      const placement = createPlacementContract(originalModulePlacement(original, sourceVersion, biome));
      assert.equal(hash(placement), row.placementContractSha256);
      assert.deepEqual(placement.entrances, [{ at: row.gate, facing: 'south', road: true }]);
      assert.deepEqual([placement.dimensions[0], placement.dimensions[2]], [row.extents.x, row.extents.z]);
      const site = { classification: 'town', biome };
      assert.ok(await authorizeOrdinaryInstitutionHill(site, original, placement));
      assert.equal(await authorizeOrdinaryInstitutionHill({ ...site, classification: 'city' }, original, placement), null);
      assert.equal(await authorizeOrdinaryInstitutionHill(site, { ...original, modules: [] }, placement), null);
      const other = alternates.find(s => s !== row && s.biome === biome);
      assert.ok(!stonemasonForPlot({ ...row, sourceVersion: other.sourceVersion }));
      assert.throws(() => originalModuleStaticPlacements(original, other.sourceVersion), /Unregistered stone workshop/);
      const cells = originalModuleStaticPlacements(original, sourceVersion);
      const byCell = new Map(cells.map(c => [c.at.join(), c]));
      assert.deepEqual(original.features.map(f => [f.position, f.active]), [[crate, false], [carving, false]]);
      assert.equal(cells.filter(c => c.variant === PAIRED_STONE_SLAB).length, 2);
      assert.equal(row.fixtures.length, 6);
      for (const fixture of row.fixtures) {
        const cell = byCell.get(fixture.at.join());
        const { numericId, orientation, variant } = resolveHearthCell(cell);
        assert.deepEqual({ at: cell.at, numericId, orientation, variant }, fixture);
      }
      for (const [x, , z] of [crate, carving]) {
        const bearing = byCell.get([x, 1, z].join());
        assert.equal(bearing.variant, PAIRED_STONE_SLAB);
        assert.deepEqual(bearing.supportAt, [x, 0, z]);
        assert.equal(byCell.get(bearing.supportAt.join()).asset, 'pack1:002');
        const changed = (y, replace) => ({ ...original, modules: original.modules.map(module =>
          ({ ...module, cells: module.cells.map(cell =>
            cell[0] === x && cell[1] === y && cell[2] === z ? replace(cell) : cell) })) });
        for (const altered of [
          changed(0, cell => [...cell, { orientation: 'east' }]),
          changed(1, () => [x, 1, z, 'pack1:002']),
          changed(2, cell => [...cell.slice(0, 4), { orientation: 'west' }]),
        ]) assert.throws(() => originalModuleStaticPlacements(altered, sourceVersion), /Changed stone workshop fixture/);
      }
      assert.ok(beside(route[0], crate) && beside(route.at(-1), carving));
      assert.ok(route.slice(1).every((point, i) => beside(point, route[i])));
      assert.ok(beside(route.at(-1), publicCell) && route.every(p => p.join() !== publicCell.join()));
      for (const [x, feet, z] of [...route, publicCell]) {
        assert.equal(feet, 1.5);
        const floor = byCell.get([x, 1, z].join());
        assert.deepEqual({ asset: floor.asset, variant: resolveHearthCell(floor).variant }, row.floor);
        assert.ok(!byCell.has([x, 2, z].join()) && !byCell.has([x, 3, z].join()));
      }
      assert.equal(hash(original), sourceVersion);
    }
  });

test('a saved stonemason at height 20 waits for the floor section and still refuses missing support', async () => {
  const { createLiveMobSession } = await import('../src/mobs/live-game.mjs');
  const { createCitizenWorkday } = await import('../src/civilization/workplace-citizen.mjs');
  const { BLOCK } = await import('../src/voxel.mjs');
  const { ELDERWOOD_WORKERS } = await import('../src/world-ascension/aetherwilds-workplace-actors.mjs');
  const home = [.5, 20, .5], work = [1.5, 20, .5], id = 'mason-test';
  const shifts = [[work], [home]], { intents } = stonemasons[0];
  const saved = { shift: 0, waypoint: 0, wait: 4.95, position: work, completedCycles: 1 };
  for (const solid of [true, false]) {
    let loaded = false, movement;
    const owner = { id, species: { ...ELDERWOOD_WORKERS[0].species, id }, isCurrent: () => true,
      waitForResidentFloor: true, saveWorkday: () => true,
      createWorkday: reset => (movement = createCitizenWorkday(shifts, home, intents, reset ? null : saved, 1)) };
    const session = createLiveMobSession({ seed: 179, physicalSections: true,
      world: { get: (_x, y) => solid && y === 19 ? BLOCK.STONE : BLOCK.AIR },
      storage: { getItem: () => null, setItem() {} }, protectedCitizens: [owner],
      playerAt: () => [1.5, 20, 1.5], resident: (_x, _z, section) => section !== 0 || loaded,
      biomeAt: () => null, skyAt: () => null, caveAt: () => ({ underground: false }) });
    try {
      session.advance(.05);
      assert.equal(session.citizenStatus(id).actor, undefined);
      assert.equal(session.citizenStatus(id).restored, true);
      loaded = true;
      session.advance(.05);
      const w = session.citizenStatus(id);
      assert.equal(w.restored, solid);
      if (solid) {
        assert.ok(w.actor.grounded);
        assert.deepEqual(w.actor.position, work);
        assert.equal(movement.completedCycles, 1);
      } else assert.equal(w.actor, undefined);
    } finally { session.dispose(); }
  }
});
