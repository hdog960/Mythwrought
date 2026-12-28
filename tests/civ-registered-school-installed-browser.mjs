import assert from'node:assert/strict';import{recheckHugeShellPlan,wholeShellWindowPolicy}from'../tools/civilization/prestige-huge-shell-plan.mjs';import{withQualificationCanvasMode}from'./helpers/civ-qualification-owned-canvas-mode.mjs';import{awaitOwnedCanvasLayout}from'./helpers/civ-shop-owned-canvas-readiness.mjs';import{createHash}from'node:crypto';import{createServer}from'node:http';import{readFile,writeFile,mkdir}from'node:fs/promises';import{extname,resolve}from'node:path';import{createRequire}from'node:module';
import{installedBrowserDependency}from'../tools/civilization/ordinary-theater-browser-dependency.mjs';import{recoverScopedSettlementFixture,assertPrestigeQualificationLaunch,armPrestigeQualification,verifyPrestigeQualification}from'./helpers/civ-reviewed-offline-stage.mjs';import{retireSavedTab}from'./helpers/civ-prestige-cold-custody-observed.mjs';import{walkStockStopBatch,aimStockVoxel}from'./helpers/aetherwilds-stock-walk.mjs';import{readOrdinaryPlacementReceipts}from'./helpers/civ-ordinary-service-ledger.mjs';import{describeProceduralSettlement,settlementLandmarkId}from'../src/civilization/settlement-identity.mjs';import{openVillagePlacementStage,consecutiveVillageRoadStages,villagePlacementStageScope}from'../src/civilization/placement-stage.mjs';import{saveFingerprint}from'../src/persistence.mjs';import{fitPinnedOpenLeafCourse}from'../tools/civilization/pinned-door-player-course.mjs';import{inspectSavedVillageStage}from'../tools/civilization/village-plot-replay.mjs';import{registeredSchoolFor,registeredSchoolSource,inspectRegisteredSchool}from'../src/civilization/ordinary-registered-school.mjs';import{schoolPublicApproachVisitorCourse,validateSchoolPublicApproach,replaySchoolPublicApproach}from'../tools/civilization/school-public-approach-course.mjs';import{originalInstitutionPlacement}from'../src/civilization/original-institution.mjs';import{resolveHearthCell}from'../src/civilization/hearth-materializer.mjs';import{BLOCK}from'../src/voxel.mjs';import{sourceVisualOccupancy,visualFrameHandoff}from'./helpers/civ-prestige-visual-handoff.mjs';import{projectSourceEnvelopeBounds,fullSourceEnvelope}from'../tools/civilization/source-composition-screen.mjs';import{recheckForegroundExteriorPlan}from'../tools/civilization/prestige-foreground-clear-exterior.mjs';import{waitColdAuthoritativeHealth}from'../tools/civilization/cold-authoritative-health.mjs';import{readRegisteredSchoolTrialInput}from'../tools/civilization/registered-school-runner-input.mjs';import{prepareSchoolObservedCustody}from'../tools/civilization/school-observed-custody.mjs';import{verifySchoolSavedWorkday,verifySchoolResidentSaveSubject}from'../tools/civilization/school-save-gate.mjs';import{verifyRegisteredSchoolCompiledSource}from'../tools/civilization/registered-school-compiled-preflight.mjs';import{openOrdinaryDesertProduction}from'../src/civilization/ordinary-desert-production.mjs';import{trackShopPlayer}from'../tools/civilization/shop-survival.mjs';import{walkSchoolObserved,walkSchoolObservedRoute,verifySchoolWalkObserver}from'../tools/civilization/school-walk-guard.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex'),hash=v=>sha(JSON.stringify(v)),[input,subjectSha256,i,out,mode,expectedSeal]=process.argv.slice(2);assert(['A','B'].includes(i)&&['--validate-only','--browser-proof'].includes(mode));const trial=readRegisteredSchoolTrialInput(input,subjectSha256,i),read=path=>readFile(new URL('../'+path.replace(/^\.\//,''),import.meta.url)),raw=trial.read(i+'-pair.json'),pair=JSON.parse(raw),scope=villagePlacementStageScope(pair.placement),{placement,paving}=pair,placementSha256=sha(placement),pavingSha256=sha(paving),pairSha256=sha(raw),nativeBytes=trial.read(i+'-native.json'),native=JSON.parse(nativeBytes),res=trial.res;
assert.equal(res.pairSha256,pairSha256);assert.equal(res.nativeReportSha256,sha(nativeBytes));assert(consecutiveVillageRoadStages(placement,paving,scope));const final=openVillagePlacementStage(paving,scope).stage,placed=openVillagePlacementStage(placement,scope).stage,plot=final.plots[0];const source=JSON.parse(trial.read('registered-row.json')),job=JSON.parse(trial.read('job-ready-receipt.json')),contract=job.entry.placement;assert(registeredSchoolFor({...source,turns:0}));assert.equal(registeredSchoolSource(plot).placementContractSha256,hash(contract));assert.deepEqual([plot.canonicalId,plot.sourceVersion,plot.origin,plot.turns],[source.canonicalId,source.sourceVersion,res.origin,res.turns]);const manifest=await read('./nonblock-stage-assets.json'),{assets,version}=JSON.parse(manifest);assert.equal(sha(manifest),expectedSeal);assert.equal(sha(await read('./src/main.mjs')),assets['./src/main.mjs']);const key='registered-school-candidate-'+pairSha256,name=describeProceduralSettlement({id:scope.site,classification:source.settlement,biome:source.biome}).name;const workerId=scope.site+':'+source.canonicalId.replaceAll(':','-')+':teacher',visitId=settlementLandmarkId(scope.site,source.canonicalId.replaceAll(':','-')),savedKey='mythwrought-civ-'+workerId+'-workday-v1:'+scope.seed;
const blueprintBytes=trial.read('original-source.json');assert.equal(sha(blueprintBytes),source.sourceVersion);const exactBlueprint=JSON.parse(blueprintBytes),base=new URL("http://localhost/assets/civilization/"),compiled=await openOrdinaryDesertProduction({assets:base,fetcher:async url=>{const u=new URL(url);assert(u.origin===base.origin&&u.pathname.startsWith(base.pathname));return new Response(await read("./assets/civilization/"+u.pathname.slice(base.pathname.length)));}}),compiledProof=await verifyRegisteredSchoolCompiledSource({catalog:compiled.catalog,plot,contract,blueprint:exactBlueprint}),at=p=>p.map((v,k)=>v+plot.origin[k]);const originalDoors=exactBlueprint.openings.filter(p=>p.plannedClosure==='pack2:020').map(p=>({...p,at:at(p.at)}));const nativePublicApproach=native.results[0].accepted.publicApproachCourse,winner=validateSchoolPublicApproach(nativePublicApproach,{scope,plot,contract,placement,paving,placed,paved:final,classification:source.settlement,entrance:{at:at(source.station.entrance.at),facing:source.station.entrance.facing}});
const rows=originalInstitutionPlacement(exactBlueprint,source.sourceVersion).overlay.staticPlacements.map(c=>{const{asset,role}=c;if(asset==='live:stone'||asset==='live:wood')return{at:at(c.at),asset,role,manual:false,id:asset==='live:stone'?BLOCK.STONE:BLOCK.WOOD};const{numericId:id,orientation}=resolveHearthCell(c);return{at:at(c.at),asset,role,manual:true,id,orientation};});
const cameraRaw=trial.read(i+'-camera.json');assert.equal(sha(cameraRaw),res.cameraPlanSha256);const cameraOriginal=JSON.parse(cameraRaw).plan;assert.equal(cameraOriginal.rowsSha256,hash(rows));const cameraPlan={...cameraOriginal,manifestSha256:expectedSeal};let roadStart;
const routeRaw=await inspectSavedVillageStage(paving,world=>{const school=inspectRegisteredSchool(world,exactBlueprint,plot);assert(school?.hasOriginalFittings(world));const identity={plot,viewport:cameraPlan.viewport,manifestSha256:expectedSeal,pairSha256,nativeSha256:sha(nativeBytes)};if(cameraPlan.policy?.requiresSegments===true){assert.deepEqual(cameraPlan.policy,wholeShellWindowPolicy(rows));assert(cameraPlan.ready&&cameraPlan.wholeShellCredit===false&&cameraPlan.views.filter(v=>v.kind==='complementary-shell-segment').length>=2);assert(recheckHugeShellPlan(world,rows,cameraPlan,identity));}else assert(recheckForegroundExteriorPlan(world,rows,cameraPlan,identity));const route=schoolPublicApproachVisitorCourse(world,winner,final,source.station.entry.map(at),school.route);const first=route[0];roadStart=[Math.floor(first[0]),Math.ceil(first[1]),Math.floor(first[2])];return route;},{allowCompactPack1:true});
const fitted=fitPinnedOpenLeafCourse(routeRaw,originalDoors,JSON.parse(final.staged.pack2[0]).cells);assert(fitted.ok,JSON.stringify(fitted));const route=fitted.points;assert(route.length<128&&route.every(r=>r.every(Number.isFinite)));const publicCell=at(source.station.publicCell);assert.deepEqual(route.at(-1),[publicCell[0]+.5,publicCell[1],publicCell[2]+.5]);const adjacent=route.at(-2),publicStop=route.at(-1);assert.equal(Math.abs(adjacent[0]-publicStop[0])+Math.abs(adjacent[2]-publicStop[2]),1);assert.equal(adjacent[1],publicStop[1]);const {chromium,executablePath}=installedBrowserDependency({requireFromLauncher:createRequire(import.meta.url)});if(mode==='--validate-only'){await prepareSchoolObservedCustody(resolve(out,'profile'),'http://127.0.0.1:1');console.log(JSON.stringify({ready:true,label:i,manifest:expectedSeal,compiledProof,pairSha256,scope,workerId,routeStops:route.length,owners:cameraPlan.owners.length,cameras:cameraPlan.views.length}));process.exit(0);}if(cameraPlan.policy?.requiresSegments===true)assert(trial.spec.authority===true&&trial.spec.previewOnly===false,'Segmented school actual requires root-signed authority, not dry-preview inputs');assertPrestigeQualificationLaunch();assert.equal(process.env.CHROMIUM_ARGS,'--enable-gpu --use-gl=angle --use-angle=d3d11 --disable-software-rasterizer --disable-crash-reporter');

async function run(){
const start=performance.now(),elapsed=()=>Math.round(performance.now()-start);
const report={scope,source,plot,compiledProof,nativePublicApproach,...(cameraPlan.policy?.requiresSegments?{segmentedPlan:cameraPlan,cameraPlanSha256:sha(cameraRaw),nativeSha256:sha(nativeBytes)}:{}),visualOnly:i==="A",roleReplay:false,saveInvoked:false,savedKey,visitId,placementSha256,pavingSha256,pairSha256,version,manifestSha256:sha(manifest),authority:'isolated-candidate-only',admitted:false,steps:[],errors:[]};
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
const custody=await prepareSchoolObservedCustody(profile,origin);report.custody=custody.data;
const close=async label=>{await retireSavedTab(page,origin);await context.close();context=null;await custody.closed(label);};
async function launch(label){
 context=await chromium.launchPersistentContext(profile,{executablePath,headless:true,
   viewport:{width:1600,height:656},isMobile:true,hasTouch:true,args:process.env.CHROMIUM_ARGS.split(' ')});
 page=context.pages()[0]??await context.newPage();
 page.setDefaultTimeout(30000);
 page.on('pageerror',e=>report.errors.push(e.message));
 await custody.begin(page,label);assert(await armPrestigeQualification(page,origin,scope,[placementSha256,pavingSha256]));
}
async function boot(){
 await context.setOffline(true);
 custody.observeNavigation(origin+'/?alpha-preview');
 const resp=await page.goto(origin+'/?alpha-preview',{waitUntil:'domcontentloaded'});
 assert(resp?.fromServiceWorker());
 assert.equal(sha(await resp.body()),assets['./']);
 await wait(({seed,generator})=>{const t=window.__mythwroughtTest,p=t?.fourBiomeProfile();return p?.seed===seed&&p.generator===generator&&t.ordinarySettlementStatus().saveLease;},scope,85000);
 if(await page.locator('#closeHelp').isVisible())await page.locator('#closeHelp').tap();report.qualification=await verifyPrestigeQualification(page,scope,[placementSha256,pavingSha256]);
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
async function exteriorViews(){return withQualificationCanvasMode(page,cameraPlan.viewport,async()=>{if(cameraPlan.viewport.width===1252)await awaitOwnedCanvasLayout(page,cameraPlan.viewport,{record:doc=>writeFile(path('owned-canvas-layout.json'),JSON.stringify(doc,null,2)+'\n',{flag:'wx'})});return measureExteriorViews();});}
async function measureExteriorViews(){
 const canvas=await page.evaluate(()=>{const c=document.querySelector('#scene');return {width:c.width,height:c.height}});assert.deepEqual(canvas,cameraPlan.viewport);const ids=await page.evaluate(rows=>rows.map(r=>r.manual?window.__mythwroughtTest.manual14Block(...r.at)?.numericId:window.__mythwroughtTest.block(...r.at)),rows);report.occupancy=sourceVisualOccupancy(rows,ids);assert(report.occupancy.ok);report.exteriorViews=[];const covered=new Set();
 for(const [n,v] of cameraPlan.views.entries()){
 await page.evaluate(seat=>window.__mythwroughtTest.teleportCave(...seat),v.seat);await wait(seat=>{const t=window.__mythwroughtTest,p=t.m5ObservedPose();return t.flightInfo().resident&&p.onGround&&!p.creative&&Math.floor(p.x)===seat[0]&&Math.floor(p.z)===seat[2]&&Math.abs(p.feet-seat[1])<.025;},v.seat);const priorFrame=await page.evaluate(()=>Number(document.querySelector('#scene').dataset.renderedFrames));await aimStockVoxel(page,v.target.map(n=>n-.5));await page.evaluate(()=>window.__mythwroughtTest.startCivVisualWitness());try{const stopAt=Date.now()+25000;let last,samples=[];while(Date.now()<stopAt){const f=await page.evaluate(()=>window.__mythwroughtTest.civVisualWitnessFrame());if(f&&f.frame>priorFrame+8&&f.frame!==samples.at(-1)?.frame){const w=visualFrameHandoff(rows,f,{target:v.target,priorFrame});last=w;const acceptable=w.ready||(w.reason==='camera-selection'&&w.legal&&w.aimed&&w.healthy&&w.fresh&&w.expected.length&&!w.missing.length&&!w.pending.length&&!w.notDrawn.length);if(acceptable&&(!v.kind?fullSourceEnvelope(projectSourceEnvelopeBounds(rows,f.camera)):true)&&v.countable.every(k=>w.expected.includes(k))){samples.push({frame:f,witness:w});if(samples.length>=4)break;}else samples=[];}await new Promise(r=>setTimeout(r,55));}assert.equal(samples.length,4,JSON.stringify(last));const file='exterior-'+n+'.png',bytes=await page.locator('#scene').screenshot({path:path(file),timeout:10000});assert.equal(bytes.readUInt32BE(16)*canvas.height,bytes.readUInt32BE(20)*canvas.width);const proof={label:v.label,kind:v.kind??'whole-shell',seat:v.seat,target:v.target,priorFrame,samples,imageName:file,imageSha256:sha(bytes)};report.exteriorViews.push(proof);for(const k of samples.at(-1).witness.expected)covered.add(k);await note('actual exterior '+n+' '+covered.size+'/'+cameraPlan.owners.length);}finally{await page.evaluate(()=>window.__mythwroughtTest.stopCivVisualWitness());}
 }
 assert.deepEqual([...covered].sort(),cameraPlan.owners.toSorted());report.visualOwnerUnion=[...covered].sort();report.visualReviewPending=true;
}

try{
 await launch('warm');custody.observeNavigation(origin+'/preboot');await page.goto(origin+'/preboot');
 await page.evaluate(async()=>{await navigator.serviceWorker.register('/sw-m5.js',{scope:'/',updateViaCache:'none'});});
 await wait(()=>navigator.serviceWorker.controller?.state==='activated',null,110000);
 assert(await recoverScopedSettlementFixture(page,{identity:scope,placement,paving,expected:[placementSha256,pavingSha256],name}));
 await page.evaluate(({key,pairSha256})=>localStorage.setItem(key,pairSha256),{key,pairSha256});
 await boot();report.warmOwners=await owners();await note('exact ordinary land and road reopened in installed game');if(i==='A'){await exteriorViews();assert.deepEqual(await owners(),report.warmOwners);await close('warm');await stop();report.ok=true;report.freshPlacementOnly=true;return;}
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
 const player=await page.evaluateHandle(trackShopPlayer);assert(await verifySchoolWalkObserver(player));report.warmHealth=await waitColdAuthoritativeHealth(page,{seed:scope.seed,player});const activeWalk=worker('walk-to-classroom',55000);
 activeWalk.catch(()=>{});
 const walked=route.length-1>64?await walkSchoolObservedRoute(page,route,0,70000,true,player):await walkSchoolObserved(page,route.slice(1),0,70000,true,player);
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
 const returnedPlayer=await walkSchoolObserved(page,[adjacent],0,8000,true,player);
 assert.equal(returnedPlayer.completed.length,1,JSON.stringify(returnedPlayer.blocked));
 report.visitorSteppedOff=returnedPlayer.completed[0];
 assert.equal(await page.evaluate(site=>window.__mythwroughtTest.ordinaryRegisteredSchoolVisit(site),scope.site),null);
 assert.deepEqual((await persisted()).landmark,live.landmark);
 await note('visitor left the service cell by normal movement');
 const returnTimeout=Math.min(60000,Math.max(25000,source.station.course.length*900));
report.returnDeadline={routeStops:source.station.course.length,timeoutMs:returnTimeout};
try{report.returned=await worker('prepare-at-teacher-area',returnTimeout);}
catch(error){report.returnObserved=await page.evaluate(({site,id})=>({worker:window.__mythwroughtTest.ordinaryVillageWorkday('teacher',site),pose:window.__mythwroughtTest.m5ObservedPose()}),{site:scope.site,id:workerId});throw error;}
 report.hud=sha(await page.locator('#scene').screenshot({path:path('school-reading-room.png'),timeout:15000}));
 await note('actual worker completed the public shift and returned; live visitor landmark persisted');
 await exteriorViews();const saveSeat=adjacent.map(Math.floor);await page.evaluate(p=>window.__mythwroughtTest.teleportCave(...p),saveSeat);await wait(seat=>{const t=window.__mythwroughtTest,p=t.m5ObservedPose();return t.flightInfo().resident&&p.onGround&&!p.creative&&Math.floor(p.x)===seat[0]&&Math.floor(p.z)===seat[2]&&Math.abs(p.feet-seat[1])<.025;},saveSeat);assert.equal(await page.evaluate(site=>window.__mythwroughtTest.ordinaryRegisteredSchoolVisit(site),scope.site),null);report.residentSaveTeacher=await worker(null);verifySchoolResidentSaveSubject(report.residentSaveTeacher,{workerId});const endHealth=await player.evaluate(p=>p.read());report.warmEndHealth=endHealth;assert(!endHealth.incident);await player.dispose();await page.locator('#menu').tap();
 if(await page.locator('#advancedMenu').getAttribute('open')===null)await page.locator('#advancedMenu summary').first().tap();
 await page.locator('#save').tap();report.saveInvoked=true;
 await page.getByText('World edits verified and saved',{exact:true}).waitFor();
 report.saved=await persisted();
 verifySchoolSavedWorkday(report.saved.workday,{workerId,placementSha256});const {payload,checksum}=JSON.parse(report.saved.workday);
 assert.equal(saveFingerprint(payload),checksum);
 const durable=JSON.parse(payload);
 assert.deepEqual([durable.id,durable.placement,report.saved.landmark?.id],[workerId,placementSha256,visitId]);
 await note('normal Settings Save retained exact worker schedule and real visitor record');
 await close('warm');await stop();report.originClosed='ECONNREFUSED';
 await assert.rejects(fetch(origin,{signal:AbortSignal.timeout(4000)}),e=>e.cause?.code==='ECONNREFUSED');
 await launch('cold');await boot();report.coldHealth=await waitColdAuthoritativeHealth(page,{seed:scope.seed});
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
}catch(error){report.ok=false;report.error=error.message;report.coldHealthRefusal=error.coldHealthRefusal;process.exitCode=1;}
finally{
 if(context)await context.close();
 if(server.listening)await stop();
 report.elapsedMs=elapsed();await writeFile(path('report.json'),JSON.stringify(report,null,2)+'\n');
 console.log(JSON.stringify({ok:report.ok,phase:report.phase,error:report.error,elapsedMs:report.elapsedMs}));
}






}
await run();