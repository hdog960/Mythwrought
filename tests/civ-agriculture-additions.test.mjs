import test from 'node:test';
import assert from 'node:assert/strict';
import { allowsNewAlphaBuilding } from '../src/civilization/alpha-building-scope.mjs';
import { originalTownGrainBarns, originalRegionalGrainBarns } from '../src/civilization/original-grain-barns.mjs';
import { originalSnowTownGrainBarns } from '../src/civilization/original-snow-hearth-workplaces.mjs';
import { barnProductionForStockPolicy, saltwindDeliveryLots } from '../src/age-of-discovery/commerce-settlement.mjs';
import { supportsOrdinaryInstitutionHillSite } from '../src/civilization/ordinary-theater-hill.mjs';
import { inspectVillageWorkplaces } from '../src/civilization/desert-village-workplaces.mjs';
import { openBarnStockCommerce } from '../src/civilization/barn-stock-commerce.mjs';

import { deriveTownGrainRoles } from '../tools/civilization/original-service-workday.mjs';

// Only the rooms, portals and furnishings used by these exact original plans.
const plans = new Map([
  ['r1:farm-barn:desert:large:002', {
    visitor: 'intake', staff: 'thresh',
    sourceVersion: 'dacc14f23bc84569bbbc33959dc562243f5e6f3d918d521ae55f18e4bad60587',
    rooms: [
      { id: 'intake', min: [37, 1, 5], max: [54, 5, 29] },
      { id: 'thresh', min: [37, 1, 30], max: [54, 5, 51] },
    ],
    fittings: [
      ['intake grain', 'pack4:057', [38, 1, 6]],
      ['thresh table', 'pack4:059', [38, 1, 48]],
    ],
  }],
  ['r1:farm-barn:temperate:large:003', {
    visitor: 'intake', staff: 'grain-court',
    sourceVersion: '9d0d7a4e61c9351e53ac7ba4bbc58d173b53360842068e8e199ae7ce61a493b2',
    rooms: [
      { id: 'intake', min: [32, 1, 4], max: [55, 5, 31] },
      { id: 'grain-court', min: [6, 1, 10], max: [31, 5, 25] },
    ],
    fittings: [
      ['intake-table', 'pack4:059', [28, 1, 11]],
      ['grain-storage', 'pack4:057', [8, 1, 23]],
    ],
  }],
]);
const additions = originalTownGrainBarns.filter(row => plans.has(row.canonicalId));

test('Each added grain service has one distinct stock binding', () => {
  assert.equal(additions.length, plans.size);
  const all = [...originalRegionalGrainBarns, ...originalSnowTownGrainBarns, ...originalTownGrainBarns];
  for (const field of ['canonicalId', 'key', 'sourceVersion', 'stockPolicyRevision'])
    assert.equal(new Set(all.map(row => row[field])).size, all.length, field);
});

for (const { canonicalId: id, sourceVersion, fixtures } of additions) {
  test(id + ' requires the authored grain fittings and open passage', () => {
    const plan = plans.get(id);
    const { visitor, staff, rooms, fittings } = plan;
    assert.equal(sourceVersion, plan.sourceVersion);
    const placements = fittings.map(([label, asset, at]) =>
      ({ label, asset, at, role: 'furnishing', orientation: 'north' }));
    assert.deepEqual(fixtures.map(({ asset, at }) => [asset, at]), placements.map(p => [p.asset, p.at]));
    const portals = [{ from: 'outside', to: visitor, passable: true }, { from: visitor, to: staff, passable: true }];
    const blueprint = { id, category: 'farm-barn', biome: id.split(':')[2], rooms, placements, portals };
    assert.deepEqual(deriveTownGrainRoles(blueprint), { visitor, staff, occupation: 'barn-worker', activity: 'grain handling' });
    for (const change of [
      { portals: [portals[0], { ...portals[1], passable: false }] },
      { rooms: rooms.filter(room => room.id !== staff) },
      { placements: placements.slice(1) },
      { placements: [placements[0], { ...placements[1], orientation: 'south' }] },
      { placements: [placements[0], { ...placements[1], at: [0, 0, 0] }] },
      { placements: [...placements, placements[0]] },
    ]) assert.equal(deriveTownGrainRoles({ ...blueprint, ...change }), undefined);
  });
}

for (const row of additions) {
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
