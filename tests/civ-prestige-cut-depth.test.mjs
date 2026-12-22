import assert from 'node:assert/strict';
import test from 'node:test';
import { BLOCK, baseBlock, worldKey } from '../src/voxel.mjs';
import { applyHillsideReceiver, prepareHillsideReceiver, readHillsideTerrainPlan } from '../src/civilization/settlement-hillside.mjs';

// Controlled cross section for the receiver only. No world, signature or stage is issued.
function fixture(depth, columns = 1) {
  const seed = 180, x = -1600, y = 11, z = -1600;
  const district = { trees: [], get: (u, v, w, id) => id };
  const at = (dy, dx = 0, dz = 0) => [x + dx, y + dy, z + dz];
  const edits = new Map(), changes = new Map(), states = new Map();
  const ground = (a, b, c) => {
    const top = y - 1 + (a >= x && a < x + columns && c === z ? depth : 0);
    return b > top ? BLOCK.AIR : b === top ? BLOCK.GRASS : BLOCK.DIRT;
  };
  const world = { seed, edits, pack2Cells: new Map(), getPack2State: (...p) => states.get(worldKey(...p)) ?? null,
    get: (...p) => changes.get(worldKey(...p)) ?? ground(...p),
    set: () => assert.fail('no write during preparation or rejected commit'),
    base: { seed, edits, naturalAndLandmarkBlock: ground, naturalUnderworldCutAt: () => false,
      environmentCaves: { get: () => undefined }, liveDistrictAt: () => district,
      surfaceLandmarkReserved: () => false, shatteredPeaksDiscoveryReserves: () => false,
      legacyBlockAt: (a,b,c) => baseBlock(a,b,c,seed) } };
  const canonicalId = 'unit', pose = { origin: at(0), turns: 0 };
  const foundations = Array.from({ length: columns }, (_, i) => [i, 0]);
  const contract = { dimensions: [columns + 2, 7, 2], setbacks: 1, orientations: [0], foundations,
    entrances: [{ at: [0, 1, 0], facing: 'north', road: true }], maxFoundationCells: 48 };
  const blueprint = { id: canonicalId, walkable: [[0,1,0]], placements: foundations.flatMap(([i]) =>
    Array.from({ length: 6 }, (_, j) => ({ at: [i,j,0], role: j ? 'wall' : 'foundation' }))) };
  const catalog = { get: () => ({ placement: contract, settlements: ['village'] }),
    planPlacement(id, options, terrain) {
      const bounds = { min: at(0,-1,-1), max: at(7,columns+3,3) };
      if (!terrain.isClear(bounds)) return {ok:false, reason:'clearance'};
      assert.ok(foundations.every(([dx]) => terrain.surfaceAt(x + dx, z)?.topY === y - 1));
      return { ok:true, bounds, foundation:[], foundationCells:0, entrances:[{at:at(1)}] };
    } };
  const lane = i => at(0,0,-i);
  const input = { world, site: { center: at(0), classification:'village', biome:'temperate' }, catalog, blueprint,
    canonicalId, pose, approach:[1,2,3].map(lane), reservedAt: () => false, prestige:true,
    deferredRoad: { route:[3,4,5].map(lane), cells:[{ at:at(-1,0,-4), prior:BLOCK.GRASS, state:{id:71,rotation:0} }] },
    knownEmptyOwners:['manual14','pack3','pack5'] };
  return { world, input, edits, states, changes, at, prepare: () => prepareHillsideReceiver(input) };
}

test('Prestige only cuts occupied levels, retains the floor, allows original-budget cuts and rejects six-deep or overbudget', () => {
  for (const n of [0,1,2,3,4,5]) {
    const { prepare, at, world } = fixture(n);
    const result = prepare();
    assert.ok(result.ok, JSON.stringify(result));
    const terrain = readHillsideTerrainPlan(result.candidate);
    assert.deepEqual(terrain.cuts.map(c => c.at), Array.from({length:n}, (_,i) => at(i)));
    assert.equal(terrain.foundation.length, 0);
    assert.notEqual(world.get(...at(-1)), BLOCK.AIR);
  }
  const ordinary = fixture(3);
  ordinary.input.prestige = false;
  assert.equal(ordinary.prepare().reason, 'hillside-cut-budget');
  assert.equal(fixture(6).prepare().reason, 'prestige-cut-depth');
  const approved=fixture(5,5).prepare();
  assert(approved.ok,JSON.stringify(approved));
  assert.equal(readHillsideTerrainPlan(approved.candidate).cuts.length,25);
  assert.equal(fixture(5,10).prepare().reason, 'hillside-cut-budget');
});

test('no bridging holes, protected edits, water halo or stale draft writes', () => {
  const sparse = fixture(5);
  sparse.input.blueprint.placements.splice(3,1);
  assert.equal(sparse.prepare().reason, 'incomplete-cut-column');
  const wet = fixture(5);
  wet.states.set(worldKey(...wet.at(3,1,1)), {id:76,source:true});
  assert.equal(wet.prepare().reason, 'protected-cut');
  const reserved = fixture(5);
  reserved.input.reservedAt = (...p) => worldKey(...p) === worldKey(...reserved.at(3));
  assert.equal(reserved.prepare().reason, 'protected-cut');
  const changed = fixture(5);
  const prior = changed.prepare();
  changed.edits.set(worldKey(...changed.at(3)),BLOCK.STONE);
  assert.equal(changed.prepare().reason, 'protected-cut');
  assert.equal(applyHillsideReceiver(prior.candidate,changed.world).reason, 'stale-hillside');
  const missing = fixture(5);
  missing.changes.set(worldKey(...missing.at(-1)), BLOCK.AIR);
  assert.equal(missing.prepare().ok, false);
});

test('the materializer rechecks five exact terrain cells on an independent draft', () => {
  const source = fixture(5), draft = fixture(5);
  const { candidate } = source.prepare();
  const expected = Array.from({ length: 5 }, (_, i) => worldKey(...source.at(i)));
  assert.deepEqual(readHillsideTerrainPlan(candidate).cuts.map(row => worldKey(...row.at)), expected);
  const writes = [];
  draft.world.set = (x, y, z, material) => {
    assert.equal(material, BLOCK.AIR);
    const key = worldKey(x, y, z);
    writes.push(key);
    draft.changes.set(key, material);
    return true;
  };
  const staged = applyHillsideReceiver(candidate, draft.world);
  assert.equal(staged.ok, true);
  assert.deepEqual(writes, expected);
  assert.deepEqual([...staged.preparedAir], expected);
  for (let i = 0; i < 5; i++) {
    assert.equal(draft.world.get(...draft.at(i)), BLOCK.AIR);
    assert.notEqual(source.world.get(...source.at(i)), BLOCK.AIR);
  }
  assert.equal(draft.world.get(...draft.at(-1)), BLOCK.DIRT);
  assert.equal(source.changes.size, 0);
  assert.equal(applyHillsideReceiver(candidate, fixture(4).world).reason, 'stale-hillside');
});
