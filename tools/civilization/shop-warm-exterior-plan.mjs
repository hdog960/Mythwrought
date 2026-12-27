import assert from'node:assert/strict';
import{createHash}from'node:crypto';
import{generalStoreSources}from'../../src/civilization/original-general-store.mjs';
import{collides,raycast}from'../../src/voxel.mjs';
import{sourceOwnerKeys,stockCamera,qualifyVisualViews}from'../../tests/helpers/civ-prestige-visual-views.mjs';
import{visualFrameHandoff}from'../../tests/helpers/civ-prestige-visual-handoff.mjs';
import{visualProgressWindow}from'../../tests/helpers/civ-prestige-visual-progress.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex'),hash=v=>sha(JSON.stringify(v)),hex=/^[a-f0-9]{64}$/,vec=(v,int=false)=>Array.isArray(v)&&v.length===3&&v.every(int?Number.isSafeInteger:Number.isFinite);
export function shopExteriorArguments(args){const out={preflight:false,exteriorPlanPath:null};for(const a of args){if(a==='--preflight'){assert(!out.preflight,'Repeated preflight');out.preflight=true;}else if(a.startsWith('--exterior-plan=')){assert(!out.exteriorPlanPath&&a.length>'--exterior-plan='.length,'Repeated or missing exterior plan');out.exteriorPlanPath=a.slice('--exterior-plan='.length);}else throw Error('Unknown shop runner option '+a);}return out;}
export function validateShopWarmExteriorPlan(plan,{scope,plot,blueprint,manifestSha256,pairSha256,nativeReportSha256}){
 const source=generalStoreSources.find(s=>s.canonicalId===plot.canonicalId&&s.sourceVersion===plot.sourceVersion);assert(source&&plot.turns===0,'Unregistered exact merchant source');const payload=source.payloadSha256??source.sourceVersion;
 for(const h of [manifestSha256,pairSha256,nativeReportSha256,plot.sourceVersion,payload])assert.match(h,hex);
 assert.equal(plan.schema,'mythwrought.shop-warm-exterior-plan.v1');assert.deepEqual([plan.scope,plan.plot,plan.sourceVersion,plan.sourcePayloadSha256,plan.manifestSha256,plan.pairSha256,plan.nativeReportSha256],[scope,plot,plot.sourceVersion,payload,manifestSha256,pairSha256,nativeReportSha256],'Exterior plan identity or seal changed');
 assert.equal(blueprint.id,plot.canonicalId);assert.equal(hash(blueprint),payload,'Exterior source payload changed');assert.equal(plan.aspect,596/459);assert(['strict','complete-union'].includes(plan.coverageMode));
 const [x,y,z]=plot.origin,rows=blueprint.voxels.map(q=>({at:[x+q.x,y+q.y,z+q.z]})),owners=sourceOwnerKeys(rows),covered=new Set(),labels=new Set();
 assert.deepEqual(plan.owners,owners);assert.deepEqual(plan.uncovered,[]);assert(plan.views?.length>0&&plan.views.length<=6);
 for(const v of plan.views){assert(typeof v.label==='string'&&v.label&&!labels.has(v.label)&&vec(v.seat,true)&&vec(v.target));labels.add(v.label);assert(v.seat[0]<x||v.seat[0]>=x+blueprint.extents.x||v.seat[2]<z||v.seat[2]>=z+blueprint.extents.z,'Exterior seat inside exact source');assert(v.countable?.length>0&&new Set(v.countable).size===v.countable.length&&v.countable.every(k=>owners.includes(k)));for(const k of v.countable)covered.add(k);}
 assert(owners.every(k=>covered.has(k)),'Incomplete predicted source owner union');return {plan,rows,owners};
}
export function validateShopWarmExteriorSeats(world,{plan,rows}){const cells=new Set(rows.map(q=>q.at.join()));for(const v of plan.views){const [x,y,z]=v.seat;assert(!collides(world,x+.5,y+.01,z+.5)&&collides(world,x+.5,y-.04,z+.5),'Exterior seat not clear grounded terrain');const {camera}=stockCamera(v.seat,v.target,plan.aspect),direction=v.target.map((n,i)=>n-camera.eye[i]),hit=raycast(world,camera.eye,direction,Math.hypot(...direction));assert(hit&&cells.has(hit.hit.join()),'Exterior camera first sight not exact source');}return true;}
export function shopWarmFrameReady(witness,coverageMode){return witness?.ready||(coverageMode==='complete-union'&&witness?.reason==='camera-selection'&&witness.legal&&witness.aimed&&witness.fresh&&witness.healthy&&witness.expected.length>0&&!witness.missing.length&&!witness.pending.length&&!witness.notDrawn.length);}
// A visual-only warm session is not a cold-recovery receipt. Chromium may still report navigator.onLine=true after the stock SW-backed installed navigation. Preserve that observation without treating it as offline proof.
export function assertShopWarmVisualEngine(engine,{scope}){assert.deepEqual([engine?.seed,engine?.generator,engine?.saveLease],[scope.seed,scope.generator,true]);assert.equal(typeof engine.online,'boolean');return true;}
export async function captureShopWarmExterior(page,checked,identity,{file,writeFile,clock=()=>Date.now()}){
 const {plan,rows,owners}=checked,started=clock(),captured=[],engine=await page.evaluate(()=>{const t=window.__mythwroughtTest,p=t?.fourBiomeProfile();return {seed:p?.seed,generator:p?.generator,saveLease:Boolean(t?.ordinarySettlementStatus().saveLease),online:navigator.onLine};});assertShopWarmVisualEngine(engine,identity);
 for(const [i,v]of plan.views.entries()){await page.evaluate(()=>window.__mythwroughtTest.startCivVisualWitness());try{const priorFrame=(await page.evaluate(()=>window.__mythwroughtTest.civVisualWitnessFrame()))?.frame??0;await page.evaluate(({seat,target})=>{const t=window.__mythwroughtTest;t.teleportCave(...seat);t.aimAt(...target.map(n=>n-.5));},v);const limit=visualProgressWindow(clock());const sustained=plan.schema==='mythwrought.forge-warm-exterior-plan.v1'?[]:null;
  let frame,witness,streak=0,lastFrame=-1;
  while(clock()<limit.deadline){frame=await page.evaluate(()=>window.__mythwroughtTest.civVisualWitnessFrame());witness=visualFrameHandoff(rows,frame,{target:v.target,priorFrame});if(shopWarmFrameReady(witness,plan.coverageMode)&&(!sustained||!witness.offscreen.length)){
    if(frame.frame>lastFrame){streak++;lastFrame=frame.frame;sustained?.push(frame);}
    if(streak>=4)break;
  }else{streak=0;if(sustained)sustained.length=0;}limit.observe(witness,clock());await page.waitForTimeout(150);}
  assert(streak>=4&&shopWarmFrameReady(witness,plan.coverageMode),'Source exterior not fully drawn '+v.label);const faults=await page.evaluate(()=>window.__mythwroughtTest.gpuUploadFaults());assert.deepEqual(faults,[]);const imageName='source-exterior-'+i+'.png',raw=await page.locator('#scene').screenshot({path:file(imageName)});assert(raw.length>1000&&Buffer.from(raw).subarray(0,8).toString('hex')==='89504e470d0a1a0a');captured.push({label:v.label,seat:v.seat,target:v.target,priorFrame,frame,witness,...(sustained?{sustained}:{}),faults,imageName,imageSha256:sha(raw),ready:true});
 }finally{await page.evaluate(()=>window.__mythwroughtTest.stopCivVisualWitness());}}
 const union=qualifyVisualViews(rows,captured.map(v=>({...v,review:{accepted:true}})),{coverageMode:plan.coverageMode});assert(union.ok&&!union.uncovered.length);assert.deepEqual(union.owners,owners);
 const receipt={schema:'mythwrought.shop-warm-exterior-candidate.v1',...identity,installed:true,verified:false,jobReady:false,admitted:false,candidateOnly:true,visualOnly:true,engine,offlineRecoveryVerified:false,workdayReplayed:false,saveInvoked:false,tradeInvoked:false,visualUnion:{...union,captured},imageReviewPending:true,wallSeconds:(clock()-started)/1000},raw=JSON.stringify(receipt,null,2)+'\n';await writeFile(file('source-visual-report.json'),raw,{flag:'wx'});return{receipt,sha256:sha(raw)};
}
