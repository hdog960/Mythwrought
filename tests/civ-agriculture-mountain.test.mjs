import { test } from 'node:test';
import assert from 'node:assert/strict';
import { originalTownGrainBarns } from '../src/civilization/original-grain-barns.mjs';
import { deriveTownGrainRoles } from '../tools/civilization/original-service-workday.mjs';
import { supportsOrdinaryInstitutionHillSite } from '../src/civilization/ordinary-theater-hill.mjs';
import { inspectVillageWorkplaces } from '../src/civilization/desert-village-workplaces.mjs';
import { barnProductionForStockPolicy, saltwindDeliveryLots } from '../src/age-of-discovery/commerce-settlement.mjs';

const id = 'r1:farm-barn:mountain:large:002';
const version = '1fe5cd1093f5429a9c6569efc7e87517a38190fe494de2319306892fafb43ee8';
const bindings = originalTownGrainBarns.filter(row => row.canonicalId === id);

test('Stoneharrow serves the arrival hall from the original threshing room', () => {
  const rooms = [
    { id: 'arrival', min: [36, 1, 5], max: [54, 5, 34] },
    { id: 'threshing', min: [36, 1, 35], max: [54, 5, 62] },
  ];
  const portals = [
    { from: 'outside', to: 'arrival', passable: true },
    { from: 'arrival', to: 'threshing', passable: true },
  ];
  const placements = [
    { label: 'arrival-bench', asset: 'pack4:058', at: [38, 1, 6], role: 'furnishing', orientation: 'north' },
    { label: 'threshing-table', asset: 'pack4:059', at: [48, 1, 59], role: 'furnishing', orientation: 'north' },
  ];
  const plan = { id, category: 'farm-barn', biome: 'mountain', rooms, portals, placements };
  assert.deepEqual(deriveTownGrainRoles(plan), {
    visitor: 'arrival', staff: 'threshing', occupation: 'barn-worker', activity: 'grain handling',
  });
  const [bench, table] = placements;
  for (const change of [
    { placements: [bench] }, { placements: [table] }, { placements: [bench, table, table] },
    { placements: [bench, { ...table, at: [48, 1, 58] }] },
    { portals: [portals[0], { ...portals[1], passable: false }] },
  ]) assert.equal(deriveTownGrainRoles({ ...plan, ...change }), undefined);
  assert.deepEqual(bindings[0].fixtures, placements.map(({ at, asset }, i) =>
    ({ at, asset, orientation: 0, numericId: 171 + i })));
});

test('Stoneharrow is a distinct finite Town grain merchant with a contiguous route', () => {
  assert.equal(bindings.length, 1);
  const [worker] = bindings;
  const { routeOffset, stockPolicyRevision } = worker;
  assert.equal(worker.sourceVersion, version);
  assert.equal(worker.placementContractSha256, 'da6361dcc3bc0d9acc806c82f237811a9a05604d028596ce904567f11f233339');
  assert.equal(worker.occupation, 'barn-worker');
  assert.equal(worker.publicShift, 0);
  assert.deepEqual(worker.publicCell, [44, 1, 19]);
  assert.deepEqual(routeOffset[0], [44.5, 1, 48.5]);
  assert.deepEqual(routeOffset.at(-1), [45.5, 1, 19.5]);
  for (let i = 1; i < routeOffset.length; i++)
    assert.equal(Math.hypot(...routeOffset[i].map((n, j) => n - routeOffset[i - 1][j])), 1);
  assert.equal(originalTownGrainBarns.filter(r => r.stockPolicyRevision === stockPolicyRevision).length, 1);
  assert.deepEqual(barnProductionForStockPolicy(stockPolicyRevision),
    { canonicalId: id, itemId: 'artifice:material:threshed-grain', capacity: saltwindDeliveryLots });
});

test('Stoneharrow refuses a wrong site, modified source, rotation or missing furnishings', () => {
  const [worker] = bindings;
  const site = { classification: 'town', biome: 'mountain' };
  assert.ok(supportsOrdinaryInstitutionHillSite(site, worker));
  assert.equal(supportsOrdinaryInstitutionHillSite({ ...site, classification: 'city' }, worker), false);
  assert.equal(supportsOrdinaryInstitutionHillSite({ ...site, biome: 'snow' }, worker), false);
  const empty = { generationProfile: { generator: 'mythwrought-world-ascension-v120' },
    get: () => 0, manual14Layer: { get: () => null } };
  const plot = { canonicalId: id, sourceVersion: version, origin: [198384, 13, -121731], turns: 0 };
  for (const [change, reason] of [[{}, 'manual14-fixture'], [{ turns: 1 }, 'source-or-worker'],
    [{ sourceVersion: '0'.repeat(64) }, 'source-or-worker']]) {
    const refusals = [];
    assert.deepEqual(inspectVillageWorkplaces(empty, [{ ...plot, ...change }], [worker],
      { onRefusal: event => refusals.push(event.reason) }), []);
    assert.deepEqual(refusals, [reason]);
  }
});

test('Ironheather requires the authored granary records, inventory, storage and passable rooms', () => {
  const canonicalId = 'r1:farm-barn:mountain:small:004';
  const rows = originalTownGrainBarns.filter(r => r.canonicalId === canonicalId);
  assert.equal(rows.length, 1);
  const [row] = rows;
  assert.equal(row.sourceVersion, '867c952b2cf12899de8e2bd7ce2fd25b5e661bbc9b39a3ef4d2d57086bba1181');
  assert.equal(row.placementContractSha256, '17471311adc9352c9cc372dc9e6e2b775e654b7b645bc699124af608385c2fbc');
  const rooms = [
    { id: 'public atrium', min: [49,1,3], max: [71,5,13] },
    { id: 'western specialized suite', min: [73,1,12], max: [102,5,27] },
    { id: 'eastern service wing', min: [35,1,24], max: [88,5,37] },
  ];
  const portals = rooms.map(({id},i) => ({ from: i ? rooms[i-1].id : 'outside', to: id, passable: true }));
  const placements = [['records',[52,1,6]],['inventory',[76,1,15]],['storage',[38,1,27]]]
    .map(([name, at]) => ({ role: 'furnishing', asset: 'pack4:059', orientation: 'north', at,
      label: 'wave14-farm-barn-inert-' + name }));
  const plan = { id: canonicalId, biome: 'mountain', category: 'farm-barn', rooms, portals, placements };
  assert.deepEqual(deriveTownGrainRoles(plan), {
    visitor: rooms[0].id, staff: rooms[2].id, occupation: 'barn-worker', activity: 'grain handling',
  });
  for (let i = 0; i < 3; i++) {
    assert.equal(deriveTownGrainRoles({ ...plan, placements: placements.toSpliced(i,1) }), undefined);
    assert.equal(deriveTownGrainRoles({ ...plan, portals: portals.toSpliced(i,1) }), undefined);
    assert.equal(deriveTownGrainRoles({ ...plan, placements: [...placements,placements[i]] }), undefined);
  }
  assert.deepEqual(row.publicCell,[59,1,7]);
  assert.equal(row.routeOffset.length,45);
  assert.equal(row.floor,4);
  assert.equal(row.fixtures.length,2);
  assert.deepEqual(row.fixtures.map(f => f.at),[placements[0].at,placements[2].at]);
});
