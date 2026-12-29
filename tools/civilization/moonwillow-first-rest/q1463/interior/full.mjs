// Fresh cold observation, scoped to the two q1463 registered seed sorters.
// Import from the caller's sealed shell or the same stock checkout for offline replay.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync as read,writeFileSync as write} from 'node:fs';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const eq=assert.deepStrictEqual,sha=x=>createHash('sha256').update(typeof x==='string'||Buffer.isBuffer(x)?x:JSON.stringify(x)).digest('hex');
const stock=p=>import(new URL('../../../../../'+p+'.mjs',import.meta.url));
const {buildReviewedHearthOverlay}=await stock('src/civilization/reviewed-hearth-overlay');
const {resolveHearthCell}=await stock('src/civilization/hearth-materializer');
const {BLOCK}=await stock('src/voxel');
const {physicalRegionAt}=await stock('src/world-height');
const {openVillagePlacementStage,consecutiveVillageRoadStages}=await stock('src/civilization/placement-stage');
const {originalSeedSorting}=await stock('src/civilization/original-seed-sorting');
const {V8_STORAGE_PREFIX}=await stock('src/manual-biomes/mountain-v8-isolated-storage');
const {sourceOwnerKeys}=await stock('tests/helpers/civ-prestige-visual-views');
const {visualFrameHandoff,sourceVisualOccupancy}=await stock('tests/helpers/civ-prestige-visual-handoff');
const {witness}=await stock('tools/civilization/sunfen-interior');
const {nearestAuthoredRayHit}=await stock('tools/civilization/worker-interior-visibility-guard');
const {veilreachProductionVP}=await stock('src/veilreach/native-volume-appearance');
const {veilreachSideFrustum,veilreachOutsideSideFrustum}=await stock('src/veilreach/native-volume-frustum');
const {visualProgressWindow}=await stock('tests/helpers/civ-prestige-visual-progress');
const {measureOwnedCanvas,verifyCapturedCanvasRaster,verifyCaptureWitness}=await stock('tests/helpers/civ-owned-canvas-raster');
const {verifyPrestigeQualification}=await stock('tests/helpers/civ-reviewed-offline-stage');
const file='cold-counter.png',observation='cold-interior.json',goSha='604f8bf5faaba06201af2d0ee9e35749d421dbf8b6fb15f2a25eb10ed08d1cf4';
const wallRoles=new Set(['wall','partition','support','window']);
export function mounted(nativeDir){
 const raw=f=>typeof nativeDir==="function"?nativeDir(f):read(join(nativeDir,f)),json=f=>JSON.parse(raw(f));
 const bp=json('original-source.json'),role=json('role.json');
 const pair=json('pair.json'),{placement,paving,scope}=pair;
 assert(consecutiveVillageRoadStages(placement,paving,scope));
 const stage=openVillagePlacementStage(paving,scope).stage,[plot]=stage.plots;
 eq([stage.plots.length,bp.id,sha(raw('original-source.json')),sha(bp),plot.turns],[1,plot.canonicalId,plot.sourceVersion,plot.sourceVersion,0]);
 eq(role,originalSeedSorting.find(v=>v.canonicalId===bp.id&&v.sourceVersion===plot.sourceVersion));
 eq(sha(json('contract.json')),role.placementContractSha256);
 const {staticPlacements}=buildReviewedHearthOverlay(bp,plot.sourceVersion,{});
 eq(staticPlacements,bp.placements);
 const arrival=bp.rooms.find(x=>x.id==='arrival');
 eq([arrival,staticPlacements.length],({
  'desert-sunglass':[{id:'arrival',min:[4,1,31],max:[25,5,48]},8043],
  'enchanted-forest-moonwillow':[{id:'arrival',min:[35,1,11],max:[48,5,30]},18251]
 })[role.key]);
 const rows=staticPlacements.map(c=>{
  const at=c.at.map((n,i)=>n+plot.origin[i]),{asset,role}=c,owner=physicalRegionAt(...at).key;
  if(['live:stone','live:wood'].includes(asset)){
   const id=BLOCK[asset.slice(5).toUpperCase()];
   return {at,role,asset,manual:false,id,numericId:id,owner,boxes:[[0,0,0,1,1,1]]};
  }
  assert(/^pack[234]:/.test(asset));
  const {numericId:id,orientation,variant,selectionBoxes:boxes}=resolveHearthCell(c);
  return {at,role,asset,manual:asset.startsWith('pack4:'),id,orientation,...(variant!=null?{variant}:{}),numericId:id,owner,boxes};
 });
 return {bp,rows,arrival,role,plot,scope,road:stage.road,pack2:stage.staged.pack2[0],pair:sha(raw('pair.json')),expected:[sha(placement),sha(paving)]};
}
export function domainFor(m,camera,quick=false){
 const {arrival,rows,plot}=m;
 const local=veilreachSideFrustum(veilreachProductionVP({...camera,eye:[0,0,0]}));
 const world=veilreachSideFrustum(veilreachProductionVP(camera));
 const projected=[],room=[],included=[];
 for(const r of rows){
  const at=r.at,rel=at.map((x,i)=>x-camera.eye[i]);
  const inside=[0,2].every(i=>at[i]-plot.origin[i]>=arrival.min[i]-1&&at[i]-plot.origin[i]<=arrival.max[i]+1);
  const visible=!veilreachOutsideSideFrustum(local,[...rel,...rel.map(x=>x+1)])||
   world.every(({p})=>p[3]+at.reduce((s,x,i)=>s+p[i]*(x+(p[i]>=0?1.125:-.125)),0)>=0);
  if(inside)room.push(r);
  if(visible)projected.push(r);
  if(visible)included.push(r);
 }
 const rays=[];
 if(!quick)for(const u of [-.92,-.84,-.75,-.65,-.55,-.45,-.35,.35,.45,.55,.65,.75,.84,.92])
  for(const v of [.45,.55,.65,.75,.85,.94,.96,.98,.99,-.45,-.75])rays.push({u,v,hit:nearestAuthoredRayHit(rows,camera,u,v)});
 const walls=included.filter(r=>wallRoles.has(r.role));
 return {rows:included,summary:{arrival,cells:included.length,rows:sha(included),roomCells:room.length,roomOwners:sourceOwnerKeys(room),
  projected:projected.length,projectedOwners:sourceOwnerKeys(projected),wallCells:walls.length,wallOwners:walls.length?sourceOwnerKeys(walls):[],owners:sourceOwnerKeys(included),rays}};
}
function startMonitor({site,key}){
 const measure=function measureOwnedCanvas(){const canvases=document.querySelectorAll('#scene');if(canvases.length!==1||!(canvases[0] instanceof HTMLCanvasElement))throw Error('exact owned scene canvas required');const c=canvases[0],r=c.getBoundingClientRect(),cs=getComputedStyle(c),vv=visualViewport;return{identity:{id:c.id,tag:c.tagName,connected:c.isConnected},rect:{x:r.x,y:r.y,width:r.width,height:r.height},client:{width:c.clientWidth,height:c.clientHeight},drawing:{width:c.width,height:c.height},dpr:devicePixelRatio,renderPreset:c.dataset.renderPreset,renderScale:Number(c.dataset.renderScale),scroll:{x:scrollX,y:scrollY},viewport:{width:innerWidth,height:innerHeight,visualScale:vv.scale,visualOffsetX:vv.offsetLeft,visualOffsetY:vv.offsetTop},border:[cs.borderLeftWidth,cs.borderTopWidth,cs.borderRightWidth,cs.borderBottomWidth],padding:[cs.paddingLeft,cs.paddingTop,cs.paddingRight,cs.paddingBottom],transform:cs.transform,renderedFrame:Number(c.dataset.renderedFrames),witness:window.__mythwroughtTest.civVisualWitnessFrame()};};
 const t=window.__mythwroughtTest,c=document.getElementById('scene');
 let first,min,max,count=0,fault=null,samples=[],active=false,done=false;
 let onReady,threshold;const event=new Promise(resolve=>onReady=resolve);
 function tick(ms){
  if(done)return;
  const m=t.mobStatus(),f=t.civVisualWitnessFrame();
  if(m){
   if(!count)first=m.health;
   count++;min=Math.min(min??100,m.health);max=Math.max(max??100,m.health);
   if(m.health!==100||m.damaged!==false||!m.enabled||!m.gpuSafe||m.readonly!==false||!(m.elapsed>=0))fault??={ms,m};
  }else if(count)fault??={ms,missing:true};
  if(t.gpuUploadFaults().length)fault??={ms,upload:true};
  if(active&&f&&document.getElementById('help').hidden&&f.frame!==samples.at(-1)?.frame.frame){
   const w=t.ordinaryVillageWorkday('seed-sorter',site),a=w?.actor;
   const {tracked,visible,drawn,drawCalls,gpuBytes,glError,contextLost,renderedFrames}=t.mobAcceptanceSnapshot(a?.id);
   const {resident,bodyClear,active:flight}=t.flightInfo();
   samples.push({ms,atMs:Date.now(),frame:f,actual:Number(c.dataset.renderedFrames),pose:t.m5ObservedPose(),ground:t.block(Math.floor(f.pose.x),Math.floor(f.pose.feet)-1,Math.floor(f.pose.z)),
    resident,bodyClear,flight,offline:!navigator.onLine,live:!document.hidden&&!document.querySelector('dialog[open]'),worker:w,acceptance:t.ordinaryVillageAcceptance(site),duty:t.ordinarySeedSorting(site),mob:m,
    graphics:{tracked:tracked&&{id:tracked.id,species:tracked.species.id,position:tracked.position,grounded:tracked.grounded},visible,drawn,drawCalls,gpuBytes,glError,contextLost,renderedFrames},
    lease:t.ordinarySettlementStatus().saveLease,q:t.prestigeQualificationEcologyStatus(),faults:t.gpuUploadFaults(),raw:localStorage.getItem(key)});
   if(onReady&&samples.length>=4&&samples.slice(-4).every(s=>s.frame.frame>threshold&&s.worker?.actor?.grounded&&s.pose.onGround&&s.bodyClear&&s.resident)){
    onReady({measure:measure(),at:Date.now(),worker:w});onReady=null;
   }
   if(samples.length>220){fault??={ms,overrun:true};done=true}
  }
  if(!done)requestAnimationFrame(tick);
 }
 requestAnimationFrame(tick);
 return {initial(){return {first,min,max,count,fault}},activate(){
   threshold=Number(c.dataset.renderedFrames);active=true;return threshold;
  },event(){return event},
 ready(prior){return samples.length>=4&&samples.slice(-4).every(x=>x.frame.frame>prior+8&&x.worker?.actor?.grounded&&x.resident&&x.bodyClear&&x.pose.onGround)},
 finish(){done=true;return {samples,health:{first,min,max,count,fault}}}};
}
const activeRows=rows=>rows.filter(p=>p.manual);
const roofs=rows=>rows.filter(p=>p.asset.startsWith('pack3:'));
function occupancyProof(m,obs){
 const {rows,road}=m;
 const result=sourceVisualOccupancy(rows,obs.ids);
 assert(result.ok,JSON.stringify(result.failures.slice(0,4)));
 eq(obs.manual,activeRows(rows).map(o=>[o.asset,o.orientation,o.variant??null]));
 eq(obs.roof,roofs(rows).map(o=>[o.asset,o.id,o.orientation]));
 eq(obs.road,road.map(o=>o.state.id));
 const digest=cells=>{
  const byAt=new Map(cells.map(c=>[c.slice(0,3).join(),c]));eq(byAt.size,cells.length);
  return sha(rows.filter(o=>o.asset.startsWith('pack2:')).map(o=>{
   const c=byAt.get(o.at.join());eq([c[3],c[4].id,c[4].rotation],[o.id,o.id,o.orientation]);return c;
  }));
 };
 const p2=digest(JSON.parse(obs.saved).cells);eq(p2,digest(JSON.parse(m.pack2).cells));
 return {...result,ids:sha(obs.ids),manual:sha(obs.manual),roofPin:sha(obs.roof),pack2:p2,road:obs.road};
}
async function occupancy(page,m){
 return page.evaluate(async({rows,road,seed})=>{
  const t=window.__mythwroughtTest;
  const {readVillagePlacementSave}=await import('/src/civilization/placement-save-repair.mjs');
  const {mountainV8Storage}=await import('/src/manual-biomes/mountain-v8-isolated-storage.mjs');
  const saved=readVillagePlacementSave(mountainV8Storage(localStorage),seed,{includePack3:true}).pack2[0];
  return {ids:rows.map(o=>o.manual?t.manual14Block(...o.at)?.numericId:o.asset.startsWith('pack3:')?t.pack3Block(...o.at)?.id:t.block(...o.at)),saved,
   manual:rows.filter(o=>o.manual).map(o=>{const p=t.manual14Block(...o.at);return [p?.asset,p?.orientation,p?.variant??null]}),
   roof:rows.filter(o=>o.asset.startsWith('pack3:')).map(o=>{const p=t.pack3Block(...o.at);return [p?.asset,p?.id,p?.yaw]}),
   road:road.map(o=>t.block(...o.at))};
 },{rows:m.rows.map(({at,manual,asset})=>({at,manual,asset})),road:m.road,seed:m.scope.seed});
}
function targetAt(report){
 return report.savedMovement.position.map((v,i)=>i===1?v+(report.label==='sunglass'?(report.leg==='A2'?.665:.68):1.2):v);
}
function confirmed(m,r,x,image){
 const {worker,prior,threshold,point,target,pre,post,samples}=x;
 checkNative(m,x,r);
 eq(x.copyOnly,r.recoveredVisual===true);
 eq(x.workday,r.workdaySha256);
 eq([m.scope,m.plot,m.role,m.expected,m.pair,goSha],[r.scope,r.plot,r.role,r.expected,r.pairSha256,r.rootGoTranscriptionSha256]);
 eq([x.scope,x.plot,x.rolePin,x.pair,x.manifest,x.expected,x.ownerPin,x.sourceContract,x.runnerPin],
    [r.scope,r.plot,sha(m.role),m.pair,r.manifestSha256,m.expected,goSha,m.role.placementContractSha256,r.interiorRunnerSha256]);
 eq(sha(image),x.image);
 eq([point,target],[r.handoff.point,targetAt(r)]);
 eq(point,m.role.publicCell.map((x,i)=>x+m.plot.origin[i]));
 eq([worker.id,worker.actor.position,worker.restored,worker.actor.grounded,worker.completedCycles],
  [r.workerId,r.savedMovement.position,true,true,r.handoff.cycle]);
 const dom=domainFor(m,pre.measure.witness.camera);
 const load=domainFor(m,x.preload.f.camera);
 eq(load.summary,x.preload.summary);eq(load.summary.owners,dom.summary.owners);
 eq(x.preload.h,witness(load,x.preload.f,target,x.priorLoad));assert(x.preload.h.strict);
 eq(occupancyProof(m,x.before),x.occupancy);eq(occupancyProof(m,x.after),x.occupancy);
 eq(x.before,x.after);
 const draw=pre.measure.drawing;
 const raster=verifyCapturedCanvasRaster(image,pre.measure,post.measure,pre.box,post.box,draw);
 eq(raster,x.raster);eq(raster.image,{width:660,height:600});eq(raster.dpr,1);
 const {preFrame,postFrame}=raster,begin=preFrame-3;
 assert([prior,threshold,begin,postFrame].every(Number.isSafeInteger));
 assert(x.priorLoad<x.preload.f.frame&&x.preload.f.frame<=prior&&threshold>=prior+9&&begin>threshold&&postFrame>preFrame);
 assert(x.started<x.shotStart&&x.shotStart<x.shotEnd);
 const before=pre.measure.witness,after=post.measure.witness;
 const frameValid=f=>witness(dom,f,target,prior);
 const interval=samples.filter(s=>s.frame.frame>=begin&&s.frame.frame<=postFrame);
 eq(interval.length,postFrame-begin+1);
 eq(interval[3].frame,before);eq(interval.at(-1).frame,after);
 verifyCaptureWitness({before,after,last:interval[3].frame,priorFrame:prior,plannedDrawing:draw,
   countable:frameValid(before).expected,seat:point,frameValid});
 let last=0,priorMs=-1;
 const q=x.qualification;
 eq([q.active,q.naturalBirthAllowed,q.site,q.seed,q.generator,q.placementSha256,q.pavedStageSha256],
  [true,false,m.scope.site,m.scope.seed,m.scope.generator,...m.expected]);
 eq(x.qualificationAfter,q);
 eq([x.health.first,x.health.min,x.health.max,x.health.fault],[100,100,100,null]);
 assert(x.health.count>=interval.length);
 for(const s of samples){
  assert(s.ms>priorMs&&Number.isSafeInteger(s.actual)&&s.actual>last);
  priorMs=s.ms;last=s.actual;
  eq([s.actual,s.graphics.renderedFrames],[s.frame.frame,s.frame.frame]);
  eq([s.offline,s.live,s.lease,s.flight,s.faults,s.q,sha(s.raw)],[true,true,true,false,[],q,x.workday]);
  eq([s.mob.enabled,s.mob.readonly,s.mob.damaged,s.mob.gpuSafe,s.mob.health],[true,false,false,true,100]);
  assert(Number.isFinite(s.mob.elapsed)&&s.mob.elapsed>=0);
  eq([s.worker.id,s.worker.completedCycles,s.worker.restored,s.acceptance.phase,s.acceptance.citizens,s.acceptance.tradeAvailable,s.duty.handoff],
    [worker.id,worker.completedCycles,true,'reopened',[worker.id],false,r.handoff]);
 }
 const ground=m.rows.find(p=>p.at.join()===[point[0],point[1]-1,point[2]].join());
 for(const [i,s] of interval.entries()){
  const f=s.frame,g=s.graphics;eq(f.frame,begin+i);
  eq(f.camera,before.camera);eq(f.pose,before.pose);eq(s.worker,worker);
  eq([s.resident,s.bodyClear,s.pose.onGround,s.pose.creative,s.pose.seed,s.ground],[true,true,true,false,r.scope.seed,ground.id]);
  eq([s.pose.x,s.pose.z,s.pose.feet],[point[0]+.5,point[2]+.5,f.pose.feet]);
  eq([f.pose.x,f.pose.z,f.pose.onGround,f.pose.creative],[s.pose.x,s.pose.z,true,false]);
  assert(Math.abs(s.pose.feet-point[1])<.025);
  eq(f.camera.eye,[s.pose.x,s.pose.feet+1.55,s.pose.z]);
  eq([g.visible,g.drawn,g.glError,g.contextLost],[true,1,0,false]);
  assert(g.drawCalls>0&&g.gpuBytes>0);
  eq(g.tracked,{id:worker.actor.id,species:worker.id,position:worker.actor.position,grounded:true});
  const h=frameValid(f);
  assert(h.strict&&!h.ineligible.length&&!h.missing.length&&!h.pending.length&&!h.notDrawn.length);
  for(const k of dom.summary.owners)assert(f.drawn.includes(k));
 }
 const rays=dom.summary.rays.filter(v=>v.hit);
 assert(rays.some(v=>['wall','partition'].includes(v.hit.role))&&rays.every(v=>dom.summary.owners.includes(v.hit.owner)));
 const portrait=s=>({pose:s.pose,resident:s.resident,bodyClear:s.bodyClear,active:s.flight,offline:s.offline,worker:s.worker,mob:s.graphics,frame:s.frame,atMs:s.atMs});
 const around=[{at:point},{at:m.role.routeOffset.at(-1).map((n,i)=>Math.floor(n+m.plot.origin[i]))}];
 const handoff=visualFrameHandoff(around,before,{target,priorFrame:prior});assert(handoff.ready);
 const view={file,sha256:sha(image),phase:'cold',wide:false,prior,target,around,before:portrait(interval[3]),after:portrait(interval.at(-1)),handoff,tracked:true};
 const {rays:allRays,...stats}=dom.summary;
 const union=new Set(dom.summary.owners);
 const continuation=returnRoute(m,worker);
 assert(x.complements.some(b=>b.wallFacing===true),'Complementary arrival wall required');
 for(const [i,b] of (x.complements??[]).entries()){
  eq(b.file,'cold-arrival-'+(i+1)+'.png');
  const bytes=Buffer.from(b.png,'base64');eq(sha(bytes),b.sha256);
  const raster=verifyCapturedCanvasRaster(bytes,b.pre.measure,b.post.measure,b.pre.box,b.post.box,draw);
  eq(b.raster,raster);
  const initial=b.pre.measure.witness,end=b.post.measure.witness;
  const d=domainFor(m,initial.camera,true);eq(d.summary,b.summary);
  eq(initial.pose,before.pose);eq(initial.camera.eye,before.camera.eye);
  if(b.wallFacing)eq(b.wallEvidence,wallEvidence(m,initial.camera));
  const valid=f=>witness(d,f,b.target,b.prior);
  verifyCaptureWitness({before:initial,after:end,last:initial,priorFrame:b.prior,plannedDrawing:draw,countable:valid(initial).expected,seat:point,frameValid:valid});
  const seq=b.samples.filter(s=>s.actual>=initial.frame-3&&s.actual<=end.frame);
  assert(initial.frame-3>b.threshold&&end.frame>initial.frame&&b.threshold>b.prior+8);
  eq(seq.length,end.frame-initial.frame+4);eq(seq[3].frame,initial);eq(seq.at(-1).frame,end);
  eq([b.health.first,b.health.min,b.health.max,b.health.fault],[100,100,100,null]);
  for(const [j,s]of seq.entries()){
   const f=s.frame;eq([s.actual,s.graphics.renderedFrames,f.frame,f.camera,f.pose],[initial.frame-3+j,f.frame,f.frame,initial.camera,initial.pose]);
   eq([s.offline,s.live,s.lease,s.flight,s.faults,s.q,sha(s.raw)],[true,true,true,false,[],q,x.workday]);
   eq([s.mob.enabled,s.mob.readonly,s.mob.damaged,s.mob.gpuSafe,s.mob.health],[true,false,false,true,100]);
   eq([s.worker.id,s.worker.restored,s.duty.handoff,s.pose.onGround,s.bodyClear,s.resident,s.ground,s.graphics.glError,s.graphics.contextLost],[worker.id,true,r.handoff,true,true,true,ground.id,0,false]);
   eq([s.acceptance.phase,s.acceptance.citizens,s.acceptance.tradeAvailable,s.pose.seed,s.pose.creative],['reopened',[worker.id],false,m.scope.seed,false]);
   continuation(s);
   assert(valid(f).strict);
  }
  for(const k of d.summary.owners)union.add(k);
 }
 eq(dom.summary.roomOwners.filter(k=>!union.has(k)),[],'Entire arrival owner union required');
 const summary={viewports:[x.full,...x.complements.map(b=>b.full)],arrivalUnion:[...union].sort(),supplements:x.complements.map(c=>({file:c.file,sha256:c.sha256})),first:begin,preFrame,postFrame,through:interval.length,...stats,rayHits:rays.length,rays:sha(allRays)};
 return {view,summary};
}
export async function captureColdInterior({page,nativeDir,out,report:r,scope,plot,role,expected,restored,point,guardPoint}){
 const target=targetAt(r),info={schema:'mythwrought.seed-sorter.cold-interior.q1463.viewport-v5',scope,plot,expected,point,target,started:Date.now(),
  copyOnly:r.recoveredVisual===true,handoff:r.handoff,rolePin:sha(role),pair:r.pairSha256,manifest:r.manifestSha256,ownerPin:r.rootGoTranscriptionSha256,sourceContract:role.placementContractSha256,runnerPin:r.interiorRunnerSha256,workday:sha(restored)};
 const save=()=>{const bytes=JSON.stringify(info)+'\n';write(join(out,observation),bytes);return sha(bytes)};
 const wait=(fn,a,timeout=9500)=>page.waitForFunction(fn,a,{timeout,polling:'raf'}).then(x=>x.jsonValue());
 const key=V8_STORAGE_PREFIX+'mythwrought-civ-'+scope.site+':'+role.key+'-workday-v1:'+scope.seed;
 const menu=async open=>{
  const h=page.locator('#help');
  if(await h.isVisible()!==open)await page.locator(open?'#menu':'#closeHelp').press('Enter',{timeout:6000});
  await h.waitFor({state:open?'visible':'hidden',timeout:5500});
 };
 await menu(true);
 const monitor=await page.evaluateHandle(startMonitor,{site:scope.site,key});
 const cdp=await page.context().newCDPSession(page);
 try{
  info.priorLoad=await page.evaluate(target=>{
   const t=window.__mythwroughtTest;t.startCivVisualWitness();t.aimAtStagedPoint(...target);
   return Number(document.querySelector('#scene').dataset.renderedFrames);
  },target);
  const m=mounted(nativeDir);eq([m.scope,m.plot,m.role,m.expected],[scope,plot,role,expected]);
  info.qualification=await verifyPrestigeQualification(page,scope,expected);
  info.before=await occupancy(page,m);info.occupancy=occupancyProof(m,info.before);
  await nativeReady(page,m,info,key,save);
  info.priorLoad=await page.evaluate(()=>{
   const t=window.__mythwroughtTest;t.stopCivVisualWitness();t.startCivVisualWitness();
   return Number(document.querySelector('#scene').dataset.renderedFrames);
  });
  const canvas=page.locator('#scene');
  const timer=visualProgressWindow(performance.now());
  const f=await wait(n=>{const x=window.__mythwroughtTest.civVisualWitnessFrame();return x?.frame>n+2&&x},info.priorLoad);
  const dom=domainFor(m,{...f.camera,aspect:1.1});
  info.nativePrewarm.projected=dom.summary.owners;
  info.nativePrewarm.room=dom.summary.roomOwners;
  for(const k of [...dom.summary.owners,...dom.summary.roomOwners])
   assert(info.nativePrewarm.stock.includes(k),'Stock camera selection excludes '+k);
  save();
  async function preload(small){
   let last;
   do{
    const f=await page.evaluate(()=>window.__mythwroughtTest.civVisualWitnessFrame());
    if(f&&(small||f.camera.aspect===1.1)){
     const h=witness(dom,f,target,info.priorLoad);
     info[small?'smallPreload':'preload']={f,h,summary:dom.summary};
     timer.observe(h,performance.now());
     if(last!==h.absent.length){console.log('cold interior preload',f.frame,h.reason,h.absent);last=h.absent.length;}
     if(!h.absent.length&&(small||h.strict))return;
    }
    await page.waitForTimeout(90);
   }while(performance.now()<timer.deadline);
   throw Error('Strict interior owner preload cutoff');
  }
  await preload(true);
  await page.setViewportSize({width:1008,height:661});await preload(false);
  info.prior=await page.evaluate(()=>{const t=window.__mythwroughtTest;t.stopCivVisualWitness();t.startCivVisualWitness();return Number(document.querySelector('#scene').dataset.renderedFrames)});
  const box=await canvas.boundingBox();assert(box.width===660&&box.height===600&&Number.isInteger(box.x)&&Number.isInteger(box.y));
  await wait(n=>window.__mythwroughtTest.civVisualWitnessFrame()?.frame>n+8,info.prior,15000);
  const timed=monitor.evaluate(async m=>{
   if(document.hidden||document.getElementById('help').hidden)throw Error('Expected real foreground Help');
   const threshold=m.activate(),pending=m.event();
   document.getElementById('closeHelp').click();
   return {threshold,ready:await pending};
  });
  const {ready,threshold}=await Promise.race([timed,new Promise((_,reject)=>setTimeout(()=>reject(Error('active worker cutoff')),12000).unref())]);
  info.threshold=threshold;info.worker=ready.worker;info.pre={box,measure:ready.measure};info.shotStart=Date.now();
  const captured=await cdp.send('Page.captureScreenshot',{format:'png',optimizeForSpeed:true,fromSurface:true,captureBeyondViewport:false});
  info.shotEnd=Date.now();
  // Measure the first genuine post-shot canvas before any file I/O.
  const [measure,postBox]=await Promise.all([page.evaluate(measureOwnedCanvas),canvas.boundingBox()]);
  info.post={measure,box:postBox};
  Object.assign(info,await monitor.evaluate(async m=>{await new Promise(resolve=>requestAnimationFrame(resolve));return m.finish()}));
  await menu(true);
  const image=recordViewport(out,file,info,Buffer.from(captured.data,'base64'));
  info.image=sha(image);save();
  info.complements=[];
  await supplement({page,info,cdp,menu,m,canvas,key,wait,save,out});
  info.after=await occupancy(page,m);info.qualificationAfter=await verifyPrestigeQualification(page,scope,expected);
  info.raster=verifyCapturedCanvasRaster(image,info.pre.measure,info.post.measure,info.pre.box,info.post.box,info.pre.measure.drawing);
  const pin=save(),{view,summary}=confirmed(m,r,info,image);
  r.views.push(view);r.screenshots[file]=info.image;
  r.coldInterior={file:observation,sha256:pin,image:file,imageSha256:info.image,summary};
  await guardPoint('image-'+file);
  console.log('strict cold worker PNG',info.image,summary.first,summary.postFrame,summary.owners.length);
 }catch(e){info.refusal=e.stack;save();throw e}
 finally{
  await monitor.evaluate(m=>m.finish()).catch(()=>{});await monitor.dispose();// CDP remains attached until owning context closes to preserve offline state.
  await page.evaluate(()=>window.__mythwroughtTest.stopCivVisualWitness());
 }
}
export function verifyColdInterior({nativeDir,out,report:r,raw=read(join(out,observation)),image=read(join(out,file))}){
 const x=JSON.parse(raw);assert(!x.refusal);eq(x.schema,'mythwrought.seed-sorter.cold-interior.q1463.viewport-v5');
 const {view,summary}=confirmed(mounted(nativeDir),r,x,image);
 eq(x.full,checkViewport(file,x,read(join(out,viewportName(file))),image));
 for(const c of x.complements){
  const crop=read(join(out,c.file));eq(sha(crop),c.sha256);
  eq(c.full,checkViewport(c.file,c,read(join(out,viewportName(c.file))),crop));
 }
 eq(r.coldInterior,{file:observation,sha256:sha(raw),image:file,imageSha256:sha(image),summary});
 eq(r.views.filter(s=>s.phase==='cold'),[view]);eq(r.screenshots[file],sha(image));
 eq(x.workday,r.cold.workdaySha256);
 if(r.recoveredVisual===true){
  assert(/^mob-[a-z0-9]+-\d+$/.test(x.worker.actor.id));
  eq(x.worker,{...r.cold.worker,actor:{...r.cold.worker.actor,id:x.worker.actor.id}});
 }else eq(x.worker,r.cold.worker);
 return summary;
}
// Use the same grounded visitor tile and change only aim. Rank by remaining
// room owners. The raw witness must pass for the WHOLE projection of each view.
export function candidates(m,f,missing){
 const {eye,tan,aspect}=f.camera,options=[];
 for(const pitch of [.16,.975,-.76,.83,-.94,1.18,0])for(let k=0;k<8;k++){
  const yaw=Math.PI*k/4,s=Math.sin(yaw),c=Math.cos(yaw),v=Math.sin(pitch),h=Math.cos(pitch);
  const forward=[s*h,v,c*h],camera={eye,tan,aspect,forward,right:[-c,0,s],up:[-s*v,h,-c*v]};
  const target=eye.map((n,i)=>n+forward[i]*8);
  let d;
  try{d=domainFor(m,camera,true)}catch{continue}
  const owners=d.summary.owners;
  const add=owners.filter(o=>missing.has(o));
  if(!add.length||owners.some(o=>!f.wanted.includes(o)))continue;
  const missingResident=owners.filter(o=>!f.resident.includes(o)).length;
  const preferred=m.role.key==='desert-sunglass'?6:4;
  const wallScore=pitch===0&&(k===preferred||k===(preferred+1)%8||k===(preferred+7)%8)?d.summary.wallCells+(k===preferred?1e5:0):0;
  options.push({target,add,owners,wallScore,score:add.length*100-owners.length-missingResident*8});
 }
 return options.sort((a,b)=>b.score-a.score);
}
async function supplement({page,info,cdp,menu,m,canvas,key,wait,save,out}){
 const missing=new Set(info.preload.summary.roomOwners.filter(k=>!info.preload.summary.owners.includes(k)));
 const deadline=performance.now()+120000;
 const sample=()=>page.evaluate(()=>window.__mythwroughtTest.civVisualWitnessFrame());
 let options;
 while(missing.size||!info.complements.length){
  assert(info.complements.length<6&&performance.now()<deadline,'Bounded arrival views exhausted');
  const f=await sample();
  options??=candidates(m,f,new Set(info.preload.summary.roomOwners));
  options=options.filter(o=>!info.complements.length||o.add.some(k=>missing.has(k))).sort((a,b)=>b.add.filter(k=>missing.has(k)).length-a.add.filter(k=>missing.has(k)).length);
  const needWall=!info.complements.some(b=>b.wallFacing);
  if(needWall)options.sort((a,b)=>b.wallScore-a.wallScore);
  const candidate=options.shift();
  assert(candidate,'No complete stock arrival projection for '+[...missing]);
  const b={wallFacing:needWall,target:candidate.target,file:'cold-arrival-'+(info.complements.length+1)+'.png'};
  console.log('cold arrival aim',candidate.target,'remaining',[...missing]);
  b.prior=await page.evaluate(tgt=>{
   const t=window.__mythwroughtTest;t.stopCivVisualWitness();t.startCivVisualWitness();t.aimAtStagedPoint(...tgt);
   return Number(document.querySelector('#scene').dataset.renderedFrames);
  },b.target);
  const first=await wait(n=>{const f=window.__mythwroughtTest.civVisualWitnessFrame();return f?.frame>n+2&&f},b.prior);
  const dom=domainFor(m,first.camera,true);b.summary=dom.summary;
  if(needWall){
   if(!candidate.wallScore)throw Error('No camera facing a full stock wall');
   b.wallEvidence=wallEvidence(m,first.camera);
  }
  const timer=visualProgressWindow(performance.now());
  let ok=false;
  do{
   const frame=await sample(),w=witness(dom,frame,b.target,b.prior);
   timer.observe(w,performance.now());
   if(w.strict&&frame.frame>b.prior+9){ok=true;break}
   if(w.fresh&&w.ineligible.length)break;
   await page.waitForTimeout(80);
  }while(performance.now()<timer.deadline);
  if(!ok){
   const f=await sample();(info.preloadRefusals??=[]).push({target:b.target,prior:b.prior,summary:b.summary,f,h:witness(dom,f,b.target,b.prior)});
   save();continue;
  }
  const mon=await page.evaluateHandle(startMonitor,{site:info.scope.site,key});
  try{
   const box=await canvas.boundingBox();
   b.threshold=await mon.evaluate(m=>m.activate());
   await menu(false);
   const ready=await Promise.race([mon.evaluate(m=>m.event()),new Promise((_,reject)=>setTimeout(()=>reject(Error('Arrival active observation cutoff')),10000).unref())]);
   b.pre={box,measure:ready.measure};b.shotStart=Date.now();
   const shot=await cdp.send('Page.captureScreenshot',{format:'png',optimizeForSpeed:true,fromSurface:true,captureBeyondViewport:false});
   b.shotEnd=Date.now();
   const [measure,postBox]=await Promise.all([page.evaluate(measureOwnedCanvas),canvas.boundingBox()]);
   b.post={measure,box:postBox};
   Object.assign(b,await mon.evaluate(async m=>{await new Promise(resolve=>requestAnimationFrame(resolve));return m.finish()}));
   await menu(true);
   const image=recordViewport(out,b.file,b,Buffer.from(shot.data,'base64'));b.png=image.toString('base64');b.sha256=sha(image);
   info.complements.push(b);save();
   b.raster=verifyCapturedCanvasRaster(image,b.pre.measure,b.post.measure,box,b.post.box,info.pre.measure.drawing);
   for(const o of b.summary.owners)missing.delete(o);
   save();
  }finally{await mon.evaluate(m=>m.finish()).catch(()=>{});await mon.dispose()}
 }
}

const {terrainResident}=await stock('tools/civilization/prestige-whole-source-terrain');
const {trackShopPlayer}=await stock('tools/civilization/shop-survival');
const sorted=a=>[...a].sort();
const nativeLimit=105000,stallLimit=32000;
// Only observe the stock demand queue at the mounted, grounded visitor tile.
// No preview, artificial loading, terrain grant, camera move or warmup credit.
export function terrainProof(m,info,s){
 const {frame:f}=s;
 const stock=sorted(f.wanted);
 eq(stock,sorted(new Set(stock)));assert(stock.length>0);
 const c={scope:m.scope,seat:info.point,stock,receipt:{placementSha256:m.expected[0],pavedStageSha256:m.expected[1]}};
 const valid=terrainResident(c,s,false);
 eq([s.menu,s.online,s.rawPin,s.bodyClear,s.flight,s.currentHandoff],[true,false,info.workday,true,false,info.handoff]);
 eq([s.pose.x,s.pose.z,s.pose.feet],[f.pose.x,f.pose.z,f.pose.feet]);
 eq([f.pose.seed,f.pose.onGround,f.pose.creative,f.graphics.shaderReady,f.graphics.lost,f.graphics.faults],[m.scope.seed,true,false,true,false,[]]);
 assert(!f.transparentDrawFaults?.length);
 return valid&&!f.pending.length&&stock.every(k=>f.resident.includes(k));
}
async function nativeReady(page,m,info,key,save){
 const player=await page.evaluateHandle(trackShopPlayer);
 const start=performance.now();let best=Infinity,progress=start,prior=0;
 const p=info.nativePrewarm={phase:'stock-only',nativeLimit,stallLimit,visualAccepted:false,steps:[]};
 try{
  while(performance.now()-start<nativeLimit&&performance.now()-progress<stallLimit){
   const limit=Math.min(start+nativeLimit,progress+stallLimit)-performance.now();
   let timer;
   const s=await Promise.race([player.evaluate((player,{site,key,prior})=>{
    const t=window.__mythwroughtTest,f=t.civVisualWitnessFrame();
    if(!f||f.frame<=prior)return null;
    if(document.hidden||document.getElementById('help').hidden)throw Error('Inactive native preload');
    const {chunks,pending}=t.snapshot(),w=player.read(),flight=t.flightInfo();
    return {...w,bodyResident:flight.resident,bodyClear:flight.bodyClear,flight:flight.active,chunks,pending,
     mob:t.mobStatus(),faults:t.gpuUploadFaults(),lease:t.ordinarySettlementStatus().saveLease,
     pose:t.m5ObservedPose(),qualification:t.prestigeQualificationEcologyStatus(),status:t.wholeSourcePreviewStatus(),
     frame:f,menu:!document.getElementById('help').hidden,online:navigator.onLine,
     raw:localStorage.getItem(key),currentHandoff:t.ordinarySeedSorting(site)?.handoff,monitor:globalThis.seedHealthMonitor?.read()};
   },{site:m.scope.site,key,prior}),
   new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Grounded stock preload stalled')),limit)})]).finally(()=>clearTimeout(timer));
   if(s){
    s.rawPin=sha(s.raw);delete s.raw;const now=performance.now();
    prior=s.frame.frame;p.last=s;p.elapsedMs=now-start;
    const complete=terrainProof(m,info,s);
    const missing=s.frame.wanted.filter(k=>!s.chunks.includes(k)||s.pending.includes(k));
    if(best>missing.length||complete){
     best=missing.length;progress=now;
     p.steps.push({frame:prior,elapsedMs:p.elapsedMs,wanted:s.frame.wanted,missing,health:s.health,lease:s.lease,complete});
     console.log('native interior residency',prior,s.frame.wanted.length-best+'/'+s.frame.wanted.length);
    }
    if(complete){
     assert(p.elapsedMs<nativeLimit);p.stock=sorted(s.frame.wanted);save();return;
    }
   }
   await page.waitForTimeout(90);
  }
  throw Error('Bounded native stock preload cutoff');
 }finally{await player.dispose()}
}
function checkNative(m,info,r){
 const p=info.nativePrewarm;
 eq(info.handoff,r.handoff);
 eq([p.phase,p.nativeLimit,p.stallLimit,p.visualAccepted],['stock-only',nativeLimit,stallLimit,false]);
 assert(terrainProof(m,info,p.last));eq(p.stock,sorted(p.last.frame.wanted));
 assert(p.elapsedMs>0&&p.elapsedMs<nativeLimit&&p.last.frame.frame<=info.priorLoad);
 let elapsed=0,frame=0;
 for(const s of p.steps){
  eq([s.lease,s.health],[true,100]);assert(s.frame>frame&&s.elapsedMs>elapsed&&s.elapsedMs-elapsed<=stallLimit);
  elapsed=s.elapsedMs;frame=s.frame;
 }
 eq([elapsed,frame,p.steps.at(-1).complete,p.steps.at(-1).missing],[p.elapsedMs,p.last.frame.frame,true,[]]);
 const d=domainFor(m,{...p.last.frame.camera,aspect:1.1},true).summary;
 eq(d.owners,info.preload.summary.owners);
 eq(p.projected,d.owners);eq(p.room,d.roomOwners);
 for(const k of [...p.projected,...p.room])assert(p.stock.includes(k),'Unloaded stock room or projected owner '+k);
}

const {routePosition}=await stock('src/civilization/workplace-citizen');
function returnRoute(m,worker){
 const route=m.role.routeOffset.map(at=>at.map((n,i)=>n+m.plot.origin[i]));
 const shifts=[route.slice(1),route.slice(0,-1).reverse()];
 let cursor=0,travel=false;
 return s=>{
  const w=s.worker;
  eq([w.registrationRevision,w.placementRevision,w.completedCycles,w.restored,w.actor.id,w.actor.grounded],
     [worker.registrationRevision,worker.placementRevision,worker.completedCycles,true,worker.actor.id,true]);
  eq(s.graphics.tracked,{id:w.actor.id,species:w.id,position:w.actor.position,grounded:true});
  if(w.intent===m.role.intents.rest[0]){assert(!travel);eq(w,worker);return}
  eq(w.intent,m.role.intents.travel[1]);travel=true;
  const position=w.actor.position;
  const idx=shifts[1].findIndex((_,waypoint)=>waypoint>=cursor&&routePosition({shift:1,wait:0,position,waypoint},route[0],shifts));
  assert(idx>=cursor,'Not on the stock returning seed-sorter route');cursor=idx;
 };
}
export function wallEvidence(m,camera){
 const rays=[];
 for(const u of [-.9,-.75,-.5,-.25,0,.25,.5,.75,.9])for(const v of [-.18,0,.18]){
  const hit=nearestAuthoredRayHit(m.rows,camera,u,v);
  rays.push({u,v,hit});
 }
 const walls=rays.filter(r=>['wall','partition','window'].includes(r.hit?.role));
 assert(walls.length>=3,'No clear authenticated wall-facing view');
 return {camera,rays,wallRays:walls.length};
}

// Stock framebuffer proof codec from tools/civilization/forest-a-pixels.mjs,
// parameterized for the exact untouched browser and owned CSS image sizes.
import {crc32,deflateSync,inflateSync} from 'node:zlib';
const {verifyScreenshotPng}=await stock('tests/block-packs/pack-1/png-proof');
function paeth(a,b,c){
  const pa=Math.abs(b-c),pb=Math.abs(a-c),pc=Math.abs(a+b-2*c);
  return pa<=pb&&pa<=pc?a:pb<=pc?b:c;
}

function decode(png,width,height){
  // Require stock dimensions before inflation. The stock proof checks all
  // chunk CRCs, signature, unique IHDR, payload length, filters and final IEND.
  assert(Buffer.isBuffer(png) && png.length>=60 && png.length<=2*width*height*4,'Invalid Forest PNG extent');
  assert(png.readUInt32BE(16)===width && png.readUInt32BE(20)===height,'Wrong fixed image extent');
  const info=verifyScreenshotPng(png,{width,minHeight:height});
  const parts=[],metadata=new Set();
  for(let i=8;i<png.length;){
    const size=png.readUInt32BE(i),type=png.toString('latin1',i+4,i+8),p=i+8;
    if(type==='IDAT'){
      assert(size>0,'Empty IDAT');
      parts.push(png.subarray(p,p+size));
    }else if(type==='sRGB'||type==='pHYs'){
      assert(!parts.length && !metadata.has(type),'Nonconsecutive image data or repeated metadata');
      if(type==='sRGB')assert(size===1 && png[p]<=3);
      else assert(size===9 && png[p+8]<=1 && png.readUInt32BE(p)>0 && png.readUInt32BE(p)===png.readUInt32BE(p+4));
      metadata.add(type);
    }else assert((type==='IHDR'&&i===8)||(type==='IEND'&&i+12===png.length),'Unexpected PNG chunk');
    i+=size+12;
  }
  const channels=png[25]===2?3:4,stride=channels*width;
  const data=Buffer.concat(parts);
  const {buffer:raw,engine}=inflateSync(data,{info:true,maxOutputLength:(stride+1)*height});
  assert.equal(engine.bytesWritten,data.length,'Trailing compressed payload');
  const rgb=Buffer.alloc(width*height*3);
  let out=0;
  for(let y=0;y<height;y++){
    const base=y*(stride+1),filter=raw[base];
    for(let i=0;i<stride;i++){
      const pos=base+i+1,above=pos-stride-1;
      const left=i>=channels?raw[pos-channels]:0,up=y?raw[above]:0,corner=y&&i>=channels?raw[above-channels]:0;
      const bias=filter===0?0:filter===1?left:filter===2?up:filter===3?(left+up)>>1:paeth(left,up,corner);
      const value=raw[pos]=(raw[pos]+bias)&255;
      if(i%channels===3)assert(value===255,'Nonopaque Forest pixel');
      else rgb[out++]=value;
    }
  }
  return {info,rgb};
}

const viewportName=name=>name.replace(/\.png$/,'-viewport.png');
const chunk=(type,data)=>{
 const body=Buffer.concat([Buffer.from(type),data]),bytes=Buffer.alloc(body.length+8);
 bytes.writeUInt32BE(data.length,0);body.copy(bytes,4);bytes.writeUInt32BE(crc32(body),4+body.length);return bytes;
};
function region(s,raw){
 const {pre,post}=s,rect=pre.box;
 eq(rect,post.box);eq(rect,pre.measure.rect);eq(rect,post.measure.rect);
 eq(rect,{x:174,y:33,width:660,height:600});
 for(const z of [pre.measure,post.measure])
  eq([z.viewport.width,z.viewport.height,z.dpr,z.viewport.visualScale,z.scroll.x,z.scroll.y],[1008,661,1,1,0,0]);
 const {rgb}=decode(raw,1008,661);
 const bytes=Buffer.alloc(660*600*3);
 for(let row=0;row<600;row++){
  const from=3*((row+33)*1008+174);
  rgb.copy(bytes,row*1980,from,from+1980);
 }
 return bytes;
}
export function checkViewport(name,s,raw,crop){
 const bytes=region(s,raw),pixels=decode(crop,660,600).rgb;
 assert(pixels.equals(bytes),'Decoded canvas pixels differ from the original browser screenshot');
 return {file:viewportName(name),sha256:sha(raw),width:1008,height:661,box:s.pre.box,scene:name,sceneSha256:sha(crop),rgbSha256:sha(bytes),matchedPixels:660*600};
}
export function recordViewport(out,name,s,raw){
 write(join(out,viewportName(name)),raw);
 const pixels=region(s,raw),scanlines=Buffer.alloc(600*1981),ihdr=Buffer.alloc(13);
 ihdr.writeUInt32BE(660);ihdr.writeUInt32BE(600,4);ihdr[8]=8;ihdr[9]=2;
 for(let i=0;i<600;i++)pixels.copy(scanlines,1+i*1981,i*1980,(i+1)*1980);
 const crop=Buffer.concat([raw.subarray(0,8),chunk('IHDR',ihdr),chunk('IDAT',deflateSync(scanlines)),chunk('IEND',Buffer.alloc(0))]);
 s.full=checkViewport(name,s,raw,crop);
 write(join(out,name),crop);return crop;
}
