import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { gunzipSync } from 'node:zlib';
import { deriveOriginalGatehouseGate, openPlacedGatehouseGateActuator, originalGatehouseDoors,
  originalPlacedGatehouseGateGroups, temperateSmallGatehouseGateSource as gateSource } from '../src/civilization/original-gatehouse-gate.mjs';
import { deriveGatehouseGuardPosts, gatehouseGuardIntents, inspectPlacedGatehouseGuard, openPlacedGatehouseGuard,
  temperateSmallGatehouseGuardSource as guardSource } from '../src/civilization/original-gatehouse-guard.mjs';
import { villagePlacementReceiptReference, villagePlacementReceiptRoute } from '../src/civilization/placement-stage.mjs';
import { originalModuleStaticPlacements } from '../src/civilization/settlement-materializer.mjs';
import { settlementClassForSite } from '../src/civilization/settlement-identity.mjs';
import { tradePlacementTransform } from '../src/civilization/trade-materializer.mjs';
import { NATIVE_WALL_GATE_PANEL } from '../src/civilization/wall-gate-actuator.mjs';
import { markMobSourceMutation } from '../src/mobs/source-edit-epoch.mjs';
import { loadPack2LiveWorld, Pack2LiveWorld, savePack2LiveWorld } from '../src/pack2-world.mjs';
import { BLOCK, VoxelWorld } from '../src/voxel.mjs';
import { nativeJournalDatabases } from './helpers/duplicative-rpg-native-journal-db.mjs';

// Rebuilt from frozen Builder adcdef73 (master-builder/session29-gatehouses.mjs); bytes equal the Alpha roster version.
const version = '012edd5fbbda042dd59aa2451dccf2f231c4b4327cdebbc3b0880caaace6b4f1';
const bytes = gunzipSync(readFileSync(new URL('../docs/developer-checkpoints/evidence/2026-12-22/gatehouse-temperate-small-1-' +
  version + '.json.gz', import.meta.url)));
const gatehouse = JSON.parse(bytes);
const site = 'civ:surface-v1:1467945716:-8:0';
const scope = { site, seed: 1467945716, generator: 'mythwrought-world-ascension-v120' };
const settlement = settlementClassForSite(site);
const plot = Object.freeze({ canonicalId: gatehouse.id, sourceVersion: version, origin: [300, 40, -700], turns: 0 });
const placementSha256 = 'e'.repeat(64);
const memory = () => { const map = new Map(); return { getItem: key => map.get(key) ?? null, setItem: (key, value) => map.set(key, value) }; };

// Disposable test receipt and catalog row: stand-ins for the reviewed placement and catalog admission that do not
// exist yet. Neither is written anywhere outside this test.
function disposableReceipts(plots = [plot]) {
  const reference = villagePlacementReceiptReference(scope, placementSha256);
  const { source, claim } = villagePlacementReceiptRoute(reference);
  return { scope, placementSha256,
    placement: { claim, revision: 1, request: { source, evidence: reference }, outcome: JSON.stringify({ reference, placements: plots }) } };
}
const admitted = { category: 'gatehouse', sourceVersion: version, settlements: [settlement], placement: { orientations: [0] } };
const catalogOf = (blueprint = gatehouse, entry = admitted) => ({ get: id => id === gatehouse.id ? entry : null,
  loadBlueprint: async (id, { version: v }) => id === gatehouse.id && v === version ? structuredClone(blueprint) : null });
const atOf = place => tradePlacementTransform({ extents: { x: gatehouse.envelope.width, z: gatehouse.envelope.depth } }, place);

test('the exact original is the Alpha gatehouse, it passes stock module placement, and both modules bind the same source', () => {
  assert.equal(createHash('sha256').update(bytes).digest('hex'), version);
  assert.deepEqual([gateSource.canonicalId, gateSource.sourceVersion], [guardSource.canonicalId, guardSource.sourceVersion]);
  assert.equal(gateSource.sourceVersion, version);
  assert.ok(originalModuleStaticPlacements(gatehouse, version).length > 5000);
  assert.deepEqual(gatehouse.features.find(feature => feature.name === 'future movable gate'),
    { name: 'future movable gate', position: [19, 2, 32], assetRef: null, unresolvedDependency: 'Gate actuator and guard staffing are not implemented' });
});

test('the authored movable gate becomes one native panel assembly; the open archway and drifted sources get none', () => {
  const gate = deriveOriginalGatehouseGate(gatehouse, version);
  assert.deepEqual([gate.openingId, gate.facing, gate.asset, gate.orientation, gate.defaultState, gate.cells.length],
    ['south-gate', 'south', 'pack2:020', 2, { open: true }, 20]);
  assert.ok(gate.cells.every(([x, y, z]) => z === 32 && x >= 19 && x < 24 && y >= 2 && y < 6));
  const doors = originalGatehouseDoors(gatehouse, version);
  assert.deepEqual(doors, [{ asset: 'pack2:020', yaw: 2, cells: gate.cells.map(cell => [...cell]) }]);
  const [group] = originalPlacedGatehouseGateGroups(gatehouse, plot);
  assert.deepEqual(group, { rotation: 2, cells: doors[0].cells.map(cell => atOf(plot)(cell)) });
  assert.ok(!gate.cells.some(([, , z]) => z === 0), 'the north archway has no authored gate and stays open');
  assert.deepEqual(originalGatehouseDoors(gatehouse, '0'.repeat(64)), []);
  assert.deepEqual(originalGatehouseDoors({ ...gatehouse, id: 'r3:gatehouse:temperate:small:2' }, version), []);
  assert.deepEqual(originalGatehouseDoors({ ...gatehouse, type: 'city-wall' }, version), []);
  const blocked = structuredClone(gatehouse);
  blocked.modules[0].cells.push([21, 3, 32, 'pack1:002']);
  assert.equal(deriveOriginalGatehouseGate(blocked, version), null);
  assert.equal(originalPlacedGatehouseGateGroups(gatehouse, { ...plot, turns: 1 }), null);
});

test('the stock actuator closes, saves, reopens and refuses an occupant for the placed gatehouse gate', async () => {
  const place = { ...plot, origin: [300, 150, -700] };
  const world = new Pack2LiveWorld(new VoxelWorld(5)), storage = memory();
  const [group] = originalPlacedGatehouseGateGroups(gatehouse, place);
  for (const cell of group.cells) assert.equal(world.placePack2(...cell, NATIVE_WALL_GATE_PANEL, { rotation: 2, open: true }), true);
  assert.equal(savePack2LiveWorld(storage, world).ok, true);
  const open = async (catalog = catalogOf(), plots = [place]) =>
    openPlacedGatehouseGateActuator({ world, storage, catalog, plots, settlement, isCurrent: () => true });
  const io = { world, storage, isCurrent: () => true, rebuild: () => {}, occupants: [] };
  const gate = await open();
  assert.equal(gate.owns(group.cells[7]), true);
  assert.deepEqual(gate.toggle(group.cells[7], io), { ok: true, open: false });
  // Reopen from the saved overlay: the gate is still closed, and a fresh actuator opens it.
  const saved = loadPack2LiveWorld(storage, world.base).world;
  assert.ok(group.cells.every(cell => saved.getPack2State(...cell)?.open === false));
  const again = await open();
  assert.deepEqual(again.toggle(group.cells[0], io), { ok: true, open: true });
  const [x, y, z] = group.cells[0];
  assert.equal(again.toggle(group.cells[0], { ...io, occupants: [{ x: x + .5, z: z + .5, feet: y, radius: .3, height: 1.8 }] }).ok, false);
  for (const catalog of [catalogOf(gatehouse, null), catalogOf(gatehouse, { ...admitted, settlements: ['village'] }),
    catalogOf(gatehouse, { ...admitted, sourceVersion: '0'.repeat(64) })]) assert.equal(await open(catalog), null);
  assert.equal(await open(catalogOf(), [{ ...place, sourceVersion: '0'.repeat(64) }]), null);
});

test('the guard opens nothing for a drifted, turned, unadmitted or missing gatehouse, before any world read', async () => {
  const ports = { isCurrent: () => true, getWorld() { throw Error('world read past the gate'); } };
  const noLoad = entry => ({ ...catalogOf(gatehouse, entry), loadBlueprint() { throw Error('blueprint loaded past the gate'); } });
  for (const [plots, entry] of [
    [[{ ...plot, sourceVersion: '0'.repeat(64) }], { ...admitted, sourceVersion: '0'.repeat(64) }],
    [[{ ...plot, turns: 1 }], admitted],
    [[{ ...plot, canonicalId: 'r3:gatehouse:temperate:small:2' }], admitted],
    [[plot], null],
    [[plot], { ...admitted, settlements: ['village'] }],
    [[plot], { ...admitted, category: 'city-wall' }],
    [[], admitted],
  ]) assert.equal(await openPlacedGatehouseGuard(ports, disposableReceipts(plots), plots, noLoad(entry)), null);
  assert.throws(() => deriveGatehouseGuardPosts({ ...gatehouse, features: [] }), /no-authored-guard-staffing/);
});

function placedWorld() {
  const at = atOf(plot), blocks = new Set();
  for (const { cells } of gatehouse.modules) for (const [x, y, z] of cells) blocks.add(at([x, y, z]).join());
  return { blocks, get: (x, y, z) => blocks.has([x, y, z].join()) ? BLOCK.STONE : BLOCK.AIR };
}

test('the guard walks between the gateway and the guard room, holds each post, and resumes after Save and reopen', async () => {
  const posts = deriveGatehouseGuardPosts(gatehouse);
  assert.deepEqual([posts.room, posts.gateway, posts.cells[0], posts.cells.at(-1), posts.cells.length],
    ['guard-room', 'through-gateway', [19, 14], [24, 14], 6]);
  const world = placedWorld(), storage = memory(), { indexedDB } = nativeJournalDatabases();
  const mob = { position: null }, state = { workday: null };
  const readCitizen = id => id === site + ':gatehouse:guard' && state.workday ? { registrationRevision: 1, intent: state.workday.intent,
    actor: { grounded: true, state: 'active', position: mob.position } } : null;
  const ports = { indexedDB, storage, getWorld: () => world, isCurrent: () => true, readCitizen };
  const open = () => openPlacedGatehouseGuard(ports, disposableReceipts(), [plot], catalogOf());
  const step = () => { const order = state.workday.command(mob, .05, () => true);
    if (order) mob.position = [mob.position[0] + order.direction[0] * order.pace * .15, mob.position[1], mob.position[2] + order.direction[1] * order.pace * .15]; };
  const until = (done, limit = 2000) => { for (let frame = 0; frame < limit && !done(); frame++) step(); assert.ok(done()); };

  const guard = await open();
  assert.equal(guard.citizen.registrationRevision, 1);
  assert.deepEqual([guard.course[0], guard.course.at(-1)], [[300 + 19.5, 42, -700 + 14.5], [300 + 24.5, 42, -700 + 14.5]]);
  state.workday = guard.citizen.createWorkday();
  mob.position = [...state.workday.start];
  until(() => Math.abs(mob.position[0] - guard.course[2][0]) < .2);
  assert.equal(state.workday.intent, 'walk-to-guard-room');
  assert.equal(guard.readDuty(), null);
  assert.equal(guard.citizen.saveWorkday(state.workday.snapshot([...mob.position])), true);

  const second = await open();
  state.workday = second.citizen.createWorkday();
  assert.equal(state.workday.restored, true);
  until(() => state.workday.intent === gatehouseGuardIntents.rest[0]);
  assert.equal(second.readDuty(), 'staff-guard-room');
  for (let frame = 0; frame < 59 / .05; frame++) step();
  assert.equal(second.readDuty(), 'staff-guard-room');
  until(() => state.workday.intent === gatehouseGuardIntents.rest[1]);
  assert.equal(second.readDuty(), 'watch-gateway');
  assert.equal(second.citizen.saveWorkday(state.workday.snapshot([...mob.position])), true);

  const third = await open();
  state.workday = third.citizen.createWorkday();
  assert.equal(state.workday.intent, 'watch-gateway');
  assert.equal(third.readDuty(), 'watch-gateway');
  const cell = atOf(plot)([21, 2, 14]).join();
  world.blocks.add(cell);
  markMobSourceMutation(world);
  assert.equal(third.readDuty(), null);
  assert.equal(third.citizen.isCurrent(), false);
  world.blocks.delete(cell);
  markMobSourceMutation(world);
  assert.equal(third.readDuty(), 'watch-gateway');
});

test('guard and gate refuse independently: neither masks the other', async () => {
  // A blocked guard walk refuses only the guard; the gate contract still derives.
  const world = placedWorld();
  world.blocks.add(atOf(plot)([22, 2, 14]).join());
  assert.equal(inspectPlacedGatehouseGuard(world, gatehouse, plot), null);
  assert.equal(deriveOriginalGatehouseGate(gatehouse, version).cells.length, 20);
  // A blocked gate plane refuses only the gate; the guard posts still derive and place.
  const blocked = structuredClone(gatehouse);
  blocked.modules[0].cells.push([21, 3, 32, 'pack1:002']);
  assert.equal(deriveOriginalGatehouseGate(blocked, version), null);
  assert.equal(inspectPlacedGatehouseGuard(placedWorld(), blocked, plot).course.length, 6);
});
