import {yardLocalProfiles} from '../../src/civilization/yard-local-bearing-pins-v2.mjs';
import{exactNaturalPosting}from'./civ-prestige-camera-readiness-DOT.mjs';
import{insetPilotFor,insetPilotSource}from'../../src/civilization/inset-mason-pilot.mjs';import{verifyManual14ExpandedDocument,MANUAL14_EXPANDED_FORMAT}from'../../src/builder-assets/manual14-expanded-documents.mjs';import{resolveHearthCell}from'../../src/civilization/hearth-materializer.mjs';
// Developer-only installed qualification helper. No preview, global cap, world edit, trade or save operation.
import assert from'node:assert/strict';import{writeFile}from'node:fs/promises';import{verifyMaterialActorFrame}from'./civ-material-actor-visibility.mjs';import{createHash}from'node:crypto';import{physicalRegionAt}from'../../src/world-height.mjs';import{originalModuleStaticPlacements}from'../../src/civilization/settlement-materializer.mjs';import{resolveManualFivePackAsset,manualFivePackVariants}from'../../src/builder-assets/manual-five-pack.mjs';import{visualFrameHandoff}from'./civ-prestige-visual-handoff.mjs';import{raycast}from'../../src/voxel.mjs';import{stockCamera,predictStockView}from'./civ-prestige-visual-views.mjs';import{veilreachProductionVP}from'../../src/veilreach/native-volume-appearance.mjs';import{veilreachSideFrustum,veilreachOutsideSideFrustum}from'../../src/veilreach/native-volume-frustum.mjs';import{measureOwnedCanvas,verifyCapturedCanvasRaster}from'./civ-owned-canvas-raster.mjs';import{inspectShopRestoreSample}from'./civ-shop-whole-preview-restore.mjs';const sha=b=>createHash('sha256').update(b).digest('hex'),hash=x=>sha(JSON.stringify(x)),eq=assert.deepStrictEqual,key=a=>a.join(','),coordinate=a=>Array.isArray(a)&&a.length===3&&a.every(Number.isSafeInteger);
const bank=(stage,k,field)=>{const rows=JSON.parse(stage.staged[k][0])[field];assert(Array.isArray(rows));const m=new Map();for(const x of rows){const at=Array.isArray(x)?x.slice(0,3):x.at;assert(coordinate(at)&&!m.has(key(at)));m.set(key(at),x);}return m;};
export function verifySourceManual14Orientation(cell,q){const shape=resolveHearthCell(cell);assert(q&&q.asset===cell.asset&&q.numericId===shape.numericId&&q.orientation===shape.orientation&&(q.variant??null)===shape.variant,'Exact source stock Manual14 asset/ID/variant/orientation mismatch');const actual=resolveManualFivePackAsset(cell.asset,{numericId:q.numericId,orientation:q.orientation,variant:q.variant??null});assert.equal(actual.numericId,shape.numericId);return{orientation:shape.orientation,numericId:shape.numericId,variant:shape.variant};}
const authenticatedExpandedRows=new WeakMap();const expandedBinding=(blueprint,plot,stage)=>hash({source:hash(blueprint),plot,scope:[stage.site,stage.seed,stage.generator],manual:sha(stage.staged.manual14[0])}); export async function deriveInsetMaterialInteriorScope({blueprint,plot,stage,scope,resolveSource}){const insetPilot=insetPilotFor(plot);assert(insetPilot);assert.deepEqual([plot.canonicalId,plot.sourceVersion,plot.turns],[insetPilot.canonicalId,insetPilot.sourceVersion,0]);const view=await verifyManual14ExpandedDocument(stage.staged.manual14[0],scope,resolveSource);assert.equal(view.sources.length,1);const [ref]=view.sources;assert.deepEqual([ref.canonicalId,ref.sourceVersion,ref.recipeSha256,ref.origin,ref.turns,ref.count],[insetPilot.canonicalId,insetPilot.sourceVersion,insetPilot.sourceVersion,plot.origin,0,insetPilot.manualRows]);const r=await resolveSource(ref),m=new Map;assert.equal(r.rows.length,view.count);for(const row of r.rows){assert.deepEqual(view.readRow(row.at),row);assert(!m.has(row.at.join()));m.set(row.at.join(),row);}authenticatedExpandedRows.set(m,expandedBinding(blueprint,plot,stage));return deriveMaterialInteriorScope({blueprint,plot,stage,expandedManual:m});} export function deriveMaterialInteriorScope({blueprint,plot,stage,expandedManual}){eq(hash(blueprint),plot.sourceVersion);assert(plot.turns===0&&coordinate(plot.origin)&&stage.plots.length===1);eq(stage.plots[0],plot);const roles=new Map();for(const m of blueprint.modules)for(const c of m.cells){const k=key(c.slice(0,3));assert(!roles.has(k)||roles.get(k)===m.role,'Ambiguous source role at exact cell');roles.set(k,m.role);}const rows=originalModuleStaticPlacements(blueprint,plot.sourceVersion).map(x=>({...x,role:roles.get(key(x.at)),at:x.at.map((n,i)=>n+plot.origin[i])}));assert(rows.length>0&&new Set(rows.map(x=>key(x.at))).size===rows.length);for(const x of rows)assert(physicalRegionAt(...x.at));const shell=rows.filter(x=>['wall','roof','rafter','entry-frame','timber-pier','support-pier','roof-purlin'].includes(x.role));assert(shell.some(x=>x.role==='wall')&&shell.some(x=>x.role==='roof'),'Exact source shell unavailable');const base=bank(stage,'base','edits'),pack2=bank(stage,'pack2','cells'),pack3=stage.staged.pack3?.[0]?bank(stage,'pack3','entries'):(assert(plot.canonicalId==='r3:lumberyard:desert:medium:3'&&plot.sourceVersion==='2a26dd73d4887800567ac45dff143cdb74ff7dedadf48d7775808e1704282009'&&!rows.some(r=>r.asset.startsWith('pack3:')),'Missing expected Pack3 storage'),new Map()),manual=expandedManual?(assert(authenticatedExpandedRows.get(expandedManual)===expandedBinding(blueprint,plot,stage)),expandedManual):bank(stage,'manual14','entries');const physical=[];for(const x of shell){const k=key(x.at),asset=x.asset,owner=physicalRegionAt(...x.at).key;let orientation=x.orientation??0,kind,numericId,variant=null,q;if(asset.startsWith('pack3:')){q=pack3.get(k);assert(q&&q.asset===asset&&q.orientation===orientation);numericId=resolveManualFivePackAsset(asset,{orientation}).numericId;kind='pack3';}else if(asset.startsWith('pack2:')){q=pack2.get(k);numericId=resolveManualFivePackAsset(asset,{orientation}).numericId;assert(q&&q[3]===numericId&&q[4]?.id===numericId);kind='block';}else if(manual.has(k)){q=manual.get(k);const exact=verifySourceManual14Orientation(x,q);orientation=exact.orientation;numericId=exact.numericId;variant=exact.variant;kind='manual14';}else{q=base.get(k);assert(q&&manualFivePackVariants(asset).some(v=>v.numericId===q[3]));numericId=q[3];kind='block';}physical.push({at:x.at,role:x.role,owner,asset,kind,numericId,orientation,variant});}return {schema:'mythwrought.material-interior-source-scope.v1',sourceVersion:plot.sourceVersion,plot,rows,rowsSha256:hash(rows),physical,physicalSha256:hash(physical),owners:[...new Set(rows.map(x=>physicalRegionAt(...x.at).key))].sort(),authority:false};}

// Exact generic v2 receiver: page-only and source-reference banks are
// authentic only when every logical row equals this one mounted stock source.
// Legacy v1 and exact inset-pilot handling retain their existing gates.
export async function deriveAuthenticatedMaterialInteriorScope({blueprint,plot,stage,scope,resolveSource}){
 assert(stage.plots.length===1&&plot.turns===0&&coordinate(plot.origin));
 eq(stage.plots[0],plot);eq(hash(blueprint),plot.sourceVersion);
 eq([stage.site,stage.seed,stage.generator],[scope.site,scope.seed,scope.generator]);
 const raw=stage.staged.manual14[0],format=JSON.parse(raw)?.state?.format;
 if(format!==MANUAL14_EXPANDED_FORMAT)return deriveMaterialInteriorScope({blueprint,plot,stage});
 if(insetPilotSource(plot))return deriveInsetMaterialInteriorScope({blueprint,plot,stage,scope,resolveSource});
 assert(typeof resolveSource==='function','Exact registered stock Manual14 source resolver required');
 const yard=plot.canonicalId==='r3:lumberyard:desert:medium:3'&&plot.sourceVersion==='2a26dd73d4887800567ac45dff143cdb74ff7dedadf48d7775808e1704282009'?yardLocalProfiles.find(p=>p.canonicalId===plot.canonicalId&&p.sourceVersion===plot.sourceVersion&&p.placementContractSha256==='bdfc830823a1e21e762bf60636befd259e32c5e969755945253d2f9cb646ff4f'&&p.profileSha256==='51fffbe5e369a6e1e6383bf292a071c340c7639973b7f3e9864ba19fc767f525'&&p.manualRows===3993):null;
 const sourceRef={canonicalId:plot.canonicalId,sourceVersion:plot.sourceVersion,recipeSha256:yard?.profileSha256??plot.sourceVersion,origin:plot.origin,turns:plot.turns,...(yard?{count:yard.manualRows}:{})};
 const expected=new Map();
 for(const cell of originalModuleStaticPlacements(blueprint,plot.sourceVersion).filter(x=>/^pack[14]:/.test(x.asset))){
  const shape=resolveHearthCell(cell),at=cell.at.map((n,i)=>n+plot.origin[i]),row={asset:cell.asset,numericId:shape.numericId,at,orientation:shape.orientation,...(shape.variant!==null&&{variant:shape.variant}),...(cell.supportAt&&{supportAt:cell.supportAt.map((n,i)=>n+plot.origin[i])})};
  assert(coordinate(at)&&physicalRegionAt(...at)&&!expected.has(key(at)),'Duplicate or invalid source-local Manual14 cell');expected.set(key(at),row);
 }
 assert(expected.size>0,'No exact authored stock Manual14 rows');
 const checkResolved=async ref=>{
  eq([ref.canonicalId,ref.sourceVersion,ref.recipeSha256,ref.origin,ref.turns],[sourceRef.canonicalId,sourceRef.sourceVersion,sourceRef.recipeSha256,sourceRef.origin,sourceRef.turns]);
  const r=await resolveSource(ref);assert(r?.recipeBytes&&Array.isArray(r.rows));eq(sha(r.recipeBytes),sourceRef.recipeSha256);if(yard)eq(expected.size,yard.manualRows);eq(r.rows.length,expected.size);
  const seen=new Set;for(const row of r.rows){const k=key(row.at);assert(expected.has(k)&&!seen.has(k),'Resolver row is foreign or duplicate');eq(row,expected.get(k));seen.add(k);}return r;
 };
 // Authenticate registered source even for pages-only encoding.
 await checkResolved(sourceRef);
 const view=await verifyManual14ExpandedDocument(raw,scope,async ref=>{eq(ref.count,expected.size);return checkResolved(ref);});
 assert(view.sources.length<=1&&view.count===expected.size,'Unexpected expanded source/page row count');
 if(view.sources.length)eq([view.sources[0].canonicalId,view.sources[0].sourceVersion,view.sources[0].recipeSha256,view.sources[0].origin,view.sources[0].turns,view.sources[0].count],[sourceRef.canonicalId,sourceRef.sourceVersion,sourceRef.recipeSha256,sourceRef.origin,sourceRef.turns,expected.size]);
 const m=new Map;
 for(const section of view.directory.keys())for(const row of view.readRows(section)){
  const k=key(row.at);assert(expected.has(k)&&!m.has(k),'Expanded Manual14 contains foreign or duplicate source row');eq(row,expected.get(k));eq(view.readRow(row.at),row);m.set(k,row);
 }
 eq(m.size,expected.size);authenticatedExpandedRows.set(m,expandedBinding(blueprint,plot,stage));
 return deriveMaterialInteriorScope({blueprint,plot,stage,expandedManual:m});
}
export function observeMaterialInteriorPhysical(rows){const g=window.__mythwroughtTest;return rows.map(x=>{const at=x.at;if(x.kind==='block')return {at,kind:x.kind,numericId:g.block(...at)};if(x.kind==='pack3'){const r=g.pack3Block(...at);return r&&{at,kind:x.kind,asset:r.asset,numericId:r.id,orientation:r.yaw,variant:null,role:x.role,owner:x.owner};}if(x.kind==='manual14'){const r=g.manual14Block(...at);return r&&{at,kind:x.kind,asset:r.asset,numericId:r.numericId,orientation:r.orientation,variant:r.variant??null,role:x.role,owner:x.owner};}throw Error('Unknown interior material receiver');});}
export function verifyMaterialInteriorPhysical(scope,actual){eq(actual,scope.physical.map(x=>x.kind==='block'?{at:x.at,kind:x.kind,numericId:x.numericId}:x));return true;}
export function verifyMaterialInteriorRayScope(scope,proof){assert(proof.authority===false&&!proof.actualDrawProved&&proof.source===scope.sourceVersion&&proof.sourceRows===scope.rows.length&&proof.prediction.ineligible.length===0);assert((coordinate(proof.seat)||insetPilotSource(scope.plot)&&scope.sourceVersion===scope.plot.sourceVersion&&proof.seat.length===3&&Number.isSafeInteger(proof.seat[0])&&Number.isSafeInteger(proof.seat[2])&&Number.isSafeInteger(2*proof.seat[1]))&&Array.isArray(proof.target)&&proof.target.length===3&&proof.target.every(Number.isFinite)&&Number.isFinite(proof.aspect)&&proof.aspect>0);const planes=veilreachSideFrustum(veilreachProductionVP(stockCamera(proof.seat,proof.target,proof.aspect).camera)),visible=[...new Set(scope.rows.filter(({at:[x,y,z]})=>!veilreachOutsideSideFrustum(planes,[x,y,z,x+1,y+1,z+1])).map(x=>physicalRegionAt(...x.at).key))].sort();eq(proof.prediction.visible,visible);const m=new Map(scope.physical.map(x=>[key(x.at),x]));assert(proof.left.length>0&&proof.right.length>0&&proof.left.every(x=>x.sx<0&&x.sy>=0)&&proof.right.every(x=>x.sx>0&&x.sy>=0));const required=[...proof.left,...proof.right];assert(required.every(x=>proof.samples.some(y=>JSON.stringify(x)===JSON.stringify(y))));for(const ray of required){const x=m.get(key(ray.hit));assert(x&&x.role==='wall'&&x.asset===ray.asset&&x.owner===ray.owner&&proof.prediction.visible.includes(x.owner),'Unknown left/right physical wall ray');}return [...new Set(required.map(x=>x.owner))].sort();}
export function verifyMaterialInteriorFrame(scope,frame,{target,seat,priorFrame,expectedOwners,previewStatus,faults,pack5Pending}){assert(previewStatus?.active===false&&!previewStatus.failure);assert(Array.isArray(faults)&&!faults.length&&pack5Pending===0);const p=frame.pose;assert(p&&p.onGround&&!p.creative&&Math.abs(p.x-seat[0]-.5)<.025&&Math.abs(p.z-seat[2]-.5)<.025&&Math.abs(p.feet-seat[1])<.025);const w=visualFrameHandoff(scope.rows,frame,{target,priorFrame});assert(w.ready&&!w.ineligible.length&&!w.missing.length&&!w.pending.length&&!w.notDrawn.length);const ownerAgreement=verifyInteriorOwnerAgreement(scope.rows,expectedOwners,w.expected,stockCamera(seat,target,frame.camera.aspect).camera,frame.camera,(...at)=>physicalRegionAt(...at)?.key);const normal=inspectShopRestoreSample({status:previewStatus,frame,faults},{priorFrame,lastFrame:priorFrame});assert(normal.fresh);return ownerAgreement.exact?w:{...w,preflightBehindBoth:ownerAgreement.behindBoth};}
/** Same actual actor/raster bracket, never placement or role credit. Natural posting is observed, never forced. */
export function verifyStrictMaterialActorSample(v,expected,lockedCycle){
 const w=v.actorSample?.worker,p=w?.actor?.position,station=expected.station;
 assert(w?.intent===expected.posting&&Array.isArray(p)&&p.length===3&&p.every(Number.isFinite),'Actor not naturally posted');
 assert(Array.isArray(station)&&station.length===3&&station.every(Number.isFinite),'Exact authored station required');
 assert(Math.hypot(p[0]-station[0],p[2]-station[2])<=.18&&Math.abs(p[1]-station[1])<=.025,'Actor left exact serving station');
 assert(Number.isSafeInteger(w.completedCycles)&&w.completedCycles>=expected.minCycle,'Actor cycle predates authenticated Save');
 const cycle=lockedCycle??w.completedCycles;
 assert.equal(w.completedCycles,cycle,'Actor cycle changed inside capture');
 return verifyMaterialActorFrame(v.witness,v.actorSample,{...expected,cycle});
}
export function verifyStrictMaterialActorBracket(samples){
 assert(Array.isArray(samples)&&samples.length===6,'Four stable and two screenshot bracket actor samples required');
 const first=samples[0],before=samples[4],after=samples[5];
 for(let i=0;i<samples.length;i++){
  const a=samples[i];eq([a.workerId,a.actorId,a.cycle,a.registrationRevision,a.placementRevision,a.restored],[first.workerId,first.actorId,first.cycle,first.registrationRevision,first.placementRevision,first.restored]);
  eq(a.camera,first.camera,'Actor or camera changed during actual capture');
  if(i>0)assert(a.frame>=samples[i-1].frame,'Actor sample order reversed');
  if(i>0&&i<4)assert.equal(a.frame,samples[i-1].frame+1,'Actor stable frames not consecutive');
  for(const b of samples.slice(0,i))assert(Math.hypot(...a.position.map((n,k)=>n-b.position[k]))<=.18,'Actor drift exceeded .18 during exact capture');
 }
 return{schema:'mythwrought.material-actor-raster-bracket.v1',authority:false,actualDrawProved:true,opticalPending:true,stableCount:4,preFrame:before.frame,postFrame:after.frame,samples};
}
export async function captureStrictMaterialInterior(page,{scope,rayProof,target,seat,output,deadlineMs=30000,actorWitness,verifyActorLineOfSight,awaitActorReady}){
 assert(Number.isSafeInteger(deadlineMs)&&deadlineMs>0&&deadlineMs<=30000);
 if(awaitActorReady)assert(actorWitness&&typeof awaitActorReady==='function');if(actorWitness){assert.equal(typeof verifyActorLineOfSight,'function','Exact authenticated stock actor LOS callback required');assert(actorWitness.restored===true&&typeof actorWitness.actorId==='string'&&typeof actorWitness.workerId==='string'&&typeof actorWitness.posting==='string'&&Number.isSafeInteger(actorWitness.minCycle)&&typeof actorWitness.site==='string'&&typeof actorWitness.occupation==='string');assert(Number.isSafeInteger(actorWitness.registrationRevision)&&Number.isSafeInteger(actorWitness.placementRevision));}
 eq([target,seat],[rayProof.target,rayProof.seat]);const rayOwners=verifyMaterialInteriorRayScope(scope,rayProof),expectedOwners=rayProof.prediction.visible,result={schema:'mythwrought.material-normal-interior-actual.v1',authority:false,sourceVersion:scope.sourceVersion,plot:scope.plot,sourceRows:scope.rows.length,sourceRowsSha256:scope.rowsSha256,shellPhysicalSha256:scope.physicalSha256,rayOwners,expectedOwners,target,seat,normalStockOnly:true,ready:false,wholeExterior:false,rootDirectReviewPending:true,stable:[],samples:[]};let stable=[],last=-1;
 result.beforePhysical=await page.evaluate(observeMaterialInteriorPhysical,scope.physical);verifyMaterialInteriorPhysical(scope,result.beforePhysical);
 await page.evaluate(t=>window.__mythwroughtTest.aimAtStagedPoint(...t),target);await page.evaluate(()=>window.__mythwroughtTest.startCivVisualWitness());
 try{
  const prior=(await page.evaluate(()=>window.__mythwroughtTest.civVisualWitnessFrame()))?.frame??0;result.priorFrame=prior;if(awaitActorReady){let frames=[],lastReady=-1;const readyDeadline=Date.now()+20000;while(Date.now()<readyDeadline){const batch=await page.evaluate(measureOwnedCanvas,{actorWitness,materialActorBatch:true});for(const v of batch){const f=v.witness;if(!f||f.frame<=lastReady)continue;try{if(frames.length&&f.frame!==frames.at(-1)+1)frames=[];verifyMaterialInteriorFrame(scope,f,{target,seat,priorFrame:prior,expectedOwners,previewStatus:v.previewStatus,faults:v.faults,pack5Pending:v.pack5Pending});frames.push(f.frame);}catch(e){frames=[];result.preActorResidentRefusal=String(e.message??e);}lastReady=f.frame;if(frames.length>=4)break;}if(frames.length>=4)break;}result.preActorResidentFrames=frames;assert(frames.length>=4,'Exact stock camera not resident before natural actor wait: '+String(result.preActorResidentRefusal??'no fresh ready frames'));result.awaitedNaturalPosting=await awaitActorReady();assert(result.awaitedNaturalPosting?.ready===true&&exactNaturalPosting(result.awaitedNaturalPosting.worker,actorWitness),'Exact fresh actor posting callback refused');}const started=Date.now(),read=()=>actorWitness?page.evaluate(measureOwnedCanvas,{actorWitness,materialActorBatch:true}):page.evaluate(async()=>{const out=[];for(let i=0;i<8;i++){await new Promise(requestAnimationFrame);const g=window.__mythwroughtTest,c=document.querySelector('#scene');out.push({frame:g.civVisualWitnessFrame(),previewStatus:g.wholeSourcePreviewStatus(),faults:g.gpuUploadFaults(),pack5Pending:Number(c.dataset.pack5PendingPages)});}return out;});
  const checked=v=>{const f=actorWitness?v.witness:v.frame,witness=verifyMaterialInteriorFrame(scope,f,{target,seat,priorFrame:prior,expectedOwners,previewStatus:v.previewStatus,faults:v.faults,pack5Pending:v.pack5Pending});const actor=actorWitness?verifyStrictMaterialActorSample(v,actorWitness,stable[0]?.actor?.cycle):null;return{...v,frame:f,witness,...(actor?{actor}:{} )};};
  const locator=page.locator('#scene');
  while(Date.now()-started<deadlineMs){
   for(const v of await read()){const f=actorWitness?v.witness:v.frame;if(!f||f.frame<=last)continue;last=f.frame;
    try{if(stable.length&&last!==stable.at(-1).frame.frame+1)stable=[];const x=checked(v);if(actorWitness&&stable.length)eq(x.actor.camera,stable[0].actor.camera);stable.push(x);result.samples.push({frame:last,ready:true});if(stable.length===4)break;}catch(e){stable=[];result.samples.push({frame:last,ready:false,reason:e.message,...(e.message.includes('25-owner')?{stockSelection:{wanted:(actorWitness?v.witness:v.frame)?.wanted,resident:(actorWitness?v.witness:v.frame)?.resident,pending:(actorWitness?v.witness:v.frame)?.pending,normalStockHeightSelection:(actorWitness?v.witness:v.frame)?.normalStockHeightSelection}}:{})});}
   }
   if(stable.length!==4)continue;
   result.stable=stable;
   try{
    const beforeLocator=await locator.boundingBox(),before=await page.evaluate(measureOwnedCanvas,actorWitness?{actorWitness}:undefined),beforeActor=actorWitness?verifyStrictMaterialActorSample(before,actorWitness,stable[0].actor.cycle):null;
    const png=await locator.screenshot({...(actorWitness?{}:{path:output}),scale:'css',timeout:10000}),after=await page.evaluate(measureOwnedCanvas,actorWitness?{actorWitness}:undefined),afterActor=actorWitness?verifyStrictMaterialActorSample(after,actorWitness,stable[0].actor.cycle):null,afterLocator=await locator.boundingBox();
    const raster=verifyCapturedCanvasRaster(png,before,after,beforeLocator,afterLocator,before.drawing),status=await page.evaluate(()=>({previewStatus:window.__mythwroughtTest.wholeSourcePreviewStatus(),faults:window.__mythwroughtTest.gpuUploadFaults(),pack5Pending:Number(document.querySelector('#scene').dataset.pack5PendingPages)}));
    for(const f of[before.witness,after.witness]){assert(f.frame>=stable.at(-1).frame.frame);verifyMaterialInteriorFrame(scope,f,{target,seat,priorFrame:prior,expectedOwners,...status});}eq(before.witness.camera,after.witness.camera);eq(before.witness.pose,after.witness.pose);
    if(actorWitness){for(const v of[before,after])verifyMaterialInteriorFrame(scope,v.witness,{target,seat,priorFrame:prior,expectedOwners,previewStatus:v.previewStatus,faults:v.faults,pack5Pending:v.pack5Pending});result.actorBracket=verifyStrictMaterialActorBracket([...stable.map(x=>x.actor),beforeActor,afterActor]);result.actorBefore=before.actorSample;result.actorAfter=after.actorSample;}
    result.afterPhysical=await page.evaluate(observeMaterialInteriorPhysical,scope.physical);verifyMaterialInteriorPhysical(scope,result.afterPhysical);
    if(actorWitness){result.actorOptical=await verifyActorLineOfSight(result.actorBracket.samples);assert(result.actorOptical?.clear===true,'Exact mounted stock actor optical lines refused');result.actorBracket.opticalPending=false;await writeFile(output,png,{flag:'wx'});}
    result.imageSha256=sha(png);result.raster=raster;result.beforeCanvas=before;result.afterCanvas=after;result.beforeLocator=beforeLocator;result.afterLocator=afterLocator;result.ready=true;return result;
   }catch(e){if(!actorWitness)throw e;result.samples.push({frame:last,ready:false,reason:'capture-bracket:'+e.message});stable=[];}
  }
  assert.fail('Actual normal interior/actor failed to settle: '+JSON.stringify(result.samples.slice(-12)));
 }catch(error){result.ready=false;result.holdReason=String(error.message??error);return result;}finally{await page.evaluate(()=>window.__mythwroughtTest.stopCivVisualWitness()).catch(()=>{});}
}
// Reopen the authenticated native stock bank for the exact original customer camera.
export function deriveMaterialInteriorRayProof(world,scope,{seat,target,aspect}){
 const cam=stockCamera(seat,target,aspect).camera,by=new Map(scope.rows.map(x=>[key(x.at),x])),samples=[];
 for(const sy of[-.6,-.4,-.2,0,.2,.4,.6])for(const sx of[-.85,-.65,-.45,-.25,.25,.45,.65,.85]){
  const dir=cam.forward.map((n,i)=>n+cam.right[i]*sx*cam.tan*cam.aspect+cam.up[i]*sy*cam.tan),hit=raycast(world,cam.eye,dir,40),row=hit&&by.get(key(hit.hit));
  samples.push({sx,sy,hit:hit?.hit??null,role:row?.role??null,asset:row?.asset??null,owner:row?physicalRegionAt(...row.at).key:null,distance:hit?.distance??null});
 }
 const proof={schema:'mythwrought.material-stock-counter-ray-preflight.v1',authority:false,actualDrawProved:false,source:scope.sourceVersion,sourceRows:scope.rows.length,seat,target,aspect,prediction:predictStockView(world,scope.rows,{seat,target,aspect}),samples,left:samples.filter(s=>s.sx<0&&s.sy>=0&&s.role==='wall'),right:samples.filter(s=>s.sx>0&&s.sy>=0&&s.role==='wall')};verifyMaterialInteriorRayScope(scope,proof);return proof;
}



// Only an equality disagreement can be diagnosed here. Existing physical/actor and actual
// ready/ineligible/missing/pending/notDrawn checks must have already passed independently.
export function verifyInteriorOwnerAgreement(rows,planned,observed,plannedCamera,actualCamera,ownerAt){
  const canonical=a=>Array.isArray(a)&&a.every(x=>typeof x==='string')&&new Set(a).size===a.length&&a.every((x,i)=>i===0||a[i-1]<x);
  assert(canonical(planned)&&canonical(observed));
  if(planned.length===observed.length&&planned.every((x,i)=>x===observed[i]))return {exact:true,behindBoth:[]};
  const valid=c=>Array.isArray(c?.eye)&&c.eye.length===3&&c.eye.every(Number.isFinite)&&Array.isArray(c.forward)&&c.forward.length===3&&c.forward.every(Number.isFinite)&&Math.abs(Math.hypot(...c.forward)-1)<1e-6;
  assert(valid(plannedCamera)&&valid(actualCamera)&&typeof ownerAt==='function');
  const a=new Set(planned),b=new Set(observed),delta=[...new Set([...planned,...observed])].filter(k=>a.has(k)!==b.has(k)).sort();
  assert(delta.length>0);const bins=new Map(delta.map(k=>[k,[]]));
  for(const row of rows){const at=row.at;assert(Array.isArray(at)&&at.length===3&&at.every(Number.isSafeInteger));const k=ownerAt(...at);if(bins.has(k))bins.get(k).push(at);}
  const behind=(at,c)=>c.forward.reduce((n,v,i)=>n+v*(at[i]+(v>=0?1:0)-c.eye[i]),0)< -1;
  for(const [k,cells] of bins)assert(cells.length&&cells.every(at=>behind(at,plannedCamera)&&behind(at,actualCamera)),`Actual/predicted owner disagreement contains potentially visible source ${k}`);
  return {exact:false,behindBoth:delta};
}
