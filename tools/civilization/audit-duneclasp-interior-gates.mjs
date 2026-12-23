import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { readVillagePlacementSave } from '../../src/civilization/placement-save-repair.mjs';
import { encodeVillagePlacementStage, openVillagePlacementStage } from '../../src/civilization/placement-stage.mjs';
import { discoverSettlementSite, readSettlementBearingColumn, settlementCellProtected } from '../../src/civilization/site-discovery.mjs';
import { findVillageConnection } from '../../src/civilization/village-connection.mjs';
import { pavedRoadPosition, paveVillageRoad, prepareCityRoad, VILLAGE_ROAD_PAVING_ID } from '../../src/civilization/village-road.mjs';
import { traverseRetainedDescent } from '../../src/living-underworld/retained-switchback-descent-route.mjs';
import { openM2World, planM2WorldChoice, saveM2World } from '../../src/manual-biomes/m2-runtime-bridge.mjs';
import { BLOCK, collides } from '../../src/voxel.mjs';
import { inspectSavedVillageStage, openVillageDraft } from './village-plot-replay.mjs';

const [sourcePath, output, ...extra] = process.argv.slice(2);
assert.ok(sourcePath && !extra.length, 'Pass the exact Duneclasp city district stage and optional output path.');
const archive = new URL('../../docs/developer-checkpoints/evidence/2026-12-04/', import.meta.url);
const read = async path => JSON.parse(await readFile(path, 'utf8'));
const hash = value => createHash('sha256').update(value).digest('hex');
const [fixture, native, siting, district] = await Promise.all([
  read(sourcePath), read(new URL('v318-duneclasp-city-native.json', archive)),
  read(new URL('v318-duneclasp-city-siting.json', archive)), read(new URL('v320-duneclasp-district-native.json', archive)),
]);
const original = fixture.paved;
assert.equal(hash(original), district.native.paved.stageSha256);
const { scope } = native;
const { stage } = openVillagePlacementStage(original, scope);
assert.ok(stage, 'Wrong city source');
assert.equal(hash(JSON.stringify(stage.staged)), district.roadSaveSha256);
const { accepted: { approaches } } = siting.explored.find(row => row.accepted);

const report = await inspectSavedVillageStage(original, async (world, saved) => {
  const { storage, staged } = await openVillageDraft(world, saved);
  const site = discoverSettlementSite(world, -9, 10);
  assert.ok(site?.classification === 'city' && site.id === scope.site);
  const supportEdits = [];
  const lanes = approaches.map(({ openingId, threshold, lane }) => {
    const [x, feet, z] = threshold;
    const tunnel = [threshold];
    // Continue along the original passage until its load-bearing floor ends.
    for (let pz = z - 1; pz > z - 16 && world.get(x, feet - 1, pz) === BLOCK.STONE &&
        !collides(world, x + .4, feet, pz + .5); pz--) tunnel.push([x, feet, pz]);
    assert.ok(tunnel.length > 2 && tunnel.length < 16);
    const inner = [];
    let previousFeet = feet;
    for (let pz = tunnel.at(-1)[2] - 1; pz >= z - 26; pz--) {
      const surface = readSettlementBearingColumn(world, x, pz);
      if (!surface || surface.water) {
        // The first lane reaches its neighbor before a protected native column.
        const [lastX, lastFeet, lastZ] = inner.at(-1);
        const adjacent = readSettlementBearingColumn(world, lastX - 1, lastZ);
        assert.ok(adjacent && !adjacent.water && adjacent.topY + 1 === lastFeet);
        inner.push([lastX - 1, lastFeet, lastZ]);
        break;
      }
      const naturalFeet = surface.topY + 1;
      const nextFeet = Math.max(naturalFeet, previousFeet - 1);
      assert.ok(Math.abs(nextFeet - previousFeet) <= 1);
      inner.push([x, nextFeet, pz]);
      previousFeet = nextFeet;
      for (let y = naturalFeet; y < nextFeet; y++) {
        assert.equal(settlementCellProtected(world, x, y, pz), false);
        assert.equal(staged.get(x, y, pz), BLOCK.AIR);
        assert.ok(staged.set(x, y, pz, BLOCK.STONE));
        supportEdits.push([x, y, pz]);
      }
      if (naturalFeet === nextFeet) break;
    }
    const [endX, endFeet, endZ] = inner.at(-1);
    assert.equal(readSettlementBearingColumn(world, endX, endZ).topY + 1, endFeet);
    return { openingId, start: lane.at(-1), inside: inner.at(-1), route: [...lane.toReversed(), ...tunnel, ...inner] };
  });
  assert.ok(supportEdits.length > 0 && supportEdits.length + native.foundationCells <= native.foundationLimit);
  const key = (x, z) => x + ',' + z;
  const protectedColumns = new Set(staged.save().edits.map(([x, , z]) => key(x, z)));
  for (const [x, , z] of staged.pack2Snapshot().cells) protectedColumns.add(key(x, z));
  const reserved = (x, z) => protectedColumns.has(key(x, z));
  const gateEnds = new Map(lanes.map(({ openingId, inside }) => [openingId, inside]));
  const roadPlans = [];
  const connections = [...gateEnds].map(([openingId, inside]) => {
    const distance = ([x, , z]) => Math.abs(x - inside[0]) + Math.abs(z - inside[2]);
    const entrances = district.placed.map(({ id, approach }) => ({ id, point: approach.at(-1) }))
      .sort((a, b) => distance(a.point) - distance(b.point));
    for (const { id, point } of entrances) {
      const result = findVillageConnection(staged, site, inside, point, reserved);
      if (!result?.forward.ok || !result.reverse.ok) continue;
      const plan = prepareCityRoad(staged, { site, routes: [result.route], reserved, retainNaturalApproaches: true });
      if (!plan?.isCurrent()) continue;
      roadPlans.push(plan);
      return { openingId, buildingId: id, route: result.route };
    }
    assert.fail('Original gate has no connected paving route ' + openingId);
  });
  const paving = new Map(roadPlans.flatMap(({ cells }) => cells).map(cell => [cell.at.join(','), cell]));
  assert.ok(paveVillageRoad(staged, [...paving.values()]));
  assert.ok(saveM2World(storage, staged).ok);
  const includePack3 = Object.hasOwn(saved, 'pack3');
  const updated = readVillagePlacementSave(storage, scope.seed, { includePack3 });
  const fresh = openM2World(storage, planM2WorldChoice(String(scope.seed)));
  assert.equal(fresh.source, 'primary');
  assert.deepEqual(fresh.world.save(), staged.save());
  assert.deepEqual(fresh.world.pack2Snapshot(), staged.pack2Snapshot());
  const reopenedPack2 = new Map(fresh.world.pack2Snapshot().cells.map(cell => [cell.slice(0, 3).join(','), cell]));
  for (const cell of world.pack2Snapshot().cells) assert.deepEqual(reopenedPack2.get(cell.slice(0, 3).join(',')), cell);
  for (const { at } of paving.values()) assert.equal(fresh.world.get(...at), VILLAGE_ROAD_PAVING_ID);
  for (const owner of Object.keys(saved).filter(owner => !['base', 'pack2'].includes(owner)))
    assert.deepEqual(updated[owner], saved[owner]);
  const walking = lanes.map(({ openingId, start, inside, route }) => {
    const cells = route.map(([x, feet, z]) => ({ x: x - .1, feet, z }));
    const forward = traverseRetainedDescent(fresh.world, cells), reverse = traverseRetainedDescent(fresh.world, cells.toReversed());
    assert.ok(forward.ok && reverse.ok, JSON.stringify({ openingId, forward, reverse }));
    return { openingId, start, inside, points: cells.length, forward: forward.reached, reverse: reverse.reached };
  });
  const streets = connections.map(({ openingId, buildingId, route }) => {
    const points = route.map(([x, feet, z]) => paving.has([x, feet - 1, z].join(',')) ?
      pavedRoadPosition(fresh.world, x, feet, z) : { x, feet, z });
    const forward = traverseRetainedDescent(fresh.world, points), reverse = traverseRetainedDescent(fresh.world, points.toReversed());
    assert.ok(forward.ok && reverse.ok, JSON.stringify({ openingId, buildingId, forward, reverse }));
    return { openingId, buildingId, from: route[0], to: route.at(-1), points: points.length,
      forward: forward.reached, reverse: reverse.reached };
  });
  const record = encodeVillagePlacementStage({ ...scope, plans: stage.plots, before: saved, staged: updated,
    extension: 'duneclasp-interior-gates' });
  const reopened = openVillagePlacementStage(record, scope).stage;
  assert.deepEqual(reopened.before, saved);
  assert.deepEqual(reopened.staged, updated);
  if (output) await writeFile(output, JSON.stringify({ scope, record, lanes, supportEdits, connections }), { flag: 'wx' });
  return { scope, sourceSha256: hash(original), saveSha256: hash(JSON.stringify(updated)),
    supports: supportEdits.length, newCobbleCells: paving.size, exactPriorSidecars: true, walking, streets,
    witness: { sha256: hash(record), version: JSON.parse(record).version, bytes: Buffer.byteLength(record) } };
});
console.log(JSON.stringify(report, null, 2));
