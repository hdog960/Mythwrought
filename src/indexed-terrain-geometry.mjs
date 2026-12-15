const components = 9;
// WebGL2 reserves 0xffff for fixed primitive restart, including triangle lists.
export const MAX_INDEXED_TERRAIN_VERTICES = 0xffff;

function terrainInputCount(parts) {
  if (!Array.isArray(parts) || parts.some(part => !(part instanceof Float32Array) || part.length % (3 * components)))
    throw new TypeError('Expected complete packed terrain triangles');
  return parts.reduce((sum, part) => sum + part.length / components, 0);
}

function writeTerrainIndices(parts, indices, vertices) {
  let written = 0, indexed = 0;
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

/** Allocate only the exact joined draw buffers when the normal staging copy is too costly. */
export function indexTerrainTrianglesInFinalBuffers(parts, suffix, requireOutputBudget) {
  const count = terrainInputCount(parts);
  const indexCount = count + (suffix?.indices.length ?? 0);
  const minimumBytes = indexCount * Uint16Array.BYTES_PER_ELEMENT + (suffix?.vertices.byteLength ?? 0);
  requireOutputBudget(minimumBytes);
  const indices = new Uint16Array(indexCount);
  const prefixVertices = writeTerrainIndices(parts, indices);
  const vertexCount = prefixVertices + (suffix?.vertices.length ?? 0) / components;
  if (vertexCount > MAX_INDEXED_TERRAIN_VERTICES) throw new RangeError('Indexed terrain section exceeds addressable vertices');
  requireOutputBudget(minimumBytes + prefixVertices * components * Float32Array.BYTES_PER_ELEMENT);
  const vertices = new Float32Array(vertexCount * components);
  let written = 0, indexed = 0;
  for (const part of parts) {
    for (let start = 0; start < part.length; start += components) {
      // A newly assigned index is the next unused vertex in traversal order.
      if (indices[indexed++] === written) {
        vertices.set(part.subarray(start, start + components), written * components);
        written++;
      }
    }
  }
  if (suffix) {
    vertices.set(suffix.vertices, prefixVertices * components);
    for (const [index, value] of suffix.indices.entries()) indices[count + index] = prefixVertices + value;
  }
  return { vertices, indices };
}

function sameVertex(bits, first, second) {
  for (let field = 0; field < components; field++) {
    if (bits[first * components + field] !== bits[second * components + field]) return false;
  }
  return true;
}
