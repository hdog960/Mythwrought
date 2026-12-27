const __prestigeInstalledDependency=ordinaryTheaterBrowserDependency({requireFromLauncher:exactRunnerRequire(import.meta.url)});
import { createRequire as exactRunnerRequire } from 'node:module';
// Detached stock installed proof for a one-entrance source-pinned ordinary theater.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createServer} from 'node:http';
import {ordinaryTheaterBrowserDependency} from '../tools/civilization/ordinary-theater-browser-dependency.mjs';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {extname,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {gunzipSync} from 'node:zlib';
import {buildStageCacheManifest} from '../scripts/ci/build-stage-cache-manifest.mjs';
import {openVillagePlacementStage,consecutiveVillageRoadStages} from '../src/civilization/placement-stage.mjs';
import {describeProceduralSettlement} from '../src/civilization/settlement-identity.mjs';
import {inspectWalkableSettlementEntrance,verifyPavedVillageConnections} from '../src/civilization/village-connection.mjs';
import {pavedRoadPosition} from '../src/civilization/village-road.mjs';
import {BLOCK} from '../src/voxel.mjs';
import {physicalRegionAt} from '../src/world-height.mjs';
import {inspectSavedVillageStage} from '../tools/civilization/village-plot-replay.mjs';
import {recoverScopedSettlementFixture} from './helpers/civ-reviewed-offline-stage.mjs';
import {startColdCustody,retireSavedTab} from './helpers/civ-prestige-cold-custody.mjs';
import {walkStockStopBatch,aimStockVoxel} from './helpers/aetherwilds-stock-walk.mjs';
import {checkTurnedStage,orientPrestigeOriginal,viewLighthouseSignal} from '../tools/civilization/prestige-pose.mjs';

import {prepareOrdinaryTheaterInstall} from './helpers/civ-ordinary-theater-install.mjs';
import {openPendingTheater,theaterInputs} from '../tools/civilization/paired-theater-frontage.mjs';
import {tradePlacementTransform} from '../src/civilization/trade-materializer.mjs';
import {theaterSpectatorRouteEndpoints} from '../tools/civilization/ordinary-theater-admission-ticket.mjs';
import {collides} from '../src/voxel.mjs';
import {readPreparedAuthoredStageStairs,requiresAuthoredStageStairs} from '../src/civilization/authored-stage-stair-receiving.mjs';
import {checkStageStairRoute} from '../tools/civilization/authored-stage-stairs.mjs';
const [file,pairPin,requestFile,summaryFile,summaryPin,builder,manifestPin,out,mode]=process.argv.slice(2);
assert(out&&(!mode||mode==='--fast-representative'));
const fastMode=mode==='--fast-representative';
const sha=bytes=>createHash('sha256').update(bytes).digest('hex'),hash=x=>sha(JSON.stringify(x));
const started=performance.now();
const bytes=await readFile(file), request=await readFile(requestFile), summary=await readFile(summaryFile), manifest=await readFile('nonblock-stage-assets.json');
assert.deepEqual([sha(bytes),sha(summary),sha(manifest)],[pairPin,summaryPin,manifestPin]);
const prepared=await prepareOrdinaryTheaterInstall({builder,request,summary,pair:bytes},summaryPin);
const {scope,placement,paving}=JSON.parse(bytes),{site,source}=JSON.parse(request),data=JSON.parse(summary);
const {assets}=JSON.parse(manifest);
assert.deepEqual(await buildStageCacheManifest(process.cwd()),JSON.parse(manifest));
const release=(await readFile('sw-m5.js','utf8')).match(/const ASSET_RELEASE='([^']+)'/)[1];
const P=openVillagePlacementStage(placement,scope).stage,R=openVillagePlacementStage(paving,scope).stage;
const pose=P.plots[0], handle=await openPendingTheater(builder,source),input=theaterInputs(handle,source,site),original=input.blueprint;
assert.equal(original.category,'theater');
const identity=describeProceduralSettlement(site);
assert(identity&&[1,2].includes(prepared.review.entrances.length)&&(!fastMode||prepared.review.entrances.length===1));
const threshold=prepared.review.entrances[0], lane=data.approaches[0], globalAt=tradePlacementTransform(original,pose);
const authoredCells=original.voxels.map(v=>[v.x,v.y,v.z]);
const exactStairs=requiresAuthoredStageStairs(original)?readPreparedAuthoredStageStairs(original,source.sourceVersion):[];assert(Array.isArray(exactStairs));
const expectedStairs=exactStairs.map(c=>({at:globalAt(c.at),asset:c.asset,numericId:16,orientation:(c.orientation+pose.turns)%4,variant:c.variant}));
const orientation={turns:pose.turns,originalDoor:threshold.at,facing:threshold.facing};
const dirs={north:[0,-1],east:[1,0],south:[0,1],west:[-1,0]};
const [dx,dz]=dirs[threshold.facing], facesDoor=p=>(p[0]-threshold.at[0]-.5)*dx+(p[2]-threshold.at[2]-.5)*dz>0;
const features=[],beacon=null,functionalMode=false,display=null;
const mounted=await inspectSavedVillageStage(paving,async world=>{
  assert.ok(verifyPavedVillageConnections(world,[data.route]).ok);
  const walk=inspectWalkableSettlementEntrance(world,{plan:{entrances:[threshold]},approaches:[lane]},threshold);
  assert.ok(walk?.forward.ok&&walk.reverse.ok);
  const road=data.route.slice(0,-1).map(([x,y,z])=>[x+.5,world.get(x,y-1,z)===71?pavedRoadPosition(world,x,y,z).feet:y,z+.5]);
  // Reach the real authored spectator area, not merely an empty cell beside the door.
  const {goal}=theaterSpectatorRouteEndpoints(original);
  const key=at=>at.join(','), authoredFloor=new Set(original.voxels.filter(v=>v.kind==='floor').map(v=>key([v.x,v.y+1,v.z])));
  const center=([x,y,z])=>globalAt([x+.5,y,z+.5],0);
  const clear=at=>{const [x,y,z]=center(at);return authoredFloor.has(key(at))&&!collides(world,x,y,z)&&collides(world,x,y-.002,z);};
  const insideFor=doorIndex=>{
  const {from}=theaterSpectatorRouteEndpoints(original,doorIndex);
  assert(clear(from)&&clear(goal),'not grounded on the authored spectator floor');
  const queue=[from], seen=new Map([[key(from),null]]);
  for(const next of queue){
    if(key(next)===key(goal))break;
    for(const [dx,dz] of [[0,1],[1,0],[-1,0],[0,-1]]){
      const p=[next[0]+dx,next[1],next[2]+dz];
      if(seen.has(key(p))||!clear(p))continue;
      const a=center(next),b=center(p);
      if(!Array.from({length:9},(_,i)=>i*.125).every(t=>!collides(world,...a.map((v,i)=>v+(b[i]-v)*t))))continue;
      seen.set(key(p),next);queue.push(p);
    }
  }
  assert(seen.has(key(goal)),'no grounded route to original spectators');
  const inside=[];for(let at=goal;at;at=seen.get(key(at)))inside.unshift(center(at));
  assert(inside.length<=256,'bounded spectator route overflow');
  return inside;};
  const inside=insideFor(0);
  const extraDoors=prepared.review.entrances.slice(1).map((door,i)=>{
    const doorIndex=i+1,walk=inspectWalkableSettlementEntrance(world,{plan:{entrances:[door]},approaches:[data.approaches[doorIndex]]},door);
    assert(walk?.forward.ok&&walk.reverse.ok);
    const [x,y,z]=data.route.at(-1),tip=[x+.5,world.get(x,y-1,z)===71?pavedRoadPosition(world,x,y,z).feet:y,z+.5];
    return {doorIndex,door,walk,road:[...road,tip],inside:insideFor(doorIndex)};});
  const stairs=exactStairs.map((stair,index)=>{const expected=expectedStairs[index],row=world.manual14Layer?.get(expected.at);assert.deepEqual([row?.asset,row?.numericId,row?.orientation,row?.variant],[expected.asset,expected.numericId,expected.orientation,expected.variant]);const clear=checkStageStairRoute(world,globalAt,stair,true);assert(clear.forward&&clear.reverse,'authored stage stair obstructed');return {...expected,lower:globalAt(stair.lowerTarget,0),upper:globalAt(stair.upperTarget,0),clear};});
  const extraRoutes=[];
  if(fastMode){for(const target of input.targets){const destination=[target.x,target.y,target.z];if(key(destination)===key(goal))continue;
    assert(clear(destination),'Missing current authored standing target '+target.name);const q=[goal],visited=new Map([[key(goal),null]]);
    for(const next of q){if(key(next)===key(destination))break;for(const [dx,dz] of [[0,1],[1,0],[-1,0],[0,-1]]){const p=[next[0]+dx,next[1],next[2]+dz];if(visited.has(key(p))||!clear(p))continue;const a=center(next),b=center(p);if(!Array.from({length:9},(_,i)=>i*.125).every(t=>!collides(world,...a.map((v,i)=>v+(b[i]-v)*t))))continue;visited.set(key(p),next);q.push(p);}}
    assert(visited.has(key(destination)),'No genuine grounded audience-to-target route: '+target.name);const points=[];for(let p=destination;p;p=visited.get(key(p)))points.unshift(center(p));extraRoutes.push({name:target.name,points});}}
  const result={walk,road,inside,audience:center(goal),stairs,extraRoutes,...(extraDoors.length&&{extraDoors})};
  if(fastMode){const {compileTheaterFastRoute}=await import('../tools/civilization/theater-fast-route-complement.mjs');result.fast=compileTheaterFastRoute({world,...result,threshold});}
  return result;
},{allowCompactPack1:true});
const doorway=mounted.walk.course.map(({x,feet,z})=>[x+.5,feet,z+.5]);
const route=mounted.road.concat(doorway,mounted.inside.filter((p,i)=>i!==0||!p.every((n,j)=>Math.abs(n-doorway.at(-1)[j])<.04)));
const extraDoorRoutes=(mounted.extraDoors??[]).map(({doorIndex,door,walk,road,inside})=>{
 const points=walk.course.map(({x,feet,z})=>[x+.5,feet,z+.5]);
 return {doorIndex,door,route:road.concat(points,inside.filter((p,i)=>i!==0||!p.every((v,j)=>Math.abs(v-points.at(-1)[j])<.04)))};
});
const expected=[sha(placement),sha(paving)];
const banks=image=>Object.fromEntries(Object.entries(image).map(([k,v])=>[k,hash(v)]));
// The road's far end is where the front view is taken. A bent road may end beside the building, so that is only recorded.
const report={scope,identity,plot:P.plots[0],orientation:{...orientation,roadEndFacesDoor:facesDoor(route[0])},expected,pairPin,manifestPin,release,ordinarySummarySha256:summaryPin,executedLauncherSha256:sha(await readFile(fileURLToPath(import.meta.url))),
  beforeSha256:data.beforeSha256,expectedBanks:banks(R.staged),mounted,route,errors:[],elapsed:{},
  settlementApproval:false,catalogApproval:false};
if(beacon)report.beacon=beacon;
if(fastMode)Object.assign(report,{schema:'mythwrought.theater-fast-representative-browser.v1',nativeRouteSha256:hash(mounted.fast),placementAuthority:false,admitted:false});
if(out==='-'){
  // Flush preflight evidence before exiting, ahead of profile or journal creation.
  const data=JSON.stringify({...report,readOnly:true,installed:false,setupMs:performance.now()-started},null,2);
  await new Promise((ok,no)=>process.stdout.write(data+'\n',err=>err?no(err):ok()));
  process.exit(0);
}
const {chromium,executablePath,identity:browserDependency}=__prestigeInstalledDependency;
report.browserDependency=browserDependency;
await mkdir(out);
const profile=resolve(out,'profile');
const progress=async phase=>{
  report.elapsed[phase]=performance.now()-started;
  await writeFile(resolve(out,'progress.json'),JSON.stringify(report,null,2)+'\n');
  console.log(phase,Math.round(report.elapsed[phase]));
};
const mime={'.html':'text/html','.mjs':'text/javascript','.js':'text/javascript','.json':'application/json',
  '.css':'text/css','.webmanifest':'application/manifest+json','.gz':'application/gzip','.svg':'image/svg+xml','.png':'image/png'};
const server=createServer(async(req,res)=>{
  try {
    const path=new URL(req.url,'http://localhost').pathname;
    if(path==='/preboot')return res.writeHead(200,{'content-type':'text/html'}).end('<!doctype html><title>Isolated stock fixture</title>');
    const key='.'+path;
    if(!Object.hasOwn(assets,key))throw Error('unsealed path');
    const body=await readFile(path==='/'?'index.html':key);
    if(sha(body)!==assets[key])throw Error('stale asset');
    res.writeHead(200,{'content-type':mime[extname(key)]??(path==='/'?'text/html':'application/octet-stream'),
      'cache-control':'no-store'}).end(body);
  } catch {res.writeHead(404).end();}
});
await new Promise((ok,no)=>server.once('error',no).listen(0,'127.0.0.1',ok));
const origin='http://127.0.0.1:'+server.address().port;
const stop=()=>new Promise(ok=>{server.close(ok);server.closeAllConnections();});
let context,page,custody;
// Opt-in for local machines with a real GPU. The same sealed application,
// viewport, inputs and movement deadlines run in both independent launches.
const nativeGpu = process.env.PRESTIGE_NATIVE_GPU==='1';
async function launch(label){
  context=await chromium.launchPersistentContext(profile,{executablePath,
    headless:true,viewport:{width:932,height:430},isMobile:true,hasTouch:true,
    args:nativeGpu ? ['--enable-gpu','--disable-crash-reporter'] : ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-crash-reporter']});
  page=context.pages()[0]??await context.newPage();
  page.on('pageerror',e=>report.errors.push(e.message));
  page.on('crash',()=>report.errors.push('renderer crashed'));
  page.on('dialog',d=>d.accept());
  page.setDefaultTimeout(120000);
  await custody.begin(page,label);
}
async function boot(){
  await context.setOffline(true);
  const response=await page.goto(origin+'/?alpha-preview',{waitUntil:'domcontentloaded'});
  assert.ok(response.fromServiceWorker());
  assert.equal(sha(await response.body()),assets['./']);
  await page.waitForFunction(s=>{
    const t=window.__mythwroughtTest,p=t?.fourBiomeProfile();
    return p?.seed===s.seed&&p.generator===s.generator&&t.ordinarySettlementStatus().saveLease;
  },scope);
  if(nativeGpu) {
    const gpu=await page.evaluate(()=>{
      const gl=document.querySelector('#scene').getContext('webgl2');
      const info=gl?.getExtension('WEBGL_debug_renderer_info');
      return info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : 'unknown';
    });
    (report.renderers??=[]).push(gpu);
  }
  if(await page.locator('#closeHelp').isVisible())await page.locator('#closeHelp').tap();
}
async function inspect(){
  const result=await page.evaluate(async ({scope,road,features,expectedStairs})=>{
    const [{inspectCombinedVillagePlacement},{mountainV8Storage},{readVillagePlacementSave},
      {settlementStageDigest:sha},{readOrdinarySettlementIndex,verifyOrdinarySettlementLocation}]=await Promise.all([
      import('/src/civilization/service-placement.mjs'),import('/src/manual-biomes/mountain-v8-isolated-storage.mjs'),
      import('/src/civilization/placement-save-repair.mjs'),import('/src/civilization/combined-settlement-region.mjs'),
      import('/src/civilization/ordinary-settlement-index.mjs')]);
    const t=window.__mythwroughtTest, storage=mountainV8Storage(localStorage);
    const isCurrent=s=>{
      const p=t.fourBiomeProfile();
      return p?.seed===scope.seed&&p.generator===scope.generator&&(!s||s.seed===p.seed&&s.generator===p.generator&&(!s.site||s.site===scope.site));
    };
    const journal=await inspectCombinedVillagePlacement({indexedDB,identity:scope,isCurrent,includePaving:true});
    const image=readVillagePlacementSave(storage,scope.seed,{includePack3:true});
    const row=readOrdinarySettlementIndex(storage,scope.seed,scope.generator)?.sites.find(r=>r.scope.site===scope.site);
    if(!row||!await verifyOrdinarySettlementLocation(indexedDB,row,isCurrent,async()=>{const {openOrdinaryDesertProduction}=await import('/src/civilization/ordinary-desert-production.mjs');return (await openOrdinaryDesertProduction()).catalog}))throw Error('ordinary owner did not reopen: '+JSON.stringify({row,placement:journal.receipt,paving:journal.paving}));
    return {revisions:[journal.receipt?.revision,journal.paving?.revision,journal.revision],
      expected:[journal.placementSha256,journal.pavedStageSha256],name:row.name,roads:row.roads,
      blocks:road.map(({at})=>t.block(...at)),faults:t.gpuUploadFaults(),
      stairs:expectedStairs.map(({at})=>{const r=t.manual14Block(...at);return {at,asset:r?.asset,numericId:r?.numericId,orientation:r?.orientation,variant:r?.variant};}),
      features:features.map(f=>({...f,id:t.block(...f.at)})),
      banks:Object.fromEntries(await Promise.all(Object.entries(image).map(async([k,v])=>[k,await sha(JSON.stringify(v))])))};
  },{scope,road:R.road,features,expectedStairs});
  assert.deepEqual(result,{revisions:[1,2,2],expected,name:identity.name,roads:R.road.map(c=>c.at.join(',')),
    blocks:R.road.map(()=>71),features,faults:[],stairs:expectedStairs,banks:report.expectedBanks});
  return result;
}
try{
  custody=await startColdCustody(profile,origin);
  report.browserCustody=custody.data;
  await launch('warm');
  await page.goto(origin+'/preboot');
  await page.evaluate(async()=>{await navigator.serviceWorker.register('/sw-m5.js',{scope:'/',updateViaCache:'none'});});
  await page.waitForFunction(()=>navigator.serviceWorker.controller?.state==='activated');
  report.worker=await page.evaluate(async release=>{
    const cache=await caches.open('mythwrought-m5-shell-'+release);
    const port=new MessageChannel();
    const answer=new Promise(ok=>{port.port1.onmessage=e=>ok(e.data);});
    navigator.serviceWorker.controller.postMessage('mythwrought-worker-release',[port.port2]);
    return {release:await answer,count:(await cache.keys()).length};
  },release);
  assert.equal(report.worker.release,release);
  assert.equal(report.worker.count,Object.keys(assets).length-2);
  assert.ok(await prepared.recover(page));
  await progress('mounted');
  await boot();
  report.before=await inspect();
  await progress('warm');
  const [x,y,z]=route[0];
  await page.evaluate(([x,y,z])=>window.__mythwroughtTest.teleportCave(Math.floor(x),Math.ceil(y),Math.floor(z)),[x,y,z]);
  await page.waitForFunction(([x,y,z])=>{
    const t=window.__mythwroughtTest,p=t.m5ObservedPose();
    return t.flightInfo().resident&&p.onGround&&!p.creative&&Math.hypot(p.x-x,p.z-z)<.06&&Math.abs(p.feet-y)<.025;
  },[x,y,z]);
  await aimStockVoxel(page,threshold.at,1.8);
  // Flight readiness covers the player, not every authored section in the
  // road view. Wait for the actual in-window owners, including the lower
  // walls beneath the roof. An incomplete exterior must fail with evidence.
  const owners=new Set();
  for(const at of authoredCells){
    const cell=physicalRegionAt(...globalAt(at));
    assert(cell);
    if(Math.abs(cell.cx-Math.floor(x/16))<=2&&Math.abs(cell.cz-Math.floor(z/16))<=2)owners.add(cell.key);
  }
  assert(owners.size>0);
  const exterior=async({keys,road,frames})=>{
    const t=window.__mythwroughtTest, d=document.querySelector('#scene').dataset;
    const start=performance.now();
    let consecutive=0,previous=-1,last,first,rendered=0;
    for(let i=0;i<480;i++){
      await new Promise(requestAnimationFrame);
      const s=t.snapshot(), pose=t.m5ObservedPose(), frame=Number(d.renderedFrames);
      const missing=keys.filter(k=>!s.chunks.includes(k)), pending=keys.filter(k=>s.pending.includes(k));
      const faults=t.gpuUploadFaults();
      const ready=!missing.length&&!pending.length&&!faults.length&&!s.graphics.lost&&s.graphics.shaderReady&&
        pose.onGround&&!pose.creative&&Math.hypot(pose.x-road[0],pose.z-road[2])<=.18&&Math.abs(pose.feet-road[1])<=.025;
      last={frame,missing,pending,faults,ready,ms:performance.now()-start};
      first??=last;
      if(frame>previous)rendered++;
      if(!ready)consecutive=0;
      else if(frame>previous)consecutive++;
      previous=frame;
      if(consecutive>=frames||rendered>=120||last.ms>=45000||faults.length||s.graphics.lost||frames===1)break;
    }
    return {first,last,rendered,consecutive,ok:consecutive>=frames};
  };
  async function takeExterior(name,file){
    const input={keys:[...owners].sort(),road:route[0]};
    const capture=report[name+'Residency']={keys:input.keys};
    capture.before=await page.evaluate(exterior,{...input,frames:4});
    assert(capture.before.ok,JSON.stringify(capture.before.last));
    const bytes=await page.screenshot({path:resolve(out,file)});
    capture.after=await page.evaluate(exterior,{...input,frames:1});
    assert(capture.after.ok,JSON.stringify(capture.after.last));
    return sha(bytes);
  }
  report.front=await takeExterior('front','front.png');
  // A large original can span more owners than the renderer keeps at once.
  // Observe only the existing grounded walk. Never move the player for this.
  const allKeys=[...new Set(authoredCells.map(at=>physicalRegionAt(...globalAt(at)).key))].sort();
  const coverage=!fastMode&&page.evaluate(async keys=>{
    const t=window.__mythwroughtTest, canvas=document.querySelector('#scene');
    const streak=new Map(), hits=new Map();
    const start=performance.now();
    let previous=-1;
    while(performance.now()-start<205000 && hits.size<keys.length){
      await new Promise(requestAnimationFrame);
      const frame=Number(canvas.dataset.renderedFrames);
      if(frame===previous)continue;
      previous=frame;
      const s=t.snapshot(), pose=t.m5ObservedPose();
      if(s.graphics.lost||t.gpuUploadFaults().length)throw Error('Invalid rendering during approach');
      for(const k of keys){
        if(hits.has(k))continue;
        const ready=s.graphics.shaderReady&&s.chunks.includes(k)&&!s.pending.includes(k);
        const count=ready?(streak.get(k)??0)+1:0;
        streak.set(k,count);
        if(count>=4&&pose.onGround&&!pose.creative)hits.set(k,{key:k,frame,count,x:pose.x,feet:pose.feet,z:pose.z});
      }
    }
    return {keys,hits:[...hits.values()],elapsedMs:performance.now()-start};
  },allKeys).catch(e=>({error:String(e)}));

  if(fastMode){
    const {walkRepresentativeSegments}=await import('./helpers/civ-fast-representative.mjs');
    const atOwners=([x,,z])=>new Set(authoredCells.map(at=>physicalRegionAt(...globalAt(at))).filter(k=>Math.abs(k.cx-Math.floor(x/16))<=2&&Math.abs(k.cz-Math.floor(z/16))<=2).map(k=>k.key));
    Object.assign(report,await walkRepresentativeSegments(page,{segments:mounted.fast.segments,route:[...route,...mounted.fast.interiorRoutes.flatMap(r=>r.points),...mounted.fast.stairRoutes.flatMap(r=>r.points)],owners:allKeys,atOwners,view:async segment=>{
      if(segment.kind==='authored-spectator-floor'){await aimStockVoxel(page,threshold.at);report.inside=sha(await page.screenshot({path:resolve(out,'inside.png')}));}
    }}));
    await progress('representative');
  }else for(const [key,points] of [['inward',route],['outward',route.toReversed()]]){
    report[key]=await walkStockStopBatch(page,points,0,210000);
    await progress(key);
    assert.equal(report[key].completed.length,points.length,JSON.stringify(report[key].blocked));
    if(key==='inward'){
      if(functionalMode) await page.waitForFunction(name=>document.querySelector('#lighthouseNavigationSignal')?.dataset.activated===name,identity.name,{timeout:12000});
      const bed=null;
      if(bed){
        const at=globalAt(bed.at);
        report.bed=await page.evaluate(at=>window.__mythwroughtTest.pack5Block(...at),at);
        assert.equal(report.bed?.symbolicId,bed.asset);
        await aimStockVoxel(page,at);
      }else if(beacon) await aimStockVoxel(page,beacon.crystal);
      else if(display) await aimStockVoxel(page,display.at);
      else await aimStockVoxel(page,threshold.at);
      await page.waitForTimeout(500);
      report.inside=sha(await page.screenshot({path:resolve(out,'inside.png')}));
    }
  }
  if(extraDoorRoutes.length){report.extraDoorTrips=[];for(const d of extraDoorRoutes){
    const inward=await walkStockStopBatch(page,d.route,0,210000);
    assert.equal(inward.completed.length,d.route.length,JSON.stringify(inward.blocked));
    const outward=await walkStockStopBatch(page,d.route.toReversed(),0,210000);
    assert.equal(outward.completed.length,d.route.length,JSON.stringify(outward.blocked));
    report.extraDoorTrips.push({...d,inward,outward});await progress('extra-door-'+d.doorIndex);
  }}
  await aimStockVoxel(page,threshold.at,2);
  report.returnView=await takeExterior('return','returned.png');
  if(!fastMode)report.ownerCoverage=await coverage;
  assert(!report.ownerCoverage.error,report.ownerCoverage.error);
  assert.deepEqual(report.ownerCoverage.hits.map(r=>r.key).sort(),allKeys);
  if(functionalMode){
    // Stand where the saved village already showed this build's own signal, and require that exact reading.
    const {feet,text}=mounted.signal;
    await page.evaluate(([x,y,z])=>window.__mythwroughtTest.teleportCave(x,y,z),feet);
    await page.waitForFunction(([text,x,z])=>{
      const node=document.querySelector('#lighthouseNavigationSignal'), p=window.__mythwroughtTest.m5ObservedPose();
      return p.onGround&&!p.creative&&Math.hypot(p.x-x-.5,p.z-z-.5)<.12&&node&&!node.hidden&&node.textContent===text;
    },[text,feet[0],feet[2]],{timeout:12000});
    report.functionalSignal={hud:await page.locator('#lighthouseNavigationSignal').textContent(),
      visibleReadback:sha(await page.screenshot({path:resolve(out,'beacon-signal.png')})),sessionOnly:true};
  }
  await page.locator('#menu').tap();
  if(await page.locator('#advancedMenu').getAttribute('open')===null)await page.locator('#advancedMenu summary').first().tap();
  await page.locator('#save').tap();
  await page.getByText('World edits verified and saved',{exact:true}).waitFor();
  report.settingsSave='World edits verified and saved';
  report.saved=await inspect();
  await retireSavedTab(page,origin);
  await context.close();context=null;
  await custody.closed('warm');
  await stop();
  await progress('saved');
  await assert.rejects(fetch(origin,{signal:AbortSignal.timeout(4000)}),e=>e.cause?.code==='ECONNREFUSED');
  report.originClosed='ECONNREFUSED';
  await launch('cold');
  await boot();
  report.cold=await inspect();
  assert.deepEqual(report.cold,report.saved);
  await context.close();context=null;
  await custody.closed('cold');
  assert.deepEqual(report.errors,[]);
  report.ok=true;
  if(fastMode){const {verifyTheaterFastMovement}=await import('../tools/civilization/theater-fast-route-complement.mjs');report.fastMovement=verifyTheaterFastMovement({proof:mounted.fast,report});}
  await progress('cold');
}catch(e){
  report.error=String(e);report.ok=false;
  if(e.coverageFault)report.coverageFault=e.coverageFault;
  if(page&&!page.isClosed())await page.screenshot({path:resolve(out,'failure.png'),timeout:6000}).catch(()=>{});
  throw e;
}finally{
  await context?.close();
  if(server.listening)await stop();
  await writeFile(resolve(out,'report.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx'});
}
