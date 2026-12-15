import assert from 'node:assert/strict';
import test from 'node:test';
import { applyPreparedSettlementTerrain, mountSettlementConstruction } from '../src/civilization/settlement-materializer.mjs';
import { planSettlementEntranceCut, previewSettlementEntranceCuts }
  from '../src/civilization/settlement-entrance-cuts.mjs';
import { SettlementLayoutRefusal } from '../src/civilization/settlement-fit.mjs';
import { prepareHearthVillagePlacement, surveyHearthVillagePlot } from '../src/civilization/village-plot.mjs';
import { VEILREACH_GENERATOR } from '../src/environment-ground.mjs';
import { FourRegionWorld, fourRegionProfile, restoreFourRegionWorld } from '../src/manual-biomes/profile-world.mjs';
import { Pack2LiveWorld } from '../src/pack2-world.mjs';
import { traverseRetainedDescent } from '../src/living-underworld/retained-switchback-descent-route.mjs';
import { BLOCK, worldKey } from '../src/voxel.mjs';

const seed = 180;
const retained = [-1599, 7, -1600];
const surface = [-1600, 7, -1600];
const site = { center: [-1598, 8, -1600] };
const scope = { min: [-1603, 8, -1605], max: [-1598, 14, -1602] };

function nativeDraft() {
  const world = new Pack2LiveWorld(new FourRegionWorld(seed, fourRegionProfile(seed, VEILREACH_GENERATOR)));
  const values = new Map();
  const storage = { getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value),
    removeItem: key => values.delete(key) };
  mountSettlementConstruction(world, storage, { includePack3: true });
  return world;
}

test('a bounded natural entrance cut preserves its original draft, exact bearing and untouched neighbor', () => {
  const world = nativeDraft();
  const before = JSON.stringify(world.save());
  const other = world.get(...retained);
  const keys = new Set(), preview = previewSettlementEntranceCuts(world, keys);
  assert.equal(world.get(...surface), BLOCK.GRASS);
  assert.equal(planSettlementEntranceCut(world, preview, keys, site, -1600, -1600, 5, 8, 6), null);
  assert.equal(planSettlementEntranceCut(world, preview, keys, site, -1600, -1600, 7, 8, 0), null);
  const entranceCuts = planSettlementEntranceCut(world, preview, keys, site, -1600, -1600, 7, 8, 6);
  assert.deepEqual(entranceCuts, [{ at: surface, material: BLOCK.GRASS }]);
  assert.equal(JSON.stringify(world.save()), before);
  assert.equal(preview.get(...surface), BLOCK.AIR);
  assert.ok(preview.get(-1600, 6, -1600) > BLOCK.AIR);
  const candidate = { plan: { bounds: scope }, approaches: [[[-1600, 8, -1601], surface, [-1600, 8, -1599]]], entranceCuts };
  assert.throws(() => applyPreparedSettlementTerrain(world, { center: [0, 8, 0] }, [candidate]), SettlementLayoutRefusal);
  assert.throws(() => applyPreparedSettlementTerrain(world, site, [candidate, candidate]), SettlementLayoutRefusal);
  assert.equal(JSON.stringify(world.save()), before);
  applyPreparedSettlementTerrain(world, site, [candidate]);
  assert.equal(world.get(...surface), BLOCK.AIR);
  assert.equal(world.get(...retained), other);
  assert.equal(world.edits.get(worldKey(...surface)), BLOCK.AIR);
  assert.equal(world.edits.size, 1);
  const cold = new Pack2LiveWorld(restoreFourRegionWorld(world.save(), fourRegionProfile(seed, VEILREACH_GENERATOR)));
  assert.deepEqual(cold.save(), world.save());
});

test('a later protected neighbor refuses before any prepared entrance cut changes the draft', () => {
  const world = nativeDraft();
  assert.ok(world.set(...retained, BLOCK.WOOD));
  const before = world.save();
  const candidate = {
    plan: { bounds: scope }, approaches: [[[-1600, 8, -1601], surface, [-1600, 8, -1599]]],
    entranceCuts: [{ at: surface, material: BLOCK.GRASS }],
  };
  assert.throws(() => applyPreparedSettlementTerrain(world, site, [candidate]), SettlementLayoutRefusal);
  assert.deepEqual(world.save(), before);
});

test('the plot planner rechecks the same one-cell natural approach cut and stock walking succeeds both ways', t => {
  const world = nativeDraft();
  const naturalSite = { ...site, biome: 'temperate', classification: 'village', center: [-1582, 9, -1586], radius: 1 };
  const contract = { dimensions: [1, 3, 1], orientations: [0], surfaceKinds: ['temperate'], setbacks: 0 };
  const options = { stride: 1, supportApproach: true, acceptPlacement: ({ plan }) =>
    plan.origin[0] === -1582 && plan.origin[2] === -1586 };
  function placement(_contract, { origin, turns }, ground) {
    const entrance = { at: origin, facing: 'south' };
    if (!ground.canUseEntrance(entrance)) return { ok: false, reason: 'entrance' };
    if (!ground.canConnectRoad(entrance)) return { ok: false, reason: 'road' };
    const [x, y, z] = origin;
    return { ok: true, origin, turns, entrances: [entrance], bounds: { min: [x, y, z], max: [x + 1, y + 3, z + 1] } };
  }
  const before = world.save();
  const baseline = surveyHearthVillagePlot(world, naturalSite, contract, placement, options);
  assert.equal(baseline.candidate, null);
  assert.ok(baseline.refusals.road > 0);
  const adapted = { ...options, adaptEntranceTerrain: true };
  const result = surveyHearthVillagePlot(world, naturalSite, contract, placement, adapted);
  const { candidate } = result;
  assert.deepEqual(candidate?.entranceCuts, [{ at: [-1582, 9, -1582], material: BLOCK.GRASS }]);
  assert.ok(result.attempts < baseline.attempts);
  assert.deepEqual(world.save(), before);
  assert.equal(prepareHearthVillagePlacement(() => world, naturalSite, contract, placement, candidate, options).ok, false);
  const checked = prepareHearthVillagePlacement(() => world, naturalSite, contract, placement, candidate, adapted);
  assert.ok(checked.ok && checked.recheck().ok);
  const route = candidate.approaches[0].map(([x, feet, z]) => ({ x, feet, z }));
  assert.equal(traverseRetainedDescent(world, route).ok, false);
  applyPreparedSettlementTerrain(world, naturalSite, [candidate]);
  assert.ok(traverseRetainedDescent(world, route).ok);
  assert.ok(traverseRetainedDescent(world, route.toReversed()).ok);
  t.diagnostic(JSON.stringify({ seed, naturalAttempts: baseline.attempts, adaptedAttempts: result.attempts,
    naturalRefusals: baseline.refusals, exactChangedCells: candidate.entranceCuts, stockRoutePositions: route.length }));
});
