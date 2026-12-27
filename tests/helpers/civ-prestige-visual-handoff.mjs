// Read-only Prestige visual handoff; uses actual stock draw witness and exact source rows.
import {physicalRegionAt} from '../../src/world-height.mjs';
import {validatedTransparentSourceOwners} from '../../src/prestige-transparent-owner-witness.mjs';
import {veilreachProductionVP} from '../../src/veilreach/native-volume-appearance.mjs';
import {veilreachSideFrustum,veilreachOutsideSideFrustum} from '../../src/veilreach/native-volume-frustum.mjs';
const vec=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite);
const angle=(a,b)=>Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)));
export function sourceVisualOccupancy(rows,actual){
 if(!Array.isArray(rows)||!rows.length||!Array.isArray(actual)||rows.length!==actual.length)throw Error('Exact source rows and observed physical cells required');
 const seen=new Set(),failures=[];let roof=0;
 for(const [i,r] of rows.entries()){
  if(!vec(r.at)||!r.at.every(Number.isSafeInteger)||!Number.isSafeInteger(r.id)||r.id<=0||typeof r.manual!=='boolean')throw Error('Invalid exact physical source row');
  if(seen.has(r.at.join(',')))throw Error('Duplicate physical source cell');seen.add(r.at.join(','));
  if(r.role==='roof')roof++;
  if(actual[i]!==r.id)failures.push({at:r.at,expected:r.id,actual:actual[i]??null});
 }
 return {count:rows.length,roof,failures,ok:failures.length===0};
}
export function visualFrameHandoff(rows,frame,{target,priorFrame=0}={}){
 if(!frame||!vec(target)||!Number.isFinite(priorFrame))return {ready:false,reason:'frame-unavailable'};
 const {camera,pose,yaw,pitch,graphics}=frame,planes=veilreachSideFrustum(veilreachProductionVP(camera));
 const all=new Set(),visible=new Set();
 for(const r of rows){const k=physicalRegionAt(...r.at)?.key;if(!k)throw Error('Physical source outside stock world');all.add(k);const [x,y,z]=r.at;
  if(!veilreachOutsideSideFrustum(planes,[x,y,z,x+1,y+1,z+1]))visible.add(k);
 }
 const wanted=new Set(frame.wanted),resident=new Set(frame.resident),pending=new Set(frame.pending),drawn=new Set(frame.drawn);
 const transparent=validatedTransparentSourceOwners(rows,frame,planes);for(const key of transparent)drawn.add(key);
 const expected=[...visible].filter(k=>wanted.has(k)||resident.has(k)||drawn.has(k)).sort();
 const ineligible=[...visible].filter(k=>!expected.includes(k)).sort();
 const missing=expected.filter(k=>!resident.has(k)),waiting=expected.filter(k=>pending.has(k)),notDrawn=expected.filter(k=>!drawn.has(k));
 const offscreen=[...all].filter(k=>!visible.has(k)).sort();
 const [dx,dy,dz]=target.map((v,i)=>v-camera.eye[i]);
 const aimError={yaw:angle(yaw,Math.atan2(dx,dz)),pitch:angle(pitch,Math.atan2(dy,Math.hypot(dx,dz)))};
 const legal=pose.onGround===true&&pose.creative===false,aimed=aimError.yaw<.04&&aimError.pitch<.04,fresh=frame.frame>priorFrame+8;
 const healthy=graphics?.shaderReady===true&&graphics.lost===false&&Array.isArray(graphics.faults)&&graphics.faults.length===0&&!(frame.transparentDrawFaults?.length);
 // An ineligible visible authored region is a camera selection problem, never an approval.
 // Offscreen owners don't force loading; review must still inspect an actual screenshot.
 const ready=legal&&aimed&&fresh&&healthy&&expected.length>0&&!ineligible.length&&!missing.length&&!waiting.length&&!notDrawn.length;
 return {ready,reason:ready?'capture-for-review':!legal?'illegal-camera':!aimed?'aim':!fresh?'frame':!healthy?'graphics':!expected.length?'no-visible-source':ineligible.length?'camera-selection':missing.length?'residency':waiting.length?'pending':'not-drawn',expected,offscreen,ineligible,missing,pending:waiting,notDrawn,aimError,legal,aimed,fresh,healthy,frame:frame.frame};
}
// Call after opening exact saved owner/camera and before attempting visual acceptance.
// Keeps all source rows checked, and exposes individual diagnostics on timeout.
export async function capturePrestigeVisual(page,{rows,target,priorFrame=0,screenshotPath,reviewImage,timeoutMs=10000}){
 if(typeof reviewImage!=='function'||!Number.isFinite(timeoutMs)||timeoutMs<=0||timeoutMs>30000)throw Error('Bounded real screenshot review required');
 const actual=await page.evaluate(rows=>{const t=window.__mythwroughtTest;return rows.map(r=>r.manual?t.manual14Block(...r.at)?.numericId:t.block(...r.at));},rows);
 const occupancy=sourceVisualOccupancy(rows,actual);if(!occupancy.ok)return {ok:false,reason:'physical-source-mismatch',occupancy};
 await page.evaluate(()=>window.__mythwroughtTest.startCivVisualWitness());
 let last;const deadline=Date.now()+timeoutMs;
 try{
  do{
   const frame=await page.evaluate(()=>window.__mythwroughtTest.civVisualWitnessFrame());last=visualFrameHandoff(rows,frame,{target,priorFrame});
   if(last.ready){const image=await page.locator('#scene').screenshot({path:screenshotPath,timeout:10000});const review=await reviewImage(image,last);return {ok:review?.accepted===true,reason:review?.accepted===true?'actual-image-reviewed':'actual-image-refused',occupancy,frame:last,review};}
   // A stable legal aimed frame with a visible owner outside stock selection cannot be fixed by waiting.
   if(last.reason==='camera-selection'||last.reason==='no-visible-source')return {ok:false,reason:last.reason,occupancy,frame:last};
   await new Promise(r=>setTimeout(r,120));
  }while(Date.now()<deadline);
  return {ok:false,reason:'visual-timeout',occupancy,frame:last};
 }finally{await page.evaluate(()=>window.__mythwroughtTest.stopCivVisualWitness());}
}
