import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {collides,raycast} from '../../src/voxel.mjs';
import {sourceOwnerKeys,stockCamera,qualifyVisualViews} from '../../tests/helpers/civ-prestige-visual-views.mjs';
import {visualFrameHandoff} from '../../tests/helpers/civ-prestige-visual-handoff.mjs';
import {visualProgressWindow} from '../../tests/helpers/civ-prestige-visual-progress.mjs';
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
/** Exact paved native world preflight, before any browser; no seat may be unsupported or aimed through terrain. */
export function validateBakeryWarmExteriorSeats(world,{plan,rows}){
 const cells=new Set(rows.map(q=>q.at.join()));
 for(const v of plan.views){const [x,y,z]=v.seat;assert(!collides(world,x+.5,y+.01,z+.5)&&collides(world,x+.5,y-.04,z+.5),'Exterior seat is not clear grounded terrain');
  const {camera}=stockCamera(v.seat,v.target,plan.aspect),direction=v.target.map((n,j)=>n-camera.eye[j]),hit=raycast(world,camera.eye,direction,Math.hypot(...direction));
  assert(hit&&cells.has(hit.hit.join()),'Exterior camera sight does not touch exact source first');
 }
 return true;
}
/** Actual mounted browser-only evidence. Neither this function nor its receipt invokes Save, trade or a job. */
export async function captureBakeryWarmExterior(page,checked,identity,{file,writeFile,clock=()=>Date.now()}){
 const {plan,rows,owners}=checked,started=clock(),captured=[];await page.setViewportSize({width:932,height:520});
 // Prove this is the actual installed stock scene, not a prior profile or unrelated image.
 const engine=await page.evaluate(scope=>{const t=window.__mythwroughtTest,p=t?.fourBiomeProfile();return {seed:p?.seed,generator:p?.generator,saveLease:Boolean(t?.ordinarySettlementStatus().saveLease),online:navigator.onLine};},identity.scope);
 assert.deepEqual([engine.seed,engine.generator,engine.saveLease,engine.online],[identity.scope.seed,identity.scope.generator,true,false],'Wrong installed offline scene for bakery exterior');
 for(const [i,v] of plan.views.entries()){
  await page.evaluate(()=>window.__mythwroughtTest.startCivVisualWitness());
  try{
   const prior=await page.evaluate(()=>window.__mythwroughtTest.civVisualWitnessFrame()),priorFrame=prior?.frame??0;
   await page.evaluate(({seat,target})=>{const t=window.__mythwroughtTest;t.teleportCave(...seat);t.aimAt(...target.map(x=>x-.5));},v);
   const window=visualProgressWindow(Date.now());let frame,witness;
   while(Date.now()<window.deadline){frame=await page.evaluate(()=>window.__mythwroughtTest.civVisualWitnessFrame());witness=visualFrameHandoff(rows,frame,{target:v.target,priorFrame});if(accepted(witness))break;window.observe(witness,Date.now());await page.waitForTimeout(150);}
   assert(accepted(witness),'Warm bakery exterior did not draw exact owner view '+v.label);
   const faults=await page.evaluate(()=>window.__mythwroughtTest.gpuUploadFaults());assert.deepEqual(faults,[]);
   const imageName='exterior-'+i+'.png',bytes=await page.locator('#scene').screenshot({path:file(imageName)});assert(bytes.length>1000&&Buffer.from(bytes).subarray(0,8).toString('hex')==='89504e470d0a1a0a','Actual PNG missing');
   captured.push({label:v.label,seat:v.seat,target:v.target,frame,priorFrame,witness,faults,imageName,imageSha256:sha(bytes),ready:true});
  }finally{await page.evaluate(()=>window.__mythwroughtTest.stopCivVisualWitness());}
 }
 // Images are candidate-only until root direct review; no authority is granted.
 const union=qualifyVisualViews(rows,captured.map(c=>({...c,review:{accepted:true}})),{coverageMode:'complete-union'});assert(union.ok&&!union.uncovered.length);assert.deepEqual(union.owners,owners);
 const receipt={schema:'mythwrought.bakery-warm-exterior-candidate.v1',...identity,installed:true,verified:false,jobReady:false,admitted:false,candidateOnly:true,visualOnly:true,workdayReplayed:false,saveInvoked:false,tradeInvoked:false,visualUnion:{...union,captured},imageReviewPending:true,wallSeconds:(clock()-started)/1000};
 const raw=JSON.stringify(receipt,null,2)+'\n';await writeFile(file('visual-report.json'),raw,{flag:'wx'});return {receipt,sha256:sha(raw)};
}
