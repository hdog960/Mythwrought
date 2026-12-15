import assert from 'node:assert/strict';
import test from 'node:test';
import { deletePack3RoofInstances, drawPack3RoofInstances, pack3RoofInstanceShaders,
  uploadPack3RoofInstances } from '../src/builder-assets/pack3-roof-instance-gpu.mjs';
import { STORYBOOK_MATERIAL_FRAGMENT_SHADER } from '../src/storybook-materials.mjs';

test('opaque roof instance shader preserves stock material sampling without a flat vertex output', () => {
  const material = STORYBOOK_MATERIAL_FRAGMENT_SHADER.replace('uniform vec3 uFog;',
    'uniform vec3 uFog; flat in int vVeilreachSky; in float vPack2Alpha;');
  const { vertexSource, fragmentSource } = pack3RoofInstanceShaders(material);
  assert.match(fragmentSource, /const int vMat=3;/);
  assert.ok(![vertexSource, fragmentSource].some(source => /\bflat\s+(in|out)\b/.test(source)));
  assert.ok(fragmentSource.includes('hashCell('));
  assert.throws(() => pack3RoofInstanceShaders(material.replace('flat in int vMat;', 'flat in int other;')));
});

test('stock roof instance port stages an independent VAO, charges every submitted corner and retires both handles', () => {
  const log = [];
  const gl = {
    NO_ERROR: 0, FLOAT: 1, ARRAY_BUFFER: 2, STATIC_DRAW: 3, TRIANGLE_STRIP: 4,
    createBuffer: () => ({}), createVertexArray: () => ({}), getError: () => 0, isContextLost: () => false,
  };
  for (const name of ['bindBuffer', 'bufferData', 'bindVertexArray', 'enableVertexAttribArray', 'vertexAttribPointer',
    'vertexAttribDivisor', 'useProgram', 'drawArraysInstanced', 'deleteBuffer', 'deleteVertexArray'])
    gl[name] = (...args) => log.push([name, ...args]);
  const gpu = { program: 'roof', selector: 'shared-corners', uniforms: {}, atCorner: 0, instanced: [1, 2, 3, 4] };
  const data = new Float32Array([41, 114, 24, 43, 22, .5, .5, .5, 15]);
  const part = uploadPack3RoofInstances(gl, gpu, data, 500);
  assert.deepEqual(part.bounds, [41, 114, 22, 43, 114, 24]);
  assert.equal(part.vertexCount, 5);
  assert.equal(part.bytes, 36 + 20 + 500);
  assert.deepEqual(log.filter(([call]) => call === 'vertexAttribDivisor'),
    gpu.instanced.map(location => ['vertexAttribDivisor', location, 1]));
  drawPack3RoofInstances(gl, gpu, part, 'original', uniforms => assert.equal(uniforms, gpu.uniforms));
  assert.deepEqual(log.slice(-5), [['useProgram', 'roof'], ['bindVertexArray', part.vao],
    ['drawArraysInstanced', gl.TRIANGLE_STRIP, 0, 5, 1], ['bindVertexArray', null], ['useProgram', 'original']]);
  deletePack3RoofInstances(gl, part);
  assert.deepEqual(log.slice(-2), [['deleteVertexArray', part.vao], ['deleteBuffer', part.buffer]]);
  gl.getError = () => log.at(-1)?.[0] === 'vertexAttribDivisor' ? 1285 : gl.NO_ERROR;
  assert.throws(() => uploadPack3RoofInstances(gl, gpu, data, 500), /VAO setup failed/);
  assert.deepEqual(log.slice(-4).map(([name]) => name),
    ['deleteVertexArray', 'deleteBuffer', 'bindVertexArray', 'bindBuffer']);
});

