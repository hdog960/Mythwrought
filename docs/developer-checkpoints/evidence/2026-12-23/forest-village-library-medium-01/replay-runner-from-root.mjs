import assert from 'node:assert/strict';import {createHash} from 'node:crypto';import {createServer} from 'node:http';import {readFile,writeFile,mkdir} from 'node:fs/promises';import {extname,resolve} from 'node:path';import {chromium} from 'file:///C:/Users/Hunter/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs';import {recoverScopedSettlementFixture} from './tests/helpers/civ-reviewed-offline-stage.mjs';import {startColdCustody,retireSavedTab} from './tests/helpers/civ-prestige-cold-custody.mjs';import {walkStockStopBatch} from './tests/helpers/aetherwilds-stock-walk.mjs';import {readOrdinaryPlacementReceipts} from './tests/helpers/civ-ordinary-service-ledger.mjs';import {describeProceduralSettlement,settlementLandmarkId} from './src/civilization/settlement-identity.mjs';import {openVillagePlacementStage,consecutiveVillageRoadStages} from './src/civilization/placement-stage.mjs';import {saveFingerprint} from './src/persistence.mjs';import {gunzipSync} from 'node:zlib';import {fitPinnedOpenLeafCourse} from './tools/civilization/pinned-door-player-course.mjs';import {inspectSavedVillageStage} from './tools/civilization/village-plot-replay.mjs';import {pavedRoadPosition} from './src/civilization/village-road.mjs';import {collides} from './src/voxel.mjs';import{registeredLibraryFor}from'./src/civilization/ordinary-registered-library.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex'), [n,i,out,mode,expectedSeal]=process.argv.slice(2),t='C:/Users/Hunter/AppData/Local/Temp';assert(out&&['--validate-only','--browser-proof'].includes(mode)&&[1,2].includes(+i));const read=path=>readFile(new URL(path,import.meta.url)),typed=JSON.parse(await readFile(t+'/'+n+'-typed-inputs-DOT.json')),source=registeredLibraryFor(typed.entry);assert(source);const site=typed.sites[+i-1],pairSha256=site.evidence.bearing,raw=await readFile(t+'/'+n+'-Site'+i+'-pair-DOT.json');assert.equal(sha(raw),pairSha256);const pair=JSON.parse(raw),{scope,placement,paving}=pair,{placementSha256,pavingSha256}=site.scope;assert.deepEqual([sha(placement),sha(paving)],[placementSha256,pavingSha256]);assert(consecutiveVillageRoadStages(placement,paving,scope));const final=openVillagePlacementStage(paving,scope).stage,plot=final.plots[0];assert.deepEqual([plot.canonicalId,plot.sourceVersion,plot.origin,plot.turns],[source.canonicalId,source.sourceVersion,site.scope.origin,0]);const manifest=await read('./nonblock-stage-assets.json'),{assets,version}=JSON.parse(manifest);assert.equal(sha(manifest),expectedSeal);assert.equal(sha(await read('./src/main.mjs')),assets['./src/main.mjs']);const rawSetup=Buffer.from(JSON.stringify({source,site,seal:expectedSeal})),key='registered-library-candidate-'+pairSha256;const name=describeProceduralSettlement({id:scope.site,classification:source.settlement,biome:source.biome}).name;const workerId=scope.site+':'+source.key+':librarian',visitId=settlementLandmarkId(scope.site,source.key),savedKey='mythwrought-civ-'+scope.site+':'+source.key+'-workday-v1:'+scope.seed;const blueprintBytes=gunzipSync(await read('./assets/civilization/ordinary-desert-production/services/'+source.sourceVersion+'.json.gz'));assert.equal(sha(blueprintBytes),source.sourceVersion);const exactBlueprint=JSON.parse(blueprintBytes),at=p=>p.map((v,k)=>v+plot.origin[k]);const originalDoors=exactBlueprint.openings.filter(p=>p.plannedClosure==='pack2:020').map(p=>({...p,at:at(p.at)}));const road=final.road.map(row=>row.at),door=at(source.station.entrance.at);
const routeProofPath=+i===1?t+'/ForestMediumLibrary01-NaturalRoadPack3-19fc-DOT.json':'D:/ForestMediumLibrary01-2131249359-ExteriorOverlapBrand-DOT.json';
const routeProofBytes=await readFile(routeProofPath);
assert.equal(sha(routeProofBytes),+i===1?'b0a145d4448af34c0e2f13da5a1ec6cef43e2724318ef198bccc5ce7d9e5e2b5':'2a02c7da584d6ad5f63abbb31ff1cfcB4b2c7da4653dd4a500fef442affed1a2'.toLowerCase());
const routeProof=JSON.parse(routeProofBytes).results[0].accepted;
assert.deepEqual([routeProof.stageSha256,routeProof.pavedStageSha256,routeProof.origin],[placementSha256,pavingSha256,plot.origin]);
const exterior=routeProof.institutionRoad.course;let roadStart;const routeRaw=await inspectSavedVillageStage(paving,world=>{const pavingAt=new Map(road.map(([x,y,z])=>[x+','+z,y])),stand=(x,z,from)=>pavingAt.has(x+','+z)?pavedRoadPosition(world,x,pavingAt.get(x+','+z)+1,z).feet:[0,-1,1].map(step=>from+step).find(feet=>!collides(world,x+.5,feet,z+.5)&&collides(world,x+.5,feet-.002,z+.5));const walk=[door],outside=[];for(let z=door[2]-1;z>=exterior[0][2];z--)outside.push([door[0],z]);assert.equal(exterior[0][0],door[0]);const pavedKeys=new Set(road.map(([x,,z])=>[x,z].join()));const last=exterior.findLastIndex(([x,,z])=>pavedKeys.has([x,z].join()));assert(last>0);outside.push(...exterior.slice(1,last+1).map(([x,,z])=>[x,z]));for(const [x,z]of outside.filter(([x,z],j)=>!j||x+','+z!==outside[j-1].join())){const feet=stand(x,z,Math.round(walk.at(-1)[1]));assert(feet!==undefined,`No road footing ${x},${z}`);walk.push([x,feet,z]);}const reversed=walk.toReversed();roadStart=[reversed[0][0],Math.ceil(reversed[0][1]),reversed[0][2]];const indoor=source.station.entry.slice(1).concat(source.station.course.slice(1).map(p=>p.map(Math.floor))).map(at);return reversed.concat(indoor).map(([x,y,z])=>[x+.5,y,z+.5]);},{allowCompactPack1:true});const fitted=fitPinnedOpenLeafCourse(routeRaw,originalDoors,JSON.parse(final.staged.pack2[0]).cells);assert(fitted.ok,JSON.stringify(fitted));const route=fitted.points;assert(route.length<96&&route.every(r=>r.every(Number.isFinite)));const publicCell=at(source.station.publicCell);assert.deepEqual(route.at(-1),[publicCell[0]+.5,publicCell[1],publicCell[2]+.5]);
const adjacent=route.at(-2),publicStop=route.at(-1);
assert.equal(Math.abs(adjacent[0]-publicStop[0])+Math.abs(adjacent[2]-publicStop[2]),1);
assert.equal(adjacent[1],publicStop[1]);
const localAdjacent=adjacent.map((n,i)=>Math.floor(n)-plot.origin[i]);
assert(exactBlueprint.navigation.some(c=>c.mode==='walk'&&c.at.join()===localAdjacent.join()));
assert(exactBlueprint.cells.some(c=>c.asset==='live:wood'&&c.at.join()===[localAdjacent[0],localAdjacent[1]-1,localAdjacent[2]].join()));
if(mode==='--validate-only'){
 console.log(JSON.stringify({openedBrowser:false,pairSha256,version,manifestSha256:sha(manifest),scope,workerId,visitId,routeStops:route.length,openLeafs:fitted.receipts,visitorExit:adjacent,setupSha256:sha(rawSetup)}));
 process.exit(0);
}
const start=performance.now(),elapsed=()=>Math.round(performance.now()-start);
const report={scope,source,plot,placementSha256,pavingSha256,pairSha256,version,manifestSha256:sha(manifest),authority:'isolated-candidate-only',admitted:false,steps:[],errors:[]};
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
  const w=window.__mythwroughtTest?.ordinaryVillageWorkday('librarian',site);
  return w?.id===id&&w.actor?.grounded&&['idle','active'].includes(w.actor.state)&&(!intent||intent===w.intent)&&w;
 },{site:scope.site,id:workerId,intent},timeout);
}
try{
 await launch('warm');await page.goto(origin+'/preboot');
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
 report.exterior=sha(await page.locator('#scene').screenshot({path:path('athenaeum-exterior.png'),timeout:15000}));
 report.outsideNoService=await page.evaluate(site=>window.__mythwroughtTest.ordinaryRegisteredLibraryVisit(site),scope.site);
 assert.equal(report.outsideNoService,null);
 const activeWalk=worker('walk-to-reading-room',55000);
 activeWalk.catch(()=>{});
 const walked=await walkStockStopBatch(page,route.slice(1),0,70000,true,fitted.tight.filter(i=>i>0).map(i=>i-1));
 assert.equal(walked.completed.length,route.length-1,JSON.stringify(walked.blocked));
 report.openLeafs=fitted.receipts;report.realWalking=walked;report.commute=await activeWalk;await note('actual road, original entrance and visitor route walked');
 report.staffed=await worker('tend-reading-room');
 report.visit=await wait(site=>window.__mythwroughtTest?.ordinaryRegisteredLibraryVisit(site)||null,scope.site);
 assert.deepEqual([report.visit.id,report.visit.service,report.visit.canonicalId,report.visit.sourceVersion],
   [visitId,'library-visit',source.canonicalId,source.sourceVersion]);
 let live=await persisted();const liveDeadline=performance.now()+5000;while(live.landmark?.id!==visitId&&performance.now()<liveDeadline){await new Promise(r=>setTimeout(r,80));live=await persisted();}assert.equal(live.landmark?.id,visitId);
 report.liveLandmark=live.landmark;
 await note('grounded original librarian served a genuine free visit');
 // The real schedule holds the librarian while this visitor occupies the
 // staffed cell. Leave normally along the adjacent already-walked source
 // floor, not by altering the actor or advancing a software clock.
 assert.equal(Math.abs(adjacent[0]-publicStop[0])+Math.abs(adjacent[2]-publicStop[2]),1);
 assert.equal(adjacent[1],publicStop[1]);
 const returnedPlayer=await walkStockStopBatch(page,[adjacent],0,8000,true);
 assert.equal(returnedPlayer.completed.length,1,JSON.stringify(returnedPlayer.blocked));
 report.visitorSteppedOff=returnedPlayer.completed[0];
 assert.equal(await page.evaluate(site=>window.__mythwroughtTest.ordinaryRegisteredLibraryVisit(site),scope.site),null);
 assert.deepEqual((await persisted()).landmark,live.landmark);
 await note('visitor left the service cell by normal movement');
 report.returned=await worker('tend-catalogue',25000);
 report.hud=sha(await page.locator('#scene').screenshot({path:path('athenaeum-reading-room.png'),timeout:15000}));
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

