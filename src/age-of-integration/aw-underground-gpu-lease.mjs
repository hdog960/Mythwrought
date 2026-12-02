// Read-only renderer lifetime fence on the existing bounded source reader.
// The embedding owner must supply actual authority; this never issues a grant.
import {buildUndergroundSectionMesh} from './aw-underground-section-mesh.mjs';
import {packFaceIds} from './aw-section-gpu-probe.mjs';
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
export function createUndergroundGpuLease({reader,backend,expected,verifyCurrent,isSolid}={}){
 if(!reader||!backend||!expected||!['section','close','stats'].every(k=>typeof reader[k]==='function')||!['batch','close'].every(k=>typeof backend[k]==='function')||typeof verifyCurrent!=='function'||typeof isSolid!=='function'||reader.authority?.readOnly!==true||reader.authority?.writeAuthorized!==false||!same(reader.authority,expected))throw Error('render lease boundary');
 const identity=Object.freeze(JSON.parse(JSON.stringify(expected)));let closed=false,busy=false,released=null;
 const close=()=>{if(!closed){closed=true;try{reader.close();}finally{released=Promise.resolve().then(()=>backend.close());}}return released??Promise.resolve();};
 function check(){if(closed||reader.stats().revoked||!same(reader.authority,identity)||verifyCurrent(identity)!==true)throw Error('render authority revoked');}
 async function render(origin,views){
  if(closed)throw Error('render authority revoked');if(busy)throw Error('render lease busy');
  if(!Array.isArray(views)||views.length<1||views.length>12||!views.every(v=>v&&v.width===8))throw Error('render batch boundary');
  busy=true;
  try{
   check();const before=reader.section(origin);const mesh=buildUndergroundSectionMesh(reader,origin,isSolid);
   check();const data=packFaceIds(mesh.vertices,i=>i+1);const raw=await backend.batch(data,views);
   // No pixels leave the fence after authority revocation, even mid-flight.
   check();const after=reader.section(origin);check();if(before.some((v,i)=>v!==after[i]))throw Error('render source changed');
   if(!Array.isArray(raw)||raw.length!==views.length||!raw.every(a=>Array.isArray(a)&&a.length===256&&a.every(v=>Number.isInteger(v)&&v>=0&&v<=255)))throw Error('render readback boundary');
   return Object.freeze({origin:Object.freeze(origin.slice()),pixels:Object.freeze(raw.map(a=>Object.freeze(a.slice()))),faces:mesh.faces.length,writeAuthorized:false});
  }catch(e){await close();throw e;}finally{busy=false;}
 }
 return Object.freeze({render,close,stats:()=>Object.freeze({closed,busy,writeAuthorized:false})});
}
