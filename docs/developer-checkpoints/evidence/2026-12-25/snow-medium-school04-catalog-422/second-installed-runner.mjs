import assert from 'node:assert/strict';import {createHash} from 'node:crypto';import {createServer} from 'node:http';import {readFile,writeFile,mkdir} from 'node:fs/promises';import {extname,resolve} from 'node:path';import {chromium} from 'file:///C:/Users/Hunter/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs';import {recoverScopedSettlementFixture} from './tests/helpers/civ-reviewed-offline-stage.mjs';import {startColdCustody,retireSavedTab} from './tests/helpers/civ-prestige-cold-custody.mjs';import {walkStockStopBatch} from './tests/helpers/aetherwilds-stock-walk.mjs';import {readOrdinaryPlacementReceipts} from './tests/helpers/civ-ordinary-service-ledger.mjs';import {describeProceduralSettlement,settlementLandmarkId} from './src/civilization/settlement-identity.mjs';import {openVillagePlacementStage,consecutiveVillageRoadStages} from './src/civilization/placement-stage.mjs';import {saveFingerprint} from './src/persistence.mjs';import {gunzipSync} from 'node:zlib';import {fitPinnedOpenLeafCourse} from './tools/civilization/pinned-door-player-course.mjs';import {inspectSavedVillageStage} from './tools/civilization/village-plot-replay.mjs';import {pavedRoadPosition} from './src/civilization/village-road.mjs';import {collides} from './src/voxel.mjs';import{registeredSchoolFor}from'./src/civilization/ordinary-registered-school.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex'), [n,i,out,mode,expectedSeal]=process.argv.slice(2),t='D:/Mythwrought-Local-Workforce-DOT/pixel-mountain01-stage';assert(out&&['--validate-only','--browser-proof'].includes(mode)&&[1,2].includes(+i));const read=path=>readFile(new URL(path,import.meta.url)),typed=JSON.parse(await readFile(t+'/'+n+'-typed-inputs-DOT.json')),source=JSON.parse(await readFile(t+'/'+n+'-registry-row-DOT.json'));assert(registeredSchoolFor({...source,turns:0}));const site=typed.sites[+i-1],pairSha256=site.evidence.bearing,raw=await readFile(t+'/'+n+'-Site'+i+'-pair-DOT.json');assert.equal(sha(raw),pairSha256);const pair=JSON.parse(raw),{scope,placement,paving}=pair,{placementSha256,pavingSha256}=site.scope;assert.deepEqual([sha(placement),sha(paving)],[placementSha256,pavingSha256]);assert(consecutiveVillageRoadStages(placement,paving,scope));const final=openVillagePlacementStage(paving,scope).stage,plot=final.plots[0];assert.deepEqual([plot.canonicalId,plot.sourceVersion,plot.origin,plot.turns],[source.canonicalId,source.sourceVersion,site.scope.origin,0]);const manifest=await read('./nonblock-stage-assets.json'),{assets,version}=JSON.parse(manifest);assert.equal(sha(manifest),expectedSeal);assert.equal(sha(await read('./src/main.mjs')),assets['./src/main.mjs']);const rawSetup=Buffer.from(JSON.stringify({source,site,seal:expectedSeal})),key='registered-school-candidate-'+pairSha256;const name=describeProceduralSettlement({id:scope.site,classification:source.settlement,biome:source.biome}).name;const workerId=scope.site+':'+source.canonicalId.replaceAll(':','-')+':teacher',visitId=settlementLandmarkId(scope.site,source.canonicalId.replaceAll(':','-')),savedKey='mythwrought-civ-'+workerId+'-workday-v1:'+scope.seed;const blueprintBytes=gunzipSync(await read('./assets/civilization/ordinary-desert-production/services/'+source.sourceVersion+'.json.gz'));assert.equal(sha(blueprintBytes),source.sourceVersion);const exactBlueprint=JSON.parse(blueprintBytes),at=p=>p.map((v,k)=>v+plot.origin[k]);const originalDoors=exactBlueprint.openings.filter(p=>p.plannedClosure==='pack2:020').map(p=>({...p,at:at(p.at)}));const {schoolPublicApproachVisitorCourse}=await import('./tools/civilization/school-public-approach-course.mjs');const winner=JSON.parse(await read('./'+n+'-public-winner.json'));assert(Array.isArray(site.nativeRoute)&&site.nativeRoute.length>1);let roadStart;const routeRaw=await inspectSavedVillageStage(paving,world=>{const route=schoolPublicApproachVisitorCourse(world,winner,final,source.station.entry.map(at),site.nativeRoute);const first=route[0];roadStart=[Math.floor(first[0]),Math.ceil(first[1]),Math.floor(first[2])];return route.filter((p,i)=>i===0||p.some((n,k)=>n!==route[i-1][k]));},{allowCompactPack1:true});const fitted=fitPinnedOpenLeafCourse(routeRaw,originalDoors,JSON.parse(final.staged.pack2[0]).cells);assert(fitted.ok,JSON.stringify(fitted));const route=fitted.points;assert(route.length<96&&route.every(r=>r.every(Number.isFinite)));const publicCell=at(source.station.publicCell);assert.deepEqual(route.at(-1),[publicCell[0]+.5,publicCell[1],publicCell[2]+.5]);
const adjacent=route.at(-2),publicStop=route.at(-1);
assert.equal(Math.abs(adjacent[0]-publicStop[0])+Math.abs(adjacent[2]-publicStop[2]),1);
assert.equal(adjacent[1],publicStop[1]);
const localAdjacent=adjacent.map((n,i)=>Math.floor(n)-plot.origin[i]);
assert(exactBlueprint.navigation.some(c=>c.mode==='walk'&&c.at.join()===localAdjacent.join()));
assert(exactBlueprint.cells.some(c=>c.asset===source.station.floorAsset&&c.at.join()===[localAdjacent[0],localAdjacent[1]-1,localAdjacent[2]].join()));
if(mode==='--validate-only'){
 console.log(JSON.stringify({openedBrowser:false,pairSha256,version,manifestSha256:sha(manifest),scope,workerId,visitId,routeStops:route.length,openLeafs:fitted.receipts,visitorExit:adjacent,setupSha256:sha(rawSetup)}));
 process.exit(0);
}
const start=performance.now(),elapsed=()=>Math.round(performance.now()-start);
const report={scope,source,plot,savedKey,visitId,placementSha256,pavingSha256,pairSha256,version,manifestSha256:sha(manifest),authority:'isolated-candidate-only',admitted:false,steps:[],errors:[]};
await mkdir(out);
const profile=resolve(out,'profile'),path=n=>resolve(out,n);
const note=async phase=>{report.phase=phase;report.steps.push({phase,elapsedMs:elapsed()});console.log(phase,elapsed());await writeFile(path('progress.json'),JSON.stringify(report,null,2)+'\n');};
const mim={'.mjs':'text/javascript','.js':'text/javascript','.html':'text/html','.json':'application/json','.png':'image/png','.css':'text/css','.svg':'image/svg+xml','.webmanifest':'application/manifest+json','.gz':'application/gzip'};
const server=createServer(async(req,res)=>{
 try{
  const url=new URL(req.url,'http://localhost').pathname;
  if(url==='/preboot')return res.writeHead(200,{'content-type':'text/html'}).end('<title>Exact private Athenaeum trial</title>');
  const k='.'+url;
  if(!Object.hasOwn(assets,k))throw Error('unsealed');
  const body=await read(url==='/'?'./index.html':k);
  assert.equal(sha(body),assets[k]);
  res.writeHead(200,{'content-type':mim[extname(url)]??(url==='/'?'text/html':'application/octet-stream'),'cache-control':'no-store'}).end(body);
 }catch{res.writeHead(404).end();}
});
await new Promise((ok,no)=>server.once('error',no).listen(0,'127.0.0.1',ok));
const origin='http://127.0.0.1:'+server.address().port;
const stop=()=>new Promise(ok=>{server.close(ok);server.closeAllConnections()});
let context,page;
const wait=(fn,arg,timeout=35000)=>page.waitForFunction(fn,arg,{timeout,polling:90}).then(h=>h.jsonValue());
const custody=await startColdCustody(profile,origin);report.custody=custody.data;
const close=async label=>{await retireSavedTab(page,origin);await context.close();context=null;await custody.closed(label);};
async function launch(label){
 context=await chromium.launchPersistentContext(profile,{executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,
   viewport:{width:932,height:520},isMobile:true,hasTouch:true,args:['--enable-gpu','--disable-crash-reporter']});
 page=context.pages()[0]??await context.newPage();
 page.setDefaultTimeout(30000);
 page.on('pageerror',e=>report.errors.push(e.message));
 await custody.begin(page,label);
}
async function boot(){
 await context.setOffline(true);
 custody.observeNavigation(origin+'/?alpha-preview');
 const resp=await page.goto(origin+'/?alpha-preview',{waitUntil:'domcontentloaded'});
 assert(resp?.fromServiceWorker());
 assert.equal(sha(await resp.body()),assets['./']);
 await wait(({seed,generator})=>{const t=window.__mythwroughtTest,p=t?.fourBiomeProfile();return p?.seed===seed&&p.generator===generator&&t.ordinarySettlementStatus().saveLease;},scope,85000);
 if(await page.locator('#closeHelp').isVisible())await page.locator('#closeHelp').tap();
}
async function owners(){
 const receipt=await readOrdinaryPlacementReceipts(page,scope);
 assert.deepEqual(receipt,{placementSha256,pavedStageSha256:pavingSha256,plots:final.plots});
 const x=await page.evaluate(async ({seed,road})=>{
   const {readVillagePlacementSave}=await import('/src/civilization/placement-save-repair.mjs');
   const {mountainV8Storage}=await import('/src/manual-biomes/mountain-v8-isolated-storage.mjs');
   return {banks:readVillagePlacementSave(mountainV8Storage(localStorage),seed,{includePack3:true}),
     road:road.map(at=>window.__mythwroughtTest.block(...at))};
 },{seed:scope.seed,road:final.road.map(({at})=>at)});
 assert.deepEqual(x.road,final.road.map(()=>71));
 for(const k of Object.keys(final.staged))assert.deepEqual(x.banks[k],final.staged[k],k);
 return {receipt,road:x.road,banks:Object.fromEntries(Object.entries(x.banks).map(([k,v])=>[k,sha(JSON.stringify(v))]))};
}
async function persisted(){
 return page.evaluate(async ({savedKey,seed,visitId})=>{
  const [{mountainV8Storage},{NAVIGATION_LANDMARK_STORAGE_PREFIX}]=await Promise.all([
    import('/src/manual-biomes/mountain-v8-isolated-storage.mjs'),import('/src/navigation00/navigation-observation-catalog.mjs')]);
  const storage=mountainV8Storage(localStorage),workday=storage.getItem(savedKey);
  const landmarks=JSON.parse(storage.getItem(NAVIGATION_LANDMARK_STORAGE_PREFIX+seed)??'null');
  return {workday,landmark:landmarks?.marks?.find(x=>x.id===visitId)??null};
 },{savedKey,seed:scope.seed,visitId});
}
function worker(intent,timeout=35000){
 return wait(({site,id,intent})=>{
  const w=window.__mythwroughtTest?.ordinaryVillageWorkday('teacher',site);
  return w?.id===id&&w.actor?.grounded&&['idle','active'].includes(w.actor.state)&&(!intent||intent===w.intent)&&w;
 },{site:scope.site,id:workerId,intent},timeout);
}
try{
 await launch('warm');custody.observeNavigation(origin+'/preboot');await page.goto(origin+'/preboot');
 await page.evaluate(async()=>{await navigator.serviceWorker.register('/sw-m5.js',{scope:'/',updateViaCache:'none'});});
 await wait(()=>navigator.serviceWorker.controller?.state==='activated',null,110000);
 assert(await recoverScopedSettlementFixture(page,{identity:scope,placement,paving,expected:[placementSha256,pavingSha256],name}));
 await page.evaluate(({key,pairSha256})=>localStorage.setItem(key,pairSha256),{key,pairSha256});
 await boot();report.warmOwners=await owners();await note('exact ordinary land and road reopened in installed game');
 // One standard QA start seat, outside on the verified road. All subsequent travel is real.
 const first=roadStart,target=route[0];
 await page.evaluate(at=>window.__mythwroughtTest.teleportCave(...at),first);
 report.roadStart=await wait(([x,y,z])=>{const t=window.__mythwroughtTest,p=t.m5ObservedPose();
   return t.flightInfo().resident&&p.onGround&&!p.creative&&Math.abs(p.feet-y)<.025&&Math.hypot(p.x-x,p.z-z)<.14&&p;
 },target);
 await page.evaluate(at=>window.__mythwroughtTest.aimAt(...at),[plot.origin[0]+source.station.entrance.at[0],plot.origin[1]+4,plot.origin[2]+source.station.entrance.at[2]]);
 const firstFrame=await page.locator('#scene').getAttribute('data-rendered-frames');
 await wait(old=>{const scene=document.querySelector('#scene'),t=window.__mythwroughtTest;
   return Number(scene?.dataset.renderedFrames)>Number(old)+7&&t?.flightInfo().resident;},firstFrame);
 report.exterior=sha(await page.locator('#scene').screenshot({path:path('school-exterior.png'),timeout:15000}));
 report.outsideNoService=await page.evaluate(site=>window.__mythwroughtTest.ordinaryRegisteredSchoolVisit(site),scope.site);
 assert.equal(report.outsideNoService,null);
 const activeWalk=worker('walk-to-classroom',55000);
 activeWalk.catch(()=>{});
 const walked=await walkStockStopBatch(page,route.slice(1),0,70000,true,fitted.tight.filter(i=>i>0).map(i=>i-1));
 assert.equal(walked.completed.length,route.length-1,JSON.stringify(walked.blocked));
 report.openLeafs=fitted.receipts;report.realWalking=walked;report.commute=await activeWalk;await note('actual road, original entrance and visitor route walked');
 report.staffed=await worker('teach-in-classroom');
 report.visit=await wait(site=>window.__mythwroughtTest?.ordinaryRegisteredSchoolVisit(site)||null,scope.site);
 assert.deepEqual([report.visit.id,report.visit.point],[visitId,publicCell]);assert.equal(typeof report.visit.label,'string');
 let live=await persisted();const liveDeadline=performance.now()+5000;while(live.landmark?.id!==visitId&&performance.now()<liveDeadline){await new Promise(r=>setTimeout(r,80));live=await persisted();}assert.equal(live.landmark?.id,visitId);
 report.liveLandmark=live.landmark;
 await note('grounded original teacher served a genuine free visit');
 // The real schedule holds the teacher while this visitor occupies the
 // staffed cell. Leave normally along the adjacent already-walked source
 // floor, not by altering the actor or advancing a software clock.
 assert.equal(Math.abs(adjacent[0]-publicStop[0])+Math.abs(adjacent[2]-publicStop[2]),1);
 assert.equal(adjacent[1],publicStop[1]);
 const returnedPlayer=await walkStockStopBatch(page,[adjacent],0,8000,true);
 assert.equal(returnedPlayer.completed.length,1,JSON.stringify(returnedPlayer.blocked));
 report.visitorSteppedOff=returnedPlayer.completed[0];
 assert.equal(await page.evaluate(site=>window.__mythwroughtTest.ordinaryRegisteredSchoolVisit(site),scope.site),null);
 assert.deepEqual((await persisted()).landmark,live.landmark);
 await note('visitor left the service cell by normal movement');
 // This detached role-only fixture is not combat qualification. Keep the genuine
 // registered teacher and actual visitor state; replace only incidental ambient
 // creatures with the standard noncombat rabbit, using the existing local test
 // API. Never modify health, world, target worker, timer, save or route.
 report.returnAmbientBefore=await page.evaluate(site=>({health:window.__mythwroughtTest.mobStatus(),worker:window.__mythwroughtTest.ordinaryVillageWorkday('teacher',site),pose:window.__mythwroughtTest.m5ObservedPose()}),scope.site);
 report.returnIsolation=await page.evaluate(()=>window.__mythwroughtTest.mobAcceptanceFixture('rabbit',{freeze:false,preserveCitizens:true}));
 report.returnAmbientAfter=await page.evaluate(site=>({health:window.__mythwroughtTest.mobStatus(),worker:window.__mythwroughtTest.ordinaryVillageWorkday('teacher',site),pose:window.__mythwroughtTest.m5ObservedPose()}),scope.site);
 assert.equal(report.returnAmbientBefore.worker.id,report.returnAmbientAfter.worker.id);assert.equal(report.returnAmbientBefore.worker.actor.id,report.returnAmbientAfter.worker.actor.id);assert.equal(report.returnAmbientBefore.health.health,report.returnAmbientAfter.health.health);
 const returnTimeout=Math.min(60000,Math.max(25000,source.station.course.length*900));
report.returnDeadline={routeStops:source.station.course.length,timeoutMs:returnTimeout};
try{report.returned=await worker('prepare-at-teacher-area',returnTimeout);}
catch(error){report.returnObserved=await page.evaluate(({site,id})=>({worker:window.__mythwroughtTest.ordinaryVillageWorkday('teacher',site),pose:window.__mythwroughtTest.m5ObservedPose()}),{site:scope.site,id:workerId});throw error;}
 report.hud=sha(await page.locator('#scene').screenshot({path:path('school-reading-room.png'),timeout:15000}));
 await note('actual worker completed the public shift and returned; live visitor landmark persisted');
 await page.locator('#menu').tap();
 if(await page.locator('#advancedMenu').getAttribute('open')===null)await page.locator('#advancedMenu summary').first().tap();
 await page.locator('#save').tap();
 await page.getByText('World edits verified and saved',{exact:true}).waitFor();
 report.saved=await persisted();
 const {payload,checksum}=JSON.parse(report.saved.workday);
 assert.equal(saveFingerprint(payload),checksum);
 const durable=JSON.parse(payload);
 assert.deepEqual([durable.id,durable.placement,report.saved.landmark?.id],[workerId,placementSha256,visitId]);
 await note('normal Settings Save retained exact worker schedule and real visitor record');
 await close('warm');await stop();report.originClosed='ECONNREFUSED';
 await assert.rejects(fetch(origin,{signal:AbortSignal.timeout(4000)}),e=>e.cause?.code==='ECONNREFUSED');
 await launch('cold');await boot();
 report.coldOwners=await owners();
 report.cold=await persisted();
 assert.deepEqual(report.cold.landmark,report.saved.landmark);
 const coldEnvelope=JSON.parse(report.cold.workday);
 assert.equal(saveFingerprint(coldEnvelope.payload),coldEnvelope.checksum);
 assert.deepEqual([JSON.parse(coldEnvelope.payload).id,JSON.parse(coldEnvelope.payload).placement],[workerId,placementSha256]);
 assert.equal(report.cold.workday,report.saved.workday,'saved workday bytes differ before the cold worker was approached');
 const coldActors=await wait(site=>{const state=window.__mythwroughtTest?.ordinaryVillageAcceptance(site);
   return state?.citizens?.length?state:null;},scope.site);
 assert.deepEqual(coldActors.citizens,[workerId]);
 report.coldActors=coldActors;
 await note('independent stopped-origin cold restored same worker, visit and six owner banks');
 await close('cold');report.ok=true;
}catch(error){report.ok=false;report.error=error.message;process.exitCode=1;}
finally{
 if(context)await context.close();
 if(server.listening)await stop();
 report.elapsedMs=elapsed();await writeFile(path('report.json'),JSON.stringify(report,null,2)+'\n');
 console.log(JSON.stringify({ok:report.ok,phase:report.phase,error:report.error,elapsedMs:report.elapsedMs}));
}





