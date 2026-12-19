import { indexTerrainTriangles, MAX_INDEXED_TERRAIN_VERTICES } from './indexed-terrain-geometry.mjs';

const components = 9;
const empty = Object.freeze({ vertices: new Float32Array(0), indices: new Uint16Array(0) });

/** True only for the exact indexed transparent water stream; a plain Float32Array is the inherited stream. */
export function isIndexedTransparentStream(water) {
  return water?.kind === 'indexed-transparent';
}

/**
 * One section transparent stream: the natural water triangles first, then the Manual 1/4 transparent triangles,
 * each in their inherited order. Expansion through the indices is bit-identical to the legacy concatenated stream.
 */
export function composeIndexedTransparentStream(natural, manual) {
  if (!(natural instanceof Float32Array) || natural.length % (3 * components))
    throw new TypeError('Expected complete natural water triangles');
  validateIndexedPart(manual);
  const water = natural.length ? indexTerrainTriangles([natural]) : empty;
  const base = water.vertices.length / components;
  const stored = base + manual.vertices.length / components;
  if (stored > MAX_INDEXED_TERRAIN_VERTICES) throw new RangeError('Indexed terrain section exceeds addressable vertices');
  const vertices = new Float32Array(stored * components);
  vertices.set(water.vertices);
  vertices.set(manual.vertices, water.vertices.length);
  const indices = new Uint16Array(water.indices.length + manual.indices.length);
  indices.set(water.indices);
  for (let i = 0; i < manual.indices.length; i++) indices[water.indices.length + i] = base + manual.indices[i];
  return Object.freeze({ kind: 'indexed-transparent', vertices, indices, naturalInputs: water.indices.length });
}

function validateIndexedPart(part) {
  if (!(part?.vertices instanceof Float32Array) || part.vertices.length % components ||
      !(part.indices instanceof Uint16Array) || part.indices.length % 3)
    throw new TypeError('Expected complete indexed transparent triangles');
  const count = part.vertices.length / components;
  for (const index of part.indices) if (index >= count) throw new RangeError('Indexed transparent element outside its vertices');
}

/** Bytes resident for either stream form: stored attributes plus 16-bit elements. */
export function transparentStreamBytes(water) {
  if (water instanceof Float32Array) return water.byteLength;
  if (!isIndexedTransparentStream(water)) throw new TypeError('Invalid transparent stream');
  validateIndexedPart(water);
  return water.vertices.byteLength + water.indices.byteLength;
}

/** The attribute array that is uploaded for either stream form. */
export function transparentStreamVertices(water) {
  return water instanceof Float32Array ? water : water.vertices;
}

/** Exact non-indexed expansion in element order (tests and the loopback parity witness only). */
export function expandIndexedTransparentStream(water) {
  validateIndexedPart(water);
  const out = new Float32Array(water.indices.length * components);
  const source = new Uint32Array(water.vertices.buffer, water.vertices.byteOffset, water.vertices.length);
  const target = new Uint32Array(out.buffer);
  for (let i = 0; i < water.indices.length; i++)
    target.set(source.subarray(water.indices[i] * components, water.indices[i] * components + components), i * components);
  return out;
}
