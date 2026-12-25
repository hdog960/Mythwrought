import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { gunzipSync } from 'node:zlib';
import { alphaBuildingScope } from '../assets/civilization/alpha-1515-scope.mjs';
import { deriveOriginalGatehouseGate, forestSmallGatehouseGateSource as gateSource, openPlacedGatehouseGateActuator,
  originalGatehouseDoors, originalPlacedGatehouseGateGroups, temperateSmallGatehouseGateSource } from '../src/civilization/original-gatehouse-gate.mjs';
import { deriveGatehouseGuardPosts, gatehouseGuardIntents, inspectPlacedGatehouseGuard, forestSmallGatehouseGuardSource as guardSource,
  openPlacedGatehouseGuard } from '../src/civilization/original-gatehouse-guard.mjs';
import { hasApprovedOrdinaryGatehouse, ordinaryGatehouseIds } from '../src/civilization/ordinary-gatehouse.mjs';
import { villagePlacementReceiptReference, villagePlacementReceiptRoute } from '../src/civilization/placement-stage.mjs';
import { originalModuleStaticPlacements } from '../src/civilization/settlement-materializer.mjs';
import { settlementClassForSite } from '../src/civilization/settlement-identity.mjs';
import { tradePlacementTransform } from '../src/civilization/trade-materializer.mjs';
import { NATIVE_WALL_GATE_PANEL } from '../src/civilization/wall-gate-actuator.mjs';
import { markMobSourceMutation } from '../src/mobs/source-edit-epoch.mjs';
import { loadPack2LiveWorld, Pack2LiveWorld, savePack2LiveWorld } from '../src/pack2-world.mjs';
import { BLOCK, VoxelWorld, collides } from '../src/voxel.mjs';
import { pack2IsHinged } from '../src/pack2-integration.mjs';
import { resolveManualFivePackAsset } from '../src/builder-assets/manual-five-pack.mjs';
import { traverseRetainedDescent } from '../src/living-underworld/retained-switchback-descent-route.mjs';
import { originalModulePlacement } from '../tools/civilization/original-module-placement.mjs';
import { nativeJournalDatabases } from './helpers/duplicative-rpg-native-journal-db.mjs';

// Rebuilt from frozen Builder adcdef73 master-builder/session30-gatehouses.mjs blob 06c2ed79 (as the Mountain one); bytes equal the Alpha version.
const version = '17049b054e307032349c88e7a715617c919778cdade5cd1aa62b60f8b08eff85';
const bytes = gunzipSync(readFileSync(new URL('../docs/developer-checkpoints/evidence/2026-12-24/gatehouse-enchanted-forest-small-1/' +
  version + '.json.gz', import.meta.url)));
const gatehouse = JSON.parse(bytes);
const admissions = JSON.parse(gunzipSync(readFileSync(new URL('../assets/civilization/ordinary-desert-production/production-approvals.json.gz',
  import.meta.url)))).admissions;
const hash = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const site = 'civ:surface-v1:1417612859:1:5', townSite = 'civ:surface-v1:180:3:3';
const scope = { site, seed: 1417612859, generator: 'mythwrought-world-ascension-v120' };
const plot = Object.freeze({ canonicalId: gatehouse.id, sourceVersion: version, origin: [-3000, 40, 500], turns: 0 });
const placementSha256 = 'e'.repeat(64);
const memory = () => { const map = new Map(); return { getItem: key => map.get(key) ?? null, setItem: (key, value) => map.set(key, value) }; };

// Disposable test receipt and catalog row: stand-ins for Root's real placement and candidate row, written nowhere else.
function disposableReceipts(plots = [plot], at = scope) {
  const reference = villagePlacementReceiptReference(at, placementSha256);
  const { source, claim } = villagePlacementReceiptRoute(reference);
  return { scope: at, placementSha256,
    placement: { claim, revision: 1, request: { source, evidence: reference }, outcome: JSON.stringify({ reference, placements: plots }) } };
}
const candidate = { category: 'gatehouse', biome: 'enchanted-forest', sourceVersion: version, settlements: ['village'], placement: { orientations: [0] } };
const catalogOf = (blueprint = gatehouse, entry = candidate) => ({ get: id => id === gatehouse.id ? entry : null,
  loadBlueprint: async (id, { version: v }) => id === gatehouse.id && v === version ? structuredClone(blueprint) : null });
const atOf = place => tradePlacementTransform({ extents: { x: gatehouse.envelope.width, z: gatehouse.envelope.depth } }, place);
// The materializer's own placements, each Builder pack cell with its resolved collision (half slabs stay half slabs).
function shapedWorld() {
  const at = atOf(plot), full = new Set(), boxes = [], e = 1e-5;
  for (const { at: cell, asset, orientation, variant } of originalModuleStaticPlacements(gatehouse, version)) {
    const w = at(cell);
    let shape = null;
    try { shape = resolveManualFivePackAsset(asset, { orientation, variant }); } catch { /* not a manual pack cell */ }
    if (!shape) { full.add(w.join()); continue; }
    for (const b of shape.collisionBoxes) boxes.push([w[0] + b[0], w[1] + b[1], w[2] + b[2], w[0] + b[3], w[1] + b[4], w[2] + b[5]]);
  }
  return { get: (x, y, z) => full.has([x, y, z].join()) ? BLOCK.STONE : BLOCK.AIR,
    manual14Collision: ([x0, y0, z0, x1, y1, z1]) => boxes.some(q => x1 > q[0] + e && x0 < q[3] - e && y1 > q[1] + e && y0 < q[4] - e &&
      z1 > q[2] + e && z0 < q[5] - e) };
}
function placedWorld() {
  const at = atOf(plot), blocks = new Set();
  for (const { cells } of gatehouse.modules) for (const [x, y, z] of cells) blocks.add(at([x, y, z]).join());
  return { blocks, get: (x, y, z) => blocks.has([x, y, z].join()) ? BLOCK.STONE : BLOCK.AIR };
}

test('the exact original is the cataloged Alpha Forest small gatehouse with one turn-0 contract', () => {
  assert.equal(createHash('sha256').update(bytes).digest('hex'), version);
  assert.deepEqual([gatehouse.id, gatehouse.type, gatehouse.biome, gatehouse.size], ['r3:gatehouse:enchanted-forest:small:1', 'gatehouse', 'enchanted-forest', 'small']);
  assert.deepEqual([gateSource.canonicalId, gateSource.sourceVersion], [guardSource.canonicalId, guardSource.sourceVersion]);
  assert.equal(gateSource.sourceVersion, version);
  assert.deepEqual(alphaBuildingScope.originals.find(row => row[0] === gatehouse.id).slice(0, 3), [gatehouse.id, version, 'alpha']);
  assert.equal(admissions.filter(row => row.canonicalId === gatehouse.id && row.sourceVersion === version).length, 1, 'Exact independently admitted Forest gatehouse');
  assert.ok(admissions.some(row => row.canonicalId === temperateSmallGatehouseGateSource.canonicalId), 'The Temperate gatehouse is the admitted model');
  // Module originals have only their source pose: one turn-0 contract, which is also the native module contract.
  const placement = originalModulePlacement(gatehouse, version, 'enchanted-forest');
  assert.deepEqual([placement.dimensions, placement.orientations, placement.foundations.length], [[63, 19, 35], [0], 1663]);
  assert.deepEqual(placement.entrances, [{ at: [33, 2, 34], facing: 'south', road: true }, { at: [33, 2, 0], facing: 'north', road: true }]);
  assert.equal(hash(placement), '5ac26c2c30ad2bf0a610f82d17eb96a0fd810b13e93b4a703de2524490e24c51');
  assert.deepEqual(gatehouse.features.find(feature => feature.name === 'future movable gate'),
    { name: 'future movable gate', position: [33, 2, 34], assetRef: null, unresolvedDependency: 'Gate actuator and guard staffing are not implemented' });
  // Its Pack 2 cells are static pack2:013 floors and roof and pack2:015 supports: no hinged block, none in either gateway.
  const pack2 = gatehouse.modules.flatMap(({ cells }) => cells.filter(([, , , asset]) => asset.startsWith('pack2:')));
  assert.deepEqual([...new Set(pack2.map(c => c[3]))].sort(), ['pack2:013', 'pack2:015']);
  assert.ok(['pack2:013', 'pack2:015'].every(asset => !pack2IsHinged(resolveManualFivePackAsset(asset, {}).numericId)));
  assert.ok(pack2.every(([x, y, z]) => !((z === 34 || z === 0) && x >= 33 && x < 37 && y >= 2 && y < 6)));
});

test('the authored south gate becomes one 4x4 native panel assembly on its own floor; the north archway stays open', () => {
  const gate = deriveOriginalGatehouseGate(gatehouse, version);
  assert.deepEqual([gate.openingId, gate.facing, gate.asset, gate.orientation, gate.defaultState, gate.cells.length],
    ['south-gate', 'south', 'pack2:020', 2, { open: true }, 16]);
  assert.ok(gate.cells.every(([x, y, z]) => z === 34 && x >= 33 && x < 37 && y >= 2 && y < 6));
  // Hinge contacts: every lane's lowest panel stands on an authored floor cell; no panel overlaps a source cell.
  const cells = new Set(gatehouse.modules.flatMap(({ cells: rows }) => rows.map(([x, y, z]) => [x, y, z].join())));
  const contacts = gate.cells.filter(([, y]) => y === 2).map(([x, , z]) => [x, 1, z]);
  assert.equal(contacts.length, 4);
  assert.ok(contacts.every(cell => cells.has(cell.join())) && gate.cells.every(cell => !cells.has(cell.join())));
  assert.ok(!gate.cells.some(([, , z]) => z === 0), 'The north archway has no authored gate');
  assert.deepEqual(originalGatehouseDoors(gatehouse, version), [{ asset: 'pack2:020', yaw: 2, cells: gate.cells.map(cell => [...cell]) }]);
  assert.ok(originalModuleStaticPlacements(gatehouse, version).length > 6000, 'The stock module materializer places it');
  assert.deepEqual(originalGatehouseDoors(gatehouse, '0'.repeat(64)), []);
  assert.deepEqual(originalGatehouseDoors({ ...gatehouse, id: 'r3:gatehouse:enchanted-forest:small:2' }, version), []);
  assert.equal(originalPlacedGatehouseGateGroups(gatehouse, { ...plot, turns: 1 }), null);
});

test('the stock actuator closes, saves, reopens and refuses an occupant for the placed Forest gate', async () => {
  const place = { ...plot, origin: [-3000, 150, 500] };
  const world = new Pack2LiveWorld(new VoxelWorld(5)), storage = memory();
  const [group] = originalPlacedGatehouseGateGroups(gatehouse, place);
  for (const cell of group.cells) assert.equal(world.placePack2(...cell, NATIVE_WALL_GATE_PANEL, { rotation: 2, open: true }), true);
  assert.equal(savePack2LiveWorld(storage, world).ok, true);
  const open = async (catalog = catalogOf(), plots = [place]) =>
    openPlacedGatehouseGateActuator({ world, storage, catalog, plots, settlement: 'village', isCurrent: () => true });
  const io = { world, storage, isCurrent: () => true, rebuild: () => {}, occupants: [] };
  const gate = await open();
  assert.equal(gate.owns(group.cells[9]), true);
  assert.deepEqual(gate.toggle(group.cells[9], io), { ok: true, open: false });
  const saved = loadPack2LiveWorld(storage, world.base).world;
  assert.ok(group.cells.every(cell => saved.getPack2State(...cell)?.open === false));
  const again = await open();
  assert.deepEqual(again.toggle(group.cells[0], io), { ok: true, open: true });
  const [x, y, z] = group.cells[0];
  assert.equal(again.toggle(group.cells[0], { ...io, occupants: [{ x: x + .5, z: z + .5, feet: y, radius: .3, height: 1.8 }] }).ok, false);
  for (const catalog of [catalogOf(gatehouse, null), catalogOf(gatehouse, { ...candidate, settlements: ['town'] }),
    catalogOf(gatehouse, { ...candidate, sourceVersion: '0'.repeat(64) })]) assert.equal(await open(catalog), null);
  assert.equal(await open(catalogOf(), [{ ...place, sourceVersion: '0'.repeat(64) }]), null);
});

test('the Forest guard walks between its gateway and guard room, holds each post, and resumes after Save and reopen', async () => {
  const posts = deriveGatehouseGuardPosts(gatehouse);
  assert.deepEqual([posts.room, posts.gateway, posts.cells[0], posts.cells.at(-1), posts.cells.length],
    ['guard-room', 'through-gateway', [33, 12], [37, 12], 5]);
  // On the house's real shapes the walk stands on its own floor, and the stock player traversal walks it both ways.
  const shaped = shapedWorld(), real = inspectPlacedGatehouseGuard(shaped, gatehouse, plot);
  assert.equal(real.course.length, 5);
  const lane = real.course.map(([x, feet, z]) => ({ x: x - .5, feet, z: z - .5 }));
  assert.ok(traverseRetainedDescent(shaped, lane).ok && traverseRetainedDescent(shaped, lane.toReversed()).ok);
  assert.ok(real.course.every(([x, feet, z]) => !collides(shaped, x, feet, z) && collides(shaped, x, feet - .002, z)));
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
  assert.deepEqual([guard.course[0], guard.course.at(-1)], [[-3000 + 33.5, 42, 500 + 12.5], [-3000 + 37.5, 42, 500 + 12.5]]);
  state.workday = guard.citizen.createWorkday();
  mob.position = [...state.workday.start];
  until(() => Math.abs(mob.position[0] - guard.course[3][0]) < .2);
  assert.equal(state.workday.intent, 'walk-to-guard-room');
  assert.equal(guard.readDuty(), null);
  assert.equal(guard.citizen.saveWorkday(state.workday.snapshot([...mob.position])), true);

  const second = await open();
  state.workday = second.citizen.createWorkday();
  assert.equal(state.workday.restored, true);
  until(() => state.workday.intent === gatehouseGuardIntents.rest[0]);
  assert.equal(second.readDuty(), 'staff-guard-room');
  for (let frame = 0; frame < 59 / .05; frame++) step();
  until(() => state.workday.intent === gatehouseGuardIntents.rest[1]);
  assert.equal(second.readDuty(), 'watch-gateway');
  assert.equal(second.citizen.saveWorkday(state.workday.snapshot([...mob.position])), true);

  const third = await open();
  state.workday = third.citizen.createWorkday();
  assert.equal(third.readDuty(), 'watch-gateway');
  const cell = atOf(plot)([35, 2, 12]).join();
  world.blocks.add(cell);
  markMobSourceMutation(world);
  assert.equal(third.readDuty(), null);
  world.blocks.delete(cell);
  markMobSourceMutation(world);
  assert.equal(third.readDuty(), 'watch-gateway');
});

test('only an ordinary Forest Village with the exact candidate row opens the guard; the other gatehouses stay as they were', async () => {
  assert.deepEqual([settlementClassForSite(site), settlementClassForSite(townSite)], ['village', 'town']);
  assert.deepEqual(ordinaryGatehouseIds, ['r3:gatehouse:temperate:small:1', 'r3:gatehouse:mountain:small:1', 'r3:gatehouse:snow:small:1', 'r3:gatehouse:enchanted-forest:small:1', 'r3:gatehouse:desert:small:1',
    'r3:gatehouse:temperate:small:2', 'r3:gatehouse:mountain:small:2', 'r3:gatehouse:snow:small:2', 'r3:gatehouse:enchanted-forest:small:2']);
  assert.equal(hasApprovedOrdinaryGatehouse(catalogOf(), 'enchanted-forest'), true);
  assert.equal(hasApprovedOrdinaryGatehouse(catalogOf(), 'snow'), false);
  assert.equal(hasApprovedOrdinaryGatehouse(catalogOf(), 'temperate'), false);
  assert.equal(hasApprovedOrdinaryGatehouse(catalogOf(gatehouse, { ...candidate, biome: 'snow' }), 'enchanted-forest'), false);
  assert.equal(hasApprovedOrdinaryGatehouse(catalogOf(), 'desert'), false);
  assert.equal(inspectPlacedGatehouseGuard(placedWorld(), { ...gatehouse, biome: 'temperate' }, plot), null);
  const ports = { isCurrent: () => true, getWorld() { throw Error('world read past the gate'); } };
  const noLoad = entry => ({ ...catalogOf(gatehouse, entry), loadBlueprint() { throw Error('blueprint loaded past the gate'); } });
  for (const [plots, entry, at] of [
    [[{ ...plot, sourceVersion: '0'.repeat(64) }], { ...candidate, sourceVersion: '0'.repeat(64) }, scope],
    [[{ ...plot, turns: 1 }], candidate, scope],
    [[{ ...plot, canonicalId: 'r3:gatehouse:enchanted-forest:small:2' }], candidate, scope],
    [[plot], null, scope],
    [[plot], { ...candidate, settlements: ['town'] }, scope],
    [[plot], { ...candidate, category: 'barracks' }, scope],
    [[plot], candidate, { ...scope, site: townSite, seed: 180 }],
    [[], candidate, scope],
  ]) assert.equal(await openPlacedGatehouseGuard(ports, disposableReceipts(plots, at), plots, noLoad(entry)), null);
});
