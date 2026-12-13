const components = 9;
const maximumUint16Vertices = 65536;

/** Preserve every triangle and vertex attribute while sharing vertices within triangle pairs. */
export function indexTerrainTriangles(parts) {
  if (!Array.isArray(parts) || parts.some(part => !(part instanceof Float32Array) || part.length % (3 * components)))
    throw new TypeError('Expected complete packed terrain triangles');
  const count = parts.reduce((sum, part) => sum + part.length / components, 0);
  const vertices = new Float32Array(count * components);
  const indices = new Uint16Array(count);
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
        if (written === maximumUint16Vertices) throw new RangeError('Indexed terrain section exceeds addressable vertices');
        const start = current * components;
        vertices.set(part.subarray(start, start + components), written * components);
        indices[indexed + current] = written++;
      }
    }
    indexed += length;
  }
  return { vertices: vertices.subarray(0, written * components), indices };
}

function sameVertex(bits, first, second) {
  for (let field = 0; field < components; field++) {
    if (bits[first * components + field] !== bits[second * components + field]) return false;
  }
  return true;
}
