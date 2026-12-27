import test from 'node:test';
import assert from 'node:assert/strict';
import { saveFingerprint } from '../src/persistence.mjs';
import { allowsNewAlphaBuilding } from '../src/civilization/alpha-building-scope.mjs';
import { originalInventoryInspections, inventoryInspectionFor } from '../src/civilization/original-inventory-inspection.mjs';
import { openWorkdayStorage } from '../src/civilization/workplace-citizen.mjs';
import { inspectVillageWorkplaces } from '../src/civilization/desert-village-workplaces.mjs';
import { observeGroundedService } from '../src/civilization/grounded-service-visit.mjs';
import { BLOCK } from '../src/voxel.mjs';

test('only the eight reviewed originals offer inspection records', () => {
  assert.deepEqual(originalInventoryInspections.map(r => r.building.split(' ')[0]).sort(),
    ['Bridgefrost','Glimmerroot','Skyterrace','Slatefern','Sleetgrove','Starpetal','Sunshear','Vesperroot']);
  for (const field of ['canonicalId', 'sourceVersion', 'placementContractSha256', 'registryGeneration'])
    assert.equal(new Set(originalInventoryInspections.map(row => row[field])).size, 8);
  for (const row of originalInventoryInspections) {
    assert.ok(allowsNewAlphaBuilding(row));
    assert.deepEqual([row.occupation, row.publicService, row.publicShift, row.settlement],
      ['inventory-clerk', 'inventory-inspection', 0, 'town']);
    for (const field of ['stall', 'stockPolicyRevision', 'itemId', 'price', 'recipe']) assert.ok(!(field in row));
    assert.equal(inventoryInspectionFor(row), row);
    for (const mismatch of [{ canonicalId: 'r1:greenhouse:snow:large:004' }, { turns: 1 }, { sourceVersion: '0'.repeat(64) }])
      assert.equal(inventoryInspectionFor({ ...row, ...mismatch }), undefined);
  }
});

// A controlled floor isolates the stock inspector and workday owner. Real plots are tested separately.
for (const row of originalInventoryInspections) {
  const { canonicalId, sourceVersion, turns, floor, intents } = row;
  const plot = { canonicalId, sourceVersion, turns, origin: [0, 8, 0] };
  const at = p => p.map((v, i) => v + plot.origin[i]);
  const fixtures = new Map(row.fixtures.map(f => [at(f.at).join(','), f]));
  const world = {
    generationProfile: { generator: 'mythwrought-world-ascension-v120' },
    get: (x, y, z) => y === 8 ? floor : fixtures.get([x,y,z].join(','))?.block ?? BLOCK.AIR,
    getPack2State: (...point) => {
      const cell = fixtures.get(point.join(','));
      if (cell?.pack2) return { id: cell.numericId, rotation: cell.orientation };
    },
    manual14Layer: { get: point => fixtures.get(point.join(',')) },
  };
  const route = row.routeOffset.map(at), point = at(row.publicCell), home = route[0];
  const shifts = [route.slice(1), route.slice(0, -1).reverse()];
  test(row.key + ' requires every original station and a grounded free visitor cell', () => {
    const inspect = () => inspectVillageWorkplaces(world, [plot], [row]);
    assert.deepEqual(inspect(), [{ contract: row, route, publicCell: point }]);
    const stationIds = new Set();
    for (const { fixture, waypoint } of row.inspectionStations) {
      const f = row.fixtures[fixture], cell = at(f.at);
      stationIds.add(f.numericId);
      assert.equal(Math.hypot(...route[waypoint].map((n, i) => Math.floor(n) - cell[i])), 1);
    }
    assert.deepEqual(stationIds, new Set([172]));
    assert.equal(row.inspectionStations.length, 2);
    for (const { fixture } of row.inspectionStations) {
      const f = row.fixtures[fixture], key = at(f.at).join(',');
      fixtures.delete(key);
      assert.deepEqual(inspect(), []);
      fixtures.set(key, f);
    }
    assert.equal(Math.hypot(...point.map((v, i) => v + (i === 1 ? 0 : .5) - route.at(-1)[i])), 1);
    assert.ok(!route.some(p => p.map(Math.floor).join(',') === point.join(',')));
    fixtures.set(point.join(','), { block: BLOCK.STONE });
    assert.deepEqual(inspect(), []);
    fixtures.delete(point.join(','));
  });

  test(row.key + ' saves a single witnessed handoff per completed inspection and reopens it', () => {
    const [x, feet, z] = point;
    let current = true, bytes = null, active = null;
    const player = { x: x + .5, feet, z: z + .5, onGround: true };
    const service = observeGroundedService({ point, floor, getWorld: () => world,
      readPlayer: () => player, isCurrent: () => current, source: { canonicalId, sourceVersion } });
    const visitorHandoff = { canonicalId, sourceVersion, point,
      inspection: { kind: row.recordKind, tables: row.inspectionStations.map(s => row.fixtures[s.fixture].at) },
      observe: () => day.intent === intents.rest[row.publicShift] ? active : null };
    const storage = { getItem: () => bytes, setItem: (key, next) => { bytes = next; } };
    const options = { storage, id: 'civ:surface-v1:1417612859:-201:200:' + row.key + ':inventory-clerk',
      placement: 'a'.repeat(64), home, shifts, intents, isCurrent: () => current, trackCycles: true, visitorHandoff };
    const worker = openWorkdayStorage(options), day = worker.open();
    active = service.read();
    assert.equal(worker.confirmHandoff(), false);
    assert.equal(worker.readInspection(), null);
    // Drive the stock schedule through both legs with known resident, supported stances.
    for (let step = 0; day.completedCycles === 0 && step < route.length * 2 + 15; step++) {
      day.command({ position: day.goal }, 1, () => true);
    }
    assert.equal(day.completedCycles, 1);
    assert.ok(worker.save(day.snapshot(home)));
    const inspection = { kind: row.key === 'snow-sleetgrove' ? 'storage' : 'inventory',
      inspected: row.fixtures[row.inspectionStations[0].fixture].at,
      recorded: row.fixtures[row.inspectionStations[1].fixture].at, cycle: 1 };
    assert.deepEqual(worker.readInspection(), inspection);
    assert.deepEqual(openWorkdayStorage(options).readInspection(), inspection);
    assert.equal(worker.confirmHandoff(), false);
    for (let step = 0; day.intent !== intents.rest[0] && step < route.length; step++)
      day.command({ position: day.goal }, 1, () => true, true);
    assert.equal(day.intent, intents.rest[0]);
    assert.deepEqual(day.goal, route.at(-1));
    player.onGround = false;
    active = service.read();
    assert.equal(worker.confirmHandoff(), false);
    player.onGround = true;
    for (const mismatch of [{ canonicalId: 'foreign' }, { sourceVersion: '0'.repeat(64) }, { point: [x+1,feet,z] }]) {
      active = { ...service.read(), ...mismatch };
      assert.equal(worker.confirmHandoff(), false);
    }
    active = service.read();
    current = false;
    assert.equal(worker.confirmHandoff(), false);
    current = true;
    const stale = openWorkdayStorage(options);
    assert.ok(worker.confirmHandoff());
    assert.equal(stale.confirmHandoff(), false);
    assert.equal(worker.confirmHandoff(), false);
    assert.ok(worker.save(day.snapshot(day.goal)));
    assert.ok(bytes.length <= 768);
    const receipt = { canonicalId, sourceVersion, point, cycle: 1 };
    const reopened = openWorkdayStorage(options);
    assert.deepEqual(reopened.readHandoff(), receipt);
    assert.deepEqual(reopened.readInspection(), inspection);
    assert.equal(reopened.open().intent, intents.rest[0]);
    assert.equal(reopened.confirmHandoff(), false);
    assert.equal(openWorkdayStorage({ ...options, placement: 'b'.repeat(64) }).readHandoff(), null);
    const saved = JSON.parse(JSON.parse(bytes).payload);
    for (const mismatch of [{ kind: 'foreign' }, { recorded: inspection.inspected }, { cycle: 2 }]) {
      const payload = JSON.stringify({ ...saved, inspection: { ...inspection, ...mismatch } });
      bytes = JSON.stringify({ payload, checksum: saveFingerprint(payload) });
      const changed = openWorkdayStorage(options);
      assert.equal(changed.readInspection(), null);
      assert.equal(changed.readHandoff(), null);
    }
    for (const mismatch of [{ sourceVersion: '0'.repeat(64) }, { cycle: 2 }, { cycle: 0 }, { point: [x-1,feet,z] }]) {
      const payload = JSON.stringify({ ...saved, handoff: { ...receipt, ...mismatch } });
      bytes = JSON.stringify({ payload, checksum: saveFingerprint(payload) });
      assert.equal(openWorkdayStorage(options).readHandoff(), null);
    }
  });
}
