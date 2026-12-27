import { resolvePack5BuilderAsset } from './catalog.mjs';
import { pack5UpperRecord } from './upper-sections.mjs';
import { pack5IndexedPartition } from './terrain-buffer.mjs';
import { UPPER_SECTION_BYTES } from '../world-height-mesh-pages.mjs';

const exactAsset = 'pack5:080', exactVariant = 'hearth-running-bond';
export const isExactPack5BrickRow = r => r?.[3] === exactAsset && r?.[5] === exactVariant;
// Same opaque template decoder, never substitute a brick for a tile.
export const isExactTemplateRow = r => isExactPack5BrickRow(r) ||
  r?.[3] === 'pack5:081' && r[4] === 0 && r[5] === 'moonwoven-glaze-sandstone-backed';
const MAX_ROWS = 4096;
const issued=new WeakSet();
export function exactPack5BrickBytes(packet,owner){
  if(!packet)return 0;
  if(!issued.has(packet)||packet.owner!==owner)throw Error('Unverified brick roof owner packet');
  return packet.geometryBytes;
}
const decode = (positions, base, row, field) => {
  if (field < 3) return Math.fround(positions[base + field] + row[field]);
  if (field < 6) return positions[base + field];
  if (field === 8) return 0;
  const axis = field === 6 ? 0 : 2;
  const p = Math.fround(positions[base + axis] + row[axis]);
  return Math.fround(p - Math.floor(p));
};

/**
 * Exact source-packet feasibility only, not a renderer admission. Per owner,
 * keep each stock rotation's indexed template plus Int32 anchor rows. Reject
 * split owners, duplicate anchors, overflow or even one inequivalent stock
 * vertex. Foreign variants must use their existing non-instanced path.
 */
export function planExactPack5BrickRoof(rows, { cap = UPPER_SECTION_BYTES, companions = 0 } = {}) {
  if (!Array.isArray(rows) || !rows.length || rows.length > MAX_ROWS ||
      !Number.isSafeInteger(cap) || cap < 0 || cap > UPPER_SECTION_BYTES ||
      !Number.isSafeInteger(companions) || companions < 0 || companions > cap) return null;
  const groups = new Map(), seen = new Set();
  let owner = null, bytes = companions,refs=0;
  const bounds=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];
  for (const r of rows) {
    if (!isExactTemplateRow(r) || r[3] !== rows[0][3] || r[5] !== rows[0][5] || r.slice(0, 3).some(x => !Number.isInteger(x) || x !== (x | 0) || Math.fround(x) !== x) ||
        !Number.isInteger(r[4]) || r[4] < 0 || r[4] > 3) return null;
    const id = r.slice(0, 3).join(',');
    if (seen.has(id)) return null;
    seen.add(id);
    const record = pack5UpperRecord(r);
    if (record?.size !== 1) return null;
    const [[key, stock]] = record;
    if (owner !== null && key !== owner) return null;
    owner = key;
    let group = groups.get(r[4]);
    if (!group) {
      if(groups.size)return null; // no regrouping opaque draw order
      const {descriptor,mesh} = resolvePack5BuilderAsset(r[3],r[5]);
      const {vertices,indices} = pack5IndexedPartition(mesh(descriptor,{rotation:r[4]}),{exactWords:true});
      bytes += vertices.byteLength + indices.byteLength;
      group = {vertices,indices,rows:[]};
      groups.set(r[4],group);
    }
    bytes += 3 * Int32Array.BYTES_PER_ELEMENT;
    if (bytes > cap || stock.length !== group.indices.length * 9) return null;
    for (let i=0;i<group.indices.length;i++) {
      const at = group.indices[i]*8;
      for(let f=0;f<9;f++)if(!Object.is(decode(group.vertices,at,r,f),stock[9*i+f]))return null;
    }
    refs+=group.indices.length;
    for(let i=0;i<stock.length;i+=9)for(let axis=0;axis<3;axis++){
      bounds[axis]=Math.min(bounds[axis],stock[i+axis]);bounds[axis+3]=Math.max(bounds[axis+3],stock[i+axis]);
    }
    group.rows.push(...r.slice(0,3));
  }
  const packet=Object.freeze({owner, geometryBytes:bytes-companions, combinedBytes:bytes, vertexCount:refs,bounds:Object.freeze(bounds),
    groups:Object.freeze([...groups].map(([rotation,g])=>Object.freeze({rotation,vertices:g.vertices,indices:g.indices,anchors:new Int32Array(g.rows)})))});
  issued.add(packet);return packet;
}
