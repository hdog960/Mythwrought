import assert from 'node:assert/strict';
import test from 'node:test';
import { createPack3RuntimeStage } from '../src/builder-assets/pack3-runtime.mjs';
import { indexTerrainTriangles, indexTerrainTrianglesInFinalBuffers } from '../src/indexed-terrain-geometry.mjs';
import { composeTerrainMesh } from '../src/terrain-mesh-composition.mjs';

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

test('a packed terrain suffix can submit more than 65535 references, not values', () => {
 const count=65538;
 const packed={vertices:new Float32Array(9*3),indices:Uint16Array.from({length:count},(_,i)=>i%3)};
 const roof={chunkNeedsIndex:()=>true,compactChunkMesh:()=>packed};
 const section=composeTerrainMesh(empty,roof,empty,null,0,0,1);
 assert.equal(section.indices.length,count);
 assert.equal(section.vertices.length/9,3);
 assert.deepEqual(section.indices,packed.indices);
 assert.equal(section.indices.includes(restartIndex),false);
});
