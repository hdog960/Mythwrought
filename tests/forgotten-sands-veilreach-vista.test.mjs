import assert from 'node:assert/strict';
import test from 'node:test';
import { composeP0VeilreachVista } from '../src/manual-biomes/forgotten-sands-veilreach-vista.mjs';

const sky = Float32Array.from([0, 0, 0, 0, 0, 0, 0, 0, 512]);
const directions = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, 0, 1], [0, 0, -1]];
const packed = Float32Array.from(directions.flatMap((_, direction) => [direction, 21, 4, .25, .5, .75, 5, 7, 7]));
const ranges = [{ key: '0,0,0', start: 0, count: 2 }, { key: '0,0,1', start: 2, count: 3 }];
const options = { sky, packed, ranges, chunks: new Map(), maxBytes: 2048, material: 512 };

test('the released format keeps original sky bytes and winds exact exterior faces outward', () => {
  const result = composeP0VeilreachVista(options);
  assert.deepEqual(result.mesh.slice(0, sky.length), sky);
  assert.equal(result.landmarkVertices, 30);
  for (const [face, expected] of directions.entries()) {
    const start = sky.length + face * 54;
    const vertices = Array.from({ length: 6 }, (_, index) => result.mesh.slice(start + index * 9, start + index * 9 + 9));
    const [a, b, c] = vertices;
    const [u, v, w] = b.slice(0, 3).map((value, axis) => value - a[axis]);
    const [x, y, z] = c.slice(0, 3).map((value, axis) => value - a[axis]);
    const normal = [v * z - w * y, w * x - u * z, u * y - v * x];
    assert.deepEqual(normal.map(value => value === 0 ? 0 : Math.sign(value)), expected);
    assert.ok(vertices.every(vertex => vertex[expected.findIndex(Boolean)] === 21 && vertex[8] === 512));
  }
});

test('resident owners suppress their distant rectangles and the original sky wins when capacity is exhausted', () => {
  const chunks = new Map([['0,0', { x: 0, z: 0, section: 0 }]]);
  const { mesh, landmarkVertices, landmarkBytes } = composeP0VeilreachVista({ ...options, chunks });
  assert.equal(landmarkVertices, 18);
  assert.equal(landmarkBytes, 648);
  assert.deepEqual(mesh, composeP0VeilreachVista(options).mesh.filter((_, index) => index < 9 || index >= 117));
  assert.deepEqual(composeP0VeilreachVista({ ...options, chunks, maxBytes: mesh.byteLength - 1 }),
    { mesh: sky, landmarkVertices: 0, landmarkBytes: 0 });
});
