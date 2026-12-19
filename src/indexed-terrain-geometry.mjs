const components = 9;
// WebGL2 reserves 0xffff for fixed primitive restart, including triangle lists.
export const MAX_INDEXED_TERRAIN_VERTICES = 0xffff;

function terrainInputCount(parts) {
  if (!Array.isArray(parts) || parts.some(part => !(part instanceof Float32Array) || part.length % (3 * components)))
    throw new TypeError('Expected complete packed terrain triangles');
  return parts.reduce((sum, part) => sum + part.length / components, 0);
}

function writeTerrainIndices(parts, indices, vertices, written = 0, indexed = 0) {
  for (const part of parts) {
    const bits = new Uint32Array(part.buffer, part.byteOffset, part.length);
    const length = part.length / components;
    for (let current = 0; current < length; current++) {
      let matching = current - current % 6;
      while (matching < current && !sameVertex(bits, matching, current)) matching++;
      if (matching < current) {
        indices[indexed + current] = indices[indexed + matching];
      } else {
        if (written === MAX_INDEXED_TERRAIN_VERTICES) throw new RangeError('Indexed terrain section exceeds addressable vertices');
        if (vertices) {
          const start = current * components;
          vertices.set(part.subarray(start, start + components), written * components);
        }
        indices[indexed + current] = written++;
      }
    }
    indexed += length;
  }
  return written;
}

/** Preserve every triangle and vertex attribute while sharing vertices within triangle pairs. */
export function indexTerrainTriangles(parts) {
  const count = terrainInputCount(parts);
  const vertices = new Float32Array(count * components);
  const indices = new Uint16Array(count);
  const written = writeTerrainIndices(parts, indices, vertices);
  return { vertices: vertices.subarray(0, written * components), indices };
}

/** Plan one element stream in the inherited triangle order before allocating its attributes. */
export function planIndexedTerrainFinalBuffers(parts, suffix, requireIndexBudget) {
  const spans = (suffix ? [...parts, suffix] : parts).map(part => {
    if (part instanceof Float32Array) return { raw: part, count: terrainInputCount([part]) };
    if (!(part?.vertices instanceof Float32Array) || part.vertices.length % components ||
        !(part.indices instanceof Uint16Array) || part.indices.length % 3)
      throw new TypeError('Expected complete indexed terrain triangles');
    return { packed: part, count: part.indices.length };
  });
  const indexCount = spans.reduce((sum, span) => sum + span.count, 0);
  const elementBytes = indexCount * Uint16Array.BYTES_PER_ELEMENT;
  const packedVertexBytes = spans.reduce((sum, span) => sum + (span.packed?.vertices.byteLength ?? 0), 0);
  requireIndexBudget(elementBytes, packedVertexBytes);
  const indices = new Uint16Array(indexCount);
  let vertexCount = 0, indexOffset = 0;
  for (const span of spans) {
    span.vertexOffset = vertexCount;
    span.indexOffset = indexOffset;
    if (span.packed) {
      const count = span.packed.vertices.length / components;
      if (vertexCount + count > MAX_INDEXED_TERRAIN_VERTICES)
        throw new RangeError('Indexed terrain section exceeds addressable vertices');
      for (const value of span.packed.indices) {
        if (value >= count) throw new RangeError('Indexed terrain triangle refers to an unavailable vertex');
        indices[indexOffset++] = vertexCount + value;
      }
      vertexCount += count;
    } else {
      vertexCount = writeTerrainIndices([span.raw], indices, undefined, vertexCount, indexOffset);
      indexOffset += span.count;
    }
  }
  function materializeVertices() {
    const vertices = new Float32Array(vertexCount * components);
    for (const { raw, packed, vertexOffset, indexOffset } of spans) {
      if (packed) {
        vertices.set(packed.vertices, vertexOffset * components);
        continue;
      }
      let written = vertexOffset, indexed = indexOffset;
      for (let start = 0; start < raw.length; start += components) {
        if (indices[indexed++] === written) {
          vertices.set(raw.subarray(start, start + components), written * components);
          written++;
        }
      }
    }
    return vertices;
  }
  function visitVertexWords(visitor) {
    for (const { raw, packed, vertexOffset, indexOffset } of spans) {
      const input = packed?.vertices ?? raw;
      const words = new Uint32Array(input.buffer, input.byteOffset, input.length);
      if (packed) {
        for (let offset = 0; offset < words.length; offset += components)
          visitor(words, offset, vertexOffset + offset / components);
        continue;
      }
      let vertex = vertexOffset, index = indexOffset;
      for (let offset = 0; offset < words.length; offset += components)
        if (indices[index++] === vertex) visitor(words, offset, vertex++);
    }
  }
  return { indices, vertexCount, materializeVertices, visitVertexWords };
}

/** Join ordinary and indexed triangle spans in source order with bounded draw buffers. */
export function indexTerrainTrianglesInFinalBuffers(parts, suffix, requireOutputBudget) {
  const plan = planIndexedTerrainFinalBuffers(parts, suffix,
    (elementBytes, packedVertexBytes) => requireOutputBudget(elementBytes + packedVertexBytes));
  requireOutputBudget(plan.indices.byteLength + plan.vertexCount * components * Float32Array.BYTES_PER_ELEMENT);
  return { vertices: plan.materializeVertices(), indices: plan.indices };
}

function sameVertex(bits, first, second) {
  for (let field = 0; field < components; field++) {
    if (bits[first * components + field] !== bits[second * components + field]) return false;
  }
  return true;
}
