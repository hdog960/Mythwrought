import assert from 'node:assert/strict';
import test from 'node:test';
import { deletePack3RoofInstances, drawPack3RoofInstances, pack3RoofInstanceShaders,
  uploadPack3RoofInstances } from '../src/builder-assets/pack3-roof-instance-gpu.mjs';
import { STORYBOOK_MATERIAL_FRAGMENT_SHADER } from '../src/storybook-materials.mjs';
import { compactPack3LiteralSurface } from '../src/builder-assets/pack3-roof-compaction.mjs';
import { buildPack3RoofInstances, pack3RoofInstanceBytes, planPack3RoofInstances } from '../src/builder-assets/pack3-roof-instancing.mjs';
import { planIndexedTerrainFinalBuffers } from '../src/indexed-terrain-geometry.mjs';
import { encodeIndexedTerrainStyles } from '../src/indexed-terrain-style.mjs';
import { UPPER_STAGE_BYTES, UpperTerrainBudgetExceeded } from '../src/world-height-budget.mjs';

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


function indexedGlFixture() {
  const sharedCorner = { name: 'shared legacy selector' };
  const originalIndex = { name: 'existing default VAO indices' };
  const defaultVao = { index: originalIndex };
  const deleted = [];
  const uploads = new Map();
  const draws = [];
  let vao = null;
  let arrayBuffer = null;
  let program = 'terrain';
  const gl = {
    NO_ERROR: 0, FLOAT: 1, ARRAY_BUFFER: 2, STATIC_DRAW: 3, TRIANGLE_STRIP: 4,
    ELEMENT_ARRAY_BUFFER: 5, UNSIGNED_SHORT: 6,
    createBuffer: () => ({}),
    createVertexArray: () => ({ attributes: new Map(), divisors: new Map() }),
    getError: () => gl.NO_ERROR,
    isContextLost: () => false,
    bindVertexArray: value => { vao = value; },
    bindBuffer(target, value) {
      if (target === gl.ARRAY_BUFFER) arrayBuffer = value;
      else (vao ?? defaultVao).index = value;
    },
    bufferData(target, data) {
      const handle = target === gl.ARRAY_BUFFER ? arrayBuffer : vao?.index;
      assert.ok(handle);
      uploads.set(handle, data.slice());
    },
    enableVertexAttribArray() {},
    vertexAttribPointer(location, ...layout) { vao.attributes.set(location, [arrayBuffer, ...layout]); },
    vertexAttribDivisor(location, divisor) { vao.divisors.set(location, divisor); },
    useProgram: value => { program = value; },
    drawArraysInstanced(...args) { draws.push({ args, vao, program }); },
    drawElementsInstanced(...args) { draws.push({ args, vao, program }); },
    deleteBuffer: value => { deleted.push(value); },
    deleteVertexArray: value => { deleted.push(value); },
  };
  const gpu = { program: 'roof', selector: sharedCorner, uniforms: {}, atCorner: 0, instanced: [1, 2, 3, 4] };
  const state = () => ({ vao, arrayBuffer, program, defaultIndex: defaultVao.index });
  const assertTerrainState = () => {
    assert.deepEqual(state(), { vao: null, arrayBuffer: null, program: 'terrain', defaultIndex: originalIndex });
  };
  return { gl, gpu, deleted, uploads, draws, assertTerrainState };
}

const roofRows = new Float32Array([
  41, 114, 24, 43, 22, .5, .5, .5, 15,
  16, 35, 8, 37, 7, .25, .5, .75, 10,
]);

test('indexed roof parts submit the same five corners with four attributes and keep a private EBO', () => {
  const { gl, gpu, deleted, uploads, draws, assertTerrainState } = indexedGlFixture();
  const legacy = uploadPack3RoofInstances(gl, gpu, roofRows, 500);
  const part = uploadPack3RoofInstances(gl, gpu, roofRows, 500, undefined, true);
  assert.deepEqual(part.bounds, legacy.bounds);
  assert.equal(legacy.vertexCount, 10);
  assert.equal(legacy.bytes, roofRows.byteLength + 20 + 500);
  assert.equal(part.vertexCount, 8);
  assert.equal(part.inputCount, 10);
  assert.equal(part.bytes, roofRows.byteLength + 16 + 10 + 500);
  assert.deepEqual(uploads.get(part.buffer), roofRows);
  const corners = uploads.get(part.cornerBuffer);
  const references = uploads.get(part.stripIndex);
  assert.deepEqual(corners, new Float32Array([0, 1, 2, 3]));
  assert.deepEqual(references, new Uint16Array([0, 1, 0, 2, 3]));
  const stream = Array.from(references, index => corners[index]);
  const primitives = [[stream[0], stream[1], stream[2]], [stream[2], stream[1], stream[3]],
    [stream[2], stream[3], stream[4]]];
  assert.deepEqual(primitives, [[0, 1, 0], [0, 1, 2], [0, 2, 3]]);
  assert.deepEqual(primitives.map(triangle => triangle[2]), [0, 2, 3]);
  assert.equal(part.vao.index, part.stripIndex);
  assert.equal(legacy.vao.index, undefined);
  assert.equal(part.vao.attributes.get(gpu.atCorner)[0], part.cornerBuffer);
  assert.equal(legacy.vao.attributes.get(gpu.atCorner)[0], gpu.selector);
  assert.deepEqual(part.vao.divisors, legacy.vao.divisors);
  assertTerrainState();

  drawPack3RoofInstances(gl, gpu, legacy, 'terrain');
  drawPack3RoofInstances(gl, gpu, part, 'terrain', uniforms => assert.equal(uniforms, gpu.uniforms));
  assert.deepEqual(draws, [
    { args: [gl.TRIANGLE_STRIP, 0, 5, 2], vao: legacy.vao, program: gpu.program },
    { args: [gl.TRIANGLE_STRIP, 5, gl.UNSIGNED_SHORT, 0, 2], vao: part.vao, program: gpu.program },
  ]);
  assertTerrainState();
  assert.throws(() => drawPack3RoofInstances(gl, gpu, part, 'terrain', () => {
    throw Error('failed uniforms');
  }), /failed uniforms/);
  assertTerrainState();

  deletePack3RoofInstances(gl, part);
  assert.deepEqual(deleted, [part.vao, part.stripIndex, part.cornerBuffer, part.buffer]);
  drawPack3RoofInstances(gl, gpu, legacy, 'terrain');
  assert.equal(draws.at(-1).vao, legacy.vao);
  assertTerrainState();
});

test('indexed EBO allocation refusal and context loss retire only staged resources', () => {
  const { gl, gpu, deleted, uploads, draws, assertTerrainState } = indexedGlFixture();
  const legacy = uploadPack3RoofInstances(gl, gpu, roofRows, 0);
  const originalCreateBuffer = gl.createBuffer;
  const originalCreateVertexArray = gl.createVertexArray;
  let candidateVao;
  gl.createVertexArray = () => (candidateVao = originalCreateVertexArray());
  const allocated = [];
  const trackAllocation = () => {
    const buffer = originalCreateBuffer();
    allocated.push(buffer);
    return buffer;
  };
  gl.createBuffer = () => allocated.length === 2 ? null : trackAllocation();
  assert.throws(() => uploadPack3RoofInstances(gl, gpu, roofRows, 0, undefined, true),
    /Indexed roof strip allocation failed/);
  assert.deepEqual(deleted, [candidateVao, allocated[1], allocated[0]]);
  assertTerrainState();

  allocated.length = 0;
  deleted.length = 0;
  gl.createBuffer = trackAllocation;
  gl.isContextLost = () => Array.from(uploads.values()).some(data => data instanceof Uint16Array);
  assert.throws(() => uploadPack3RoofInstances(gl, gpu, roofRows, 0, undefined, true), /VAO setup failed/);
  assert.deepEqual(deleted, [candidateVao, allocated[2], allocated[1], allocated[0]]);
  assertTerrainState();

  gl.isContextLost = () => false;
  drawPack3RoofInstances(gl, gpu, legacy, 'terrain');
  assert.equal(draws.at(-1).vao, legacy.vao);
  assertTerrainState();
});


test('the Pack 3 planner chooses exact indexed selectors only where the legacy vertex count refuses', () => {
  const corners = [[0, 0], [0, 1], [1, 1], [1, 0]];
  const raw = Float32Array.from([0, 2].flatMap(x => [0, 1, 2, 0, 2, 3].flatMap(corner => {
    const [u, v] = corners[corner];
    return [x + u, 0, v, .25, .5, .75, u, v, 3];
  })));
  const tiles = [{ at: [3383, 13, -1271], packed: compactPack3LiteralSurface(raw), readSource: () => raw }];
  const allow = { allowIndexedSelectors: true };
  const legacyBounds = { inputs: 11, vertices: 9, bytes: 1000 };
  const legacy = planPack3RoofInstances(tiles, legacyBounds);
  assert.deepEqual(planPack3RoofInstances(tiles, legacyBounds, allow), legacy);
  const bounds = { ...legacyBounds, vertices: 8 };
  assert.equal(planPack3RoofInstances(tiles, bounds), null);
  const indexed = planPack3RoofInstances(tiles, bounds, allow);
  assert.deepEqual([indexed.inputs, indexed.vertices, indexed.bytes, indexed.metalPrefixBytes],
    [legacy.inputs, legacy.vertices - 1, legacy.bytes + 6, legacy.metalPrefixBytes]);
  const { indexedRoofSelectors, ...packet } = buildPack3RoofInstances(indexed);
  assert.equal(indexedRoofSelectors, true);
  assert.deepEqual(packet, buildPack3RoofInstances(legacy));
  assert.equal(pack3RoofInstanceBytes(packet.roofInstances, true), indexed.instanceBytes);
  assert.equal(planPack3RoofInstances(tiles, { ...bounds, vertices: 7 }, allow), null);
  assert.equal(planPack3RoofInstances(tiles, { ...bounds, bytes: indexed.bytes + indexed.metalPrefixBytes - 1 }, allow), null);
  const damaged = raw.slice();
  damaged[raw.length - 3] = .5;
  assert.equal(planPack3RoofInstances([{ ...tiles[0], readSource: () => damaged }], bounds, allow), null);
});


test('the indexed roof planner preserves the independent renderer cap on strip references', () => {
  // This input would require 2,406 strips to fit the 24,000-input section.
  // Reusing the selector would fit the vertex count only by ignoring the upload guard.
  const tiles = [{ at: [0, 10, 0], packed: { vertices: new Float32Array(36), indices: new Uint16Array(26406) },
    readSource: () => assert.fail('The upload guard must refuse before reading roof faces') }];
  assert.equal(planPack3RoofInstances(tiles, { inputs: 24000, vertices: 12000, bytes: 432000 },
    { allowIndexedSelectors: true }), null);
});


test('overfull surface palette keeps one exact index allocation and reuses only its original terrain backing', () => {
  const vertex = n => [n + .125, -0, n * 2, n / 16, .5, .75, -0, n / 32, 3];
  const original = Float32Array.from([1, 2, 3, 1, 3, 4].flatMap(vertex));
  const suffix = {vertices:Float32Array.from([8, 9, 10].flatMap(vertex)), indices:Uint16Array.of(0, 1, 2)};
  const plan = planIndexedTerrainFinalBuffers([original, suffix], null, () => {});
  const reference = new Uint32Array(plan.materializeVertices().buffer);
  const retainedSourceBytes = original.byteLength + suffix.vertices.byteLength + suffix.indices.byteLength;
  assert.throws(() => encodeIndexedTerrainStyles(plan, original, { residentCompanions: 0,
    retainedSourceBytes: UPPER_STAGE_BYTES }), UpperTerrainBudgetExceeded);
  const encoded = encodeIndexedTerrainStyles(plan, original, { residentCompanions: 12, retainedSourceBytes });
  assert.equal(encoded.indices, plan.indices);
  assert.equal(encoded.positions.buffer, original.buffer);
  assert.deepEqual([...encoded.indices], [0, 1, 2, 0, 2, 3, 4, 5, 6]);
  const positions = new Uint32Array(encoded.positions.buffer, encoded.positions.byteOffset, encoded.positions.length);
  const texture = new Uint32Array(encoded.texels.buffer);
  for (const [index, style] of encoded.styleIds.entries()) for (let field = 0; field < 9; field++) {
    const packed = field < 3 ? positions[index*3+field] : texture[style*8+field-3];
    assert.equal(packed, reference[index*9+field]);
  }
});

test('raised roof policy cannot overflow the Uint16 instance-prefix addresses',()=>{
  const tile=(n,count)=>({at:[0,0,0],packed:{vertices:new Float32Array(n*9),indices:new Uint16Array(count)},
    readSource:()=>assert.fail('must stop before building the suffix')});
  const tiles=[tile(32768,32772),tile(32768,32772),tile(4,6)];
  assert.equal(planPack3RoofInstances(tiles,{inputs:65549,vertices:120000,bytes:4320000}),null);
  assert.throws(()=>buildPack3RoofInstances({prefixVertices:65536}),/addressable vertices/);
});
