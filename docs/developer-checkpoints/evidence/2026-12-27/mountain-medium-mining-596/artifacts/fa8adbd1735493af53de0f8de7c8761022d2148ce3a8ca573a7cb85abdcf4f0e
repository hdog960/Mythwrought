import {MAX_INDEXED_TERRAIN_VERTICES} from '../indexed-terrain-geometry.mjs';

const vertexFields = 9;
const faceInputs = 6;
const vertexBytes = vertexFields * Float32Array.BYTES_PER_ELEMENT;
const indexBytes = Uint16Array.BYTES_PER_ELEMENT;
const sourceCorners = [0, 1, 2, 0, 2, 3];
const faceUvs = [[0, 0], [0, 1], [1, 1], [1, 0]];

// Strip parity emits a zero-area triangle, then both original triangles
// in their exact vertex order. Each instance starts its own strip.
export const PACK3_ROOF_STRIP_SELECTORS = Object.freeze([0, 1, 0, 2, 3]);
export const PACK3_ROOF_INDEXED_SELECTORS = Object.freeze([0, 1, 2, 3]);
export const PACK3_ROOF_SELECTOR_ELEMENTS = PACK3_ROOF_STRIP_SELECTORS;
export const PACK3_ROOF_INSTANCE_FIELDS = 9;
const stripInputs = PACK3_ROOF_STRIP_SELECTORS.length;
const selectorBytes = stripInputs * Float32Array.BYTES_PER_ELEMENT;

const indexedSelectorBytes = PACK3_ROOF_INDEXED_SELECTORS.length * Float32Array.BYTES_PER_ELEMENT +
  PACK3_ROOF_SELECTOR_ELEMENTS.length * Uint16Array.BYTES_PER_ELEMENT;

export const pack3RoofInstanceBytes = (instances, indexedSelectors = false) =>
  instances ? instances.byteLength + (indexedSelectors ? indexedSelectorBytes : selectorBytes) : 0;

function encodeRoofFace(source, offset, at, instances, dest) {
  const point = (vertex, axis) => Math.fround(source[offset + vertex * vertexFields + axis] + at[axis]);
  const p0 = [point(0, 0), point(0, 1), point(0, 2)];
  const p2 = [point(2, 0), point(2, 1), point(2, 2)];
  const u = p0.findIndex((value, axis) => value !== point(5, axis));
  const v = p0.findIndex((value, axis) => value !== point(1, axis));
  if (u < 0 || v < 0 || u === v || p0[u] === p2[u] || p0[v] === p2[v]) return false;
  const sky = p2[1] >= 35;
  // Both source provoking vertices must have the same sky flag.
  if ((point(5, 1) >= 35) !== sky) return false;
  for (let vertex = 0; vertex < faceInputs; vertex++) {
    const start = offset + vertex * vertexFields;
    const [s, t] = faceUvs[sourceCorners[vertex]];
    for (let axis = 0; axis < 3; axis++) {
      const expected = ((axis === u && s) || (axis === v && t)) ? p2[axis] : p0[axis];
      if (!Object.is(point(vertex, axis), expected) || !Object.is(source[start + 3 + axis], source[offset + 3 + axis]))
        return false;
    }
    if (source[start + 6] !== s || source[start + 7] !== t || source[start + 8] !== 3) return false;
  }
  if (instances) {
    instances.set(p0, dest);
    instances[dest + 3] = p2[u];
    instances[dest + 4] = p2[v];
    instances.set(source.subarray(offset + 3, offset + 6), dest + 5);
    instances[dest + 8] = u + 3 * v + (sky ? 9 : 0);
  }
  return true;
}

/** Check the exact contiguous suffix before allocating the draw buffers. */
export function planPack3RoofInstances(tiles, limits, {allowIndexedSelectors = false} = {}) {
  const originalInputs = tiles.reduce((count, { packed }) => count + packed.indices.length, 0);
  const quads = Math.ceil((originalInputs - limits.inputs) / (faceInputs - stripInputs));
  // The upload still caps the total roof-strip references independently of the unique vertices.
  if (quads <= 0 || quads * stripInputs > limits.vertices) return null;
  const prefixInputs = originalInputs - quads * faceInputs;
  if (prefixInputs <= 0) return null;

  let remaining = prefixInputs, prefixVertices = 0, scratchBytes = 0;
  const spans = [];
  for (const { at, packed, readSource } of tiles) {
    const indexCount = Math.min(remaining, packed.indices.length);
    const vertexCount = packed.vertices.length / vertexFields;
    if (!Number.isSafeInteger(vertexCount) || vertexCount > MAX_INDEXED_TERRAIN_VERTICES) return null;
    let prefixVertexCount = indexCount ? vertexCount : 0;
    let remap;
    if (indexCount && indexCount < packed.indices.length) {
      remap = new Uint16Array(vertexCount);
      prefixVertexCount = 0;
      for (let index = 0; index < indexCount; index++) {
        const original = packed.indices[index];
        if (!remap[original]) remap[original] = ++prefixVertexCount;
      }
      scratchBytes += remap.byteLength;
    }
    prefixVertices += prefixVertexCount;
    if (prefixVertices > MAX_INDEXED_TERRAIN_VERTICES) return null;
    spans.push({ at, packed, readSource, indexCount, prefixVertexCount, remap });
    remaining -= indexCount;
  }

  const inputs = prefixInputs + quads * stripInputs;
  // Index the identical selector sequence only if the unindexed strip cannot
  // fit. The repeated corner still counts as a submitted draw input.
  const indexedSelectors = allowIndexedSelectors && prefixVertices + quads * stripInputs > limits.vertices;
  const selectorVertices = indexedSelectors ? PACK3_ROOF_INDEXED_SELECTORS.length : stripInputs;
  const vertices = prefixVertices + quads * selectorVertices;
  const instanceBytes = quads * PACK3_ROOF_INSTANCE_FIELDS * Float32Array.BYTES_PER_ELEMENT +
    (indexedSelectors ? indexedSelectorBytes : selectorBytes);
  const bytes = prefixVertices * vertexBytes + prefixInputs * indexBytes + instanceBytes;
  // Charge the existing Metal rewrite of Uint16 triangle indices as well.
  const metalPrefixBytes = prefixInputs * indexBytes;
  if (inputs > limits.inputs || vertices > limits.vertices || bytes + metalPrefixBytes > limits.bytes) return null;

  // Only these three typed views may share the terrain backing store.
  const viewBytes = bytes - (indexedSelectors ? indexedSelectorBytes : selectorBytes);
  const plan = { spans, inputs, vertices, bytes, viewBytes, metalPrefixBytes, scratchBytes, instanceBytes, prefixInputs, prefixVertices, quads, sourceBytes: 0,
    ...(indexedSelectors && {indexedSelectors}) };
  return writeInstances(plan) ? plan : null;
}

function writeInstances(plan, instances) {
  let dest = 0;
  for (const { at, packed, indexCount, readSource } of plan.spans) {
    if (indexCount === packed.indices.length) continue;
    const source = readSource();
    if (source.length !== packed.indices.length * vertexFields) return false;
    for (let index = indexCount; index < packed.indices.length; index += faceInputs) {
      if (!encodeRoofFace(source, index * vertexFields, at, instances, dest)) return false;
      dest += PACK3_ROOF_INSTANCE_FIELDS;
    }
    // Suffix sources are consumed one tile at a time. Charge their largest
    // backing store even when the existing tile cache owns it.
    plan.sourceBytes = Math.max(plan.sourceBytes, source.buffer.byteLength);
  }
  return dest === plan.quads * PACK3_ROOF_INSTANCE_FIELDS;
}

export function buildPack3RoofInstances(plan, reserve = (Type, count) => new Type(count)) {
  if (!Number.isSafeInteger(plan?.prefixVertices) || plan.prefixVertices < 0 ||
      plan.prefixVertices > MAX_INDEXED_TERRAIN_VERTICES)
    throw new RangeError('Indexed roof prefix exceeds addressable vertices');
  const vertices = reserve(Float32Array, plan.prefixVertices * vertexFields);
  const indices = reserve(Uint16Array, plan.prefixInputs);
  const roofInstances = reserve(Float32Array, plan.quads * PACK3_ROOF_INSTANCE_FIELDS);
  let vertexOffset = 0, indexOffset = 0;
  for (const { at, packed, indexCount, prefixVertexCount, remap } of plan.spans) {
    if (!indexCount) break;
    for (let vertex = 0; vertex < packed.vertices.length / vertexFields; vertex++) {
      if (remap && !remap[vertex]) continue;
      const from = vertex * vertexFields;
      const to = (vertexOffset + (remap ? remap[vertex] - 1 : vertex)) * vertexFields;
      for (let axis = 0; axis < 3; axis++) vertices[to + axis] = packed.vertices[from + axis] + at[axis];
      vertices.set(packed.vertices.subarray(from + 3, from + vertexFields), to + 3);
    }
    for (let index = 0; index < indexCount; index++) {
      const vertex = packed.indices[index];
      indices[indexOffset++] = vertexOffset + (remap ? remap[vertex] - 1 : vertex);
    }
    vertexOffset += prefixVertexCount;
  }
  if (!writeInstances(plan, roofInstances)) throw Error('Pack 3 roof instance source changed after validation');
  return { vertices, indices, roofInstances, roofInstanceScratchBytes: plan.scratchBytes + plan.sourceBytes,
    ...(plan.indexedSelectors && {indexedRoofSelectors: true}) };
}
