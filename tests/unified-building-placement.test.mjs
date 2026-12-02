import test from 'node:test';
import assert from 'node:assert/strict';
import { createPlacementContract, planBuildingPlacement } from '../src/building-pool/unified/placement.mjs';

const contract = createPlacementContract({
  canonicalId: 'fixture-house',
  sourceVersion: 'fixture-1',
  dimensions: [4, 3, 2],
  foundations: [[0, 0], [3, 1]],
  entrances: [{ at: [1, 1, 0], facing: 'north', road: true }],
  orientations: [0, 1],
  setbacks: 1,
  surfaceKinds: ['ground'],
  maxFoundationDepth: 2,
  maxFoundationCells: 2,
  maxSurfaceRise: 2,
});

const request = { origin: [10, 12, 20], turns: 1 };
const world = {
  surfaceAt: (x, z) => ({ topY: x === 10 && z === 23 ? 9 : 11, kind: 'ground', bearing: true }),
  isClear: () => true,
  canUseEntrance: () => true,
  canConnectRoad: () => true,
};

test('surface placement rotates geometry bounds and road anchor and fills only unsupported columns', () => {
  const plan = planBuildingPlacement(contract, request, world);
  assert.deepEqual(plan, {
    ok: true, canonicalId: 'fixture-house', sourceVersion: 'fixture-1',
    origin: [10, 12, 20], turns: 1,
    bounds: { min: [9, 12, 19], max: [13, 15, 25] },
    foundation: [{ x: 10, z: 23, fromY: 10, toYExclusive: 12 }],
    foundationCells: 2,
    entrances: [{ at: [11, 13, 21], facing: 'east', road: true }],
  });
  assert.deepEqual(planBuildingPlacement(contract, request, world), plan);
});

test('placement refuses conflicts, incompatible terrain and disconnected entrances', () => {
  const plan = (overrides, input = request) =>
    planBuildingPlacement(contract, input, { ...world, ...overrides });
  assert.equal(plan({ isClear: () => false }).reason, 'clearance');
  assert.equal(plan({ isClear: ({ min }) => min[1] >= 12 }).reason, 'foundation-clearance');
  assert.equal(plan({ surfaceAt: () => ({ kind: 'water', topY: 11, bearing: true }) }).reason, 'surface');
  assert.equal(plan({ surfaceAt: () => ({ kind: 'ground', topY: 12, bearing: true }) }).reason, 'foundation-depth');
  assert.equal(plan({ canUseEntrance: () => false }).reason, 'entrance');
  assert.equal(plan({ canConnectRoad: () => false }).reason, 'road');
  assert.equal(plan({}, { ...request, origin: [10, 255, 20] }).reason, 'physical-bounds');
});

test('placement enforces both slope and total support budgets', () => {
  const sloped = createPlacementContract({ ...contract, maxSurfaceRise: 1 });
  const limited = createPlacementContract({ ...contract, maxFoundationCells: 1 });
  assert.equal(planBuildingPlacement(sloped, request, world).reason, 'surface-rise');
  assert.equal(planBuildingPlacement(limited, request, world).reason, 'foundation-budget');
});
