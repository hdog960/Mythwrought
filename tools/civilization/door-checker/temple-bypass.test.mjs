import assert from 'node:assert/strict';
import test from 'node:test';
import { BLOCK } from '../../../src/voxel.mjs';
import { pack2CycleState } from '../../../src/pack2-integration.mjs';
import { mount } from './stock.mjs';
import { inspectTempleBypass } from './temple-bypass.mjs';

test('closing both side lanes refuses a previously clear synthetic entrance', () => {
  const x = 5;
  const entry = { type: 'entrance', x, y: 2, z: 0, clearHeightCells: 3, doorSymbol: 'pack2:020' };
  const floor = [x - 1, x, x + 1].flatMap(column => Array.from({ length: 9 },
    (_, z) => ({ at: [column, 1, z], asset: 'live:stone' })));
  const cells = [[x, 2, 0], [x, 3, 0]];
  const { world } = mount({ original: { footprint: { width: 11, depth: 9 } },
    staticPlacements: floor, doors: [{ asset: entry.doorSymbol, cells, yaw: 0 }] });
  for (const at of cells) {
    const state = world.getPack2State(...at);
    assert(world.updatePack2State(...at, pack2CycleState(state.id, state, 'toggle')));
  }
  const before = world.pack2Snapshot();
  assert.deepEqual(inspectTempleBypass(world, entry).bypassX, [4.5, 6.5]);
  for (const column of [x - 1, x + 1]) assert(world.set(column, 2, 0, BLOCK.STONE));
  const blocked = inspectTempleBypass(world, entry);
  assert.equal(blocked.result, 'refusal');
  assert.deepEqual(blocked.bypassX, []);
  assert.deepEqual(world.pack2Snapshot(), before);
});
