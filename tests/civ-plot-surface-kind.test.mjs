import assert from 'node:assert/strict';
import test from 'node:test';
import { prepareHearthVillageCohort } from '../src/civilization/cohort-placement.mjs';
import { placeHouse } from '../src/civilization/hearth-materializer.mjs';
import { prepareHearthTownPlacement, prepareHearthVillagePlacement, surveyHearthTownPlot, surveyHearthVillagePlot }
  from '../src/civilization/village-plot.mjs';
import { markMobSourceMutation } from '../src/mobs/source-edit-epoch.mjs';
import { BLOCK, chunkCoord } from '../src/voxel.mjs';
import { runtimeSectionForY } from '../src/world-height.mjs';
import { measureNorthRoofCost } from '../tools/civilization/north-roof-budget.mjs';

test('roof section alignment sums match the physical section keys across both sides of chunk boundaries', () => {
  const roof = [{ at: [-17, 2, -13], vertices: 640 }, { at: [-1, 7, 0], vertices: 450 },
    { at: [0, 7, 0], vertices: 900 }, { at: [12, 13, 16], vertices: 800 }, { at: [16, 13, 14], vertices: 750 }];
  const measured = measureNorthRoofCost(roof, 1300), expected = [];
  let smallest = Infinity;
  for (let y = measured.minFoundationY; y <= measured.maxFoundationY; y++) {
    for (let x = 0; x < 16; x++) for (let z = 0; z < 16; z++) {
      const sections = new Map();
      for (const { at: [dx, dy, dz], vertices } of roof) {
        const key = [chunkCoord(x + dx), runtimeSectionForY(y + dy), chunkCoord(z + dz)].join(',');
        sections.set(key, (sections.get(key) ?? 0) + vertices);
      }
      const peak = Math.max(...sections.values());
      smallest = Math.min(smallest, peak);
      if (peak <= 1300) expected.push({ x, y, z, peak });
    }
  }
  assert.deepEqual(measured.viable, expected);
  assert.equal(measured.smallestPeak, smallest);
});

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
  let exactPlans = 0;
  const screened = surveyHearthTownPlot(world, site, contract, (...args) => {
    exactPlans++;
    return planBuilding(...args);
  }, { radius: 2, stride: 1, acceptPlacement, screenPose(plan) {
    assert.equal(plan.origin[1], 6);
    return acceptPlacement({ plan });
  } });
  assert.deepEqual(screened.candidate, alternate.candidate);
  assert.equal(screened.attempts, alternate.attempts);
  assert.equal(screened.screenedPoseRefusals, alternate.attempts - 1);
  assert.equal(exactPlans, 1);
  assert.equal(surveyHearthTownPlot(world, site, contract, planBuilding, { radius: 2, stride: 2, acceptPlacement }).candidate, null);
  const fineOptions = { radius: 2, stride: 2, includeFineAlignments: true };
  assert.equal(surveyHearthTownPlot(world, site, contract, planBuilding, fineOptions).attempts, 1);
  assert.deepEqual(surveyHearthTownPlot(world, site, contract, planBuilding,
    { ...fineOptions, acceptPlacement }).candidate?.plan.origin, alternate.candidate.plan.origin);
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

test('the original footing supplies the approach step at the same cell', () => {
  const world = {
    seed: -743,
    edits: new Map(),
    environmentCaves: new Map(),
    naturalUnderworldCutAt: () => false,
    get(x, y, z) {
      const terrainTop = x === 1193 && z === 391 ? 6 : 5;
      return this.edits.get([x, y, z].join(',')) ?? (y <= terrainTop ? BLOCK.STONE : BLOCK.AIR);
    },
    set(x, y, z, block) {
      this.edits.set([x, y, z].join(','), block);
      return true;
    },
  };
  const site = { classification: 'town', biome: 'enchanted-forest', center: [1194, 7, 390], radius: 30 };
  const contract = { dimensions: [3, 4, 3], orientations: [0], setbacks: 1, surfaceKinds: ['enchanted'] };
  const foundation = [{ x: 1194, z: 389, fromY: 6, toYExclusive: 7 }];
  function planBuilding(_contract, { origin, turns }, ground) {
    const entrance = { at: [1194, 8, 391], facing: 'north' };
    assert.ok(ground.canUseEntrance(entrance) && ground.canConnectRoad(entrance));
    return { ok: true, origin, turns, entrances: [entrance], foundation, foundationCells: 1 };
  }
  const options = { supportApproach: true };
  const { candidate } = surveyHearthTownPlot(world, site, contract, planBuilding, options);
  assert.deepEqual(candidate.approaches[0].slice(0, 2), [[1194, 7, 389], [1194, 6, 388]]);
  assert.deepEqual(candidate.plan.foundation, foundation);
  assert.deepEqual(candidate.approachFill, []);
  assert.deepEqual(prepareHearthTownPlacement(() => world, site, contract, planBuilding, candidate, options).recheck(),
    { ok: true, candidate });
  const graded = { ...options, detourApproach: true };
  const { candidate: supported } = surveyHearthTownPlot(world, site, contract, planBuilding, graded);
  assert.deepEqual(supported.plan, candidate.plan);
  assert.deepEqual(supported.approaches, candidate.approaches);
  assert.deepEqual(supported.approachFill, [{ x: 1194, z: 390, fromY: 6, toYExclusive: 7 }]);
  assert.deepEqual(prepareHearthTownPlacement(() => world, site, contract, planBuilding, supported, graded).recheck(),
    { ok: true, candidate: supported });

  function raisedEntrance(...args) {
    const plan = planBuilding(...args);
    return { ...plan, entrances: [{ at: [1194, 9, 391], facing: 'north' }] };
  }
  const { candidate: raised } = surveyHearthTownPlot(world, site, contract, raisedEntrance, graded);
  assert.ok(!raised.approachFill.some(cell => cell.x === 1194 && cell.z === 390),
    'Straight approach support must stay below the authored base');

  const overlay = { staticPlacements: [], doors: [] };
  placeHouse(world, { pack5: { save() {} } }, overlay, supported.plan, point => point, supported.approachFill);
  assert.deepEqual([...world.edits], [['1194,6,389', BLOCK.STONE], ['1194,6,390', BLOCK.STONE]]);
});

test('a supported Hearth descent joins a lower natural lane without exceeding the support limit', () => {
  let landingTop = 6;
  const world = {
    seed: -743,
    edits: new Map(),
    environmentCaves: new Map(),
    naturalUnderworldCutAt: () => false,
    get: (_x, y, z) => y <= (z >= 389 ? 9 : landingTop) ? BLOCK.STONE : BLOCK.AIR,
  };
  const site = { classification: 'village', biome: 'enchanted-forest', center: [1194, 10, 390], radius: 16 };
  const contract = { dimensions: [3, 4, 3], orientations: [0], setbacks: 1, surfaceKinds: ['enchanted'] };
  const options = { radius: 1, stride: 1, supportApproach: true, detourApproach: true,
    screenPose: ({ origin }) => origin[0] === 1193 && origin[2] === 389 };
  function planBuilding(_contract, { origin, turns }, ground) {
    const entrance = { at: [1194, origin[1] + 1, 389], facing: 'north' };
    if (!ground.canConnectRoad(entrance)) return { ok: false, reason: 'road' };
    return { ok: true, origin, turns, entrances: [entrance] };
  }
  const { candidate } = surveyHearthVillagePlot(world, site, contract, planBuilding, options);
  assert.deepEqual(candidate?.approaches, [[[1194, 10, 387], [1194, 9, 386], [1194, 8, 385], [1194, 7, 384], [1194, 7, 383]]]);
  assert.deepEqual(candidate.approachFill, [
    { x: 1194, z: 388, fromY: 7, toYExclusive: 10 },
    { x: 1194, z: 387, fromY: 7, toYExclusive: 10 },
    { x: 1194, z: 386, fromY: 7, toYExclusive: 9 },
    { x: 1194, z: 385, fromY: 7, toYExclusive: 8 },
  ]);
  assert.equal(surveyHearthVillagePlot(world, site, contract, planBuilding, { ...options, supportApproach: false }).candidate, null);
  landingTop = 4;
  assert.equal(surveyHearthVillagePlot(world, site, contract, planBuilding, options).candidate, null);
});

test('a Hearth section refusal tries the smallest higher pose that also passes the original placement', () => {
  const world = {
    seed: -743,
    edits: new Map(),
    environmentCaves: new Map(),
    naturalUnderworldCutAt: () => false,
    get: (_x, y, _z) => y <= 5 ? BLOCK.STONE : BLOCK.AIR,
  };
  const site = { classification: 'village', biome: 'enchanted-forest', center: [1194, 6, 390], radius: 16 };
  const contract = { canonicalId: 'r1:house:enchanted-forest:medium:002', dimensions: [3, 4, 3],
    orientations: [0], setbacks: 1, surfaceKinds: ['enchanted'], maxFoundationDepth: 4 };
  const screened = [], planned = [];
  const options = { radius: 1, stride: 1, supportApproach: true, detourApproach: true,
    screenFoundation: (x, z) => x === 1193 && z === 389 ? undefined : 'different-footprint',
    screenPose({ origin: [, y] }) {
      screened.push(y);
      return y === 6 ? 'pack3-section-budget' : true;
    },
  };
  function planBuilding(_contract, { origin, turns }, ground) {
    const [x, y, z] = origin;
    planned.push(y);
    if (y === 7) return { ok: false, reason: 'clearance' };
    const entrance = { at: [x + 1, y + 1, z], facing: 'north' };
    if (!ground.canUseEntrance(entrance) || !ground.canConnectRoad(entrance)) return { ok: false, reason: 'road' };
    return { ok: true, canonicalId: contract.canonicalId, origin, turns, entrances: [entrance],
      bounds: { min: origin, max: [x + 3, y + 4, z + 3] } };
  }
  const result = surveyHearthVillagePlot(world, site, contract, planBuilding, options);
  assert.deepEqual(screened, [6, 7, 8]);
  assert.deepEqual(planned, [7, 8]);
  assert.equal(result.screenedPoseRefusals, 1);
  assert.deepEqual(result.candidate?.plan.origin, [1193, 8, 389]);
  const check = prepareHearthVillagePlacement(() => world, site, contract, planBuilding, result.candidate, options);
  assert.deepEqual(check.recheck(), { ok: true, candidate: result.candidate });
  const cohort = screenPose => prepareHearthVillageCohort({ getWorld: () => world, site, planBuildingPlacement: planBuilding,
    plots: [{ candidate: result.candidate, contract, supportApproach: true, detourApproach: true, screenPose }] });
  assert.equal(cohort(options.screenPose).ok, true);
  assert.deepEqual(cohort(() => true), { ok: false, state: 'plot-changed' });
  const original = surveyHearthVillagePlot(world, site, contract, planBuilding, { ...options, screenPose: () => true });
  assert.deepEqual(original.candidate?.plan.origin, [1193, 6, 389]);
  const refused = surveyHearthVillagePlot(world, site, contract, planBuilding, { ...options, screenPose: () => false });
  assert.equal(refused.candidate, null);
});
