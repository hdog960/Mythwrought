import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync as read,writeFileSync as write} from 'node:fs';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const eq=assert.deepStrictEqual,sha=x=>createHash('sha256').update(typeof x==='string'||Buffer.isBuffer(x)?x:JSON.stringify(x)).digest('hex');
const stock=p=>import(new URL('../../../../'+p+'.mjs',import.meta.url));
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
import {mounted as baseMount,domainFor as projected,recordViewport,checkViewport} from '../q1463/interior/full.mjs';
export const observer=[286825,14,7980];
const targetAt=()=>[286825.5,14.84,7978.5];
export function mounted(nativeDir){
 const m=baseMount(nativeDir);
 eq([m.scope.site,m.plot.origin,m.role.sourceVersion],['civ:surface-v1:22403:373:10',[286780,13,7946],'0fb5b43a8e64cef4911fefc8a4f4b3666e397c115318db7e13304915f73226ed']);
 const chamber=m.bp.rooms.find(x=>x.id==='seed-spine');
 eq(chamber,{id:'seed-spine',min:[35,1,31],max:[48,5,52]});
 eq(m.role.seedStations[0],{fixture:3,waypoint:0,room:'seed-spine',label:'seed-storage'});
 eq(m.role.fixtures[3],{at:[46,1,32],asset:'pack4:057',numericId:170,orientation:0});
 eq(m.role.routeOffset[0],[45.5,1,32.5]);
 return {...m,arrival:chamber};
}
// The whole authored storage room (plus one-cell envelope at every height)
// AND every projected owner, even behind the first wall, in this same frame.
function domainFor(m,camera,quick=false){
 const d=projected(m,camera,quick),room=m.arrival;
 const rowSet=new Set(d.rows);
 const rows=m.rows.filter(r=>rowSet.has(r)||[0,2].every(i=>{
   const n=r.at[i]-m.plot.origin[i];return n>=room.min[i]-1&&n<=room.max[i]+1;
 }));
 const walls=rows.filter(r=>wallRoles.has(r.role));
 return {rows,summary:{...d.summary,rows:sha(rows),cells:rows.length,owners:sourceOwnerKeys(rows),
   wallCells:walls.length,wallOwners:sourceOwnerKeys(walls)}};
}
function startMonitor({site,key}){
 const measure=function measureOwnedCanvas(){const canvases=document.querySelectorAll('#scene');if(canvases.length!==1||!(canvases[0] instanceof HTMLCanvasElement))throw Error('exact owned scene canvas required');const c=canvases[0],r=c.getBoundingClientRect(),cs=getComputedStyle(c),vv=visualViewport;return{identity:{id:c.id,tag:c.tagName,connected:c.isConnected},rect:{x:r.x,y:r.y,width:r.width,height:r.height},client:{width:c.clientWidth,height:c.clientHeight},drawing:{width:c.width,height:c.height},dpr:devicePixelRatio,renderPreset:c.dataset.renderPreset,renderScale:Number(c.dataset.renderScale),scroll:{x:scrollX,y:scrollY},viewport:{width:innerWidth,height:innerHeight,visualScale:vv.scale,visualOffsetX:vv.offsetLeft,visualOffsetY:vv.offsetTop},border:[cs.borderLeftWidth,cs.borderTopWidth,cs.borderRightWidth,cs.borderBottomWidth],padding:[cs.paddingLeft,cs.paddingTop,cs.paddingRight,cs.paddingBottom],transform:cs.transform,renderedFrame:Number(c.dataset.renderedFrames),witness:window.__mythwroughtTest.civVisualWitnessFrame()};};
 const t=window.__mythwroughtTest,c=document.getElementById('scene');
 let first,min,max,count=0,fault=null,samples=[],active=false,done=false;
 let onReady,threshold;const route=[];const event=new Promise(resolve=>onReady=resolve);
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
   const s=samples.at(-1);
   const safe=!!(s.mob?.health===100&&s.pose?.onGround&&s.resident&&s.bodyClear&&!s.flight&&s.offline&&s.live&&s.lease&&s.q?.active&&!s.faults.length&&w?.restored&&w?.completedCycles===1&&s.duty?.handoff?.cycle===1);
   const tag={frame:f.frame,ms,at:s.atMs,health:m.health,elapsed:m.elapsed,safe,worker:w,raw:s.raw};
   route.push(tag);
   if(!safe||fault||w?.completedCycles!==1||s.raw!==route[0].raw||route.length>7200){
    fault??={ms,tag};
    if(onReady){onReady({refusal:'lost live health, worker, duty or custody'});onReady=null;}
   }
   if(onReady&&samples.length>=4&&samples.slice(-4).every((v,j)=>
    v.actual===f.frame-3+j&&v.frame.frame>threshold&&v.worker?.intent==='sort-seeds'&&v.worker?.actor?.grounded&&
    ['active','idle'].includes(v.worker.actor.state)&&JSON.stringify(v.worker)===JSON.stringify(w)&&
    v.graphics?.visible===true&&v.graphics?.drawn===1&&v.graphics.tracked?.id===a.id&&v.graphics.renderedFrames===v.actual&&
    v.pose.onGround&&v.bodyClear&&v.resident&&v.ground>0)){
     onReady({measure:measure(),at:Date.now(),worker:w});onReady=null;
   }
   if(samples.length>22&&onReady)samples.shift();
   if(samples.length>110){fault??={ms,overrun:true};done=true}
  }
  if(!done)requestAnimationFrame(tick);
 }
 requestAnimationFrame(tick);
 return {initial(){return {first,min,max,count,fault}},activate(){
   threshold=Number(c.dataset.renderedFrames);active=true;return threshold;
  },event(){return event},
 ready(prior){return samples.length>=4&&samples.slice(-4).every(x=>x.frame.frame>prior+8&&x.worker?.actor?.grounded&&x.resident&&x.bodyClear&&x.pose.onGround)},
 finish(){done=true;return {samples,route,health:{first,min,max,count,fault}}}};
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
function confirmed(m,r,x,image){
 const {worker,prior,threshold,point,target,pre,post,samples}=x;
 checkNative(m,x,r);
 eq(x.copyOnly,r.recoveredVisual===true);
 eq(x.workday,r.workdaySha256);
 eq([m.scope,m.plot,m.role,m.expected,m.pair,goSha],[r.scope,r.plot,r.role,r.expected,r.pairSha256,r.rootGoTranscriptionSha256]);
 eq([x.scope,x.plot,x.rolePin,x.pair,x.manifest,x.expected,x.ownerPin,x.sourceContract,x.runnerPin],
    [r.scope,r.plot,sha(m.role),m.pair,r.manifestSha256,m.expected,goSha,m.role.placementContractSha256,r.interiorRunnerSha256]);
 eq(sha(image),x.image);
 eq([point,target],[observer,targetAt()]);
 eq([worker.id,worker.restored,worker.actor.grounded,worker.completedCycles,worker.intent,worker.registrationRevision,worker.placementRevision],
  [r.workerId,true,true,1,'sort-seeds',1,1]);
 assert(['idle','active'].includes(worker.actor.state));
 const route=m.role.routeOffset.map(at=>at.map((n,i)=>n+m.plot.origin[i]));
 const shifts=[route.slice(1),route.slice(0,-1).reverse()];
 const home=route[0];
 assert(routePosition({shift:1,waypoint:shifts[1].length-1,wait:.1,position:worker.actor.position},home,shifts));
 const travel=x.route;
 let cursor=1,previous,stopped;
 const seen=new Set();
 for(const tick of travel){
  const w=tick.worker;
  eq([tick.health,tick.safe,sha(tick.raw),w.id,w.completedCycles,w.restored,w.registrationRevision,w.placementRevision],
     [100,true,x.workday,r.workerId,1,true,1,1]);
  if(previous)assert(tick.frame===previous.frame+1&&tick.ms>previous.ms);
  previous=tick;
  if(!w.actor){assert(!seen.size);continue;}
  eq(w.actor.id,worker.actor.id);
  const pos=w.actor.position;
  if(w.intent==='sort-seeds'){
    assert(routePosition({shift:1,waypoint:67,wait:.1,position:pos},home,shifts));
    stopped??=tick;
  }else{
    assert(!stopped);eq(w.intent,'return-to-seed-store');
    const next=shifts[1].findIndex((_,n)=>n>=cursor&&routePosition({shift:1,waypoint:n,wait:0,position:pos},home,shifts));
    assert(next>=cursor&&next<=cursor+2,'unexplained route change');cursor=next;seen.add(cursor);
  }
 }
 assert(seen.has(1)&&cursor>=66&&stopped&&stopped.at<=x.shotStart);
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
 const around=[{at:point},{at:m.role.routeOffset[0].map((n,i)=>Math.floor(n+m.plot.origin[i]))}];
 const handoff=visualFrameHandoff(around,before,{target,priorFrame:prior});assert(handoff.ready);
 const view={file,sha256:sha(image),phase:'cold',wide:false,prior,target,around,before:portrait(interval[3]),after:portrait(interval.at(-1)),handoff,tracked:true};
 const {rays:allRays,...stats}=dom.summary;
 const markers=interval.map(s=>marker(m.rows,s));
 assert(markers.every(p=>Math.abs(p.u)<.3&&Math.abs(p.v)<.3));
 assert(stopped.frame<=begin&&x.shotEnd-stopped.at<12000);
 eq(x.route.filter(t=>t.frame>=begin&&t.frame<=postFrame).map(t=>[t.frame,t.worker]),interval.map(s=>[s.actual,s.worker]));
 const walls=wallEvidence(m,before.camera);
 return {view,summary:{kind:'first-natural-storage-rest',captureOnly:true,stationary:true,
    ...stats,first:begin,preFrame,postFrame,through:interval.length,markers,wallRays:walls.wallRays,
    firstRestFrame:stopped.frame,routeFrames:travel.length,routePin:sha(travel),station:home,fixture:m.role.fixtures[3],
    worker,initial:r.savedMovement,occupancy:x.occupancy,wallProbePin:sha(allRays),bracketMs:x.shotEnd-x.shotStart}};
}
export function verifyInterior({nativeDir,r,raw,image,viewport}){
 const x=JSON.parse(raw);assert(!x.refusal);
 eq(x.schema,'lane08.moonwillow.natural-rest.q1475.v1');
 const {view,summary}=confirmed(mounted(nativeDir),r,x,image);
 eq(x.full,checkViewport(file,x,viewport,image));
 eq(r.coldInterior,{file:observation,sha256:sha(raw),image:file,imageSha256:sha(image),summary});
 eq(r.views,[view]);eq(r.screenshots,{[file]:sha(image)});
 return summary;
}
export async function captureColdInterior({page,nativeDir,out,report:r,scope,plot,role,expected,restored,point,guardPoint}){
 const target=targetAt(r),info={schema:'lane08.moonwillow.natural-rest.q1475.v1',scope,plot,expected,point,target,started:Date.now(),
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
   const t=window.__mythwroughtTest;t.startCivVisualWitness();t.teleportCave(286825,14,7980);t.aimAtStagedPoint(...target);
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
  console.log('foreground opens, watching for first natural storage rest');
  const timed=monitor.evaluate(async m=>{
   if(document.hidden||document.getElementById('help').hidden)throw Error('Expected real foreground Help');
   const threshold=m.activate(),pending=m.event();
   document.getElementById('closeHelp').click();
   return {threshold,ready:await pending};
  });
  const {ready,threshold}=await Promise.race([timed,new Promise((_,reject)=>setTimeout(()=>reject(Error('natural return cutoff')),205000).unref())]);
  if(ready.refusal)throw Error(ready.refusal);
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

  info.after=await occupancy(page,m);info.qualificationAfter=await verifyPrestigeQualification(page,scope,expected);
  info.raster=verifyCapturedCanvasRaster(image,info.pre.measure,info.post.measure,info.pre.box,info.post.box,info.pre.measure.drawing);
  const pin=save();r.capture={file:observation,sha256:pin,image:file,imageSha256:info.image,worker:info.worker};
  await guardPoint('image-'+file);
  console.log('captured storage bracket',info.image,info.raster.preFrame,info.raster.postFrame);
  return ()=>{const {view,summary}=confirmed(m,r,info,image);
  r.views.push(view);r.screenshots[file]=info.image;
  r.coldInterior={file:observation,sha256:pin,image:file,imageSha256:info.image,summary};
  console.log('strict cold worker PNG',info.image,summary.first,summary.postFrame,summary.owners.length);};
 }catch(e){
   await menu(true).catch(()=>{});
   if(!info.samples)Object.assign(info,await monitor.evaluate(m=>m.finish()).catch(()=>({})));
   info.refusal=e.stack;save();throw e}
 finally{
  await monitor.evaluate(m=>m.finish()).catch(()=>{});await monitor.dispose();// CDP remains attached until owning context closes to preserve offline state.
  await page.evaluate(()=>window.__mythwroughtTest.stopCivVisualWitness());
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

function marker(rows,s){
 const p=s.worker.actor.position,c=s.frame.camera;
 const delta=p.map((n,i)=>n+(i===1?.84:0)-c.eye[i]);
 const dot=v=>v.reduce((sum,n,i)=>sum+n*delta[i],0),depth=dot(c.forward);
 const u=dot(c.right)/(depth*c.tan*c.aspect),v=dot(c.up)/(depth*c.tan);
 assert(depth>0&&Math.abs(u)<1&&Math.abs(v)<1,'Tracked torso outside the actual viewport');
 const hit=nearestAuthoredRayHit(rows,c,u,v),range=Math.hypot(...delta);
 assert(!hit||hit.distance>range,'Authored foreground occludes the returning torso');
 return {frame:s.actual,u,v,depth,range,hit};
}
