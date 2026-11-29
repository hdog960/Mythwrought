import assert from 'node:assert/strict';
import test from 'node:test';
import { BLOCK, meshChunk } from '../../src/voxel.mjs';
import { FrostboundSixRegionsCandidate } from '../../src/frostbound/s4-silverwood-barrens.mjs';
import { inspectFrostboundFormationWalk } from '../../src/frostbound/s7-glacier-bridge.mjs';
import { openFrostfireShrineWitness, prepareFrostfireShrineEffects, surveyFrostfireShrine }
  from '../../src/frostbound/s7-frostfire-shrine.mjs';

test('Frostfire Shrine fits a natural approach and bounds its ice-blue flame to a surviving altar', () => {
  const results = [];
  for (const [seed, x, z, turn, count] of [[42, 88, 598, 1, 48], [-743, 117, 615, 0, 34]]) {
    const terrain = new FrostboundSixRegionsCandidate(seed), site = { x, z, turn };
    const shrine = surveyFrostfireShrine(terrain, site), world = openFrostfireShrineWitness(terrain, shrine);
    assert.equal(shrine.cells.length, count);
    assert.equal(shrine.footings.length, 13);
    assert.ok(shrine.footings.every(point => world.get(...point) === terrain.get(...point)));
    assert.ok(shrine.cells.every(([a, y, b, id]) => terrain.get(a, y, b) === BLOCK.AIR && world.get(a, y, b) === id));
    assert.notDeepEqual(meshChunk(world, Math.floor(x / 16), Math.floor(z / 16)), meshChunk(terrain, Math.floor(x / 16), Math.floor(z / 16)));
    const walk = inspectFrostboundFormationWalk(terrain, shrine);
    assert.deepEqual(walk, { forward: 172, reverse: 172 });
    const sample = prepareFrostfireShrineEffects(world, shrine), state = { seed, seconds: 1.5, viewer: shrine.anchor };
    const fire = sample(state);
    assert.equal(fire.instances, 2);
    assert.ok(fire.vertices.length > 0 && fire.vertices.length <= 96 * 9);
    for (let i = 0; i < fire.vertices.length; i += 9) assert.ok(fire.vertices[i + 4] > fire.vertices[i + 3] && fire.vertices[i + 5] === 1);
    assert.deepEqual(sample(state), fire);
    assert.notDeepEqual(sample({ ...state, seconds: 2 }).vertices, fire.vertices);
    assert.equal(sample({ ...state, viewer: [0, 17, 0] }).instances, 0);
    const [a, y, b] = shrine.anchor;
    const blocked = Object.create(world, { get: { value: (p, q, r) => p === a && q === y && r === b ? BLOCK.STONE : world.get(p, q, r) } });
    assert.equal(prepareFrostfireShrineEffects(blocked, shrine)(state).instances, 0);
    assert.equal(surveyFrostfireShrine(terrain, { ...site, reservedAt: (p, q, r) => p === a && q === y && r === b }), null);
    assert.equal(terrain.edits.size, 0);
    results.push({ seed, origin: shrine.origin, anchor: shrine.anchor, cells: count, footings: shrine.footings.length,
      activeEffects: fire.instances, effectVertices: fire.vertices.length / 9, walk });
  }
  console.log('FROSTFIRE SHRINE ' + JSON.stringify(results));
});
