import assert from 'node:assert/strict';
import test from 'node:test';
import { createPack3RuntimeStage } from '../src/builder-assets/pack3-runtime.mjs';
import { indexTerrainTriangles, indexTerrainTrianglesInFinalBuffers, measureIndexedTerrainTriangles } from '../src/indexed-terrain-geometry.mjs';
import { composeTerrainMesh } from '../src/terrain-mesh-composition.mjs';
import { readUpperSectionPalette } from '../src/terrain-section-palette.mjs';
import { UPPER_SECTION_BYTES, UPPER_STAGE_BYTES } from '../src/world-height-budget.mjs';

const restartIndex = 0xffff;
const empty = new Float32Array();
const addressError = /Indexed terrain section exceeds addressable vertices/;

function completeTerrain(unique) {
  const input = Math.ceil(unique / 3) * 3;
  const vertices = new Float32Array(input * 9);
  // Fill the last incomplete triangle with a vertex from the same quad.
  const lastQuad = Math.floor((unique - 1) / 6) * 6;
  for (let i = 0; i < input; i++) vertices[i * 9] = i < unique ? i : lastQuad;
  return vertices;
}

function assertFullUint16Range({vertices,indices}) {
  assert.equal(vertices.length / 9, restartIndex);
  assert.ok(indices.includes(restartIndex - 1));
  assert.ok(!indices.includes(restartIndex));
}

test('ordinary indexed terrain keeps the highest usable vertex and refuses the WebGL2 restart index', () => {
  assertFullUint16Range(indexTerrainTriangles([completeTerrain(restartIndex)]));
  assert.throws(() => indexTerrainTriangles([completeTerrain(restartIndex + 1)]), addressError);
});

function compactRoofStage() {
  const stage = createPack3RuntimeStage({seed:180,edits:new Map(),get:()=>0},{allowIndexed:true});
  const source = Array.from({length:53}, (_, i) => ({
    at:[i%16,8,Math.floor(i/16)],asset:'pack3:026',orientation:0
  }));
  stage.placeMany(source);
  assert.ok(stage.chunkNeedsIndex(0,0,0));
  assert.ok(stage.compactChunkMesh(0,0,0));
  return stage;
}

test('direct staging counts the compact Pack 3 suffix against the same address limit', () => {
  const suffix = compactRoofStage().compactChunkMesh(0,0,0);
  const limit = restartIndex - suffix.vertices.length / 9;
  const compose = count => indexTerrainTrianglesInFinalBuffers([completeTerrain(count)], suffix, () => {});
  assertFullUint16Range(compose(limit));
  assert.throws(() => compose(limit + 1), addressError);
});

test('legacy terrain composition refuses a Pack 3 suffix that would emit the restart index', () => {
  const roof = compactRoofStage();
  const limit = restartIndex - roof.compactChunkMesh(0,0,0).vertices.length / 9;
  const compose = count => composeTerrainMesh(completeTerrain(count),roof,empty,undefined,0,0,0);
  assertFullUint16Range(compose(limit));
  assert.throws(() => compose(limit + 1), addressError);
});

test('the optional raw upper palette keeps issued draw order and charges all companion bytes', () => {
  const original = completeTerrain(24000);
  const roof = { chunkNeedsIndex: () => true, compactChunkMesh: () => null, chunkMesh: () => empty };
  const issued = indexTerrainTrianglesInFinalBuffers([original], null, () => {});
  assert.equal(measureIndexedTerrainTriangles([original]), issued.vertices.byteLength + issued.indices.byteLength);
  assert.ok(measureIndexedTerrainTriangles([original]) > UPPER_SECTION_BYTES);
  const compose = paletteCompanionBytes => composeTerrainMesh(original, roof, empty, null, 0, 0, 1, null, null,
    { paletteCompanionBytes });
  const legacy = compose(undefined);
  assert.deepEqual(legacy.indices, issued.indices);
  assert.equal(legacy.sectionPalette, undefined);
  const { vertices, sectionPalette } = compose(0);
  assert.equal(vertices.byteLength, 0);
  assert.deepEqual(sectionPalette.elements, issued.indices);
  const row = new Uint32Array(9), reader = readUpperSectionPalette(sectionPalette);
  for (const index of [0, 5, 3448, 23999]) {
    reader.readBits(index, row);
    assert.deepEqual(row, new Uint32Array(issued.vertices.buffer, index * 36, 9));
  }
  const remainder = UPPER_SECTION_BYTES - sectionPalette.stats.uploadBytes;
  assert.ok(sectionPalette.stats.stagingBytes + remainder <= UPPER_STAGE_BYTES);
  assert.equal(compose(remainder).sectionPalette.stats.uploadBytes + remainder, UPPER_SECTION_BYTES);
  assert.throws(() => compose(remainder + 1), /section upload budget/);
  assert.throws(() => compose(-1), /companion budget/);
  const usual = composeTerrainMesh(completeTerrain(6), roof, empty, null, 0, 0, 1, null, null, { paletteCompanionBytes: 0 });
  assert.ok(usual.indices?.length && !usual.sectionPalette);
});
