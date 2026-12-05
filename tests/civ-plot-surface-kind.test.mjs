import assert from 'node:assert/strict';
import test from 'node:test';
import { prepareHearthTownPlacement, surveyHearthTownPlot } from '../src/civilization/village-plot.mjs';
import { markMobSourceMutation } from '../src/mobs/source-edit-epoch.mjs';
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

  // Pack 3 can fit one alignment of a roof in its owner's chunk and reject
  // the immediately adjacent one. Coarse searches must preserve their stride.
  const acceptPlacement = ({ plan }) => plan.origin[0] === 1194 && plan.origin[2] === 390;
  const alternate = surveyHearthTownPlot(world, site, contract, planBuilding, { radius: 2, stride: 1, acceptPlacement });
  assert.deepEqual(alternate.candidate?.plan.origin, [1194, 6, 390]);
  assert.equal(surveyHearthTownPlot(world, site, contract, planBuilding, { radius: 2, stride: 2, acceptPlacement }).candidate, null);
});

test('overlapping plot searches invalidate clearance after a source edit', () => {
  let obstruction = false;
  const world = {
    seed: -743,
    edits: new Map(),
    environmentCaves: new Map(),
    naturalUnderworldCutAt: () => false,
    get: (x, y, z) => y <= 5 || (obstruction && x === 1194 && y === 22 && z === 390) ? BLOCK.STONE : BLOCK.AIR,
  };
  const site = { classification: 'town', biome: 'enchanted-forest', center: [1194, 6, 390], radius: 30 };
  const contract = { dimensions: [3, 24, 3], orientations: [0], setbacks: 1, surfaceKinds: ['enchanted'] };
  const clearance = { min: [1194, 20, 390], max: [1195, 24, 391] };
  const result = surveyHearthTownPlot(world, site, contract, (_contract, { origin, turns }, ground) => {
    if (!ground.isClear(clearance)) return { ok: false, reason: 'clearance' };
    return { ok: true, origin, turns, entrances: [] };
  }, {
    radius: 4,
    acceptPlacement() {
      assert.equal(obstruction, false);
      obstruction = true;
      markMobSourceMutation(world);
      return false;
    },
  });
  assert.equal(result.candidate, null);
  assert.equal(result.refusals.clearance, result.attempts - 1);
});
