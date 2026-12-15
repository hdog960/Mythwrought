import assert from 'node:assert/strict';
import test from 'node:test';
import {
  maxSettlementFootingFills, planBoundedFootingFill, previewSettlementFootingFills, settlementFootingContacts,
} from '../src/civilization/settlement-footing-fills.mjs';
import { BLOCK, baseBlock } from '../src/voxel.mjs';

const site = { biome: 'desert', center: [3, 20, 6] };
const owners = { knownEmptyOwners: ['manual14', 'pack3', 'pack5'] };
const contacts = count => Array.from({ length: count }, (_, x) => [x, 6]);
const contractFor = (count, overrides = {}) => ({
  foundations: contacts(count), maxFoundationDepth: 1, maxSurfaceRise: 1, maxFoundationCells: 20, ...overrides,
});

function sourceWorld(topAt) {
  const seed = 179, edits = new Map();
  const get = (x, y, z) => y <= topAt(x, z) ? BLOCK.STONE : BLOCK.AIR;
  const district = { trees: [], get: (_x, _y, _z, natural) => natural };
  const base = { seed, edits, legacyBlockAt: (x, y, z) => baseBlock(x, y, z, seed),
    liveDistrictAt: () => district, naturalAndLandmarkBlock: get, naturalUnderworldCutAt: () => false,
    environmentCaves: new Map(), surfaceLandmarkReserved: () => false, shatteredPeaksDiscoveryReserves: () => false };
  return { seed, base, edits, get, pack2Cells: new Map(), getPack2State: () => null };
}

test('original footing coordinates use the same world transforms for all four approved turns', () => {
  const contract = { dimensions: [3, 4, 4], foundations: [[0, 2]], orientations: [0, 1, 2, 3] };
  assert.deepEqual(contract.orientations.map(turns => settlementFootingContacts(contract, { origin: [10, 21, -20], turns })),
    [[[10, -18]], [[11, -20]], [[12, -19]], [[12, -18]]]);
});

test('guarded fills expose detached solid footing and retain the full native foundation count', () => {
  const world = sourceWorld(x => x < 2 ? 18 : 19);
  const prepared = planBoundedFootingFill(world, site, contractFor(3), contacts(3), 21, owners);
  assert.deepEqual(prepared, { ok: true, fills: [
    { at: [0, 19, 6], material: BLOCK.AIR },
    { at: [1, 19, 6], material: BLOCK.AIR },
  ], totalFoundationCells: 5, remainingFoundationCells: 3, naturalMin: 18, naturalMax: 19 });
  const view = previewSettlementFootingFills(world, prepared.fills);
  assert.equal(view.get(0, 19, 6), BLOCK.STONE);
  assert.equal(view.get(0, 20, 6), BLOCK.AIR);
  assert.equal(view.get(2, 19, 6), BLOCK.STONE);
  assert.equal(view.set, undefined);
  assert.equal(world.get(0, 19, 6), BLOCK.AIR);
  assert.equal(world.edits.size, 0);
});

test('a grade refuses an unsafe neighbor, deeper column, missing post-grade footing or full cumulative budget', () => {
  const world = sourceWorld(x => x < 2 ? 18 : 19);
  const read = (contract, options = owners) => planBoundedFootingFill(world, site, contract, contacts(3), 21, options);
  assert.deepEqual(read(contractFor(3), { ...owners, reservedAt: (x, y, z) => x === 0 && y === 19 && z === 7 }),
    { ok: false, reason: 'reserved', at: [0, 19, 7] });
  assert.deepEqual(read(contractFor(3, { maxFoundationCells: 4 })), { ok: false, reason: 'foundation-budget', totalFoundationCells: 5 });
  assert.deepEqual(read(contractFor(3), { ...owners, maxGradeCells: 1 }), { ok: false, reason: 'grade-budget' });
  assert.deepEqual(planBoundedFootingFill(world, site, contractFor(3), contacts(3), 19, owners), { ok: false, reason: 'cut-required' });
  const deep = sourceWorld(x => x === 0 ? 17 : 19);
  assert.deepEqual(planBoundedFootingFill(deep, site, contractFor(3), contacts(3), 21, owners),
    { ok: false, reason: 'grade-depth', at: [0, 18, 6] });
  const level = sourceWorld(x => x === 0 ? 18 : 19);
  assert.deepEqual(planBoundedFootingFill(level, site, contractFor(3, { maxSurfaceRise: 0 }), contacts(3), 20, owners),
    { ok: false, reason: 'no-remaining-footing', at: [0, 19, 6] });
  assert.equal(world.edits.size, 0);
});

test('the six-cell grade cap remains independent of the original foundation budget', () => {
  const world = sourceWorld(x => x < 7 ? 18 : 19);
  assert.equal(maxSettlementFootingFills, 6);
  assert.deepEqual(planBoundedFootingFill(world, site, contractFor(8), contacts(8), 21, owners),
    { ok: false, reason: 'grade-budget' });
  assert.deepEqual(planBoundedFootingFill(world, site, contractFor(8), contacts(8), 21, { ...owners, maxGradeCells: 7 }),
    { ok: false, reason: 'invalid-footing-preparation' });
  assert.equal(world.edits.size, 0);
});
