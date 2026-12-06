import assert from 'node:assert/strict';
import { WATER_CANDIDATE_ID, waterCell } from '../../src/block-packs/pack-2/water.mjs';
import { FourRegionWorld } from '../../src/manual-biomes/profile-world.mjs';
import { Pack2LiveWorld } from '../../src/pack2-world.mjs';
import { BLOCK } from '../../src/voxel.mjs';
import { prepareHearthVillagePlacement } from '../../src/civilization/village-plot.mjs';

export function auditVillagePreflight({ world, edited, site, contract, planner, candidate, protectedAt }) {
  const prepare = getWorld => prepareHearthVillagePlacement(getWorld, site, contract, planner, candidate);
  const newWorld = () => new Pack2LiveWorld(new FourRegionWorld(world.seed, world.base.generationProfile));
  const terrain = newWorld();
  const originalSave = terrain.save();
  const issued = prepare(() => terrain);
  assert.deepEqual(issued.recheck(), { ok: true, candidate });
  assert.equal(terrain.base.set(...protectedAt, BLOCK.STONE), true);
  assert.equal(terrain.base.set(...protectedAt, BLOCK.AIR), true);
  assert.deepEqual(terrain.save(), originalSave);
  const revertedTerrain = issued.recheck();
  assert.deepEqual(revertedTerrain, { ok: false, reason: 'stale-world-revision' });

  const protectedSave = edited.save();
  const protectedPlot = prepare(() => edited);
  assert.deepEqual(protectedPlot, { ok: false, reason: 'clearance' });
  assert.deepEqual(edited.save(), protectedSave);

  const pack2 = prepare(() => terrain);
  const waterAt = [protectedAt[0] + 100, protectedAt[1], protectedAt[2]];
  assert.equal(terrain.placePack2(...waterAt, WATER_CANDIDATE_ID, waterCell()), true);
  const pack2Save = terrain.pack2Snapshot();
  const pack2Write = pack2.recheck();
  assert.deepEqual(pack2Write, { ok: false, reason: 'stale-world-revision' });
  assert.deepEqual(terrain.pack2Snapshot(), pack2Save);

  let active = terrain;
  const pendingSwitch = prepare(() => active);
  active = world;
  const switchedWorld = pendingSwitch.recheck();
  assert.deepEqual(switchedWorld, { ok: false, reason: 'world-changed' });
  active = terrain;
  assert.deepEqual(pendingSwitch.recheck(), switchedWorld);

  // The collision callback retains its identity across this simulated activation.
  // Fresh approach reads must still reject the old plot.
  let closure = false;
  const [routeX, routeY, routeZ] = candidate.approaches[0].at(-1);
  terrain.stagedNonblockCollision = box => closure && box[0] < routeX + 1 && box[3] > routeX &&
    box[1] < routeY + 2 && box[4] > routeY && box[2] < routeZ + 1 && box[5] > routeZ;
  const route = prepare(() => terrain);
  assert.equal(route.ok, true);
  closure = true;
  const changedApproach = route.recheck();
  assert.deepEqual(changedApproach, { ok: false, reason: 'road' });
  closure = false;
  assert.deepEqual(route.recheck(), changedApproach);
  assert.deepEqual(terrain.save(), originalSave);
  assert.deepEqual(terrain.pack2Snapshot(), pack2Save);

  return { unchanged: 'accepted', revertedTerrain, protectedPlot, pack2Write, switchedWorld, changedApproach };
}
