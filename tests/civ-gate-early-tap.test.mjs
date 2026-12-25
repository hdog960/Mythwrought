import assert from 'node:assert/strict';
import test from 'node:test';
import { NATIVE_WALL_GATE_PANEL, openWallGateActuator } from '../src/civilization/wall-gate-actuator.mjs';
import { pack2CycleState } from '../src/pack2-integration.mjs';
import { loadPack2LiveWorld, Pack2LiveWorld, savePack2LiveWorld } from '../src/pack2-world.mjs';
import { VoxelWorld } from '../src/voxel.mjs';

// The seven-lane south gate of r3:gatehouse:temperate:small:2: 28 native panels, open, facing south.
const cells = Array.from({ length: 7 }, (_, lane) => Array.from({ length: 4 }, (_, layer) => [300 + lane, 152 + layer, -700])).flat();
function placed() {
  const map = new Map(), storage = { getItem: key => map.get(key) ?? null, setItem: (key, value) => map.set(key, value) };
  const world = new Pack2LiveWorld(new VoxelWorld(5));
  for (const cell of cells) assert.equal(world.placePack2(...cell, NATIVE_WALL_GATE_PANEL, { rotation: 2, open: true }), true);
  assert.equal(savePack2LiveWorld(storage, world).ok, true);
  const io = { world, storage, isCurrent: () => true, rebuild: () => {}, occupants: [] };
  return { storage, world, io, gate: openWallGateActuator([{ cells, rotation: 2 }], () => true) };
}
// What the game does with a tap on one panel before the gate service is open: one ordinary leaf, then a normal save.
function earlyTap({ world, storage }, cell) {
  assert.equal(world.updatePack2State(...cell, pack2CycleState(NATIVE_WALL_GATE_PANEL, world.getPack2State(...cell), 'toggle')), true);
  assert.equal(savePack2LiveWorld(storage, world).ok, true);
}
const flags = world => cells.map(cell => world.getPack2State(...cell)?.open);
const saved = ({ storage, world }) => loadPack2LiveWorld(storage, world.base).world;

test('a leaf moved before the gate service opened no longer blocks the whole gate', () => {
  const site = placed();
  earlyTap(site, cells[0]);
  assert.deepEqual([flags(site.world)[0], flags(site.world).slice(1).every(Boolean)], [false, true]);
  assert.deepEqual(site.gate.toggle(cells[5], site.io), { ok: true, open: false });
  assert.ok([site.world, saved(site)].every(world => flags(world).every(open => open === false)));
  assert.deepEqual(site.gate.toggle(cells[5], site.io), { ok: true, open: true });
  assert.ok([site.world, saved(site)].every(world => flags(world).every(open => open === true)));
});

test('a missing or turned panel, a different save, an occupant and a failed save are all still refused', () => {
  const missing = placed();
  missing.world.pack2Cells.delete(cells[3].join(','));
  assert.equal(missing.gate.toggle(cells[0], missing.io).reason, 'The original gate panels no longer agree');
  const turned = placed();
  turned.world.updatePack2State(...cells[3], { ...turned.world.getPack2State(...cells[3]), rotation: 1 });
  assert.equal(turned.gate.toggle(cells[0], turned.io).reason, 'The original gate panels no longer agree');
  const unsaved = placed();
  unsaved.world.updatePack2State(...cells[0], pack2CycleState(NATIVE_WALL_GATE_PANEL, unsaved.world.getPack2State(...cells[0]), 'toggle'));
  assert.equal(unsaved.gate.toggle(cells[5], unsaved.io).reason, 'The saved city gate differs from the live gate');
  const occupied = placed(), [x, y, z] = cells[4];
  earlyTap(occupied, cells[0]);
  assert.equal(occupied.gate.toggle(cells[5], { ...occupied.io, occupants: [{ x: x + .5, z: z + .5, feet: y, radius: .3, height: 1.8 }] }).reason,
    'Cannot close the city gate through an occupant');
  // A failed write puts every leaf back exactly as it was, including the one moved early.
  const failed = placed();
  earlyTap(failed, cells[0]);
  const before = flags(failed.world);
  assert.equal(failed.gate.toggle(cells[5], { ...failed.io, rebuild() { throw Error('mesh refused'); } }).ok, false);
  assert.deepEqual(flags(failed.world), before);
});
