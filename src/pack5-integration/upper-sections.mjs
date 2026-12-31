// Shared-height Pack5 geometry ownership: partition real source triangles
// by centroid into signed section owners, retaining exact original vertices.
// No triangle is clipped, duplicated or replaced. Physical footprint owners
// are indexed independently, including empty seam regions.
import {resolvePack5BuilderAsset} from './catalog.mjs';
import {orientedParts} from '../block-packs/pack-5/fixture.mjs';
import {pack5TerrainVertices} from './terrain-buffer.mjs';
import {runtimeMeshKey,runtimeSectionForY,PHYSICAL_MAX_Y,UPPER_MIN_Y} from '../world-height.mjs';
import {UPPER_SECTION_BYTES,UPPER_RAW_MESH_BYTES} from '../world-height-mesh-pages.mjs';
import {isExactPack5BrickRow,isExactTemplateRow,planExactPack5BrickRoof} from './exact-brick-roof-plan.mjs';
const composedCache=new WeakMap();
const EMPTY=new Float32Array();
const key=(x,y,z)=>runtimeMeshKey(Math.floor(x/16),Math.floor(z/16),runtimeSectionForY(y));
export function pack5UpperRecord(row,fit=null){
 const [x,y,z,id,rotation,variant=null]=row;
 if(y<UPPER_MIN_Y)return null;
 const {descriptor,mesh}=resolvePack5BuilderAsset(id,variant);
 const cells=orientedParts(descriptor,rotation).map(p=>p.cell.map((v,i)=>v+[x,y,z][i]));
 if(cells.some(c=>c[1]<UPPER_MIN_Y||c[1]>PHYSICAL_MAX_Y))throw Error('Pack5 upper footprint outside physical height');
 const min=[0,1,2].map(i=>Math.min(...cells.map(c=>c[i]))),max=[0,1,2].map(i=>Math.max(...cells.map(c=>c[i])));
 const source=mesh(fit?fit(row.slice(0,3),rotation,descriptor):descriptor,{rotation}),positions=new Float32Array(source.positions.length);
 for(let i=0;i<positions.length;i++)positions[i]=source.positions[i]+[x,y,z][i%3];
 const packed=pack5TerrainVertices({...source,positions}),owners=new Map();
 for(const c of cells)owners.set(key(...c),[]);
 for(let i=0;i<packed.length;i+=27){
  const p=[0,1,2].map(a=>Math.max(min[a],Math.min(max[a],Math.floor((packed[i+a]+packed[i+9+a]+packed[i+18+a])/3))));
  const k=key(...p);if(!owners.has(k))owners.set(k,[]);
  const dest=owners.get(k);if((dest.length+27)*4>UPPER_SECTION_BYTES)throw Error('Pack5 upper instance exceeds section budget');
  for(let j=i;j<i+27;j++)dest.push(packed[j]);
 }
 return new Map([...owners].map(([k,v])=>[k,new Float32Array(v)]));
}
// Sparse copy-on-write index: no world-wide retained packed geometry.
// Each touched owner holds only source row identities and exact float counts.
const rowKey=r=>r.slice(0,3).join(',');
export class Pack5UpperIndex {
 #owners;#rows;
 constructor(owners=new Map(),rows=new Map()){this.#owners=owners;this.#rows=rows;}
 keys(){return this.#owners.keys();}
 has(k){return this.#owners.has(k);}
 get size(){return this.#owners.size;}
 get rowCount(){return this.#rows.size;}
 get(k){
  const bucket=this.#owners.get(k);if(!bucket)return undefined;
  const packet=this.section(k);
  if(packet?.brickRoof)throw Error('Exact brick roof needs composed upper recipient');
  return packet?.dense;
 }
 section(k){
  const bucket=this.#owners.get(k);if(!bucket)return undefined;
  const cached=composedCache.get(bucket);if(cached)return cached;
  const rows=[...bucket.entries.values()].sort((a,b)=>rowKey(a.row).localeCompare(rowKey(b.row)));
  let brickRoof=null;
  if(bucket.floats*4>UPPER_SECTION_BYTES){
    brickRoof=planExactPack5BrickRoof(rows.filter(v=>v.template).map(v=>v.row),{companions:bucket.denseFloats*4});
    if(!brickRoof||brickRoof.owner!==k||bucket.exactOverRaw&&brickRoof.geometryBytes!==bucket.exactOverRaw.bytes)
      throw Error('Pack5 upper composed geometry budget exceeded');
  }
  const out=new Float32Array(brickRoof?bucket.denseFloats:bucket.floats);let at=0;
  for(const {row,length,template,fit} of rows){
   if(brickRoof&&template)continue;
   const m=pack5UpperRecord(row,fit)?.get(k);
   if(!m||m.length!==length)throw Error('Pack5 source geometry changed after indexing');
   out.set(m,at);at+=m.length;
  }
  const packet=Object.freeze({dense:out,brickRoof});composedCache.set(bucket,packet);return packet;
 }
 *values(){for(const k of this.keys())yield this.get(k);}
 withAdded(row,deck=null,fit=null){
  const k=rowKey(row),record=pack5UpperRecord(row,fit);
  if(!record)return {index:this,affected:new Set()};
  if(this.#rows.has(k)||this.#rows.size>=4096)throw Error('Pack5 upper index row budget');
  const owners=new Map(this.#owners),rows=new Map(this.#rows),affected=new Set(record.keys()),frozen=Object.freeze([...row]);
  for(const [owner,m] of record){
   const previous=owners.get(owner),entries=new Map(previous?.entries),floats=(previous?.floats??0)+m.length;
   const brick=isExactPack5BrickRow(row)||Boolean(deck?.has(k)&&isExactTemplateRow(row)), denseFloats=(previous?.denseFloats??0)+(brick?0:m.length);
   if(denseFloats*4>UPPER_SECTION_BYTES)throw Error('Pack5 upper section geometry budget exceeded');
   entries.set(k,{row:frozen,length:m.length,template:brick,fit});
   // The ordinary raw cap still governs materialized raw buffers. For exact
   // roofs beyond it, never construct that counterfactual buffer: prove the
   // bounded template+anchors at the crossing and account for each addition.
   let exactOverRaw;
   if (floats*4>UPPER_RAW_MESH_BYTES) {
    const former=previous?.exactOverRaw;
    if (!former) {
     const plan=planExactPack5BrickRoof([...entries.values()].filter(v=>v.template).map(v=>v.row),{companions:denseFloats*4});
     if(!plan||plan.owner!==owner)throw Error('Pack5 upper section geometry budget exceeded');
     exactOverRaw={bytes:plan.geometryBytes,rotation:plan.groups[0].rotation,asset:[...entries.values()].find(v=>v.template).row[3]};
    } else {
     const one=brick?planExactPack5BrickRoof([row]):null;
     if(brick&&(!one||one.owner!==owner||row[3]!==former.asset||one.groups[0].rotation!==former.rotation))
      throw Error('Pack5 upper section geometry budget exceeded');
     exactOverRaw={bytes:former.bytes+(brick?3*Int32Array.BYTES_PER_ELEMENT:0),rotation:former.rotation,asset:former.asset};
     if(exactOverRaw.bytes+denseFloats*4>UPPER_SECTION_BYTES)throw Error('Pack5 upper section geometry budget exceeded');
    }
   }
   owners.set(owner,{entries,floats,denseFloats,exactOverRaw});
  }
  rows.set(k,affected);return {index:new Pack5UpperIndex(owners,rows),affected:new Set(affected)};
 }
 withRemoved(anchor){
  const k=rowKey(anchor),affected=this.#rows.get(k);
  if(!affected)return {index:this,affected:new Set()};
  const owners=new Map(this.#owners),rows=new Map(this.#rows);
  for(const owner of affected){
   const old=owners.get(owner),entries=new Map(old.entries),entry=entries.get(k);
   entries.delete(k);
   if(entries.size){
    const brick=entry.template,floats=old.floats-entry.length;
    const exactOverRaw=floats*4>UPPER_RAW_MESH_BYTES&&old.exactOverRaw
      ?{bytes:old.exactOverRaw.bytes-(brick?3*Int32Array.BYTES_PER_ELEMENT:0),rotation:old.exactOverRaw.rotation,asset:old.exactOverRaw.asset}:undefined;
    owners.set(owner,{entries,floats,denseFloats:old.denseFloats-(brick?0:entry.length),exactOverRaw});
   }else owners.delete(owner);
  }
  rows.delete(k);return {index:new Pack5UpperIndex(owners,rows),affected:new Set(affected)};
 }
}
export function buildPack5UpperSections(rows,deck=null,fit=null){
 if(!Array.isArray(rows)||rows.length>4096)throw Error('Pack5 upper row budget');
 let index=new Pack5UpperIndex();
 for(const row of rows)index=index.withAdded(row,deck,fit).index;
 return index;
}
export function pack5UpperMesh(index,key){return index.get(key)??EMPTY;}
