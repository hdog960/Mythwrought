import assert from 'node:assert/strict';
import test from 'node:test';
import { BLOCK, meshChunk, raycast } from '../../src/voxel.mjs';
import { FrostboundSixRegionsCandidate } from '../../src/frostbound/s4-silverwood-barrens.mjs';
import { inspectFrostboundFormationWalk, inspectGlacierBridgeWalk, openGlacierBridgeWitness, surveyGlacierBridge }
  from '../../src/frostbound/s7-glacier-bridge.mjs';
import { openFrostboundGatewayWitness, surveyFrostboundGateway } from '../../src/frostbound/s7-frostbound-gateway.mjs';
import { physicalRegionAt } from '../../src/world-height.mjs';

test('Glacier Bridge spans a real gap with original ice banks and a two-way native walk', () => {
  const results = [];
  for (const [seed, site] of [[179, { x: -154, z: 332, axis: 'z', span: 9 }],
    [10301, { x: -130, z: 335, axis: 'x', span: 11 }]]) {
    const source = new FrostboundSixRegionsCandidate(seed), bridge = surveyGlacierBridge(source, site);
    assert.ok(bridge);
    assert.equal(bridge.banks.length, 6);
    const world = openGlacierBridgeWitness(source, bridge);
    const owners = new Set();
    for (const [x, y, z, id] of bridge.cells) {
      assert.equal(source.get(x, y, z), BLOCK.AIR);
      assert.equal(world.get(x, y, z), id);
      owners.add([Math.floor(x / 16), Math.floor(z / 16)].join(','));
    }
    for (const [x, y, z] of bridge.banks) {
      assert.equal(world.get(x, y, z), source.get(x, y, z));
      for (let dy = y + 1; dy <= bridge.origin[1]; dy++) assert.notEqual(world.get(x, dy, z), BLOCK.AIR);
    }
    const gap = bridge.route.filter(([x, feet, z]) => world.get(x, feet - 2, z) === BLOCK.AIR);
    assert.equal(gap.length, bridge.deepFloor);
    const [x, feet, z] = gap[Math.floor(gap.length / 2)];
    assert.deepEqual(raycast(world, [x + .5, feet + 2, z + .5], [0, -1, 0], 5)?.hit, [x, feet - 1, z]);
    assert.equal(world.get(x, feet - 1, z), 275);
    const walk = inspectGlacierBridgeWalk(source, bridge);
    assert.ok(walk?.forward > 0 && walk.reverse > 0);
    for (const owner of owners) {
      const coordinates = owner.split(',').map(Number);
      assert.notDeepEqual(meshChunk(world, ...coordinates), meshChunk(source, ...coordinates));
    }
    const guarded = Object.create(source, { environmentCaves: { value: { get(a, y, b) {
      return a === x && y === feet - 1 && b === z ? BLOCK.AIR : source.environmentCaves.get(a, y, b);
    } } } });
    assert.equal(surveyGlacierBridge(guarded, site), null);
    assert.throws(() => world.save(), /separate save profile/);
    results.push({ seed, origin: bridge.origin, span: bridge.span, gap: bridge.deepFloor,
      banks: bridge.banks.length, cells: bridge.cells.length, owners: owners.size, ...walk });
  }
  console.log('FROSTBOUND GLACIER BRIDGES ' + JSON.stringify(results));
});

test('Frostbound Gateway keeps its original ice footings and two-way Glacierlands route', () => {
  const matched = [];
  for (const [seed, site, count] of [[179, { x: -152, z: 346, turn: 1 }, 54], [-28480, { x: -163, z: 352, turn: 0 }, 63]]) {
    const original = new FrostboundSixRegionsCandidate(seed);
    const plan = surveyFrostboundGateway(original, site), world = openFrostboundGatewayWitness(original, plan);
    assert.equal(plan.cells.length, count);
    assert.equal(plan.footings.length, 10);
    assert.equal(plan.route.length, 13);
    const ids = new Set(), owners = new Map();
    for (const [x, y, z, id] of plan.cells) {
      assert.equal(original.get(x, y, z), BLOCK.AIR);
      assert.equal(world.get(x, y, z), id);
      ids.add(id);
      const owner = physicalRegionAt(x, y, z);
      owners.set(owner.key, [Math.floor(x / 16), Math.floor(z / 16), owner.section]);
    }
    assert.deepEqual([...ids].sort(), [275, 276, 279]);
    for (const [x, y, z] of plan.footings) {
      assert.equal(world.get(x, y, z), original.get(x, y, z));
      assert.equal(world.get(x, y + 1, z), 276);
    }
    for (const [x, feet, z] of plan.route) for (let dy = -1; dy <= 2; dy++) {
      assert.equal(world.get(x, feet + dy, z), original.get(x, feet + dy, z));
    }
    const [x, y, z] = plan.crest;
    assert.deepEqual(raycast(world, [x + .5, y + 4, z + .5], [0, -1, 0], 7)?.hit, plan.crest);
    assert.equal(surveyFrostboundGateway(original, { ...site, reservedAt: (a, b, c) => a === x && b === y && c === z }), null);
    for (const coords of owners.values()) assert.notDeepEqual(meshChunk(world, ...coords), meshChunk(original, ...coords));
    const walk = inspectFrostboundFormationWalk(original, plan);
    assert.deepEqual(walk, { forward: 172, reverse: 172 });
    assert.equal(original.edits.size, 0);
    matched.push({ seed, origin: plan.origin, crest: plan.crest, cells: count, footings: plan.footings.length,
      owners: [...owners.keys()], walk });
  }
  console.log('FROSTBOUND GATEWAYS ' + JSON.stringify(matched));
});
