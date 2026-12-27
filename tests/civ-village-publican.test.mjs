import assert from 'node:assert/strict';
import test from 'node:test';
import { priceQuote } from '../src/age-of-discovery/commerce-quote.mjs';
import { privateCivilizationActor as actorId } from '../src/age-of-integration/private-inventory-ports.mjs';
import { planSharedMerchantRestock } from '../src/age-of-integration/private-roster-adoption.mjs';
import { originalVillagePublicans, villagePublicanForPlot } from '../src/civilization/original-village-publicans.mjs';
import { villagePublicanStreet, villagePublicanTerms } from '../src/civilization/ordinary-village-publican.mjs';
import { saffroncupStockTerms } from '../src/civilization/saffroncup-stock-terms.mjs';
import { fixtureOverlays } from '../assets/civilization/ordinary-desert-production/service-receiving.mjs';

for (const source of originalVillagePublicans) {
  const { canonicalId, sourceVersion, turns } = source;
  const plot = { canonicalId, sourceVersion, turns };
  test(canonicalId + ' admits only the registered counter and original window treatment', () => {
    assert.equal(villagePublicanForPlot(plot), source);
    assert.equal(villagePublicanStreet(null, null, plot, []), false);
    for (const changed of [null, { ...plot, turns: 1 }, { ...plot, sourceVersion: '0'.repeat(64) },
      { ...plot, canonicalId: 'r1:tavern:temperate:small:001' }]) {
      assert.equal(villagePublicanForPlot(changed), null);
      assert.equal(villagePublicanTerms(changed), null);
    }
    assert.ok(source.route.every(point => String(point) !== String(source.publicCell)));
    if (canonicalId === 'r1:tavern:temperate:large:002') {
      assert.deepEqual([source.settlement, source.serviceRoom], ['town', 'taproom']);
      assert.equal(Object.hasOwn(fixtureOverlays, canonicalId), false);
      assert.deepEqual(source.fixtures, [{ at: [14,1,17], asset: 'pack5:086', variant: 'ledger-service', orientation: 0 }]);
      assert.deepEqual([source.route.at(-1), source.publicCell], [[14,1,16],[14,1,18]]);
      return;
    }
    if (canonicalId === 'r1:tavern:temperate:small:002') {
      assert.deepEqual([source.settlement, source.serviceRoom], ['village', 'taproom']);
      assert.deepEqual(fixtureOverlays[canonicalId], { sourceVersion, overrides: [[508, { at: [5,3,10], orientation: 'south' }]] });
      assert.deepEqual(source.fixtures, [
        { at: [7,1,3], asset: 'pack4:059', numericId: 172, orientation: 0 },
        { at: [11,1,6], asset: 'pack4:058', numericId: 171, orientation: 0 },
      ]);
      return;
    }
    if (['r1:tavern:enchanted-forest:small:002','r1:tavern:snow:small:002'].includes(canonicalId)) {
      const snow = source.biome === 'snow';
      const index = snow ? 1619 : 1479;
      assert.deepEqual([source.settlement, source.serviceRoom], ['village', snow ? 'storytelling-nook' : 'performance-aisle']);
      assert.deepEqual(fixtureOverlays[canonicalId], {sourceVersion, overrides: [
        [index,{at:[snow ? 15 : 17,3,2],orientation:'south'}], [index+2,{variant:'scholar-oak-stack'}],
      ]});
      assert.deepEqual(source.fixtures,[{at:[snow ? 28 : 27,1,5],asset:'pack4:059',numericId:172,orientation:0}]);
      return;
    }
    if (['r1:tavern:desert:small:002','r1:tavern:mountain:small:005'].includes(canonicalId)) {
      const dune = source.biome === 'desert';
      assert.deepEqual([source.settlement, source.serviceRoom], ['village', dune ? 'performance-aisle' : 'dining']);
      assert.deepEqual(source.fixtures, [{at:dune ? [26,1,5] : [30,1,15],asset:'pack4:059',numericId:172,orientation:0}]);
      const {overrides,sourceVersion:version}=fixtureOverlays[canonicalId];
      assert.equal(version,sourceVersion);
      assert.equal(overrides.length,dune ? 654 : 3);
      assert.deepEqual(overrides.filter(([,p])=>p.at).map(([,p])=>p.at),dune ? [[17,3,2]] : [[25,3,2],[20,3,21]]);
      return;
    }
    if (canonicalId === 'r1:tavern:enchanted-forest:large:001') {
      assert.deepEqual([source.settlement,source.serviceRoom], ['town','arrival']);
      assert.deepEqual(source.fixtures,[{at:[26,1,7],asset:'pack4:059',numericId:172,orientation:0}]);
      assert(!Object.hasOwn(fixtureOverlays,canonicalId));
      return;
    }
    if (source.serviceRoom) {
      // These sources already author the serving ledger. Never add a second ledger or an oven.
      const entry = canonicalId === 'r1:tavern:snow:medium:001';
      if (!entry) assert.equal(canonicalId, 'r1:tavern:desert:large:001');
      assert.deepEqual([source.settlement, source.serviceRoom], entry ? ['village', 'entry'] : ['town', 'arcade']);
      assert.equal(Object.hasOwn(fixtureOverlays, canonicalId), false);
      assert.deepEqual(source.fixtures, [{ at: [entry ? 14 : 20, 1, 5], asset: 'pack5:086', variant: 'ledger-service', orientation: 0 }]);
      return;
    }
    assert.equal(source.settlement, 'village');
    const { overrides, sourceVersion: seal } = fixtureOverlays[canonicalId];
    assert.equal(seal, sourceVersion);
    assert.equal(new Set(overrides.map(([index]) => index)).size, overrides.length);
    // Only the legacy pack4:031 windows need the native 160 assignment.
    // The other originals already author pack4:030 and require no patch.
    const needsGlazing = ['desert', 'enchanted-forest'].includes(source.biome);
    assert.deepEqual(overrides.filter(([, value]) => value.numericId).map(([, value]) => value.numericId),
      needsGlazing ? [160, 160, 160, 160] : []);
    for (const [, value] of overrides) {
      assert.equal(Object.keys(value).length, 1);
      assert.ok(value.numericId === 160 || ['hearth-running-bond', 'ledger-service', 'ashstone-bake-oven'].includes(value.variant));
    }
    for (const f of source.fixtures) assert.equal(overrides.filter(([, value]) => value.variant === f.variant).length, 1);
  });
  test(canonicalId + ' retains the publican quote and permits one replenishment per later workday', () => {
    const terms = villagePublicanTerms(plot);
    assert.deepEqual(terms, { ...saffroncupStockTerms, merchantId: canonicalId, placementVersion: sourceVersion });
    assert.equal(priceQuote({ ...terms, quantity: 1, revision: 0, side: 'buy' }, () => true).totalUnits, 120);
    const refill = (stock, prior, cycle) => planSharedMerchantRestock({ terms,
      account: { stock, revision: 1, lastSupplyCycle: prior },
      request: { actorId, source: 'civ:commerce:restock', sourceRevision: '1',
        attemptId: 'supply:' + cycle + ':restock', evidence: String(cycle) } });
    assert.equal(refill(8, 0, 1), null);
    assert.equal(refill(7, 1, 1), null);
    const next = refill(7, 1, 2);
    assert.deepEqual(next.account, { stock: 8, revision: 2, lastSupplyCycle: 2 });
    assert.deepEqual(JSON.parse(next.outcome), { kind: 'adventure-merchant-restock',
      merchantId: canonicalId, itemId: terms.itemId, cycle: 2, quantity: 1 });
    assert.equal(refill(7, next.account.lastSupplyCycle, 2), null);
  });
}
