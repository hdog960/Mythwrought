// Read-only multi-view Prestige visual handoff. Every view is an ordinary stock frame judged by
// visualFrameHandoff unchanged; views only split WHERE the camera stands, never WHICH owners count.
import {physicalRegionAt,runtimeMeshKey} from '../../src/world-height.mjs';
import {planHeightStream} from '../../src/world-height-stream.mjs';
import {chunkWindow,collides,raycast} from '../../src/voxel.mjs';
import {sectionWindow,sectionChunkRadius} from '../../src/depth.mjs';
import {forwardVector} from '../../src/camera.mjs';
import {veilreachProductionVP} from '../../src/veilreach/native-volume-appearance.mjs';
import {veilreachSideFrustum,veilreachOutsideSideFrustum} from '../../src/veilreach/native-volume-frustum.mjs';
import {sourceVisualOccupancy,visualFrameHandoff} from './civ-prestige-visual-handoff.mjs';
import {visualProgressWindow} from './civ-prestige-visual-progress.mjs';

export const MAX_VIEWS=6;
const EYE=1.55,TAN=Math.tan(72*Math.PI/360);
const int=v=>Array.isArray(v)&&v.length===3&&[v[0],v[1],v[2]].every(Number.isSafeInteger);
const vec=v=>Array.isArray(v)&&v.length===3&&[v[0],v[1],v[2]].every(Number.isFinite);

// The installed floor may be a slab. Only credit an exact half-height
// nomination when its *raw observed* stock pose confirms that same seat.
// Integer plans predate coordinate witnesses and keep their original checks.
function observedSeat(seat,frame){
 if(int(seat))return true;
 if(!vec(seat))return false;
 const [x,y,z]=seat,p=frame?.pose;
 return Number.isSafeInteger(x)&&Number.isSafeInteger(z)&&Number.isSafeInteger(y*2)&&!Number.isInteger(y)&&
  p?.onGround===true&&p.creative===false&&[p.x,p.feet,p.z].every(Number.isFinite)&&
  Math.abs(p.x-x-.5)<.025&&Math.abs(p.feet-y)<.025&&Math.abs(p.z-z-.5)<.025;
}

/** Every physical owner of the exact source. Coverage is always judged against all of them. */
export function sourceOwnerKeys(rows){
 if(!Array.isArray(rows)||!rows.length)throw Error('Exact source rows required');
 return [...new Set(rows.map(r=>{const k=int(r.at)&&physicalRegionAt(...r.at)?.key;if(!k)throw Error('Physical source outside stock world');return k;}))].sort();
}

/**
 * Pure verifier over actual captured views. Each view carries its RAW stock witness frame; the handoff is recomputed
 * here, so a caller cannot submit a pre-judged result. A view with any visible owner outside stock selection fails the
 * whole qualification even when another view covers that owner: ineligible owners are never dropped.
 */
export function qualifyVisualViews(rows,views,{maxViews=MAX_VIEWS,coverageMode="strict"}={}){
 const owners=sourceOwnerKeys(rows);
 if(!Number.isSafeInteger(maxViews)||maxViews<1||maxViews>MAX_VIEWS)throw Error('Bounded view count required');
 if(!Array.isArray(views)||!views.length)return {ok:false,reason:'no-views',owners,covered:[],uncovered:owners,views:[]};
 if(views.length>maxViews)return {ok:false,reason:'too-many-views',owners,covered:[],uncovered:owners,views:[]};
 const labels=new Set(),covered=new Set(),judged=[];let failure=null;
 for(const v of views){
  if(typeof v?.label!=='string'||!v.label||labels.has(v.label)){failure??='view-label';judged.push({label:v?.label??null,reason:'view-label'});continue;}
  labels.add(v.label);
  if(!observedSeat(v.seat,v.frame)||!vec(v.target)){failure??='view-pose';judged.push({label:v.label,reason:'view-pose'});continue;}
  const witness=visualFrameHandoff(rows,v.frame,{target:v.target,priorFrame:v.priorFrame});
  const reviewed=v.review?.accepted===true&&typeof v.imageSha256==='string'&&/^[0-9a-f]{64}$/.test(v.imageSha256);
  const valid=witness.ready||(coverageMode==='complete-union'&&witness.reason==='camera-selection'&&witness.legal&&witness.aimed&&witness.fresh&&witness.healthy&&witness.expected.length>0&&!witness.missing.length&&!witness.pending.length&&!witness.notDrawn.length);const reason=!valid?witness.reason:!reviewed?'actual-image-not-accepted':'view-ready';
  if(reason!=='view-ready')failure??=reason;else for(const k of witness.expected)covered.add(k);
  judged.push({label:v.label,seat:v.seat,target:v.target,reason,expected:witness.expected??[],ineligible:witness.ineligible??[],
   offscreen:witness.offscreen??[],frame:witness.frame??null});
 }
 const uncovered=owners.filter(k=>!covered.has(k));
 const ok=!failure&&!uncovered.length;
 return {ok,reason:ok?'all-source-owners-reviewed':failure??'uncovered-source-owners',owners,covered:[...covered].sort(),uncovered,views:judged};
}

/** The camera stock would build after teleportCave(seat) + aimAt(target - .5). */
export function stockCamera(seat,target,aspect){
 const eye=[seat[0]+.5,seat[1]+.01+EYE,seat[2]+.5],[dx,dy,dz]=target.map((v,i)=>v-eye[i]);
 const yaw=Math.atan2(dx,dz),pitch=Math.atan2(dy,Math.hypot(dx,dz));
 return {yaw,pitch,camera:{eye,forward:forwardVector(yaw,pitch),right:[-Math.cos(yaw),0,Math.sin(yaw)],
  up:[-Math.sin(pitch)*Math.sin(yaw),Math.cos(pitch),-Math.sin(pitch)*Math.cos(yaw)],aspect,tan:TAN}};
}

/**
 * Offline screening only: stock side-frustum visibility and the stock planHeightStream shortlist for one seat.
 * Never evidence. The actual frame's resident/drawn owners still decide every view.
 */
export function predictStockView(world,rows,{seat,target,aspect=16/9}){
 const {camera}=stockCamera(seat,target,aspect),planes=veilreachSideFrustum(veilreachProductionVP(camera));
 const visible=new Set();
 for(const {at:[x,y,z]} of rows)if(!veilreachOutsideSideFrustum(planes,[x,y,z,x+1,y+1,z+1]))visible.add(physicalRegionAt(x,y,z).key);
 return stockSelection(world,seat,target,planes,[...visible].sort());
}

/** Local to one planning operation. Snapshot the exact cell bounds by owner
 * once. An owner is visible iff at least one of its *actual* cells is in
 * the frustum. No bounding-box approximation and no cross-site cache.
 * Rebuild the stock selection for every seat, aim and world state. */
export function prepareStockViewPredictor(rows){
 if(!Array.isArray(rows)||!rows.length)throw Error('Exact source rows required');
 const groups=new Map();
 for(const {at} of rows){
  const key=int(at)&&physicalRegionAt(...at)?.key;
  if(!key)throw Error('Physical source outside stock world');
  const [x,y,z]=at;
  if(!groups.has(key))groups.set(key,[]);
  groups.get(key).push([x,y,z,x+1,y+1,z+1]);
 }
 const owners=[...groups.keys()].sort();
 return (world,{seat,target,aspect=16/9})=>{
  const {camera}=stockCamera(seat,target,aspect),planes=veilreachSideFrustum(veilreachProductionVP(camera));
  const seen=owners.filter(key=>groups.get(key).some(box=>!veilreachOutsideSideFrustum(planes,box)));
  return stockSelection(world,seat,target,planes,seen);
 };
}

function stockSelection(world,seat,target,planes,seen){
 const player={x:seat[0]+.5,feet:seat[1]+.01,z:seat[2]+.5,onGround:true,vX:0,vZ:0};
 const sections=sectionWindow(player.feet,false);
 const legacy=sections.flatMap(section=>chunkWindow(player.x,player.z,sectionChunkRadius(section,sections[0])).map(c=>({...c,section})));
 // Stock passes frustum planes to the upper planner only in worlds with an upper source profile.
 const wanted=new Set(planHeightStream(world,player,legacy,[],world.base?.upperSourceProfile?planes:null,[]).map(c=>runtimeMeshKey(c.cx,c.cz,c.section)));
 return {seat,target,visible:seen,ineligible:seen.filter(k=>!wanted.has(k))};
}

// A legal stock seat: teleportCave's own rule (clear body at feet, ground just below).
function groundedSeat(world,x,z,yMin,yMax){
 for(let y=yMax;y>=yMin;y--)if(!collides(world,x+.5,y+.01,z+.5)&&collides(world,x+.5,y-.04,z+.5))return [x,y,z];
 return null;
}

/**
 * Bounded source-relative seat search. Seats ring the source footprint; targets are the whole source and each owner
 * column, so a view can leave part of the source offscreen for another view. Greedy cover keeps only predictions with
 * no visible ineligible owner. Returns the planned views and any owners no candidate could cover.
 */
export function planSourceRelativeViews(world,rows,{maxViews=MAX_VIEWS,aspect=16/9,distances=[4,8,12,18,26],bearings=16,band=[-10,14],coverageMode="strict",seatFilter=()=>true,maxCountablePerView=Infinity,requireSourceSight=true}={}){
 const sourceCells=new Set(rows.map(r=>r.at.join())),owners=sourceOwnerKeys(rows),lo=[0,1,2].map(i=>Math.min(...rows.map(r=>r.at[i]))),hi=[0,1,2].map(i=>Math.max(...rows.map(r=>r.at[i]))+1);
 const centroid=list=>[0,1,2].map(i=>list.reduce((n,r)=>n+r.at[i]+.5,0)/list.length);
 const predict=prepareStockViewPredictor(rows);
 const columns=new Map();for(const r of rows){const k=Math.floor(r.at[0]/16)+','+Math.floor(r.at[2]/16);if(!columns.has(k))columns.set(k,[]);columns.get(k).push(r);}
 const targets=[['source',centroid(rows)],...[...columns].sort().map(([k,list])=>['column:'+k,centroid(list)])];
 const center=[(lo[0]+hi[0])/2,(lo[2]+hi[2])/2],radius=Math.hypot(hi[0]-lo[0],hi[2]-lo[2])/2,candidates=[],seen=new Set();
 for(let b=0;b<bearings;b++)for(const d of distances){
  const a=2*Math.PI*b/bearings,x=Math.floor(center[0]+Math.sin(a)*(radius+d)),z=Math.floor(center[1]+Math.cos(a)*(radius+d));
  const seat=groundedSeat(world,x,z,lo[1]+band[0],lo[1]+band[1]);
  if(!seat||!seatFilter(seat)||seen.has(seat.join()))continue;seen.add(seat.join());
  for(const [name,target] of targets){if(requireSourceSight){const {camera}=stockCamera(seat,target,aspect),direction=target.map((v,i)=>v-camera.eye[i]),hit=raycast(world,camera.eye,direction,Math.hypot(...direction));if(!hit||!sourceCells.has(hit.hit.join()))continue;}const p=predict(world,{seat,target,aspect});
   const countable=p.visible.filter(k=>!p.ineligible.includes(k));if(countable.length&&countable.length<=maxCountablePerView&&(coverageMode==='complete-union'||!p.ineligible.length))candidates.push({label:name+'@'+seat.join(','),...p,countable});}
 }
 const views=[],covered=new Set();
 while(views.length<maxViews){
  let best=null,gain=0;
  for(const c of candidates){const g=c.countable.filter(k=>!covered.has(k)).length;if(g>gain){best=c;gain=g;}}
  if(!best)break;views.push(best);for(const k of best.countable)covered.add(k);
  if(covered.size===owners.length)break;
 }
 return {owners,views,uncovered:owners.filter(k=>!covered.has(k)),candidates:candidates.length};
}

/**
 * Actual installed capture of planned views (private localhost harness). Checks every physical source row first, then
 * per view: stock local camera at a legal seat, aim, fresh stock frame, unchanged handoff, actual screenshot review.
 */
export async function capturePrestigeVisualViews(page,{rows,views,reviewImage,screenshotPath,timeoutMs=10000,maxViews=MAX_VIEWS}){
 if(typeof reviewImage!=='function'||typeof screenshotPath!=='function'||!Number.isFinite(timeoutMs)||timeoutMs<=0||timeoutMs>30000)throw Error('Bounded real screenshot review required');
 if(!Array.isArray(views)||!views.length||views.length>maxViews)throw Error('Bounded view list required');
 const actual=await page.evaluate(rows=>{const t=window.__mythwroughtTest;return rows.map(r=>r.manual?t.manual14Block(...r.at)?.numericId:t.block(...r.at));},rows);
 const occupancy=sourceVisualOccupancy(rows,actual);if(!occupancy.ok)return {ok:false,reason:'physical-source-mismatch',occupancy};
 const captured=[],{createHash}=await import('node:crypto');
 for(const view of views){
  await page.evaluate(()=>window.__mythwroughtTest.startCivVisualWitness());
  try{
   const priorFrame=await page.evaluate(async()=>{const t=window.__mythwroughtTest;for(let i=0;i<200;i++){const f=t.civVisualWitnessFrame();if(f)return f.frame;await new Promise(r=>requestAnimationFrame(r));}return null;});
   if(!Number.isSafeInteger(priorFrame)){captured.push({...view,frame:null,priorFrame:0});continue;}
   await page.evaluate(({seat,target})=>{const t=window.__mythwroughtTest;t.teleportCave(...seat);t.aimAt(...target.map(v=>v-.5));},view);
   let frame,last;const window=visualProgressWindow(Date.now(),{baseMs:timeoutMs,capMs:Math.min(30000,timeoutMs+12000)});
   do{frame=await page.evaluate(()=>window.__mythwroughtTest.civVisualWitnessFrame());last=visualFrameHandoff(rows,frame,{target:view.target,priorFrame});
    if(last.ready||last.reason==='camera-selection'||last.reason==='no-visible-source')break;window.observe(last,Date.now());await new Promise(r=>setTimeout(r,120));}while(Date.now()<window.deadline);
   const entry={label:view.label,seat:view.seat,target:view.target,priorFrame,frame};
   if(last.ready){const image=await page.locator('#scene').screenshot({path:screenshotPath(view),timeout:10000});
    entry.imageSha256=createHash('sha256').update(image).digest('hex');entry.review=await reviewImage(image,{view,witness:last});}
   captured.push(entry);
  }finally{await page.evaluate(()=>window.__mythwroughtTest.stopCivVisualWitness());}
 }
 return {occupancy,captured,...qualifyVisualViews(rows,captured,{maxViews})};
}
