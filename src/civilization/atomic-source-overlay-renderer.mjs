/** Atomic renderer-owned grouped source overlay. No collision residency, save, catalog,
 * or role authority. Caller MUST pass the issued admitted source grant's current lease
 * and revision, actual measured resident chunks and current stock wanted set each call.
 * Group buffers live under existing ground owner budget; never independent chunk owners. */
import {stageEditedChunkBuffers,validateChunkUploadBytes} from '../gpu-recovery.mjs';
import {terrainGpuChunkBytes,OWNED_GROUND_STYLED_SECTION_BYTES,UPPER_SECTION_BYTES,UPPER_GPU_OWNERS,UPPER_STAGE_BYTES} from '../world-height-budget.mjs';
const cap=OWNED_GROUND_STYLED_SECTION_BYTES,sectionCap=s=>s===0?cap:UPPER_SECTION_BYTES;
const join=arrays=>{const out=new Float32Array(arrays.reduce((n,a)=>n+a.length,0));let i=0;for(const a of arrays){out.set(a,i);i+=a.length;}return out;};
const setOf=v=>v instanceof Set?v:null;
export function createAtomicSourceOverlayRenderer(gl){
 let groups=new Map(),activeGrant=null;
 const safeDelete=part=>{for(const buffer of [part?.opaqueBuffer,part?.transparentBuffer])if(buffer)try{gl.deleteBuffer(buffer);}catch{/* renderer context loss owns disposal */}};
 const upperBase=ctx=>[...ctx.chunks.values()].filter(c=>c.section>0).reduce((n,c)=>n+terrainGpuChunkBytes(c),0);
 const oldUpper=()=>[...groups.values()].filter(g=>g.section>0).reduce((n,g)=>n+g.bytes,0);
 const clear=()=>{for(const p of groups.values())safeDelete(p);groups.clear();activeGrant=null;};
 function validContext(ctx){return !!(ctx?.grant&&typeof ctx.isCurrent==='function'&&ctx.isCurrent()&&ctx.chunks instanceof Map&&setOf(ctx.wanted)&&setOf(ctx.sourceOwnerKeys)&&ctx.wanted.size<=25&&ctx.chunks.size<=25&&[...ctx.chunks.values()].filter(c=>c.section>0).length<=UPPER_GPU_OWNERS&&upperBase(ctx)+oldUpper()<=UPPER_GPU_OWNERS*UPPER_SECTION_BYTES&&!gl.isContextLost());}
 function validGroup(g,ctx){const host=ctx.chunks.get(g.host);return !!(host&&host.section===g.section&&ctx.wanted.has(g.host)&&ctx.sourceOwnerKeys.has(g.host)&&host===g.hostRef&&terrainGpuChunkBytes(host)===g.baseBytes&&g.baseBytes+g.bytes<=sectionCap(g.section)&&g.owners.every(k=>ctx.sourceOwnerKeys.has(k)&&!ctx.wanted.has(k)&&!ctx.chunks.has(k)));}
 // Revoke before stock owners draw or replace a host. If the source revision or
 // lease changed, all old overlay handles are retired; no stale pixels survive.
 function reconcile(ctx){
  if(!validContext(ctx)||activeGrant&&ctx.grant!==activeGrant){clear();return false;}
  for(const [host,g] of groups)if(!validGroup(g,ctx)){safeDelete(g);groups.delete(host);}
  if(!groups.size)activeGrant=null;return true;
 }
 function groupBytes(host){return groups.get(host)?.bytes??0;}
 function commit(plan,ctx){
  if(!reconcile(ctx)||!plan||plan.ownerCount!==ctx.wanted.size||!Array.isArray(plan.groups)||plan.cap!==cap)return {applied:false,reason:'invalid-grant-or-plan'};
  const staged=new Map(),seen=new Set(),prepared=[];let newUpper=0;
  try{
   for(const h of plan.groups){
    const host=ctx.chunks.get(h.key);if(!host||host.section!==h.section||h.section<0||h.cap!==sectionCap(h.section)||!ctx.wanted.has(h.key)||!ctx.sourceOwnerKeys.has(h.key)||staged.has(h.key)||prepared.some(x=>x.host===h.key))throw Error('overlay-host-not-resident-source');
    const baseBytes=terrainGpuChunkBytes(host);if(baseBytes!==h.baseBytes||!Number.isSafeInteger(baseBytes)||baseBytes<0)throw Error('overlay-host-bytes-changed');
    if(!Array.isArray(h.packets)||!h.packets.length)throw Error('overlay-empty-packet-group');
    let bytes=0;const owners=[];
    for(const p of h.packets){const k=p.ownerKey;if(p.section!==h.section||seen.has(k)||!ctx.sourceOwnerKeys.has(k)||ctx.wanted.has(k)||ctx.chunks.has(k))throw Error('overlay-duplicate-or-non-source');seen.add(k);owners.push(k);
     for(const a of [p.opaque,p.transparent]){validateChunkUploadBytes(a,h.cap);if(a.length%27)throw Error('overlay-invalid-triangle-count');bytes+=a.byteLength;}
     if(p.bytes!==p.opaque.byteLength+p.transparent.byteLength)throw Error('overlay-packet-bytes-mismatch');
    }
    if(h.bytes!==baseBytes+bytes||h.baseBytes+bytes+groupBytes(h.key)>h.cap)throw Error('overlay-host-peak-budget');
    if(h.section>0)newUpper+=bytes;
    prepared.push({host:h.key,section:h.section,hostRef:host,baseBytes,bytes,owners,opaque:join(h.packets.map(p=>p.opaque)),transparent:join(h.packets.map(p=>p.transparent))});
   }
   if(plan.bytes!==prepared.reduce((n,g)=>n+g.bytes,0)||seen.size!==plan.overlayOwners.length||plan.overlayOwners.some(k=>!seen.has(k)))throw Error('overlay-plan-inventory');
   if(plan.upperBytes!==newUpper||plan.upperBase!==upperBase(ctx)||newUpper>UPPER_STAGE_BYTES||upperBase(ctx)+oldUpper()+newUpper>UPPER_GPU_OWNERS*UPPER_SECTION_BYTES)throw Error("overlay-upper-aggregate-peak-budget");
   // Stock upload helper deletes a failed fresh buffer. Retain old valid groups
   // through all uploads, then check lease/owners/host bytes again before swap.
   const uploaded=stageEditedChunkBuffers(gl,prepared.map(p=>({section:p.section,vertices:p.opaque,water:p.transparent})));for(const [i,p]of prepared.entries()){const x=uploaded[i],g={host:p.host,section:p.section,hostRef:p.hostRef,baseBytes:p.baseBytes,bytes:p.bytes,owners:p.owners,opaqueCount:x.count,transparentCount:x.waterCount,opaqueBuffer:x.buffer,transparentBuffer:x.waterBuffer};staged.set(p.host,g);}
   if(!validContext(ctx)||prepared.some(p=>!validGroup(staged.get(p.host),ctx)))throw Error('overlay-lease-or-selection-changed-before-swap');
   const old=groups;groups=staged;activeGrant=ctx.grant;for(const p of old.values())safeDelete(p);return {applied:true,ownerCount:ctx.wanted.size,bytes:[...groups.values()].reduce((n,g)=>n+g.bytes,0)};
  }catch(error){for(const p of staged.values())safeDelete(p);reconcile(ctx);return {applied:false,reason:String(error.message??error)};}
 }
 // Opaque: normal terrain pass; transparent: after opaque, normal transparent pass.
 // Reconcile again before either draw so an owner acquired between passes cannot
 // be drawn twice. Caller uses original drawTerrainBuffer and actual frustum.
 function drawPhase(ctx,phase,draw){if(!reconcile(ctx)||typeof draw!=='function')return 0;let n=0;for(const g of groups.values()){const buffer=phase==='opaque'?g.opaqueBuffer:g.transparentBuffer,count=phase==='opaque'?g.opaqueCount:g.transparentCount;if(buffer&&count){draw(buffer,count,g.host,g.owners);n++;}}return n;}
 return Object.freeze({commit,reconcile,clear,removeHost(host){const g=groups.get(host);if(g){safeDelete(g);groups.delete(host);}},groupBytes,drawOpaque:(ctx,draw)=>drawPhase(ctx,'opaque',draw),drawTransparent:(ctx,draw)=>drawPhase(ctx,'transparent',draw),status:()=>({upperBytes:oldUpper(),hosts:[...groups.keys()],owners:[...groups.values()].flatMap(g=>g.owners),bytes:[...groups.values()].reduce((n,g)=>n+g.bytes,0)})});
}
