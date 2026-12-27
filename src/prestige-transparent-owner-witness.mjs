// Qualification-only transparent authored triangle witness; never changes the draw.
import {physicalRegionAt,runtimeMeshKey} from './world-height.mjs';
import {veilreachOutsideSideFrustum,veilreachUploadedBounds} from './veilreach/native-volume-frustum.mjs';
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const integer=Number.isSafeInteger;
const finiteBounds=b=>Array.isArray(b)&&b.length===6&&b.every(Number.isFinite)&&b.slice(0,3).every((n,i)=>n<=b[i+3]);
function identity(row){return {at:[...row.at],id:row.id??row.numericId,asset:row.asset,orientation:row.orientation??0,variant:row.variant??null};}
const sortRows=rows=>rows.sort((a,b)=>a.at.join(',').localeCompare(b.at.join(',')));
// Called on the exact CPU stream that was uploaded, never reconstructed later.
// Narrow initial lane: upper unindexed, fully transparent manual Pack4 owner;
// mixed natural/opaque/indexed/foreign geometry deliberately remains unsupported.
export function describeTransparentOnlyUpload({key,section,entries,exactManualVertices,vertices,manualVertices,manualInstances,opaquePresent,indexed}){
 if(!integer(section)||section<=0||opaquePresent||indexed||!Array.isArray(entries)||!entries.length||entries.length!==manualInstances||!(vertices instanceof Float32Array)||!integer(manualVertices)||manualVertices<=0||vertices.length!==manualVertices*9||manualVertices%3)return null;
 if(!(exactManualVertices instanceof Float32Array)||exactManualVertices.length!==vertices.length||vertices.some((v,i)=>!Object.is(v,exactManualVertices[i])))return null;
 const cells=new Map();
 for(const e of entries){if(!Array.isArray(e.at)||e.at.length!==3||!e.at.every(integer)||physicalRegionAt(...e.at)?.key!==key||e.sourcePack!==4||typeof e.asset!=='string'||!e.asset.startsWith('pack4:')||!integer(e.numericId)||!integer(e.orientation)||e.orientation<0||e.orientation>3||cells.has(e.at.join(',')))return null;
  cells.set(e.at.join(','),{...identity(e),vertices:0});}
 // All three vertices of each authored alpha triangle must fit one exact
 // physical source cell. Boundary ambiguity fails closed rather than assigning.
 const eps=.004;
 for(let n=0;n<vertices.length;n+=27){
  const pts=[0,9,18].map(i=>Array.from(vertices.subarray(n+i,n+i+3)));
  if(pts.some(p=>!p.every(Number.isFinite))||[8,17,26].some(i=>!(vertices[n+i]>20&&vertices[n+i]<21)))return null;
  const lo=[0,1,2].map(i=>Math.min(...pts.map(p=>p[i]))),hi=[0,1,2].map(i=>Math.max(...pts.map(p=>p[i]))),matches=[];
  for(let x=Math.floor(hi[0]-1+eps);x<=Math.floor(lo[0]+eps);x++)for(let y=Math.floor(hi[1]-1+eps);y<=Math.floor(lo[1]+eps);y++)for(let z=Math.floor(hi[2]-1+eps);z<=Math.floor(lo[2]+eps);z++){
   const c=cells.get([x,y,z].join(','));if(c&&lo.every((v,i)=>v>=c.at[i]-eps&&hi[i]<=c.at[i]+1+eps))matches.push(c);}
  if(matches.length!==1)return null;matches[0].vertices+=3;
 }
 const rows=sortRows([...cells.values()]),bounds=veilreachUploadedBounds(vertices);
 if(rows.some(r=>r.vertices<=0)||!finiteBounds(bounds))return null;
 return {schema:'mythwrought.transparent-only-upload.v1',key,vertices:manualVertices,instances:rows.length,bounds,rows};
}
// Only called AFTER stock's post-cull unindexed draw returns, with its exact
// resident owner object and healthy GL result. No claim for nearby extras.
export function transparentOnlyDrawReceipt({frame,key,chunk,resident,planes,drawReturned,glError,contextLost}){
 const m=chunk?.transparentOnlyUpload;
 if(!integer(frame)||frame<=0||resident!==chunk||!m||m.key!==key||!integer(chunk.x)||!integer(chunk.z)||!integer(chunk.section)||chunk.section<=0||runtimeMeshKey(chunk.x,chunk.z,chunk.section)!==key||!chunk.waterBuffer||chunk.waterIndexBuffer||chunk.waterIndexCount||chunk.indexedWater||chunk.count||chunk.styledOpaque||chunk.packedOpaque||chunk.instancedRoof||chunk.brickRoof||chunk.waterCount!==m.vertices||chunk.manualVertices!==m.vertices||chunk.manualInstances!==m.instances||!eq(chunk.waterVisualBounds,m.bounds)||!finiteBounds(m.bounds)||!planes||veilreachOutsideSideFrustum(planes,m.bounds)||drawReturned!==true||glError!==0||contextLost!==false)return null;
 return {...m,frame,pass:'stock-transparent-drawArrays',selected:true,postCull:true,drawReturned:true,glError,contextLost};
}
// Exact source owner identity and actual same-frame renderer receipt, not a
// stand-in for occupancy or image review. No inference from count/asset alone.
export function validatedTransparentSourceOwners(rows,frame,planes){
 const result=new Set();if(!Array.isArray(frame?.transparentDrawn))return result;
 const seen=new Set(),duplicates=new Set();for(const p of frame.transparentDrawn){if(seen.has(p?.key))duplicates.add(p?.key);seen.add(p?.key);}
 for(const p of frame.transparentDrawn){
  if(!p||duplicates.has(p.key)||p.schema!=='mythwrought.transparent-only-upload.v1'||p.frame!==frame.frame||p.pass!=='stock-transparent-drawArrays'||p.selected!==true||p.postCull!==true||p.drawReturned!==true||p.glError!==0||p.contextLost!==false||!finiteBounds(p.bounds)||veilreachOutsideSideFrustum(planes,p.bounds)||!frame.resident.includes(p.key)||frame.pending.includes(p.key)||!Array.isArray(p.rows)||!integer(p.vertices)||p.vertices<=0||p.vertices%3||p.instances!==p.rows.length)continue;
  const owner=rows.filter(r=>physicalRegionAt(...r.at)?.key===p.key);
  if(!owner.length||owner.some(r=>r.manual!==true||typeof r.asset!=='string'||!r.asset.startsWith('pack4:'))||owner.length!==p.rows.length||new Set(owner.map(r=>r.at.join(','))).size!==owner.length)continue;
  if(p.rows.some(r=>!r||!Array.isArray(r.at)||r.at.length!==3||!r.at.every(integer)||physicalRegionAt(...r.at)?.key!==p.key||!integer(r.vertices)||r.vertices<=0||r.vertices%3)||p.rows.reduce((n,r)=>n+r.vertices,0)!==p.vertices)continue;
  if(!eq(sortRows(owner.map(identity)),sortRows(p.rows.map(identity))))continue;
  if(p.bounds.slice(0,3).some((v,i)=>v<Math.min(...owner.map(r=>r.at[i]))-.004||p.bounds[i+3]>Math.max(...owner.map(r=>r.at[i]))+1+.004))continue;
  result.add(p.key);
 }
 return result;
}
