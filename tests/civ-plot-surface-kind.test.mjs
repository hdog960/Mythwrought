import assert from 'node:assert/strict';
import test from 'node:test';
import { prepareHearthTownPlacement, surveyHearthTownPlot } from '../src/civilization/village-plot.mjs';
import { BLOCK } from '../src/voxel.mjs';

test('Enchanted Forest plots use the original Builder surface kind', () => {
  const world = {
    seed: -743,
    edits: new Map(),
    environmentCaves: new Map(),
    naturalUnderworldCutAt: () => false,
    get: (_x, y, _z) => y <= 5 ? BLOCK.STONE : BLOCK.AIR,
  };
  const site = { classification: 'town', biome: 'enchanted-forest', center: [1194, 6, 390], radius: 30 };
  const contract = { dimensions: [3, 4, 3], orientations: [0], setbacks: 1, surfaceKinds: ['enchanted'] };
  function planBuilding(_contract, { origin, turns }, ground) {
    const [x, y, z] = origin;
    assert.deepEqual(ground.surfaceAt(x, z), { topY: 5, bearing: true, kind: 'enchanted' });
    const entrance = { at: [x + 1, y, z], facing: 'north' };
    assert.ok(ground.canUseEntrance(entrance) && ground.canConnectRoad(entrance));
    return { ok: true, origin, turns, entrances: [entrance] };
  }
  const { candidate, attempts } = surveyHearthTownPlot(world, site, contract, planBuilding);
  assert.equal(attempts, 1);
  assert.deepEqual(candidate?.plan.origin, [1193, 6, 389]);
  const prepared = prepareHearthTownPlacement(() => world, site, contract, planBuilding, candidate);
  assert.ok(prepared.ok && prepared.recheck().ok);
  assert.equal(surveyHearthTownPlot(world, { ...site, biome: 'snow' }, contract, planBuilding).attempts, 0);
});
