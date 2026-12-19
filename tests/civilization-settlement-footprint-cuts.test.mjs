import assert from 'node:assert/strict';
import test from 'node:test';
import { mountSettlementConstruction } from '../src/civilization/settlement-materializer.mjs';
import { footprintCutsWithinPlan, planSettlementFootprintCuts } from '../src/civilization/settlement-footprint-cuts.mjs';
import { prepareHearthVillagePlacement, surveyHearthVillagePlot } from '../src/civilization/village-plot.mjs';
import { VEILREACH_GENERATOR } from '../src/environment-ground.mjs';
import { FourRegionWorld, fourRegionProfile } from '../src/manual-biomes/profile-world.mjs';
import { Pack2LiveWorld } from '../src/pack2-world.mjs';
import { BLOCK } from '../src/voxel.mjs';

const seed = 180;
const origin = [-1600, 7, -1600];
const site = { biome: 'temperate', classification: 'village', center: [-1600, 8, -1600], radius: 1 };
const contract = { dimensions: [1, 3, 1], orientations: [0], surfaceKinds: ['temperate'], setbacks: 0,
  foundations: [[0, 0]], maxFoundationDepth: 1, maxFoundationCells: 1, maxSurfaceRise: 0 };
const pose = { origin, turns: 0 };

function sourceWorld() {
  const world = new Pack2LiveWorld(new FourRegionWorld(seed, fourRegionProfile(seed, VEILREACH_GENERATOR)));
  const values = new Map();
  const storage = { getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value),
    removeItem: key => values.delete(key) };
  mountSettlementConstruction(world, storage, { includePack3: true });
  return world;
}

test('a footprint projection rechecks source extent and protects surrounding original terrain', () => {
  const world = sourceWorld();
  const original = world.save();
  const result = planSettlementFootprintCuts(world, site, contract, pose);
  assert.ok(result.ok);
  assert.deepEqual(result.cuts, [{ at: origin, material: BLOCK.GRASS }]);
  assert.equal(result.prepared.get(...origin), BLOCK.AIR);
  assert.ok(footprintCutsWithinPlan(pose, { width: 1, depth: 1 }, result.bounds, result.cuts));
  assert.equal(footprintCutsWithinPlan(pose, { width: 1, depth: 1 }, result.bounds, [{ at: [-1600, 8, -1600] }]), false);
  assert.equal(footprintCutsWithinPlan(pose, { width: 1, depth: 1 }, result.bounds, [{ at: [-1599, 7, -1600] }]), false);
  assert.deepEqual(world.save(), original);

  assert.ok(world.set(-1599, 7, -1600, BLOCK.WOOD));
  const protectedSave = world.save();
  assert.deepEqual(planSettlementFootprintCuts(world, site, contract, pose),
    { ok: false, reason: 'saved-edit', at: [-1599, 7, -1600] });
  assert.deepEqual(world.save(), protectedSave);
});

test('a lower pose consumes the original footing budget and rechecks before placement', () => {
  const world = sourceWorld();
  const bounds = { min: origin, max: [-1599, 10, -1599] };
  function fit(_contract, { origin: candidate, turns }, terrain) {
    if (candidate[1] !== origin[1]) return { ok: false, reason: 'foundation-depth' };
    assert.deepEqual(terrain.surfaceAt(candidate[0], candidate[2]), { topY: 6, bearing: true, kind: 'temperate' });
    assert.ok(terrain.isClear(bounds));
    return { ok: true, origin: candidate, turns, bounds, foundation: [], foundationCells: 0, entrances: [] };
  }
  const options = { stride: 1,
    screenFoundation: (x, z) => x === origin[0] && z === origin[2] ? undefined : 'other-pose' };
  assert.equal(surveyHearthVillagePlot(world, site, contract, fit, options).candidate, null);
  const adapted = { ...options, adaptFootprintTerrain: true };
  const { candidate } = surveyHearthVillagePlot(world, site, contract, fit, adapted);
  assert.deepEqual(candidate?.footprintCuts, [{ at: origin, material: BLOCK.GRASS }]);
  assert.equal(candidate.totalFoundationCells, 1);
  assert.equal(prepareHearthVillagePlacement(() => world, site, contract, fit, candidate).ok, false);
  const checked = prepareHearthVillagePlacement(() => world, site, contract, fit, candidate, adapted);
  assert.ok(checked.ok && checked.recheck().ok);
  assert.equal(world.get(...origin), BLOCK.GRASS);
  assert.ok(world.set(-1599, 7, -1600, BLOCK.WOOD));
  assert.equal(checked.recheck().reason, 'stale-world-revision');
});
