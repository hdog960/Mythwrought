// Stoneharrow retained site A / replacement B. A live scene must already be installed and armed.
// No registration, world input, NPC command, trade, schedule, menu Save or synthetic witness.
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,existsSync,statSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve,join} from 'node:path';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {sourceVisualOccupancy,visualFrameHandoff} from './st1269/tests/helpers/civ-prestige-visual-handoff.mjs';
import {sourceOwnerKeys} from './st1269/tests/helpers/civ-prestige-visual-views.mjs';
import {visualProgressWindow} from './st1269/tests/helpers/civ-prestige-visual-progress.mjs';
import {assertPrestigeQualificationLaunch,verifyPrestigeQualification} from './st1269/tests/helpers/civ-reviewed-offline-stage.mjs';
import {verifyHugeShellActual,wholeShellWindowPolicy} from './st1269/tools/civilization/prestige-huge-shell-plan.mjs';
import {shopWarmFrameReady} from './st1269/tools/civilization/shop-warm-exterior-plan.mjs';
import {trackShopPlayer} from './st1269/tools/civilization/shop-survival.mjs';
import {checkCustomer} from './st1269/tools/civilization/bakery-duty-watch.mjs';
import {buildReviewedHearthOverlay} from './st1269/src/civilization/reviewed-hearth-overlay.mjs';
import {resolveHearthCell} from './st1269/src/civilization/hearth-materializer.mjs';
import {consecutiveVillageRoadStages,openVillagePlacementStage,villagePlacementStageScope} from './st1269/src/civilization/placement-stage.mjs';
import {BLOCK} from './st1269/src/voxel.mjs';
const root=fileURLToPath(new URL('.',import.meta.url)),game=join(root,'st1269'),folder=join(root,'fb1262-stoneharrow-3');
const head='5069d41257cd6225f89fba2c5820bc7ac64776c8';
const eq=assert.deepEqual,sha=b=>createHash('sha256').update(b).digest('hex'),hash=x=>sha(JSON.stringify(x));
const pathA='docs/developer-checkpoints/evidence/2026-12-27/business-pool-08-grain-barns/stoneharrow/pair.json';
const git=(...args)=>execFileSync('git',['-C',game,...args],{maxBuffer:32<<20});
const runnerViewport={width:1308,height:601},pixels={width:960,height:540},aspect=16/9;
const expectedCamera={A:'7f12d95483def2db1ea6c956e714e41b5835d80ed1e9e82da2e9c6e5af9d07dc',B:'6d4e5e8c7a397bcf8435059e5418c18a125bd7ba56f83d304595633ce5cbb5e4'};
export function stoneSpec(site){
 assert(site==='A'||site==='B');eq(git('rev-parse','HEAD').toString().trim(),head);
 const camera=readFileSync(site==='A'?join(root,'st1269-root/A-camera-1268.json'):join(folder,'camera.json'));
 eq(sha(camera),expectedCamera[site]);
 const {plan}=JSON.parse(camera),{plot,owners}=plan;
 const bytes=site==='A'?git('show',head+':'+pathA):readFileSync(join(folder,'pair.json'));
 eq(sha(bytes),plan.pairSha256);
 const {placement,paving}=JSON.parse(bytes),scope=villagePlacementStageScope(placement);
 assert(consecutiveVillageRoadStages(placement,paving,scope));
 const stage=openVillagePlacementStage(paving,scope).stage;
 eq(stage.plots,[plot]);eq(scope.generator,'mythwrought-world-ascension-v120');
 const raw=readFileSync(join(folder,'original-source.json')),bp=JSON.parse(raw);
 eq([bp.id,sha(raw),hash(bp),plot.turns],[plot.canonicalId,plot.sourceVersion,plot.sourceVersion,0]);
 const {staticPlacements}=buildReviewedHearthOverlay(bp,plot.sourceVersion,{});eq(staticPlacements,bp.placements);
 const rows=staticPlacements.map(c=>{
  const at=c.at.map((n,i)=>n+plot.origin[i]),{asset,role}=c;
  if(asset==='live:stone')return {at,role,asset,manual:false,id:BLOCK.STONE};
  assert(/^pack[234]:/.test(asset));
  const {numericId:id,orientation,variant}=resolveHearthCell(c);
  return {at,role,asset,manual:asset.startsWith('pack4:'),id,orientation,...(variant!=null?{variant}:{})};
 });
 eq(hash(rows),plan.rowsSha256);eq(owners,sourceOwnerKeys(rows));
 eq([rows.length,owners.length,plan.aspect,plan.viewport,plan.ready,plan.uncovered,plan.views.length,plan.wholeShellCredit],[14508,56,aspect,pixels,true,[],4,false]);
 eq(wholeShellWindowPolicy(rows),plan.policy);assert(plan.policy.requiresSegments);
 assert(plan.views.every(v=>v.kind==='complementary-shell-segment'&&v.sight.ratio>=.78));
 eq([...new Set(plan.views.flatMap(v=>v.countable))].sort(),owners);
 const pack2=rows.filter(v=>v.asset==='pack2:013');eq(pack2.length,6724);
 const expected=[sha(placement),sha(paving)];
 const expectedCells=JSON.parse(stage.staged.pack2[0]).cells;
 const idsSha256=hash(rows.map(v=>v.id));eq(idsSha256,'f24af9331acd2aa769d83b3d1fc1479cc35195af66c2fe3910f72668822ffd7e');
 return {site,rows,pack2,plan,owners,scope,plot,expected,idsSha256,expectedCells,road:stage.road};
}
function pack2Digest(list,pack2){
 const map=new Map(list.map(r=>[r.slice(0,3).join(),r]));
 eq(map.size,list.length);
 return hash(pack2.map(r=>{
  const cell=map.get(r.at.join());assert(cell,'Missing Pack2 '+r.at);
  eq([cell[3],cell[4].id,cell[4].rotation],[r.id,r.id,r.orientation]);
  return cell;
 }));
}
async function occupancy(page,s){
 const {ids,saved,manual,road}=await page.evaluate(async({rows,seed,road})=>{
  const t=window.__mythwroughtTest;
  const {readVillagePlacementSave}=await import('/src/civilization/placement-save-repair.mjs');
  const {mountainV8Storage}=await import('/src/manual-biomes/mountain-v8-isolated-storage.mjs');
  const saved=readVillagePlacementSave(mountainV8Storage(localStorage),seed,{includePack3:true}).pack2[0];
  return {ids:rows.map(o=>o.manual?t.manual14Block(...o.at)?.numericId:t.block(...o.at)),saved,
    manual:rows.filter(o=>o.manual).map(o=>{const p=t.manual14Block(...o.at);return [p?.asset,p?.orientation,p?.variant??null]}),
    road:road.map(o=>t.block(...o.at))};
 },{rows:s.rows,seed:s.scope.seed,road:s.road});
 const result=sourceVisualOccupancy(s.rows,ids);
 assert(result.ok,JSON.stringify(result.failures.slice(0,5)));eq([result.count,result.roof],[14508,3856]);eq(hash(ids),s.idsSha256);
 eq(manual,s.rows.filter(o=>o.manual).map(o=>[o.asset,o.orientation,o.variant??null]));
 eq(road,s.road.map(o=>o.state.id));
 const cells=JSON.parse(saved);eq(cells.seed,s.scope.seed);
 const pack2Sha256=pack2Digest(cells.cells,s.pack2);eq(pack2Sha256,pack2Digest(s.expectedCells,s.pack2));
 return {...result,mountedIdsSha256:hash(ids),manualSha256:hash(manual),pack2Count:s.pack2.length,pack2Sha256,savedPack2Sha256:sha(saved),road};
}
function judged(s,v,frame,priorFrame){
 const witness=visualFrameHandoff(s.rows,frame,{target:v.target,priorFrame});
 const p=frame.pose,seat=v.seat;
 const centered=Math.hypot(p.x-seat[0]-.5,p.z-seat[2]-.5)<.025&&Math.abs(p.feet-seat[1])<.025;
 const missingFromPlan=v.countable.filter(k=>!witness.expected.includes(k));
 const stable=shopWarmFrameReady(witness,'complete-union')&&centered&&frame.camera.aspect===aspect&&!witness.offscreen.length&&
   !missingFromPlan.length&&!witness.notDrawn.length&&!witness.pending.length&&!witness.missing.length&&!frame.transparentDrawFaults?.length;
 return {witness,stable,centered,missingFromPlan};
}
const snapshot=player=>player.evaluate(h=>{
 const t=window.__mythwroughtTest,f=t.flightInfo(),c=document.getElementById('scene');
 return {clock:performance.now(),wallMs:Date.now(),health:h.read(),coldHealth:h.coldHealth(),mob:t.mobStatus(),pose:t.m5ObservedPose(),frame:Number(c.dataset.renderedFrames),
  css:[c.clientWidth,c.clientHeight],raster:[c.width,c.height],preset:c.dataset.renderPreset,menuClosed:document.querySelector('#help').hidden,
  visible:!document.hidden,online:navigator.onLine,lease:t.ordinarySettlementStatus().saveLease,activeFlight:f.active,bodyClear:f.bodyClear,
  resident:f.resident,faults:t.gpuUploadFaults(),qualification:t.prestigeQualificationEcologyStatus()};
});
function safe(s,d,seat){
 const q=d.qualification;eq([q.active,q.naturalBirthAllowed,q.seed,q.site,q.generator,q.placementSha256,q.pavedStageSha256],[true,false,s.scope.seed,s.scope.site,s.scope.generator,...s.expected]);
 eq([d.health.health,d.coldHealth,d.mob.health,d.pose.seed,d.pose.creative,d.visible,d.activeFlight,d.lease,d.faults],[100,'ready',100,s.scope.seed,false,true,false,true,[]]);
 assert(!d.health.incident&&d.mob.gpuSafe===true&&d.mob.enabled===true&&d.mob.readonly===false&&d.mob.damaged===false&&Number.isFinite(d.mob.elapsed)&&d.mob.elapsed>=0&&d.mob.elapsed===d.health.elapsed);
 eq(d.css,[960,540]);eq(d.raster[0]/d.raster[1],aspect);
 if(seat){assert(d.menuClosed&&d.bodyClear&&d.resident&&d.pose.onGround);assert(Math.hypot(d.pose.x-seat[0]-.5,d.pose.z-seat[2]-.5)<.025&&Math.abs(d.pose.feet-seat[1])<.025);}
}
async function menu(page,open){
 const help=page.locator('#help');
 if(await help.isVisible()!==open){
  const button=page.locator(open?'#menu':'#closeHelp');
  if(await page.evaluate(()=>navigator.maxTouchPoints>0))await button.tap({timeout:5500});else await button.click({timeout:5500});
 }
 await help.waitFor({state:open?'visible':'hidden',timeout:5500});
}
async function witness(page,live){
 return page.evaluate(live=>{
  if(document.hidden||document.getElementById('help').hidden!==live)throw Error('Inactive or wrong menu state');
  return window.__mythwroughtTest.civVisualWitnessFrame();
 },live);
}
export async function capture({page,out,site}){
 assertPrestigeQualificationLaunch();
 const s=stoneSpec(site),{scope,plot,plan,expected,owners}=s;
 out=resolve(out);assert(statSync(out).isDirectory());
 const file=name=>join(out,name),path=file('visual-only.json');assert(!existsSync(path));
 const data={schema:'mythwrought.lane08.stoneharrow-segment-capture.v1',head,site,scope,plot,owners,sourceSha256:plot.sourceVersion,
  placementSha256:expected[0],pavingSha256:expected[1],pairSha256:plan.pairSha256,nativeSha256:plan.nativeSha256,
  rowsSha256:plan.rowsSha256,planHash:hash(plan),cameraFileSha256:expectedCamera[site],preflightManifestSha256:plan.manifestSha256,
  runnerSha256:sha(readFileSync(fileURLToPath(import.meta.url))),canvas:plan.viewport,browserViewport:runnerViewport,
  coverageMode:'complete-union',visualOnly:true,installed:false,wholeShellCredit:false,verified:false,imageReviewPending:true,
  priorRoleReplayed:false,saveInvoked:false,tradeInvoked:false,poolCredit:false,admitted:false,stockFramesAltered:false,
  checks:[],loads:[],captured:[]};
 const save=()=>writeFileSync(path,JSON.stringify(data,null,2)+'\n');
 let player,stage='setup',last=null;
 const guard=async(tag,seat)=>{
  await checkCustomer(player,scope.seed,tag,seat);
  const d=await snapshot(player);data.checks.push({tag,...d});safe(s,d,seat);return d;
 };
 try{
  player=await page.evaluateHandle(trackShopPlayer);
  await page.bringToFront();
  await menu(page,false);
  const road=s.road[0],[x,y,z]=road.at,roadSeat=[x,y+1,z],roadAim=[plot.origin[0]+43.5,plot.origin[1]+6,plot.origin[2]+30.5];
  const roadStart=performance.now();
  await page.evaluate(({roadSeat,roadAim})=>{const t=window.__mythwroughtTest;t.startCivVisualWitness();t.teleportCave(...roadSeat);t.aimAt(...roadAim.map(n=>n-.5));},{roadSeat,roadAim});
  do{
   await page.waitForTimeout(200);
   const approach=await page.evaluate(()=>{const t=window.__mythwroughtTest,f=t.flightInfo(),w=t.civVisualWitnessFrame();return {pose:t.m5ObservedPose(),grounded:f.bodyClear&&f.resident&&!f.active,frame:w?.frame,resident:w?.resident||[]};});
   data.approach={...approach,roadSeat,roadAim,ms:performance.now()-roadStart,credit:false};
   if(approach.grounded&&approach.pose.onGround&&owners.filter(x=>approach.resident.includes(x)).length>=8)break;
  }while(performance.now()-roadStart<16000);
  await page.evaluate(()=>window.__mythwroughtTest.stopCivVisualWitness());
  console.log('road approach',data.approach.ms,data.approach.pose);save();
  assert(data.approach.grounded&&data.approach.pose.onGround&&road.state.id===71&&Math.abs(data.approach.pose.feet-(y+.93))<.025);
  await checkCustomer(player,scope.seed,'existing-road');
  await menu(page,true);
  data.initialPreset=await page.locator('#renderPreset').inputValue();
  if(data.initialPreset!=='economy'){
    if(!await page.locator('#renderPreset').isVisible()&&await page.locator('#advancedMenu').getAttribute('open')===null)await page.locator('#advancedMenu summary').first().tap();
    await page.locator('#renderPreset').selectOption('economy');
  }
  await page.setViewportSize(runnerViewport);

  await page.waitForFunction(()=>{const c=document.getElementById('scene');return c.clientWidth===960&&c.clientHeight===540&&c.width/c.height===16/9;},null,{timeout:10000});
  await menu(page,true);
  data.qualification=await verifyPrestigeQualification(page,scope,expected);assert(data.qualification);
  data.start=await guard('start');data.installed=true;
  stage='pre-occupancy';data.occupancy=await occupancy(page,s);save();
  for(const [i,v] of plan.views.entries()){
   const {seat,target,label,kind}=v;
   stage='preload-'+i;last=null;
   const start=performance.now(),timer=visualProgressWindow(start);
   const loadPrior=await page.evaluate(({seat,target})=>{
    const t=window.__mythwroughtTest,prior=Number(document.getElementById('scene').dataset.renderedFrames);
    t.startCivVisualWitness();t.teleportCave(...seat);t.aimAt(...target.map(n=>n-.5));return prior;
   },{seat,target});
   let loadWitness=null,seen=loadPrior;
   while(performance.now()<timer.deadline){
    const f=await witness(page,false);
    if(f&&f.frame>seen){
     seen=f.frame;loadWitness=visualFrameHandoff(s.rows,f,{target,priorFrame:loadPrior});
     last={frame:f,witness:loadWitness};timer.observe(loadWitness,performance.now());
     if(loadWitness.fresh&&loadWitness.expected.length>=v.countable.length&&loadWitness.missing.length<=3)break;
    }
    await page.waitForTimeout(90);
   }
   await page.evaluate(()=>window.__mythwroughtTest.stopCivVisualWitness());
   await menu(page,false);
   const priorFrame=await page.evaluate(()=>{
    if(!document.getElementById('help').hidden||document.hidden)throw Error('Inactive camera');
    window.__mythwroughtTest.startCivVisualWitness();return Number(document.getElementById('scene').dataset.renderedFrames);
   });
   const load={index:i,loadPrior,priorFrame,elapsedMs:performance.now()-start,loadWitness,credit:false};
   data.loads.push(load);console.log('load',i,load.elapsedMs,loadWitness?.missing.length);save();stage='active-'+i;
   let previous=priorFrame;const sustained=[],samples=[];
   while(performance.now()<timer.deadline){
    const f=await witness(page,true);
    if(f&&f.frame>previous){
     previous=f.frame;const j=judged(s,v,f,priorFrame);timer.observe(j.witness,performance.now());
     last={frame:f,...j};
     if(j.stable){
      const sample=await snapshot(player);safe(s,sample,seat);
      sustained.push(f);samples.push(sample);
      if(sustained.length===4)break;
     }else{sustained.length=0;samples.length=0;}
    }
    await page.waitForTimeout(85);
   }
   console.log('active',i,sustained.length,previous,last?.witness?.missing?.length,last?.witness?.notDrawn?.length);load.throughFrameMs=performance.now()-start;load.budgetMs=timer.deadline-start;
   assert(sustained.length===4&&load.throughFrameMs<=load.budgetMs,'No sustained stock segment '+i+' '+last?.witness?.reason);
   stage='image-'+i;
   const before=await guard('before-image-'+i,seat),imageName='segment-'+i+'.png';
   const raw=await page.locator('#scene').screenshot({timeout:12000,scale:'css'});
   writeFileSync(file(imageName),raw,{flag:'wx'});
   const postFrame=await witness(page,true),post=judged(s,v,postFrame,priorFrame);
   const after=await guard('after-image-'+i,seat);
   await page.evaluate(()=>window.__mythwroughtTest.stopCivVisualWitness());await menu(page,true);
   const frame=sustained.at(-1),imageSha256=sha(raw);
   assert(raw.length>1000&&raw.subarray(0,8).toString('hex')==='89504e470d0a1a0a'&&raw.subarray(12,16).toString()==='IHDR');
   eq([raw.readUInt32BE(16),raw.readUInt32BE(20)],[960,540]);assert(!data.captured.some(x=>x.imageSha256===imageSha256));
   assert(post.stable&&postFrame.frame>=frame.frame,'Unstable post-image segment '+i);
   data.captured.push({label,kind,seat,target,priorFrame,frame,sustained,samples,witness:last.witness,postFrame,post,before,after,
    width:960,height:540,imageName,imageSha256,faults:after.faults});save();
  }
  stage='post-occupancy';data.finalOccupancy=await occupancy(page,s);eq(data.finalOccupancy,data.occupancy);data.end=await guard('end');
  const covered=[...new Set(data.captured.flatMap(v=>v.witness.expected))].sort();eq(covered,owners);
  data.visualUnion={coverageMode:data.coverageMode,owners,covered,uncovered:[],reviewPending:true,wholeShellCredit:false};save();
  return data;
 }catch(e){
  data.failure={stage,message:e.stack??String(e),last,snapshot:player?await snapshot(player).catch(()=>null):null};
  await page.evaluate(()=>window.__mythwroughtTest.stopCivVisualWitness()).catch(()=>{});
  await menu(page,true).catch(()=>{});save();throw e;
 }finally{if(player)await player.dispose().catch(()=>{});}
}
// Independent invocation only after direct review of each exact raw screenshot.
export function verifyReviewedSegments({site,out,acceptedImageDigests,plan}){
 const s=stoneSpec(site),report=JSON.parse(readFileSync(join(out,'visual-only.json')));
 assert(!report.failure&&report.captured.length===4);
 const approved=new Set(acceptedImageDigests);eq(approved.size,4);
 const current=plan??s.plan;
 eq({...current,manifestSha256:s.plan.manifestSha256},s.plan);
 for(const [i,v] of report.captured.entries()){
  eq(v.imageName,'segment-'+i+'.png');assert(approved.has(v.imageSha256));eq(v.sustained.length,4);
  let previous=v.priorFrame;
  for(const f of v.sustained){assert(f.frame>previous&&judged(s,current.views[i],f,v.priorFrame).stable);previous=f.frame;}
  eq(v.sustained[3],v.frame);assert(judged(s,current.views[i],v.postFrame,v.priorFrame).stable);
  for(const d of [...v.samples,v.before,v.after])safe(s,d,v.seat);
 }
 return verifyHugeShellActual(s.rows,current,report.captured.map(v=>({...v,review:{accepted:true}})),{readImage:v=>readFileSync(join(out,v.imageName))});
}
