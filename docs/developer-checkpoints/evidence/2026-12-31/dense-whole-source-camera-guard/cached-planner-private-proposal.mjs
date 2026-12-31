import{screenDenseWholeSilhouette,denseWholeSilhouetteClear,denseWholeSilhouetteShortlist}from'./prestige-dense-whole-silhouette-proposal.mjs';
// Developer-only static camera preflight. Never an installed screenshot,
// geometry change, or renderer/owner acceptance. Preserve the stock source union.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {collides,raycast} from '../../src/voxel.mjs';
import {physicalRegionAt} from '../../src/world-height.mjs';
import {sourceOwnerKeys,predictStockView,stockCamera,prepareStockOwnerViewPredictor} from '../../tests/helpers/civ-prestige-visual-views-cached-DOT.mjs';
import {screenSourceSight,balancedShellSight} from './material-balanced-shell-plan.mjs';
import {fullSourceComposition,projectSourceEnvelopeBounds,fullSourceEnvelope} from './source-composition-screen.mjs';
const pin=/^[a-f0-9]{64}$/,hash=v=>createHash('sha256').update(JSON.stringify(v)).digest('hex');
const vec=(p,int=false)=>Array.isArray(p)&&p.length===3&&p.every(int?Number.isSafeInteger:Number.isFinite);
const extent=rows=>{assert(Array.isArray(rows)&&rows.length&&rows.every(r=>vec(r.at,true)));const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];for(const {at}of rows)for(let i=0;i<3;i++){lo[i]=Math.min(lo[i],at[i]);hi[i]=Math.max(hi[i],at[i]+1);}return {lo,hi};};
const grounded=(world,[x,y,z])=>!collides(world,x+.5,y+.01,z+.5)&&collides(world,x+.5,y-.04,z+.5);
const outside=({lo,hi},[x,,z])=>x<lo[0]-1||x>=hi[0]+1||z<lo[2]-1||z>=hi[2]+1;
function aspectOf(viewport){assert(Number.isSafeInteger(viewport?.width)&&viewport.width>0&&Number.isSafeInteger(viewport?.height)&&viewport.height>0,'Exact observed canvas dimensions required');return viewport.width/viewport.height;}
// Exact foreground voxel traversal up to, but not into, the source footprint.
// A non-air foreign terrain/vegetation voxel is conservatively occluding even
// if not selectable as a solid. Stock physical first-hit rays separately prove
// actual source visibility and account for non-block overlays.
function firstForeground(world,eye,target,{lo,hi}){
 const d=target.map((v,i)=>v-eye[i]),length=Math.hypot(...d),unit=d.map(v=>v/length),cell=eye.map(Math.floor),step=unit.map(Math.sign),delta=unit.map(v=>v===0?Infinity:Math.abs(1/v)),next=unit.map((v,i)=>v===0?Infinity:((v>0?cell[i]+1:cell[i])-eye[i])/v);let distance=0;
 for(let n=0;n<Math.ceil(length*3)+6&&distance<length-1e-6;n++){
  if(cell[0]>=lo[0]&&cell[0]<hi[0]&&cell[2]>=lo[2]&&cell[2]<hi[2])return null;
  const id=world.get(...cell);
  if(id!==0)return {at:[...cell],id,distance};
  distance=Math.min(...next);if(!Number.isFinite(distance))break;
  for(let i=0;i<3;i++)if(next[i]<=distance+1e-9){cell[i]+=step[i];next[i]+=delta[i];}
 }
 return null;
}
export function screenForegroundFacade(world,rows,{seat,target},aspect,preparedBox){
 assert(vec(seat,true)&&vec(target)&&Number.isFinite(aspect)&&aspect>0);const box=preparedBox??extent(rows),{lo,hi}=box,{camera}=stockCamera(seat,target,aspect),eye=camera.eye;
 const dx=(eye[0]-(lo[0]+hi[0])/2)/(hi[0]-lo[0]),dz=(eye[2]-(lo[2]+hi[2])/2)/(hi[2]-lo[2]),axis=Math.abs(dx)>Math.abs(dz)?0:2,sign=(axis===0?dx:dz)>0?1:-1,face=axis===0?(sign>0?'east':'west'):(sign>0?'south':'north'),rays=[];
 for(const f of [.15,.35,.55,.75,.90])for(const h of [.18,.43,.70,.90]){
  const point=axis===0?[sign>0?hi[0]-.3:lo[0]+.3,lo[1]+(hi[1]-lo[1])*h,lo[2]+(hi[2]-lo[2])*f]:[lo[0]+(hi[0]-lo[0])*f,lo[1]+(hi[1]-lo[1])*h,sign>0?hi[2]-.3:lo[2]+.3];
  rays.push({f,h,point,blocker:firstForeground(world,eye,point,box)});
 }
 const blocked=rays.filter(r=>r.blocker).length;return {face,rays,clear:rays.length-blocked,blocked,total:rays.length};
}
export function foregroundFacadeClear(s){return s?.total===20&&s.clear===20&&s.blocked===0&&Array.isArray(s.rays)&&s.rays.length===20&&s.rays.every(r=>r.blocker===null);}
// Conservative fast projection of the eight source bounds corners; only
// shortlisted poses receive the full per-voxel center/corner and first-hit checks.
function fastEnvelope(box,camera){const {lo,hi}=box,b=[Infinity,-Infinity,Infinity,-Infinity];for(let x=0;x<2;x++)for(let y=0;y<2;y++)for(let z=0;z<2;z++){const q=[x?hi[0]:lo[0],y?hi[1]:lo[1],z?hi[2]:lo[2]].map((n,i)=>n-camera.eye[i]),dot=p=>q.reduce((n,v,i)=>n+v*p[i],0),depth=dot(camera.forward);if(depth<=0)return false;const u=dot(camera.right)/(depth*camera.tan*camera.aspect),v=dot(camera.up)/(depth*camera.tan);b[0]=Math.min(b[0],u);b[1]=Math.max(b[1],u);b[2]=Math.min(b[2],v);b[3]=Math.max(b[3],v);}return b.every(v=>Math.abs(v)<=.995);}
const angularDifference=(a,b)=>Math.min(Math.abs(a-b),2*Math.PI-Math.abs(a-b));
/** Fresh whole-shell evidence requires the exact corner envelope AND the
 * final stock 6% frame margin; reject before ranking, not after dispatch. */
export const strictForegroundWholeSourceEnvelope=envelope=>fullSourceEnvelope(envelope)&&fullSourceComposition(envelope);
/** Optional exact source-facing aim gate for receivers that require a
 * direct central hit. Broad multi-ray composition remains independent. */
export function foregroundStockAimTouchesSource(world,sourceCells,view,aspect){
 assert(sourceCells instanceof Set&&sourceCells.size>0,'Exact authored source cell set required');
 const{camera}=stockCamera(view.seat,view.target,aspect),d=view.target.map((n,i)=>n-camera.eye[i]),length=Math.hypot(...d);
 if(!Number.isFinite(length)||length<=0)return false;
 const base=raycast(world,camera.eye,d,length,{includeNaturalPack2Water:true}),pack=world.pack5Layer?.raycast(camera.eye,d,base?.distance??length),hit=pack&&(!base||pack.distance<base.distance)?pack.cell:base?.hit;
 return !!(hit&&sourceCells.has(hit.join()));
}
function preparedSourceGeometry(rows,world){
 const centers=rows.map(({at:[x,y,z]})=>Object.freeze([x+.5,y+.5,z+.5])),cells=new Set(rows.map(r=>r.at.join())),corners=new Map();for(const {at}of rows)for(let x=0;x<2;x++)for(let y=0;y<2;y++)for(let z=0;z<2;z++){const a=[at[0]+x,at[1]+y,at[2]+z],k=a.join(),r=corners.get(k);if(r)r[3]++;else corners.set(k,[...a,1]);}const points=[...corners.values()];
 function sight(view,aspect){const {camera}=stockCamera(view.seat,view.target,aspect),bins=new Map();let minU=1,maxU=-1,minV=1,maxV=-1,fullMinU=Infinity,fullMaxU=-Infinity,fullMinV=Infinity,fullMaxV=-Infinity,behind=0;const e=camera.eye;
  for(const c of centers){const x=c[0]-e[0],y=c[1]-e[1],z=c[2]-e[2],dot=v=>((0+x*v[0])+y*v[1])+z*v[2],depth=dot(camera.forward);if(depth<=0){behind++;continue;}const u=dot(camera.right)/(depth*camera.tan*aspect),v=dot(camera.up)/(depth*camera.tan);fullMinU=Math.min(fullMinU,u);fullMaxU=Math.max(fullMaxU,u);fullMinV=Math.min(fullMinV,v);fullMaxV=Math.max(fullMaxV,v);if(Math.max(Math.abs(u),Math.abs(v))>.97)continue;minU=Math.min(minU,u);maxU=Math.max(maxU,u);minV=Math.min(minV,v);maxV=Math.max(maxV,v);const key=[Math.floor((u+1)*5),Math.floor((v+1)*4)].join();if(!bins.has(key)||bins.get(key).depth>depth)bins.set(key,{d:[x,y,z],depth});}
  let hits=0,blocked=0,misses=0;for(const {d}of bins.values()){const hit=raycast(world,camera.eye,d,Math.hypot(...d)+1,{includeNaturalPack2Water:true}),fixture=world.pack5Layer?.raycast(camera.eye,d,hit?.distance??Math.hypot(...d)+1),first=fixture?.cell??hit?.hit;if(!first)misses++;else if(cells.has(first.join()))hits++;else blocked++;}return{hits,blocked,misses,bins:bins.size,ratio:hits/Math.max(1,bins.size),occupancy:(maxU-minU)*(maxV-minV)/4,bounds:[fullMinU,fullMaxU,fullMinV,fullMaxV],behind};}
 function envelope(camera){const b=[Infinity,-Infinity,Infinity,-Infinity];let behind=0,corners=0;const e=camera.eye,f=camera.forward,r=camera.right,u=camera.up,tx=camera.tan*camera.aspect,ty=camera.tan;for(const [x,y,z,count]of points){const dx=x-e[0],dy=y-e[1],dz=z-e[2],dep=dx*f[0]+dy*f[1]+dz*f[2];corners+=count;if(dep<=0){behind+=count;continue;}const px=(dx*r[0]+dy*r[1]+dz*r[2])/(dep*tx),py=(dx*u[0]+dy*u[1]+dz*u[2])/(dep*ty);b[0]=Math.min(b[0],px);b[1]=Math.max(b[1],px);b[2]=Math.min(b[2],py);b[3]=Math.max(b[3],py);}return{bounds:b,behind,corners};}
 return Object.freeze({predict:prepareStockOwnerViewPredictor(world,rows),sight,envelope});}
function checkBroad(world,rows,box,v,aspect,prepared){
 if(!vec(v.seat,true)||!vec(v.target)||!outside(box,v.seat)||!grounded(world,v.seat))return null;
 const {camera}=stockCamera(v.seat,v.target,aspect);const fast=fastEnvelope(box,camera);if(!fast&&!fullSourceEnvelope(prepared?prepared.envelope(camera):projectSourceEnvelopeBounds(rows,camera)))return null;
 const foreground=screenForegroundFacade(world,rows,v,aspect,box);if(!foregroundFacadeClear(foreground))return null;
 const sight=prepared?prepared.sight(v,aspect):screenSourceSight(world,rows,v,aspect);if(!balancedShellSight(sight)||!fullSourceComposition(sight))return null;
 const compositionEnvelope=prepared?prepared.envelope(camera):projectSourceEnvelopeBounds(rows,camera);if(!strictForegroundWholeSourceEnvelope(compositionEnvelope))return null;
 const p=prepared?prepared.predict({seat:v.seat,target:v.target,aspect}):predictStockView(world,rows,{seat:v.seat,target:v.target,aspect}),countable=p.visible.filter(k=>!p.ineligible.includes(k));if(!countable.length)return null;
 return {...v,visible:p.visible,ineligible:p.ineligible,countable,foreground,sight,compositionEnvelope};
}
export function strictTargetedSight(sight){return Boolean(balancedShellSight(sight)&&sight.hits>0&&sight.blocked===0);}
function checkTargeted(world,rows,box,targetRows,v,aspect,initialMissing,predictor){
 if(!vec(v.seat,true)||!vec(v.target)||!outside(box,v.seat)||!grounded(world,v.seat))return null;
 const cells=new Set(targetRows.map(r=>r.at.join())),{camera}=stockCamera(v.seat,v.target,aspect),d=v.target.map((n,i)=>n-camera.eye[i]),hit=raycast(world,camera.eye,d,Math.hypot(...d)+1,{includeNaturalPack2Water:true}),fixture=world.pack5Layer?.raycast(camera.eye,d,hit?.distance??Math.hypot(...d)+1),first=fixture?.cell??hit?.hit;
 if(!first||!cells.has(first.join()))return null;
 const sight=screenSourceSight(world,targetRows,v,aspect);if(!strictTargetedSight(sight))return null;
 const p=predictor?predictor({seat:v.seat,target:v.target,aspect}):predictStockView(world,rows,{seat:v.seat,target:v.target,aspect}),countable=p.visible.filter(k=>!p.ineligible.includes(k)),targetOwners=countable.filter(k=>initialMissing.includes(k));if(!targetOwners.length)return null;
 return {...v,kind:'targeted-owner',visible:p.visible,ineligible:p.ineligible,countable,targetOwners,sight};
}
function targetedCandidates(world,rows,box,missing,aspect,expired=()=>false){
 const targetRows=rows.filter(r=>missing.includes(physicalRegionAt(...r.at).key)),{lo,hi}=extent(targetRows),target=lo.map((v,i)=>(v+hi[i])/2),radius=Math.hypot(hi[0]-lo[0],hi[2]-lo[2])/2,options=[],seen=new Set();
 for(let a=0;a<32;a++)for(const gap of [4,7,10,14,20,26,34]){if(expired())return options;const angle=a*2*Math.PI/32,x=Math.floor(target[0]+Math.cos(angle)*(radius+gap)),z=Math.floor(target[2]+Math.sin(angle)*(radius+gap));if(!outside(box,[x,0,z]))continue;let floors=0;for(let y=box.lo[1]+22;y>=box.lo[1]-10&&floors<2;y--){const seat=[x,y,z];if(!grounded(world,seat))continue;floors++;if(seen.has(seat.join()))continue;seen.add(seat.join());const v=checkTargeted(world,rows,box,targetRows,{label:'foreground-targeted@'+seat.join(),seat,target,angle,gap},aspect,missing);if(v)options.push(v);}}
 // A grouped missing-owner centroid can lie in authored air or a doorway. Only
 // if the original stock search found no direct source hit, retry bounded
 // actual-cell-centre aim points. The same checkTargeted still enforces the
 // entire original targetRows sight, ownership, physical ground and first hit.
 if(!options.length){
  const aims=[];
  for(const owner of missing){const rs=targetRows.filter(v=>physicalRegionAt(...v.at).key===owner);if(!rs.length)continue;const {lo:a,hi:b}=extent(rs),mid=a.map((n,i)=>(n+b[i])/2);const anchors=[mid,[mid[0],a[1]+2,b[2]-.5],[a[0]+.5,a[1]+2,mid[2]],[b[0]-.5,a[1]+2,mid[2]],[mid[0],b[1]-.5,mid[2]]];for(const t of anchors){let best=null,d=Infinity;for(const row of rs){const v=row.at.map(n=>n+.5),q=v.reduce((z,n,i)=>z+(n-t[i])**2,0);if(q<d){d=q;best=v;}}if(best&&!aims.some(x=>x.join()===best.join()))aims.push(best);}}
  const tried=new Set();for(const aim of aims.slice(0,15))for(let a=0;a<24;a++)for(const gap of [7,14,26]){if(expired())return options;const angle=a*2*Math.PI/24,x=Math.floor(aim[0]+Math.cos(angle)*(radius+gap)),z=Math.floor(aim[2]+Math.sin(angle)*(radius+gap));if(!outside(box,[x,0,z]))continue;let floors=0;for(let y=box.lo[1]+22;y>=box.lo[1]-10&&floors<2;y--){const seat=[x,y,z],key=seat.join()+'@'+aim.join();if(!grounded(world,seat))continue;floors++;if(tried.has(key))continue;tried.add(key);const v=checkTargeted(world,rows,box,targetRows,{label:'foreground-targeted-cell@'+seat.join(),seat,target:aim,angle,gap},aspect,missing);if(v)options.push(v);}}
 }
 return options;
}
/** Try the original best broad pair first, then at most eight distinct exact broad-coverage groups.
 * Each targeted supplement is still generated with the stock physical rays and must add an uncovered owner.
 * The chosen candidate is subsequently rechecked by recheckForegroundExteriorPlan unchanged. */
export function chooseForegroundOwnerUnion(groups,owners,targeted,rank,maxAlternatives=8){
 assert(Number.isSafeInteger(maxAlternatives)&&maxAlternatives>=0&&maxAlternatives<=8);const sorted=groups.slice().sort((a,b)=>b.score-a.score),seen=new Set();if(!sorted.length)return{views:[],covered:new Set()};
 const attempt=g=>{const views=g.views.slice(),covered=new Set(g.covered),initialMissing=owners.filter(k=>!covered.has(k));seen.add(initialMissing.join('|'));if(initialMissing.length){const options=targeted(initialMissing).slice();while(views.length<6&&initialMissing.some(k=>!covered.has(k))){options.sort((a,b)=>b.targetOwners.filter(k=>!covered.has(k)).length-a.targetOwners.filter(k=>!covered.has(k)).length||rank(b)-rank(a));const v=options.shift();if(!v||!v.targetOwners.some(k=>!covered.has(k)))break;views.push(v);for(const k of v.countable)covered.add(k);}}return{views,covered};};
 let best=attempt(sorted[0]);if(owners.every(k=>best.covered.has(k)))return best;
 const firstMissing=owners.filter(k=>!best.covered.has(k));const alternatives=sorted.slice(1).sort((a,b)=>firstMissing.filter(k=>b.covered.has(k)).length-firstMissing.filter(k=>a.covered.has(k)).length||b.score-a.score);let tried=0;
 for(const g of alternatives){const key=owners.filter(k=>!g.covered.has(k)).join('|');if(seen.has(key))continue;if(tried++>=maxAlternatives)break;const result=attempt(g);if(owners.every(k=>result.covered.has(k)))return result;if(result.covered.size>best.covered.size)best=result;}
 return best;
}
/** Observational diagnostics only: never changes grouping, coverage or ready.
 * Includes exact already-qualified candidate content, even if no pair exists.
 * Consumers must independently recheck any candidate through their own typed policy. */
export function foregroundCandidateDiagnostics(candidates,owners){
 assert(Array.isArray(candidates)&&Array.isArray(owners)&&new Set(owners).size===owners.length);
 const rows=candidates.map(v=>{
   assert(vec(v.seat,true)&&vec(v.target)&&Number.isFinite(v.angle)&&Array.isArray(v.countable)&&v.countable.every(k=>owners.includes(k)));
   const candidate=structuredClone(v),missing=owners.filter(k=>!v.countable.includes(k));
   return {seat:[...v.seat],angle:v.angle,countable:[...v.countable],countableSha256:hash(v.countable),candidateSha256:hash(candidate),missing,fullSource:missing.length===0&&v.ineligible.length===0,candidate};
 });
 return {candidateOnly:true,authority:false,installed:false,verified:false,ownersSha256:hash(owners),rows};
}
export function planForegroundClearExterior(world,rows,{viewport,plot,manifestSha256,pairSha256,nativeSha256,bearings=44,gaps=[4,7,11,15,20,25,32,40,48],band=[-9,19],targets=[.41,.50,.58],seatFilter=()=>true,viewFilter=()=>true,requireSourceAim=false,includeCandidateDiagnostics=false}={}){
 const aspect=aspectOf(viewport);assert(plot&&pin.test(plot.sourceVersion)&&vec(plot.origin,true)&&pin.test(manifestSha256)&&pin.test(pairSha256)&&pin.test(nativeSha256),'Exact source/native/runtime pins required');assert(typeof seatFilter==='function'&&typeof viewFilter==='function'&&typeof requireSourceAim==='boolean'&&typeof includeCandidateDiagnostics==='boolean','Camera seat/view filters and diagnostic option must be valid');assert(Number.isSafeInteger(bearings)&&bearings>=8&&bearings<=64&&Array.isArray(gaps)&&gaps.length<=12&&gaps.every(g=>Number.isFinite(g)&&g>=3&&g<=64)&&Array.isArray(band)&&band.length===2&&band.every(Number.isSafeInteger)&&band[0]>=-16&&band[1]<=32&&Array.isArray(targets)&&targets.length<=3&&targets.every(t=>Number.isFinite(t)&&t>=.35&&t<=.65));
 const initialRowPin=hash(rows),prepared=preparedSourceGeometry(rows,world),box=extent(rows),{lo,hi}=box,target=[(lo[0]+hi[0])/2,lo[1]+(hi[1]-lo[1])*.41,(lo[2]+hi[2])/2],owners=sourceOwnerKeys(rows),candidates=[],seen=new Set(),sourceCells=new Set(rows.map(r=>r.at.join())),validAim=(v,a)=>viewFilter(v,a)&&(!requireSourceAim||foregroundStockAimTouchesSource(world,sourceCells,v,a));
 for(let a=0;a<bearings;a++)for(const gap of gaps){const angle=a*2*Math.PI/bearings,u=Math.sin(angle),v=Math.cos(angle),radius=Math.min((hi[0]-lo[0])/2/Math.abs(u),(hi[2]-lo[2])/2/Math.abs(v))+gap,x=Math.floor(target[0]+radius*u),z=Math.floor(target[2]+radius*v);if(!outside(box,[x,0,z])||!seatFilter([x,0,z]))continue;let floors=0;for(let y=lo[1]+band[1];y>=lo[1]+band[0]&&floors<3;y--){const seat=[x,y,z];if(!grounded(world,seat))continue;floors++;if(seen.has(seat.join()))continue;seen.add(seat.join());if(!foregroundFacadeClear(screenForegroundFacade(world,rows,{seat,target},aspect,box)))continue;for(const h of targets){const aim=[target[0],lo[1]+(hi[1]-lo[1])*h,target[2]],candidate=validAim({seat,target:aim},aspect)?checkBroad(world,rows,box,{label:'foreground-clear@'+seat.join()+'/'+h,seat,target:aim,angle,gap},aspect,prepared):null;if(candidate)candidates.push(candidate);}}}
 const rank=v=>v.sight.ratio*100-Math.abs(v.sight.occupancy-.48)*25+v.sight.hits*.1;
 candidates.sort((a,b)=>b.countable.length-a.countable.length||rank(b)-rank(a));const denseScan=denseWholeSilhouetteShortlist(world,rows,candidates,aspect,{ray:raycast,stockCamera,maxCandidates:40,maxPasses:12});const denseCandidates=denseScan.ready,groupsByCoverage=new Map();
 for(const [i,a]of denseCandidates.entries())for(const b of denseCandidates.slice(i+1)){if(angularDifference(a.angle,b.angle)<Math.PI/3||Math.hypot(a.seat[0]-b.seat[0],a.seat[2]-b.seat[2])<12)continue;const covered=new Set([...a.countable,...b.countable]),score=covered.size*1000+rank(a)+rank(b);const key=owners.filter(k=>!covered.has(k)).join("|"),old=groupsByCoverage.get(key);if(!old||score>old.score)groupsByCoverage.set(key,{views:[a,b],covered,score});}
 const {views,covered}=chooseForegroundOwnerUnion([...groupsByCoverage.values()],owners,initialMissing=>targetedCandidates(world,rows,box,initialMissing,aspect).filter(v=>seatFilter([v.seat[0],0,v.seat[2]])&&validAim(v,aspect)),rank);const uncovered=owners.filter(k=>!covered.has(k)); // Never call an unproven owner union complete or promote a targeted cropped
 // supplement to a broad whole-shell. Caller can use stock targeted planner
 // only after both valid broad views, then independently prove the remaining owners.
 assert.equal(hash(rows),initialRowPin,'Source rows changed during prepared camera scan');return {schema:'mythwrought.foreground-clear-exterior-plan.v1',candidateOnly:true,geometryMutation:false,installed:false,verified:false,plot,manifestSha256,pairSha256,nativeSha256,rowsSha256:hash(rows),viewport,aspect,owners,uncovered,views,candidateCount:candidates.length,denseWholeSilhouetteRequired:true,denseScan:{examined:denseScan.examined,refused:denseScan.refused,ready:denseCandidates.length},...(includeCandidateDiagnostics?{candidateDiagnostics:foregroundCandidateDiagnostics(candidates,owners)}:{}),...(requireSourceAim&&{requireSourceAim:true}),ready:views.length>=2&&!uncovered.length,reason:views.length<2?(denseCandidates.length<2&&candidates.length>=2?'dense-whole-silhouette-no-clear-pair':'no-complementary-grounded-whole-shell'):uncovered.length?'targeted-owner-supplement-required':'static-foreground-and-owner-union-pass'};
}
export function recheckForegroundExteriorPlan(world,rows,plan,{viewport,plot,manifestSha256,pairSha256,nativeSha256,seatFilter=()=>true,viewFilter=()=>true,requireSourceAim=false}){
 assert(typeof requireSourceAim==="boolean"&&Boolean(plan.requireSourceAim)===requireSourceAim,"Changed source-facing aim policy");const sourceCells=new Set(rows.map(r=>r.at.join()));assert(typeof seatFilter==="function"&&typeof viewFilter==="function"&&plan.views.every(v=>seatFilter([v.seat[0],0,v.seat[2]])&&viewFilter(v,plan.aspect)&&(!requireSourceAim||foregroundStockAimTouchesSource(world,sourceCells,v,plan.aspect))),"Camera outside permitted authored-column or physical aim set");assert.deepEqual([plan.schema,plan.rowsSha256,plan.viewport,plan.aspect,plan.plot,plan.manifestSha256,plan.pairSha256,plan.nativeSha256],['mythwrought.foreground-clear-exterior-plan.v1',hash(rows),viewport,aspectOf(viewport),plot,manifestSha256,pairSha256,nativeSha256]);assert(plan.candidateOnly&&!plan.geometryMutation&&!plan.installed&&!plan.verified&&plan.views.length>=2&&plan.views.length<=6);
 const box=extent(rows),covered=new Set(),broad=plan.views.slice(0,2);assert(broad.every(v=>!v.kind));for(const v of broad){const fresh=checkBroad(world,rows,box,{label:v.label,seat:v.seat,target:v.target,angle:v.angle,gap:v.gap},plan.aspect);assert(fresh,'Grounded, foreground-clear full source view no longer valid');const dense=screenDenseWholeSilhouette(world,rows,v,plan.aspect,{ray:raycast,stockCamera});assert(denseWholeSilhouetteClear(dense),'Foreign or missing dense whole-source silhouette ray');const {denseSilhouette,...priorView}=v;if(plan.denseWholeSilhouetteRequired)assert.deepEqual(denseSilhouette,dense);assert.deepEqual(fresh,priorView);for(const k of v.countable)covered.add(k);}
 const initialMissing=plan.owners.filter(k=>!covered.has(k)),targetRows=rows.filter(r=>initialMissing.includes(physicalRegionAt(...r.at).key));for(const v of plan.views.slice(2)){assert.equal(v.kind,'targeted-owner');assert(v.targetOwners.some(k=>!covered.has(k)),'Targeted view must add a genuinely uncovered source owner');const fresh=checkTargeted(world,rows,box,targetRows,{label:v.label,seat:v.seat,target:v.target,angle:v.angle,gap:v.gap},plan.aspect,initialMissing);assert(fresh,'Targeted owner source rays or ground changed');assert.deepEqual(fresh,v);for(const k of v.countable)covered.add(k);}
 const [a,b]=plan.views;assert(angularDifference(a.angle,b.angle)>=Math.PI/3&&Math.hypot(a.seat[0]-b.seat[0],a.seat[2]-b.seat[2])>=12);const owners=sourceOwnerKeys(rows),uncovered=owners.filter(k=>!covered.has(k));assert.deepEqual([plan.owners,plan.uncovered,plan.ready],[owners,uncovered,!uncovered.length]);return true;
}

// Bounded independent supplemental prediction. Existing actual owner coverage is
// supplied by the caller and is not itself promoted to proof by this planner.
export function planRemainingForegroundTargets(world,rows,retainedOwners,{viewport,seatFilter=()=>true,maxViews=3}={}){
 const owners=sourceOwnerKeys(rows),covered=new Set(retainedOwners);assert(Array.isArray(retainedOwners)&&covered.size===retainedOwners.length&&retainedOwners.every(k=>owners.includes(k)));assert(Number.isSafeInteger(maxViews)&&maxViews>=1&&maxViews<=3&&typeof seatFilter==='function');const box=extent(rows),aspect=aspectOf(viewport),views=[];
 for(let i=0;i<maxViews;i++){const missing=owners.filter(k=>!covered.has(k));if(!missing.length)break;const candidates=targetedCandidates(world,rows,box,missing,aspect).filter(v=>seatFilter([v.seat[0],0,v.seat[2]])&&v.targetOwners.some(k=>!covered.has(k)));candidates.sort((a,b)=>b.targetOwners.length-a.targetOwners.length||b.sight.hits-a.sight.hits);const v=candidates[0];if(!v)break;views.push({...v,targetScopeOwners:missing});for(const k of v.countable)covered.add(k);}
 return {schema:'mythwrought.foreground-targeted-supplement-plan.v1',candidateOnly:true,verified:false,installed:false,owners,retainedOwners,views,uncovered:owners.filter(k=>!covered.has(k)),ready:owners.every(k=>covered.has(k))};
}
export function recheckRemainingForegroundTargets(world,rows,plan,{viewport,seatFilter=()=>true}={}){
 assert(plan.candidateOnly&&!plan.verified&&!plan.installed&&plan.schema==='mythwrought.foreground-targeted-supplement-plan.v1');const owners=sourceOwnerKeys(rows),covered=new Set(plan.retainedOwners),box=extent(rows),aspect=aspectOf(viewport);assert.deepEqual(owners,plan.owners);assert(plan.retainedOwners.every(k=>owners.includes(k))&&covered.size===plan.retainedOwners.length&&plan.views.length<=3);for(const v of plan.views){const missing=owners.filter(k=>!covered.has(k));assert.deepEqual(v.targetScopeOwners,missing);assert(seatFilter([v.seat[0],0,v.seat[2]]));const {targetScopeOwners,...raw}=v,fresh=checkTargeted(world,rows,box,rows.filter(r=>missing.includes(physicalRegionAt(...r.at).key)),{label:v.label,seat:v.seat,target:v.target,angle:v.angle,gap:v.gap},aspect,missing);assert(fresh&&fresh.targetOwners.some(k=>!covered.has(k)));assert.deepEqual(raw,fresh);for(const k of v.countable)covered.add(k);}assert.deepEqual(plan.uncovered,owners.filter(k=>!covered.has(k)));assert.equal(plan.ready,!plan.uncovered.length);return true;
}// Source-complete segmented fallback when the genuine ground/foreground cannot
// supply two whole-shell views. Every owner-specific view must pass the stock
// targeted direct-hit, zero-blocked-ray, balanced framing and ground checks.
// Never describe these cropped views as a whole-shell exterior.
export function planSegmentedForegroundOwners(world,rows,{viewport,seatFilter=()=>true,viewFilter=()=>true,refineView=v=>v,maxViews=6,deadlineMs=40000,clock=()=>performance.now()}={}){
 const owners=sourceOwnerKeys(rows),box=extent(rows),aspect=aspectOf(viewport),views=[],covered=new Set(),start=clock(),refused=[];
 assert(Number.isSafeInteger(maxViews)&&maxViews>=1&&maxViews<=6&&Number.isFinite(deadlineMs)&&deadlineMs>0&&deadlineMs<=60000);
 for(const owner of owners){
  if(covered.has(owner))continue;if(views.length>=maxViews||clock()-start>deadlineMs){refused.push({owner,reason:'bounded-search'});continue;}
  const rs=rows.filter(r=>physicalRegionAt(...r.at).key===owner),options=[];for(const candidate of targetedCandidates(world,rows,box,[owner],aspect,()=>clock()-start>deadlineMs)){if(clock()-start>deadlineMs)break;if(!candidate.targetOwners.includes(owner)||candidate.ineligible.length||!seatFilter([candidate.seat[0],0,candidate.seat[2]]))continue;const view=refineView(candidate,aspect,owner);if(!view)continue;const v=checkTargeted(world,rows,box,rs,{label:candidate.label,seat:candidate.seat,target:view.target,angle:candidate.angle,gap:candidate.gap},aspect,[owner]);if(v&&v.targetOwners.includes(owner)&&!v.ineligible.length&&viewFilter(v,aspect))options.push(v);}
  options.sort((a,b)=>b.sight.hits-a.sight.hits||b.sight.ratio-a.sight.ratio||Math.abs(a.sight.occupancy-.48)-Math.abs(b.sight.occupancy-.48));
  const v=options[0];if(!v){refused.push({owner,reason:'no-grounded-direct-owner-frame'});continue;}
  views.push({...v,label:'segmented-'+owner+'@'+v.seat.join(),segmentedOwnerScope:[owner]});covered.add(owner);
 }
 const uncovered=owners.filter(k=>!covered.has(k));return{schema:'mythwrought.foreground-segmented-owner-plan.v1',candidateOnly:true,verified:false,installed:false,wholeShell:false,owners,views,uncovered,refused,ready:uncovered.length===0,elapsedMs:Math.round(clock()-start)};
}
export function recheckSegmentedForegroundOwners(world,rows,plan,{viewport,seatFilter=()=>true,viewFilter=()=>true}={}){
 assert(plan?.schema==='mythwrought.foreground-segmented-owner-plan.v1'&&plan.candidateOnly&&!plan.installed&&!plan.verified&&plan.wholeShell===false);
 const owners=sourceOwnerKeys(rows),box=extent(rows),aspect=aspectOf(viewport),seen=new Set();assert.deepEqual(plan.owners,owners);assert(plan.views.length<=6);
 for(const v of plan.views){const [owner]=v.segmentedOwnerScope;assert(v.segmentedOwnerScope.length===1&&owners.includes(owner)&&!seen.has(owner));assert(seatFilter([v.seat[0],0,v.seat[2]])&&viewFilter(v,aspect));const {segmentedOwnerScope,...raw}=v,rs=rows.filter(r=>physicalRegionAt(...r.at).key===owner),fresh=checkTargeted(world,rows,box,rs,{label:v.label,seat:v.seat,target:v.target,angle:v.angle,gap:v.gap},aspect,[owner]);assert(fresh&&fresh.targetOwners.includes(owner)&&!fresh.ineligible.length);assert.deepEqual(fresh,raw);seen.add(owner);}
 const missing=owners.filter(k=>!seen.has(k));assert.deepEqual(plan.uncovered,missing);assert.equal(plan.ready,missing.length===0);return true;
}



