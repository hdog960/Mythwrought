import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {collides,raycast} from '../../src/voxel.mjs';
import {sourceOwnerKeys,stockCamera,qualifyVisualViews} from '../../tests/helpers/civ-prestige-visual-views.mjs';
import {visualFrameHandoff} from '../../tests/helpers/civ-prestige-visual-handoff.mjs';
import {visualProgressWindow} from '../../tests/helpers/civ-prestige-visual-progress.mjs';
import {fullSourceEnvelope,projectSourceEnvelopeBounds} from './source-composition-screen.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex'),hash=v=>sha(JSON.stringify(v)),hex=/^[a-f0-9]{64}$/;
const vec=(v,integer=false)=>Array.isArray(v)&&v.length===3&&v.every(integer?Number.isSafeInteger:Number.isFinite);
const accepted=w=>w?.ready||(w?.reason==='camera-selection'&&w.legal&&w.aimed&&w.fresh&&w.healthy&&w.expected.length>0&&!w.missing.length&&!w.pending.length&&!w.notDrawn.length);
export function bakeryExteriorArguments(args){
 const flags={preflight:false,exteriorPlanPath:null};for(const a of args){if(a==='--preflight'){assert(!flags.preflight,'Repeated preflight');flags.preflight=true;}else if(a.startsWith('--exterior-plan=')){assert(!flags.exteriorPlanPath&&a.length>'--exterior-plan='.length,'Repeated or missing exterior plan');flags.exteriorPlanPath=a.slice('--exterior-plan='.length);}else throw Error('Unknown bakery runner option '+a);}return flags;
}
/** A plan is an advisory only; exact binding and camera proof are all required. */
export function validateBakeryWarmExteriorPlan(plan,{scope,plot,blueprint,manifestSha256,pairSha256,nativeReportSha256}){
 for(const h of [manifestSha256,pairSha256,nativeReportSha256,plot.sourceVersion])assert.match(h,hex);
 assert.equal(plan.schema,'mythwrought.bakery-warm-exterior-plan.v1');
 assert.deepEqual([plan.scope,plan.plot,plan.sourceVersion,plan.manifestSha256,plan.pairSha256,plan.nativeReportSha256],[scope,plot,plot.sourceVersion,manifestSha256,pairSha256,nativeReportSha256],'Exterior plan identity or seal changed');
 assert.equal(blueprint.id,plot.canonicalId);assert.equal(hash(blueprint),plot.sourceVersion,'Exterior source digest changed');
 assert.equal(plan.aspect,596/459,'Unexpected game-canvas aspect');
 const [x,y,z]=plot.origin,rows=blueprint.voxels.map(q=>({at:[x+q.x,y+q.y,z+q.z]})),owners=sourceOwnerKeys(rows),covered=new Set(),labels=new Set();assert.deepEqual(plan.owners,owners);assert.deepEqual(plan.uncovered,[]);
 assert(plan.views?.length>0&&plan.views.length<=6,'Bounded source exterior views required');
 for(const v of plan.views){
  assert(typeof v.label==='string'&&v.label&&!labels.has(v.label)&&vec(v.seat,true)&&vec(v.target),'Invalid or duplicate exterior pose');labels.add(v.label);
  assert(v.seat[0]<x||v.seat[0]>=x+blueprint.extents.x||v.seat[2]<z||v.seat[2]>=z+blueprint.extents.z,'Exterior seat inside authored source');
  assert(v.countable?.length>0&&new Set(v.countable).size===v.countable.length&&v.countable.every(k=>owners.includes(k)),'Invalid predicted source owner');
  for(const k of v.countable)covered.add(k);
 }
 assert(owners.every(k=>covered.has(k)),'Incomplete predicted source owner union');
 return {plan,rows,owners};
}
/** Exact stock bakery center-aim ray shared by camera nomination and final seat verification. */
export function bakeryStockPhysicalAim(world,cells,v,aspect){
 const {camera}=stockCamera(v.seat,v.target,aspect),direction=v.target.map((n,j)=>n-camera.eye[j]),length=Math.hypot(...direction);
 const sample=reach=>{const ground=raycast(world,camera.eye,direction,reach,{includeNaturalPack2Water:true}),pack5=world.pack5Layer?.raycast(camera.eye,direction,ground?.distance??reach),base=ground?{layer:'ground-pack2-pack3-manual14',cell:ground.hit,distance:ground.distance}:null,fixture=pack5?{layer:'pack5',cell:pack5.cell,distance:pack5.distance}:null;
 const hit=fixture&&(!base||fixture.distance<base.distance)?fixture:base;return {base,fixture,hit,source:Boolean(hit&&cells.has(hit.cell.join()))};};
 const exact=sample(length);return {length,exact,probe:sample(length+1)};
}
export function bakeryStockAimTouchesSource(world,cells,v,aspect){
 return bakeryStockPhysicalAim(world,cells,v,aspect).exact.source;
}
/** Exact paved native world preflight, before any browser; no seat may be unsupported or aimed through terrain. */
export function validateBakeryWarmExteriorSeats(world,{plan,rows}){
 const cells=new Set(rows.map(q=>q.at.join()));
 for(const v of plan.views){const [x,y,z]=v.seat;assert(!collides(world,x+.5,y+.01,z+.5)&&collides(world,x+.5,y-.04,z+.5),'Exterior seat is not clear grounded terrain');
  assert(bakeryStockAimTouchesSource(world,cells,v,plan.aspect),'Exterior camera sight does not touch exact source first');
 }
 return true;
}
/** A fresh *frame ID* and aim do not prove the requested camera seat: the previous pose may still be rendered. */
export function bakeryCapturePoseMatches(frame,v){const p=frame?.pose,s=v?.seat;return !!(p&&vec(s,true)&&p.onGround&&!p.creative&&[p.x,p.z,p.feet].every(Number.isFinite)&&Math.abs(p.x-s[0]-.5)<=.025&&Math.abs(p.z-s[2]-.5)<=.025&&Math.abs(p.feet-s[1])<=.025);}
const actualViewReady=(frame,witness,v,rows,aspect)=>frame?.camera?.aspect===aspect&&accepted(witness)&&bakeryCapturePoseMatches(frame,v)&&(!v.foreground||v.kind||fullSourceEnvelope(projectSourceEnvelopeBounds(rows,frame.camera)));
/** Independently rederive a retained actual view. Raw observation/PNG pins are required; no prior union receipt or claim is authority. */
export function verifyRetainedBakeryExteriorObservation({checked,identity,index,observationBytes,observationSha256,imageBytes,imageSha256}){
 assert(Number.isSafeInteger(index)&&index>=0&&index<checked.plan.views.length);assert.equal(sha(observationBytes),observationSha256);assert.equal(sha(imageBytes),imageSha256);assert(imageBytes.length>1000&&Buffer.from(imageBytes).subarray(0,8).toString('hex')==='89504e470d0a1a0a');const q=JSON.parse(observationBytes),v=checked.plan.views[index],o=q.observation;assert(q.schema==='mythwrought.bakery-exterior-view-observation.v1'&&q.candidateOnly&&!q.admitted&&!q.verified);for(const k of ['scope','plot','canonicalId','sourceVersion','manifestSha256','pairSha256','nativeReportSha256'])assert.deepEqual(q[k],identity[k]);assert.deepEqual([o.label,o.seat,o.target,o.imageName,o.imageSha256],[v.label,v.seat,v.target,'exterior-'+index+'.png',imageSha256]);assert(o.ready&&!o.faults.length);const witness=visualFrameHandoff(checked.rows,o.frame,{target:v.target,priorFrame:o.priorFrame});assert.deepEqual(witness,o.witness);assert(actualViewReady(o.frame,witness,v,checked.rows,checked.plan.aspect),'Retained actual camera seat, coverage or full envelope changed');return o;
}
/** Actual mounted browser-only evidence. Neither this function nor its receipt invokes Save, trade or a job. */
export async function captureBakeryWarmExterior(page,checked,identity,{file,writeFile,clock=()=>Date.now(),retainedViews=[]}){
 const {plan,rows,owners}=checked,started=clock(),captured=[],retained=new Map();for(const v of retainedViews){assert(!retained.has(v.index));const observation=verifyRetainedBakeryExteriorObservation({checked,identity,...v});retained.set(v.index,{...v,observation});}assert(retained.size<plan.views.length);await page.setViewportSize({width:932,height:520});
 // Prove this is the actual installed stock scene, not a prior profile or unrelated image.
 const engine=await page.evaluate(scope=>{const t=window.__mythwroughtTest,p=t?.fourBiomeProfile();return {seed:p?.seed,generator:p?.generator,saveLease:Boolean(t?.ordinarySettlementStatus().saveLease),online:navigator.onLine};},identity.scope);
 assert.deepEqual([engine.seed,engine.generator,engine.saveLease,engine.online],[identity.scope.seed,identity.scope.generator,true,false],'Wrong installed offline scene for bakery exterior');
 for(const [i,v] of plan.views.entries()){
  if(retained.has(i)){const q=retained.get(i);await writeFile(file(q.observation.imageName),q.imageBytes,{flag:'wx'});await writeFile(file('exterior-'+i+'-view-observation.json'),q.observationBytes,{flag:'wx'});captured.push({...q.observation,retainedObservationSha256:q.observationSha256});continue;}
  await page.evaluate(()=>window.__mythwroughtTest.startCivVisualWitness());
  try{
   const prior=await page.evaluate(()=>window.__mythwroughtTest.civVisualWitnessFrame()),priorFrame=prior?.frame??0;
   await page.evaluate(({seat,target})=>{const t=window.__mythwroughtTest;t.teleportCave(...seat);t.aimAt(...target.map(x=>x-.5));},v);
   const window=visualProgressWindow(clock());let frame,witness,streak=0,lastFrame=-1,sustained=[];
   while(clock()<window.deadline){frame=await page.evaluate(()=>window.__mythwroughtTest.civVisualWitnessFrame());witness=visualFrameHandoff(rows,frame,{target:v.target,priorFrame});if(actualViewReady(frame,witness,v,rows,plan.aspect)){if(frame.frame>lastFrame){streak++;lastFrame=frame.frame;sustained.push(frame);}if(streak>=4)break;}else{streak=0;lastFrame=-1;sustained=[];}window.observe(witness,clock());await page.waitForTimeout(150);}
   if(streak<4||!actualViewReady(frame,witness,v,rows,plan.aspect))await writeFile(file('exterior-'+i+'-refused-witness.json'),JSON.stringify({schema:'mythwrought.bakery-exterior-view-observation.v1',...identity,view:v,priorFrame,frame,witness,ready:false,candidateOnly:true,admitted:false,verified:false},null,2)+'\n',{flag:'wx'});
   assert(streak>=4&&actualViewReady(frame,witness,v,rows,plan.aspect),'Warm bakery exterior did not draw exact requested owner view '+v.label);
   const faults=await page.evaluate(()=>window.__mythwroughtTest.gpuUploadFaults());assert.deepEqual(faults,[]);
   const imageName='exterior-'+i+'.png',bytes=await page.locator('#scene').screenshot({path:file(imageName)});assert(bytes.length>1000&&Buffer.from(bytes).subarray(0,8).toString('hex')==='89504e470d0a1a0a','Actual PNG missing');
   const observation={label:v.label,seat:v.seat,target:v.target,frame,priorFrame,witness,sustained,faults,imageName,imageSha256:sha(bytes),ready:true};
   captured.push(observation);
   await writeFile(file('exterior-'+i+'-view-observation.json'),JSON.stringify({schema:'mythwrought.bakery-exterior-view-observation.v1',...identity,observation,candidateOnly:true,admitted:false,verified:false},null,2)+'\n',{flag:'wx'});
  }finally{await page.evaluate(()=>window.__mythwroughtTest.stopCivVisualWitness());}
 }
 // Images are candidate-only until root direct review; no authority is granted.
 const union=qualifyVisualViews(rows,captured.map(c=>({...c,review:{accepted:true}})),{coverageMode:'complete-union'});assert(union.ok&&!union.uncovered.length);assert.deepEqual(union.owners,owners);
 const receipt={schema:'mythwrought.bakery-warm-exterior-candidate.v1',...identity,installed:true,verified:false,jobReady:false,admitted:false,candidateOnly:true,visualOnly:true,workdayReplayed:false,saveInvoked:false,tradeInvoked:false,visualUnion:{...union,captured},retainedObservations:[...retained.values()].map(v=>({index:v.index,observationSha256:v.observationSha256,imageSha256:v.imageSha256})),imageReviewPending:true,wallSeconds:(clock()-started)/1000};
 const raw=JSON.stringify(receipt,null,2)+'\n';await writeFile(file('visual-report.json'),raw,{flag:'wx'});return {receipt,sha256:sha(raw)};
}
