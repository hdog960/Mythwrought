const components = 9;
// WebGL2 reserves 0xffff for fixed primitive restart, including triangle lists.
export const TERRAIN_RESTART_INDEX = 0xffff;
export const TERRAIN_QUAD_FAN_INDICES = 5;
export const MAX_INDEXED_TERRAIN_VERTICES = TERRAIN_RESTART_INDEX;

export function hasTerrainIndexLayout(indices, fanIndexOffset) {
  if (!(indices instanceof Uint16Array)) return false;
  if (fanIndexOffset === undefined) return indices.length % 3 === 0;
  return Number.isInteger(fanIndexOffset) && fanIndexOffset >= 0 && fanIndexOffset < indices.length &&
    fanIndexOffset % 3 === 0 && (indices.length - fanIndexOffset) % TERRAIN_QUAD_FAN_INDICES === 0;
}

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

/** Join triangle spans and an optional restarted quad-fan suffix in source order. */
export function indexTerrainTrianglesInFinalBuffers(parts, suffix, requireOutputBudget) {
  const spans = (suffix ? [...parts, suffix] : parts).map(part => {
    if (part instanceof Float32Array) return { raw: part, count: terrainInputCount([part]) };
    const fan = part === suffix && part?.fanIndexOffset === 0;
    if (!(part?.vertices instanceof Float32Array) || part.vertices.length % components ||
        !hasTerrainIndexLayout(part.indices, fan ? 0 : undefined) || (!fan && part.fanIndexOffset !== undefined))
      throw new TypeError('Expected complete indexed terrain primitives');
    return { packed: part, count: part.indices.length, fan };
  });
  const indexCount = spans.reduce((sum, span) => sum + span.count, 0);
  const elementBytes = indexCount * Uint16Array.BYTES_PER_ELEMENT;
  const minimumBytes = spans.reduce((sum, span) => sum + (span.packed?.vertices.byteLength ?? 0), elementBytes);
  requireOutputBudget(minimumBytes);
  const indices = new Uint16Array(indexCount);
  let vertexCount = 0, indexOffset = 0, fanIndexOffset;
  for (const span of spans) {
    span.vertexOffset = vertexCount;
    span.indexOffset = indexOffset;
    if (span.packed) {
      const count = span.packed.vertices.length / components;
      if (vertexCount + count > MAX_INDEXED_TERRAIN_VERTICES)
        throw new RangeError('Indexed terrain section exceeds addressable vertices');
      if (span.fan) fanIndexOffset = indexOffset;
      for (const value of span.packed.indices) {
        if (span.fan && (indexOffset - fanIndexOffset) % TERRAIN_QUAD_FAN_INDICES === TERRAIN_QUAD_FAN_INDICES - 1) {
          if (value !== TERRAIN_RESTART_INDEX) throw new RangeError('Invalid terrain fan restart');
          indices[indexOffset++] = value;
        } else {
          if (value >= count) throw new RangeError('Indexed terrain triangle refers to an unavailable vertex');
          indices[indexOffset++] = vertexCount + value;
        }
      }
      vertexCount += count;
    } else {
      vertexCount = writeTerrainIndices([span.raw], indices, undefined, vertexCount, indexOffset);
      indexOffset += span.count;
    }
  }
  requireOutputBudget(elementBytes + vertexCount * components * Float32Array.BYTES_PER_ELEMENT);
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
  return { vertices, indices, ...(fanIndexOffset !== undefined && { fanIndexOffset }) };
}

function sameVertex(bits, first, second) {
  for (let field = 0; field < components; field++) {
    if (bits[first * components + field] !== bits[second * components + field]) return false;
  }
  return true;
}
