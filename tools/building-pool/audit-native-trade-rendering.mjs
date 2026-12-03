import assert from 'node:assert/strict';
import { meshManual14Chunk } from '../../src/builder-assets/manual14-mesh.mjs';
import { pack2WaterSectionVertices } from '../../src/pack2-integration.mjs';
import { CHUNK_SIZE, meshChunk } from '../../src/voxel.mjs';
import { runtimeMeshKey, runtimeSectionForY } from '../../src/world-height.mjs';
import { UPPER_SECTION_BYTES } from '../../src/world-height-budget.mjs';

const bytes = buffer => Buffer.from(buffer.buffer, buffer.byteOffset, buffer.byteLength);
function triangleSet(buffer) {
  const raw = bytes(buffer);
  const size = 27 * Float32Array.BYTES_PER_ELEMENT;
  assert.equal(raw.length % size, 0);
  const triangles = [];
  for (let start = 0; start < raw.length; start += size) triangles.push(raw.subarray(start, start + size).toString('hex'));
  return triangles.sort();
}

export function auditTradeMeshes(blueprint, { before, after, origin, orient }, recordBudgetRefusal = false) {
  const sections = new Map();
  for (const { x, y, z } of blueprint.voxels) {
    const [wx, wy, wz] = orient([x, y, z]);
    const item = [Math.floor(wx / CHUNK_SIZE), Math.floor(wz / CHUNK_SIZE), runtimeSectionForY(wy)];
    sections.set(runtimeMeshKey(...item), item);
  }
  const refusedSections = [];
  let maximumGroundBytes = 0;
  let maximumUpperBytes = 0;
  for (const [key, item] of sections) {
    let mesh;
    try {
      mesh = meshChunk(after, ...item);
    } catch (error) {
      if (!recordBudgetRefusal || error.message !== 'Upper mesh exceeds original staging budget') throw error;
      refusedSections.push(key);
      continue;
    }
    const fixtures = meshManual14Chunk(after.manual14Layer, ...item);
    const water = pack2WaterSectionVertices(after, ...item);
    const pack5 = after.pack5Layer.upperMesh(key);
    if (!recordBudgetRefusal) {
      assert.ok(bytes(mesh).equals(bytes(meshChunk(before, ...item))), key);
      assert.ok(bytes(water).equals(bytes(pack2WaterSectionVertices(before, ...item))), key);
      assert.deepEqual(triangleSet(pack5), triangleSet(before.pack5Layer.upperMesh(key)), key);
      const prior = meshManual14Chunk(before.manual14Layer, ...item);
      // Manual fixture order can change after restore. The opaque and
      // transparent triangle sets preserve exact geometry and material data.
      assert.deepEqual(triangleSet(fixtures.opaque), triangleSet(prior.opaque), key);
      assert.deepEqual(triangleSet(fixtures.transparent), triangleSet(prior.transparent), key);
    }
    const total = mesh.byteLength + water.byteLength + fixtures.opaque.byteLength + fixtures.transparent.byteLength + pack5.byteLength;
    if (item[2] > 0) {
      if (total > UPPER_SECTION_BYTES && recordBudgetRefusal) refusedSections.push(key);
      else assert.ok(total <= UPPER_SECTION_BYTES, `Section ${key} exceeds the upper mesh budget`);
      maximumUpperBytes = Math.max(maximumUpperBytes, total);
    } else maximumGroundBytes = Math.max(maximumGroundBytes, total);
  }
  return { origin, checkedSections: sections.size, maximumGroundBytes, maximumUpperBytes, refusedSections };
}
