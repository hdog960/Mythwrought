import assert from 'node:assert/strict';
import test from 'node:test';
import { createVeilreachNearbyTerrain } from '../src/veilreach/nearby-terrain.mjs';
import { runtimeMeshKey } from '../src/world-height.mjs';
import { composeIndexedTransparentStream } from '../src/indexed-transparent-stream.mjs';
import { terrainGpuChunkBytes } from '../src/world-height-budget.mjs';

test('physical indexed alpha retirement retains the exact draw and disposes both buffers once', () => {
  const calls = [], deleted = [];
  const gl = {
    FLOAT: 1, ARRAY_BUFFER: 2, ELEMENT_ARRAY_BUFFER: 3, UNSIGNED_SHORT: 4, TRIANGLES: 5,
    UNSIGNED_BYTE: 6, isContextLost: () => false,
    bindBuffer: (...args) => calls.push(['bind', ...args]),
    vertexAttribPointer: (...args) => calls.push(['attribute', ...args]),
    drawElements: (...args) => calls.push(['draw', ...args]),
    deleteBuffer: value => deleted.push(value),
  };
  const nearby = createVeilreachNearbyTerrain(gl);
  const key = runtimeMeshKey(0,0,2), vertex = { handle: 'owned-alpha-vbo' }, elements = { handle: 'owned-alpha-ebo' };
  const stream = composeIndexedTransparentStream(new Float32Array(), {
    vertices: new Float32Array(36), indices: Uint16Array.of(0,1,2,0,2,3),
  });
  const physical = { x: 0, z: 0, section: 2, count: 0, waterBuffer: vertex, waterCount: stream.vertices.length/9,
    waterIndexBuffer: elements, waterIndexCount: stream.indices.length, waterVisualBounds: [0,32,0,16,48,16] };
  const chunks = new Map([[key,physical]]);
  const world = { base: { upperSourceProfile: true, skyIslandSectionMask: (x,z) => x===0 && z===0 ? 2 : 0 }, get: () => 0 };
  const camera = { eye: [8,36,0], forward: [0,0,1], right: [1,0,0], up: [0,1,0], tan: 1, aspect: 1 };
  nearby.step(world, { x: 8,feet: 35,z: 0 }, camera, chunks, () => assert.fail('physical owner already resident'), -Infinity);
  assert.ok(nearby.debug().wanted.includes(key), 'test controls must reach the real ranked-retirement path');
  assert.equal(nearby.retain(key,physical), true);
  chunks.delete(key);
  assert.equal(nearby.stats().bytes, terrainGpuChunkBytes(physical));
  assert.equal(nearby.stats().bytes, 156);
  const retained = nearby.entries.get(key).water;
  assert.equal(nearby.draw(retained, { atPos: 1, atColor: 2, atUv: 3, atMat: 4 }), true,
    'transferred alpha must draw indexed, not fall back to drawArrays over deduplicated vertices');
  assert.deepEqual(calls, [
    ['bind', gl.ARRAY_BUFFER, vertex], ['bind', gl.ELEMENT_ARRAY_BUFFER, elements],
    ['attribute',1,3,gl.FLOAT,false,36,0], ['attribute',2,3,gl.FLOAT,false,36,12],
    ['attribute',3,2,gl.FLOAT,false,36,24], ['attribute',4,1,gl.FLOAT,false,36,32],
    ['draw',gl.TRIANGLES,6,gl.UNSIGNED_SHORT,0],
  ]);
  nearby.remove(key);
  nearby.remove(key);
  assert.deepEqual(deleted, [vertex,elements]);
  assert.equal(nearby.stats().bytes, 0);
});
