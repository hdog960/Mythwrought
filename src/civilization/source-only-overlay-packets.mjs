/** CPU-only exact source mesh packets. Integration must pass the real admitted stream grant,
 * actual resident byte counts and atomically publish/remove the overlay in the owning chunk.
 * This module never grants collision residency, changes stock caps, or uploads GPU buffers. */
import {meshChunk} from '../voxel.mjs';
import {meshManual14Chunk} from '../builder-assets/manual14-mesh.mjs';
import {physicalRegionAt,runtimeMeshKey} from '../world-height.mjs';
import {OWNED_GROUND_STYLED_SECTION_BYTES,UPPER_SECTION_BYTES,UPPER_GPU_OWNERS,UPPER_STAGE_BYTES} from '../world-height-budget.mjs';
const k=c=>runtimeMeshKey(c.cx,c.cz,c.section),atKey=a=>a.join(',');
function expand(part){if(!part)return new Float32Array();const {vertices,indices}=part;const out=new Float32Array(indices.length*9);for(let i=0;i<indices.length;i++)out.set(vertices.subarray(indices[i]*9,indices[i]*9+9),i*9);return out;}
function join(...arrays){const a=new Float32Array(arrays.reduce((n,v)=>n+v.length,0));let i=0;for(const v of arrays){a.set(v,i);i+=v.length;}return a;}
function sameManual(row,v){return v?.asset===row.asset&&v.numericId===row.id&&v.orientation===row.orientation;}
/** No packed-index conversion guesses. Unsupported owner types refuse. */
export function sourceSectionOverlayPacket(world,compiled,ownerKey){
 const owner=compiled.owners.get(ownerKey);if(!owner||owner.section<0)return null;
 const rows=compiled.physical.filter(c=>physicalRegionAt(...c.at)?.key===ownerKey),solid=rows.filter(c=>!c.asset),manual=rows.filter(c=>c.asset),sourceCells=new Set(solid.map(c=>atKey(c.at)));
 if(!solid.every(c=>world.get(...c.at)===c.id)||!manual.every(c=>sameManual(c,world.manual14Layer?.get(c.at))))return null;
 const voxels=meshChunk(world,owner.cx,owner.cz,owner.section,(x,y,z)=>world.get(x,y,z),(x,y,z)=>sourceCells.has(atKey([x,y,z])));
 if(!(voxels instanceof Float32Array)||voxels.length%9)return null;
 const allowed=new Set(manual.map(c=>atKey(c.at))),entries=manual.map(c=>world.manual14Layer.get(c.at));
 const layer={entries:()=>entries,entriesInSection:()=>entries.filter(c=>allowed.has(atKey(c.at))),allowCompactPack1:world.manual14Layer?.allowCompactPack1===true};
 const fittings=meshManual14Chunk(layer,owner.cx,owner.cz,owner.section);if(fittings.packedOpaque)return null;
 const opaque=join(voxels,fittings.opaque,expand(fittings.indexedOpaque)),transparent=join(fittings.transparent,expand(fittings.indexedTransparent));
 const bytes=opaque.byteLength+transparent.byteLength;if(bytes>(owner.section===0?OWNED_GROUND_STYLED_SECTION_BYTES:UPPER_SECTION_BYTES))return null;
 return{ownerKey,section:owner.section,sourceCellCount:rows.length,solidCellCount:solid.length,manualCellCount:manual.length,opaque,transparent,bytes,opaqueVertices:opaque.length/9,transparentVertices:transparent.length/9};
}
/** Existing slot budget only. Every packet belongs to a nonresident source owner;
 * assign to a measured existing source ground slot with unused capacity. If any
 * packet cannot fit, refuse the entire overlay; caller preserves stock draw state.
 * A host must atomically combine the packet and retire the old host buffer, and
 * count peak/transient bytes separately before GPU publication. */
export const sectionOverlayCapacity=section=>section===0?OWNED_GROUND_STYLED_SECTION_BYTES:UPPER_SECTION_BYTES;
export function groupSourceOverlayPackets({compiled,packets,desired,measuredResident,alreadyDrawn,criticalKeys=[]}){
 const selected=new Set(desired.map(k)),seen=new Set(),critical=new Set(criticalKeys);
 if(selected.size!==desired.length||selected.size>25||!Array.isArray(packets)||!Array.isArray(measuredResident)||!Array.isArray(alreadyDrawn))return null;
 const stockUpper=desired.filter(c=>c.section>0);if(stockUpper.length>UPPER_GPU_OWNERS)return null;
 const sectionBy=new Map(desired.map(c=>[k(c),c.section])),hosts=new Map();let upperBase=0;
 for(const m of measuredResident){if(!m||!selected.has(m.key)||hosts.has(m.key)||!Number.isSafeInteger(m.bytes)||m.bytes<0)return null;const section=sectionBy.get(m.key);if(section>0)upperBase+=m.bytes;const cap=sectionOverlayCapacity(section);if(compiled.owners.get(m.key)?.section===section&&!critical.has(m.key)&&m.bytes<=cap)hosts.set(m.key,{key:m.key,section,cap,baseBytes:m.bytes,bytes:m.bytes,packets:[]});}
 if(upperBase>UPPER_GPU_OWNERS*UPPER_SECTION_BYTES)return null;
 let upperBytes=0;
 for(const packet of [...packets].sort((a,b)=>b.bytes-a.bytes)){
  if(!packet||seen.has(packet.ownerKey)||selected.has(packet.ownerKey)||alreadyDrawn.includes(packet.ownerKey)||compiled.owners.get(packet.ownerKey)?.section!==packet.section||packet.section<0||!Number.isSafeInteger(packet.bytes)||packet.bytes<=0)return null;seen.add(packet.ownerKey);
  const host=[...hosts.values()].filter(h=>h.section===packet.section&&h.bytes+packet.bytes<=h.cap).sort((a,b)=>b.bytes-a.bytes)[0];if(!host)return null;host.packets.push(packet);host.bytes+=packet.bytes;if(packet.section>0)upperBytes+=packet.bytes;
 }
 if(upperBase+upperBytes>UPPER_GPU_OWNERS*UPPER_SECTION_BYTES||upperBytes>UPPER_STAGE_BYTES)return null;
 const groups=[...hosts.values()].filter(h=>h.packets.length);return{groups,ownerCount:desired.length,overlayOwners:[...seen],bytes:packets.reduce((n,p)=>n+p.bytes,0),upperBytes,upperBase,cap:OWNED_GROUND_STYLED_SECTION_BYTES,uploaded:false,physicalResidencyChanged:false};
}
