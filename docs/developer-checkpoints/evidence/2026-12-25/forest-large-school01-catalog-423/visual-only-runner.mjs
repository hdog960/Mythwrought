import assert from 'node:assert/strict';import {createHash} from 'node:crypto';import {createServer} from 'node:http';import {readFile,writeFile,mkdir} from 'node:fs/promises';import {extname,resolve} from 'node:path';import {chromium} from 'file:///C:/Users/Hunter/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs';import {recoverScopedSettlementFixture} from './tests/helpers/civ-reviewed-offline-stage.mjs';import {startColdCustody,retireSavedTab} from './tests/helpers/civ-prestige-cold-custody.mjs';import {walkStockStopBatch} from './tests/helpers/aetherwilds-stock-walk.mjs';import {readOrdinaryPlacementReceipts} from './tests/helpers/civ-ordinary-service-ledger.mjs';import {describeProceduralSettlement,settlementLandmarkId} from './src/civilization/settlement-identity.mjs';import {openVillagePlacementStage,consecutiveVillageRoadStages} from './src/civilization/placement-stage.mjs';import {saveFingerprint} from './src/persistence.mjs';import {gunzipSync} from 'node:zlib';import {fitPinnedOpenLeafCourse} from './tools/civilization/pinned-door-player-course.mjs';import {inspectSavedVillageStage} from './tools/civilization/village-plot-replay.mjs';import {pavedRoadPosition} from './src/civilization/village-road.mjs';import {collides} from './src/voxel.mjs';import{registeredSchoolFor}from'./src/civilization/ordinary-registered-school.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex'), [n,i,out,mode,expectedSeal]=process.argv.slice(2),t='D:/Mythwrought-Local-Workforce-DOT/pixel-mountain01-stage';assert(out&&['--validate-only','--browser-proof'].includes(mode)&&[1,2].includes(+i));const read=path=>readFile(new URL(path,import.meta.url)),typed=JSON.parse(await readFile(t+'/'+n+'-typed-inputs-DOT.json')),source=JSON.parse(await readFile(t+'/'+n+'-registry-row-DOT.json'));assert(registeredSchoolFor({...source,turns:0}));const site=typed.sites[+i-1],pairSha256=site.evidence.bearing,raw=await readFile(t+'/'+n+'-Site'+i+'-pair-DOT.json');assert.equal(sha(raw),pairSha256);const pair=JSON.parse(raw),{scope,placement,paving}=pair,{placementSha256,pavingSha256}=site.scope;assert.deepEqual([sha(placement),sha(paving)],[placementSha256,pavingSha256]);assert(consecutiveVillageRoadStages(placement,paving,scope));const final=openVillagePlacementStage(paving,scope).stage,plot=final.plots[0];assert.deepEqual([plot.canonicalId,plot.sourceVersion,plot.origin,plot.turns],[source.canonicalId,source.sourceVersion,site.scope.origin,0]);const manifest=await read('./nonblock-stage-assets.json'),{assets,version}=JSON.parse(manifest);assert.equal(sha(manifest),expectedSeal);assert.equal(sha(await read('./src/main.mjs')),assets['./src/main.mjs']);const rawSetup=Buffer.from(JSON.stringify({source,site,seal:expectedSeal})),key='registered-library-candidate-'+pairSha256;const name=describeProceduralSettlement({id:scope.site,classification:source.settlement,biome:source.biome}).name;const workerId=scope.site+':'+source.key+':teacher',visitId=settlementLandmarkId(scope.site,source.key),savedKey='mythwrought-civ-'+scope.site+':'+source.key+'-workday-v1:'+scope.seed;const blueprintBytes=gunzipSync(await read('./assets/civilization/ordinary-desert-production/services/'+source.sourceVersion+'.json.gz'));assert.equal(sha(blueprintBytes),source.sourceVersion);const exactBlueprint=JSON.parse(blueprintBytes),at=p=>p.map((v,k)=>v+plot.origin[k]);const originalDoors=exactBlueprint.openings.filter(p=>p.plannedClosure==='pack2:020').map(p=>({...p,at:at(p.at)}));const {schoolPublicApproachVisitorCourse}=await import('./tools/civilization/school-public-approach-course.mjs');const winner=JSON.parse(await read('./'+n+'-public-winner.json'));let roadStart;const routeRaw=await inspectSavedVillageStage(paving,world=>{const route=schoolPublicApproachVisitorCourse(world,winner,final,source.station.entry.map(at),site.nativeRoute);const first=route[0];roadStart=[Math.floor(first[0]),Math.ceil(first[1]),Math.floor(first[2])];return route.filter((p,i)=>i===0||p.some((v,k)=>v!==route[i-1][k]));},{allowCompactPack1:true});const fitted=fitPinnedOpenLeafCourse(routeRaw,originalDoors,JSON.parse(final.staged.pack2[0]).cells);assert(fitted.ok,JSON.stringify(fitted));const route=fitted.points;assert(route.length<96&&route.every(r=>r.every(Number.isFinite)));const publicCell=at(source.station.publicCell);assert.deepEqual(route.at(-1),[publicCell[0]+.5,publicCell[1],publicCell[2]+.5]);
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
try{await launch('warm');custody.observeNavigation(origin+'/preboot');await page.goto(origin+'/preboot');await page.evaluate(async()=>{await navigator.serviceWorker.register('/sw-m5.js',{scope:'/',updateViaCache:'none'});});await wait(()=>navigator.serviceWorker.controller?.state==='activated',null,110000);assert(await recoverScopedSettlementFixture(page,{identity:scope,placement,paving,expected:[placementSha256,pavingSha256],name}));await boot();report.warmOwners=await owners();const {readSettlementPlotBearing}=await import('./src/civilization/site-discovery.mjs');const camera=await inspectSavedVillageStage(paving,world=>{const [x,y,z]=plot.origin,target=[x+source.station.extents.x/2,y+6,z+1.5],candidates=[];for(const dx of [0,-10,10,-20,20,-30,30])for(const dz of [15,18,21,24,27,30]){const cx=x+Math.floor(source.station.extents.x/2)+dx,cz=z-dz;const b=readSettlementPlotBearing(world,cx,cz,source.biome);if(!b||b.water)continue;const feet=b.topY+1,from=[cx+.5,feet+1.55,cz+.5];if(collides(world,from[0],feet,from[2])||!collides(world,from[0],feet-.002,from[2]))continue;const dist=Math.hypot(...target.map((v,k)=>v-from[k]));let blocked=0;for(let t=.025;t<.94;t+=.025){const p=from.map((v,k)=>v+(target[k]-v)*t);if(world.get(...p.map(Math.floor))!==0)blocked++;}candidates.push({at:[cx,feet,cz],target,blocked,score:blocked*100+Math.abs(feet-(y+3))*5+Math.abs(dist-23)+Math.abs(dx)*.05});}candidates.sort((a,b)=>a.score-b.score);assert(candidates.length);return candidates.slice(0,6);},{allowCompactPack1:true});report.cameraAttempts=[];const {visualFrameHandoff,sourceVisualOccupancy}=await import('./tests/helpers/civ-prestige-visual-handoff.mjs');const rows=exactBlueprint.cells.filter(c=>c.at[2]<=3&&['live:stone','live:wood'].includes(c.asset)&&['wall','floor','roof','foundation'].includes(c.role)).map(c=>({at:at(c.at),id:c.asset==='live:stone'?3:5,manual:false,role:c.role}));const {BLOCK}=await import('./src/voxel.mjs');for(const r of rows)if(r.id===5)r.id=BLOCK.WOOD;assert(rows.length>20);const actual=await page.evaluate(rows=>rows.map(r=>window.__mythwroughtTest.block(...r.at)),rows);const occupancy=sourceVisualOccupancy(rows,actual);assert(occupancy.ok,JSON.stringify(occupancy.failures.slice(0,3)));let witness;for(const candidate of camera){try{await page.evaluate(({at,target})=>{const t=window.__mythwroughtTest;t.teleportCave(...at);t.aimAtStagedPoint(...target);},candidate);await wait(({at})=>{const t=window.__mythwroughtTest,p=t.m5ObservedPose();return t.flightInfo().resident&&p.onGround&&Math.abs(p.x-at[0]-.5)<.15&&Math.abs(p.z-at[2]-.5)<.15&&p;},candidate,6500);await page.evaluate(()=>window.__mythwroughtTest.startCivVisualWitness());const deadline=Date.now()+5000;do{const f=await page.evaluate(()=>window.__mythwroughtTest.civVisualWitnessFrame());witness=visualFrameHandoff(rows,f,{target:candidate.target,priorFrame:0});if(witness.ready)break;await new Promise(r=>setTimeout(r,120));}while(Date.now()<deadline);report.cameraAttempts.push({candidate,witness});if(witness.ready){report.camera=candidate;report.frontage=sha(await page.locator('#scene').screenshot({path:path('frontage.png'),timeout:15000}));break;}}catch(e){report.cameraAttempts.push({candidate,error:e.message});}finally{await page.evaluate(()=>window.__mythwroughtTest.stopCivVisualWitness()).catch(()=>{});}}report.witness=witness;report.occupancy=occupancy;assert(witness?.ready&&report.frontage,JSON.stringify(report.cameraAttempts));const inside=at(source.station.publicCell),target=[plot.origin[0]+source.station.extents.x/2,inside[1]+1,plot.origin[2]+source.station.extents.z/2];await page.evaluate(({inside,target})=>{const t=window.__mythwroughtTest;t.teleportCave(...inside);t.aimAtStagedPoint(...target);},{inside,target});const interiorPose=await wait(({inside})=>{const t=window.__mythwroughtTest,p=t.m5ObservedPose();return t.flightInfo().resident&&p.onGround&&Math.abs(p.feet-inside[1])<.025&&Math.abs(p.x-inside[0]-.5)<.15&&Math.abs(p.z-inside[2]-.5)<.15&&p;},{inside},6500);const beforeFrame=await page.locator('#scene').getAttribute('data-rendered-frames');await wait(old=>Number(document.querySelector('#scene')?.dataset.renderedFrames)>Number(old)+7,beforeFrame,5000);report.interiorPose=interiorPose;report.interior=sha(await page.locator('#scene').screenshot({path:path('interior.png'),timeout:15000}));/* Additional same-session observations; broad/near results are kept separately.
The normal approach may expose a real streaming transition; never treat a near
view as proof that ordinary approach was clear. */
const structureRows=exactBlueprint.cells.filter(c=>['live:stone','live:wood'].includes(c.asset)&& ['wall','floor','roof','foundation'].includes(c.role)).map(c=>({at:at(c.at),id:c.asset==='live:stone'?BLOCK.STONE:BLOCK.WOOD,manual:false,role:c.role}));
async function distanceWitness(label,stand,aim,anchors){
 const observations={stand,aim,anchorCount:anchors.length};try{
  assert(anchors.length>20);
  await page.evaluate(({stand,aim})=>{const t=window.__mythwroughtTest;t.teleportCave(...stand);t.aimAtStagedPoint(...aim);},{stand,aim});
  observations.pose=await wait(({stand})=>{const t=window.__mythwroughtTest,p=t.m5ObservedPose();return t.flightInfo().resident&&p.onGround&&Math.abs(p.feet-stand[1])<.025&&Math.abs(p.x-stand[0]-.5)<.15&&Math.abs(p.z-stand[2]-.5)<.15&&p;},{stand},6500);
  const cells=await page.evaluate(anchors=>anchors.map(r=>window.__mythwroughtTest.block(...r.at)),anchors);
  observations.occupancy=sourceVisualOccupancy(anchors,cells);assert(observations.occupancy.ok);
  await page.evaluate(()=>window.__mythwroughtTest.startCivVisualWitness());const deadline=Date.now()+5000;
  do{const f=await page.evaluate(()=>window.__mythwroughtTest.civVisualWitnessFrame());observations.witness=visualFrameHandoff(anchors,f,{target:aim,priorFrame:0});if(observations.witness.ready)break;await new Promise(r=>setTimeout(r,120));}while(Date.now()<deadline);
  observations.image=sha(await page.locator('#scene').screenshot({path:path(label+'.png'),timeout:15000}));
  observations.classification=observations.witness.ready?'actual-grounded-view':'source-present-streaming-or-camera-review-required';
 }catch(e){observations.error=e.message;observations.classification='exact-view-unresolved';}finally{await page.evaluate(()=>window.__mythwroughtTest.stopCivVisualWitness()).catch(()=>{});}
 return observations;
}
const authoredEntrance=at(source.station.entrance.at),approachTarget=[authoredEntrance[0]+.5,authoredEntrance[1]+1.5,authoredEntrance[2]+.5];
const approachRows=structureRows.filter(r=>Math.abs(r.at[0]-authoredEntrance[0])<=8&&Math.abs(r.at[2]-authoredEntrance[2])<=10);
const lengthFromEntrance=Math.hypot(source.station.publicCell[0]-source.station.entrance.at[0],source.station.publicCell[2]-source.station.entrance.at[2]);
const deepRoom=exactBlueprint.spaces.filter(x=>Array.isArray(x.access)).map(x=>({access:x.access,distance:Math.hypot(x.access[0]-source.station.publicCell[0],x.access[2]-source.station.publicCell[2])})).sort((a,b)=>b.distance-a.distance)[0];
const deepGeometry=deepRoom?.distance>=20&&Math.max(source.station.extents.x,source.station.extents.z)>=30;
if(lengthFromEntrance>=12&&source.station.course.length>=12||deepGeometry){
 let localStand=source.station.course[Math.floor(source.station.course.length/2)].map(Math.floor),localTarget=source.station.publicCell;
if(deepGeometry&&lengthFromEntrance<12){const mid=deepRoom.access.map((v,i)=>(v+source.station.publicCell[i])/2),doors=new Set(exactBlueprint.openings.filter(d=>d.kind==='door'||d.kind==='entrance').map(d=>d.at.join(',')));const floor=new Set(exactBlueprint.cells.filter(c=>c.role==='floor'&&c.asset===source.station.floorAsset).map(c=>[c.at[0],c.at[1]+1,c.at[2]].join(',')));const choices=exactBlueprint.navigation.filter(n=>n.mode==='walk'&&n.at[1]===source.station.publicCell[1]&&floor.has(n.at.join(','))&&!doors.has(n.at.join(','))).sort((a,b)=>Math.hypot(...a.at.map((v,i)=>v-mid[i]))-Math.hypot(...b.at.map((v,i)=>v-mid[i])));assert(choices.length);localStand=choices[0].at;localTarget=deepRoom.access;}
const nearStand=at(localStand),targetCell=at(localTarget),nearTarget=[targetCell[0]+.5,targetCell[1]+1,targetCell[2]+.5];
 const nearRows=structureRows.filter(r=>Math.abs(r.at[0]-nearStand[0])<=11&&Math.abs(r.at[2]-nearStand[2])<=11);
 const signedRoad=[winner.roadStart.x,winner.roadStart.feet,winner.roadStart.z];
assert(signedRoad.every(Number.isSafeInteger),'signed road pose must be integral');
const roadCandidates=[signedRoad,...final.road.map(({at})=>[at[0],at[1]+1,at[2]]).sort((a,b)=>Math.hypot(a[0]-signedRoad[0],a[2]-signedRoad[2])-Math.hypot(b[0]-signedRoad[0],b[2]-signedRoad[2]))].filter((v,i,all)=>all.findIndex(w=>w.join()===v.join())===i).slice(0,3);
report.streetAttempts=[];for(const stand of roadCandidates){const result=await distanceWitness('street-approach',stand,approachTarget,approachRows);report.streetAttempts.push(result);if(result.witness?.ready&&result.image){report.streetApproach=result;break;}}report.streetApproach??=report.streetAttempts.at(-1);
 report.nearAttempts=[];
const doorwayCells=new Set(exactBlueprint.openings.filter(d=>d.kind==='door'||d.kind==='entrance').map(d=>d.at.join(',')));
const alternatives=source.station.course.map(p=>p.map(Math.floor)).filter(p=>!doorwayCells.has(p.join(','))).map(p=>at(p)).sort((a,b)=>Math.hypot(a[0]-nearStand[0],a[2]-nearStand[2])-Math.hypot(b[0]-nearStand[0],b[2]-nearStand[2]));
for(const stand of [nearStand,...alternatives].filter((v,i,all)=>all.findIndex(w=>w.join()===v.join())===i).slice(0,5)){
 const rows=structureRows.filter(r=>Math.abs(r.at[0]-stand[0])<=11&&Math.abs(r.at[2]-stand[2])<=11);
 const r=await distanceWitness('near-corridor',stand,nearTarget,rows);report.nearAttempts.push(r);
 if(r.witness?.ready&&r.occupancy?.ok&&r.image&&r.pose?.onGround){report.nearCorridor=r;break;}
}
report.nearCorridor??=report.nearAttempts.at(-1);
 report.distanceControls={recess:'catalog-390',corridor:'catalog-391',policy:'near evidence does not excuse player-visible streaming in ordinary street view'};
}
await note('new visual-only frontage, no replay of worker proof');report.ok=true;}catch(e){report.ok=false;report.error=e.message;process.exitCode=1;}finally{if(context)await context.close();if(server.listening)await stop();report.elapsedMs=elapsed();await writeFile(path('visual-report.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({ok:report.ok,cam:report.camera,error:report.error,elapsedMs:report.elapsedMs,frontage:report.frontage}));}
