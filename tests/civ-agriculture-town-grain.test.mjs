import test from 'node:test';
import assert from 'node:assert/strict';
import { allowsNewAlphaBuilding } from '../src/civilization/alpha-building-scope.mjs';
import { originalTownGrainBarns, originalRegionalGrainBarns } from '../src/civilization/original-grain-barns.mjs';
import { originalSnowTownGrainBarns } from '../src/civilization/original-snow-hearth-workplaces.mjs';
import { barnProductionForStockPolicy, saltwindDeliveryLots } from '../src/age-of-discovery/commerce-settlement.mjs';
import { supportsOrdinaryInstitutionHillSite } from '../src/civilization/ordinary-theater-hill.mjs';
import { inspectVillageWorkplaces } from '../src/civilization/desert-village-workplaces.mjs';
import { openBarnStockCommerce } from '../src/civilization/barn-stock-commerce.mjs';

test('Town grain contracts cannot alias the existing Village or Snow merchants', () => {
  const all = [...originalRegionalGrainBarns, ...originalSnowTownGrainBarns, ...originalTownGrainBarns];
  for (const field of ['canonicalId', 'key', 'sourceVersion', 'stockPolicyRevision'])
    assert.equal(new Set(all.map(row => row[field])).size, all.length, field);
  assert.ok(originalTownGrainBarns.length >= 2);
});

for (const row of originalTownGrainBarns) {
  test(row.building + ' uses exact Town footing, two original fixtures and a finite grain policy', async () => {
    const { canonicalId, sourceVersion, turns, placementContractSha256, stockPolicyRevision, routeOffset, publicCell } = row;
    const site = { classification: 'town', biome: canonicalId.split(':')[2] };
    assert.equal(row.settlement, site.classification);
    assert.equal(row.occupation, 'barn-worker');
    assert.equal(row.publicShift, 0);
    assert.equal(turns, 0);
    assert.ok(allowsNewAlphaBuilding(row));
    assert.match(placementContractSha256, /^[a-f0-9]{64}$/);
    assert.ok(supportsOrdinaryInstitutionHillSite(site, row));
    assert.equal(supportsOrdinaryInstitutionHillSite(site, { ...row, sourceVersion: '0'.repeat(64) }), false);
    assert.equal(supportsOrdinaryInstitutionHillSite({ ...site, biome: 'foreign' }, row), false);
    assert.equal(supportsOrdinaryInstitutionHillSite({ ...site, classification: 'city' }, row), false);
    assert.deepEqual(barnProductionForStockPolicy(stockPolicyRevision), {
      canonicalId, itemId: 'artifice:material:threshed-grain', capacity: saltwindDeliveryLots,
    });
    assert.equal(await openBarnStockCommerce({}, {}, { canonicalId: canonicalId + '-foreign' }, { stockPolicyRevision }), null);
    const [x,y,z] = routeOffset.at(-1);
    assert.equal(y, publicCell[1]);
    assert.equal(Math.hypot(x - publicCell[0] - .5, z - publicCell[2] - .5), 1);
    assert.ok(routeOffset.length > 1);
    assert.equal(row.fixtures.length, 2);
    for (let i = 1; i < routeOffset.length; i++)
      assert.equal(Math.hypot(...routeOffset[i].map((n, j) => n - routeOffset[i - 1][j])), 1);
    const missing = { generationProfile: { generator: 'mythwrought-world-ascension-v120' }, get: () => 0, manual14Layer: { get: () => null } };
    const plot = { canonicalId, sourceVersion, turns, origin: [0, 8, 0] };
    for (const [input, reason] of [[plot, row.fixtures[0].block ? 'block-fixture' : 'manual14-fixture'],
      [{ ...plot, sourceVersion: '0'.repeat(64) }, 'source-or-worker'], [{ ...plot, turns: 1 }, 'source-or-worker']]) {
      const refused = [];
      assert.deepEqual(inspectVillageWorkplaces(missing, [input], [row], { onRefusal: r => refused.push(r.reason) }), []);
      assert.deepEqual(refused, [reason]);
    }
  });
}
