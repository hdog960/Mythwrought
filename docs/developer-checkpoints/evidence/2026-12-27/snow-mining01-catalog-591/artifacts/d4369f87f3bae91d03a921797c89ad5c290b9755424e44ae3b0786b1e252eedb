import { resolvePack5BuilderAsset } from '../pack5-integration/catalog.mjs';
import { PACK5_DRAW_INSTANCE_BUDGET, PACK5_GPU_PAGE_BYTES, pack5IndexedPartition } from '../pack5-integration/terrain-buffer.mjs';
import { WORLD_MIN_Y, WORLD_MAX_Y } from '../depth.mjs';
import { UPPER_SECTION_BYTES } from '../world-height-mesh-pages.mjs';

const material = 'pack5:080', variant = 'hearth-running-bond';
const largestBarracks = 2110; // Desert 2 perimeter, partitions and four supply trims
let template;

function brickTemplate() {
  if (!template) {
    const { descriptor, mesh } = resolvePack5BuilderAsset(material, variant);
    const { vertices, indices } = pack5IndexedPartition(mesh(descriptor, { rotation: 0 }), { exactWords: true });
    const bounds = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
    for (let i = 0; i < vertices.length; i += 8) for (let axis = 0; axis < 3; axis++) {
      bounds[axis] = Math.min(bounds[axis], vertices[i + axis]);
      bounds[axis + 3] = Math.max(bounds[axis + 3], vertices[i + axis]);
    }
    // Keep the typed arrays private. A caller can mutate only its own upload copies.
    template = Object.freeze({ vertices, indices, bounds: Object.freeze(bounds) });
  }
  return template;
}

const valid = n => Number.isInteger(n) && n === (n | 0) && Math.fround(n) === n;

// The caller authenticates the complete placement and supplies its selected ground records.
// Preserve layer order. The stock brick shader adds exact integer anchors to the same
// Float32 positions as layer.meshAt(), then derives UVs from those translated positions.
export function barracksBrickPacket(records, pageBytes = PACK5_GPU_PAGE_BYTES) {
  if (!Array.isArray(records) || !records.length || records.length > largestBarracks ||
      records.length > PACK5_DRAW_INSTANCE_BUDGET || !Number.isSafeInteger(pageBytes) || pageBytes <= 0) return null;
  const source = brickTemplate();
  const geometryBytes = source.vertices.byteLength + source.indices.byteLength +
    records.length * 3 * Int32Array.BYTES_PER_ELEMENT;
  if (geometryBytes > Math.min(pageBytes, PACK5_GPU_PAGE_BYTES, UPPER_SECTION_BYTES)) return null;

  const anchors = new Int32Array(records.length * 3), seen = new Set();
  const bounds = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
  for (let i = 0; i < records.length; i++) {
    const record = records[i], at = record?.anchor;
    if (record?.symbolicId !== material || record.variant !== variant || record.rotation !== 0 ||
        !Array.isArray(at) || at.length !== 3 || !valid(at[0]) || !valid(at[1]) || !valid(at[2]) ||
        at[1] < WORLD_MIN_Y || at[1] > WORLD_MAX_Y) return null;
    const key = at.join(',');
    if (seen.has(key)) return null;
    seen.add(key);
    anchors.set(at, 3 * i);
    for (let axis = 0; axis < 3; axis++) {
      bounds[axis] = Math.min(bounds[axis], Math.fround(at[axis] + source.bounds[axis]));
      bounds[axis + 3] = Math.max(bounds[axis + 3], Math.fround(at[axis] + source.bounds[axis + 3]));
    }
  }
  const group = Object.freeze({ rotation: 0, vertices: source.vertices.slice(), indices: source.indices.slice(), anchors });
  return Object.freeze({ geometryBytes, vertexCount: records.length * group.indices.length,
    bounds: Object.freeze(bounds), groups: Object.freeze([group]) });
}
