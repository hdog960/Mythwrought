import {continueState} from './continue-state.mjs';
import {describeProceduralSettlement} from './src/civilization/settlement-identity.mjs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createServer} from 'node:http';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {extname,resolve} from 'node:path';
import {createRequire} from 'node:module';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE??'playwright');
import {recoverScopedSettlementFixture} from './tests/helpers/civ-reviewed-offline-stage.mjs';
import {startColdCustody,retireSavedTab} from './tests/helpers/civ-prestige-cold-custody.mjs';

import {readOrdinaryPlacementReceipts} from './tests/helpers/civ-ordinary-service-ledger.mjs';

import {openVillagePlacementStage,villagePlacementStageScope,consecutiveVillageRoadStages} from './src/civilization/placement-stage.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex');
const [file,pin,out,visualFlag]=process.argv.slice(2);assert(out);
const shift=resolve(file,'../shift'),priorRaw=await readFile(resolve(shift,'report.json')),prior=JSON.parse(priorRaw);
assert.equal(prior.pin,pin);
const start=performance.now(),raw=await readFile(file);
assert.equal(sha(raw),pin);
const setup=JSON.parse(await readFile('barracks-installed-setup.json'));
const {placement,paving}=JSON.parse(raw),scope=villagePlacementStageScope(placement);
const stage=openVillagePlacementStage(paving,scope).stage;
const [plot]=stage.plots,placementSha256=sha(placement),pavingSha256=sha(paving);
assert(consecutiveVillageRoadStages(placement,paving,scope));
const row=setup.cases.find(r=>r.pair===pin);
assert(row);assert.deepEqual([row.scope,row.plot,row.placementSha256,row.pavingSha256],[scope,plot,placementSha256,pavingSha256]);
assert(row.door.id==="main-guard-door" && row.door.width===2);
const name=describeProceduralSettlement({id:scope.site,biome:row.biome,classification:'village'}).name;
const manifest=await readFile('nonblock-stage-assets.json'),{assets,version}=JSON.parse(manifest);
assert.deepEqual([sha(manifest),version],[setup.manifest,setup.version]);
const profile=resolve(out,'profile'),report={scope,pin,version,manifest:sha(manifest),placementSha256,pavingSha256,plot,
 errors:[],steps:[],officialBase:setup.base,officialStage:setup.officialStage,firstAssigned:null,
 installedCandidateQA:true,naturallyDiscovered:false,approval:false};
await mkdir(out);
const note=async phase=>{report.phase=phase;report.steps.push({phase,ms:Math.round(performance.now()-start)});await writeFile(resolve(out,'progress.json'),JSON.stringify(report,null,2));console.log(phase,report.steps.at(-1).ms)};
const mim={'.mjs':'text/javascript','.js':'text/javascript','.html':'text/html','.json':'application/json','.png':'image/png','.css':'text/css','.svg':'image/svg+xml','.webmanifest':'application/manifest+json','.gz':'application/gzip'};
const server=createServer(async(req,res)=>{
 try{
  const path=new URL(req.url,'http://localhost').pathname;
  if(path==='/preboot')return res.writeHead(200,{'content-type':'text/html'}).end('<title>Exact local Barracks custody</title>');
  const key='.'+path;if(!Object.hasOwn(assets,key))throw Error('not sealed');
  const body=await readFile(path==='/'?'index.html':key);assert.equal(sha(body),assets[key]);
  res.writeHead(200,{'content-type':mim[extname(path)]??(path==='/'?'text/html':'application/octet-stream'),'cache-control':'no-store'}).end(body);
 }catch{res.writeHead(404).end();}
});
await new Promise((ok,no)=>server.once('error',no).listen(Number(new URL(prior.custody.origin).port),'127.0.0.1',ok));
const origin='http://127.0.0.1:'+server.address().port;
const stop=()=>new Promise(ok=>{server.close(ok);server.closeAllConnections()});
let context,page,custody;
const executablePath=process.env.CHROMIUM_EXECUTABLE_PATH??'/usr/bin/chromium';
const wait=(fn,arg,timeout=120000)=>page.waitForFunction(fn,arg,{timeout,polling:200}).then(h=>h.jsonValue());
const label=(name,role='button')=>page.getByRole(role,{name,exact:true});
async function launch(which){
 context=await chromium.launchPersistentContext(profile,{executablePath,headless:true,viewport:process.env.PRESTIGE_NATIVE_GPU==='0'?{width:822,height:312}:{width:1168,height:656},isMobile:true,hasTouch:true,args:[...process.env.PRESTIGE_NATIVE_GPU==='0'?['--use-gl=angle','--use-angle=gl-egl','--ignore-gpu-blocklist','--enable-unsafe-swiftshader','--ozone-platform=headless','--enable-gpu']:['--enable-gpu'],'--disable-crash-reporter']});
 page=context.pages()[0]??await context.newPage();
 page.setDefaultTimeout(105000);page.on('pageerror',e=>report.errors.push(e.message));
 await custody.begin(page,which);
}
async function boot(){
 await context.setOffline(true);
 const resp=await custody.navigate(page,origin+'/?alpha-preview',{waitUntil:'domcontentloaded'});
 assert(resp?.fromServiceWorker());assert.equal(sha(await resp.body()),assets['./']);
 await wait(s=>{const t=window.__mythwroughtTest,p=t?.fourBiomeProfile();return p?.seed===s.seed&&p.generator===s.generator&&t.ordinarySettlementStatus().saveLease;},scope,240000);
 if(await page.locator('#closeHelp').isVisible())await page.locator('#closeHelp').tap();
}
// The stage itself says whether this original needs the expanded construction fence.
const fenced=Object.hasOwn(stage.staged,'constructionFence');
const banks=()=>page.evaluate(async ({seed,fenced})=>{
 const {readVillagePlacementSave}=await import('/src/civilization/placement-save-repair.mjs');
 const {mountainV8Storage}=await import('/src/manual-biomes/mountain-v8-isolated-storage.mjs');
 return readVillagePlacementSave(mountainV8Storage(localStorage),seed,{includePack3:true,includeConstructionFence:fenced});
},{seed:scope.seed,fenced});
const day=()=>page.evaluate(async ({site,seed})=>{
 const {mountainV8Storage}=await import('/src/manual-biomes/mountain-v8-isolated-storage.mjs');
 return mountainV8Storage(localStorage).getItem('mythwrought-civ-'+site+':barracks:guard-workday-v1:'+seed);
},scope);
async function held(){
 const receipts=await readOrdinaryPlacementReceipts(page,scope);
 assert.deepEqual(receipts,{placementSha256,pavedStageSha256:pavingSha256,plots:[plot]});
 const road=await page.evaluate(cells=>cells.map(c=>window.__mythwroughtTest.block(...c)),row.roads);
 assert.deepEqual(road,row.roads.map(()=>71));
 const save=await banks();assert.deepEqual(Object.keys(save).sort(),Object.keys(stage.staged).sort());
 for(const k of ['manual14','pack2','pack3','pack5','profile',...(fenced?['constructionFence']:[])])assert.deepEqual(save[k],stage.staged[k],k);
 return {receipts,road,owners:Object.fromEntries(Object.entries(save).map(([k,v])=>[k,sha(JSON.stringify(v))]))};
}
async function position(where,external=false){
 return page.evaluate(([x,y,z])=>window.__mythwroughtTest.teleportCave(Math.floor(x),Math.ceil(y)+(y%1===0?0:1),Math.floor(z)),where).then(()=>
 wait(({where:[x,y,z],external})=>{const t=window.__mythwroughtTest,p=t.m5ObservedPose();
   return t.flightInfo().resident&&p.onGround&&!p.creative&&Math.hypot(p.x-x,p.z-z)<.12&&(external||Math.abs(p.feet-y)<.08)&&p;
 },{where,external},120000));
}
const worker=(intent,endpoint)=>wait(({site,intent,endpoint})=>{
 const t=window.__mythwroughtTest,p=t?.m5ObservedPose(),status=t?.mobStatus();if(p&&endpoint&&Math.hypot(p.x-endpoint[0],p.z-endpoint[2])>28)throw Error('Guard qualification lost observer region (death or relocation)');const w=t?.ordinaryVillageWorkday('barracks:guard',site);
 return w?.id===site+':barracks:guard'&&w.actor?.grounded&&(!intent||w.intent===intent)&&
  (!endpoint||Math.hypot(...w.actor.position.map((v,i)=>v-endpoint[i]))<.18)&&w;
},{site:scope.site,intent,endpoint},Number(process.env.MW_GUARD_WAIT_MS??420000));
async function capture(file,target){
 const before=await page.evaluate(()=>Number(document.querySelector('#scene').dataset.renderedFrames));
 if(target)await page.evaluate(t=>window.__mythwroughtTest.aimAt(...t),target);
 const frame=await wait(n=>{const d=document.querySelector('#scene').dataset;
   return Number(d.renderedFrames)>n+2&&{frames:Number(d.renderedFrames),yaw:Number(d.cameraYaw),pitch:Number(d.cameraPitch)};},before,150000);
 const png=await page.screenshot({path:resolve(out,file)});
 return {target,frame,pngSha256:sha(png)};
}
import {visualFrameHandoff,sourceVisualOccupancy} from './tests/helpers/civ-prestige-visual-handoff.mjs';
import {readSessions,readDocumentHistory,checkColdCustody} from './tests/helpers/civ-prestige-cold-custody.mjs';
const planRaw=await readFile('plan.json'),{rows,planned,owners,plot:expectedPlot}=JSON.parse(planRaw);
assert.deepEqual(plot,expectedPlot);assert(planned.length);
report.planSha256=sha(planRaw);report.owners=owners;report.views=[];
async function occupied(){
 const ids=await page.evaluate(rows=>{
  const t=window.__mythwroughtTest;
  return rows.map(r=>{
   if(r.pack5){
    const p=t.pack5Block(...r.at);
    return p?.symbolicId===r.pack5 && p?.variant===r.variant ? p.numericId??r.id : null;
   }
   return r.manual ? t.manual14Block(...r.at)?.numericId : t.block(...r.at);
  });
 },rows);
 const result=sourceVisualOccupancy(rows,ids);
 if(!result.ok)throw Error('Physical mismatch '+JSON.stringify(result.failures.slice(0,3)));
 return {...result,actualIdsSha256:sha(JSON.stringify(ids)),changed:rows.filter(r=>r.before).length};
}
async function witnessView(view,i){
 const {seat,target}=view;
 const label='continued-'+i;
 await page.evaluate(()=>window.__mythwroughtTest.startCivVisualWitness());
 try{
  const priorFrame=await wait(()=>window.__mythwroughtTest.civVisualWitnessFrame()?.frame);
  await page.evaluate(({seat,target})=>{const t=window.__mythwroughtTest;t.teleportCave(...seat);t.aimAt(...target.map(v=>v-.5));},{seat,target});
  const deadline=Date.now()+330000;
  let frame,witness;
  do{
   frame=await page.evaluate(()=>window.__mythwroughtTest.civVisualWitnessFrame());
   witness=visualFrameHandoff(rows,frame,{target,priorFrame});
   await writeFile(resolve(out,'current-view.json'),JSON.stringify({label,seat,target,witness,pose:frame?.pose,remaining:deadline-Date.now()}));
   if(witness.legal&&witness.fresh&&witness.aimed&&witness.healthy&&witness.expected.length&&
      !witness.missing.length&&!witness.pending.length&&!witness.notDrawn.length)break;
   await new Promise(r=>setTimeout(r,260));
  }while(Date.now()<deadline);
  const file=i===1?'barracks-exterior.png':label+'.png';
  const png=await page.locator('#scene').screenshot({path:resolve(out,file),timeout:90000});
  report.views.push({seat,target,label,file,priorFrame,frame,witness,imageSha256:sha(png)});
  await note(label+' '+witness.reason+' '+witness.expected.length+' owners');
 } finally{await page.evaluate(()=>window.__mythwroughtTest.stopCivVisualWitness());}
}
try{
 custody=await startColdCustody(profile,origin);report.custody=custody.data;
 await launch('warm');
 await custody.navigate(page,origin+'/preboot');
 await page.evaluate(async()=>{await navigator.serviceWorker.register('/sw-m5.js',{scope:'/',updateViaCache:'none'})});
 await wait(()=>navigator.serviceWorker.controller?.state==='activated',null,200000);
 await note('same trial shell active');
 assert.deepEqual([prior.officialBase,prior.scope,prior.plot,prior.manifest,prior.planSha256],[setup.base,scope,plot,setup.manifest,report.planSha256]);
 report.continuation={shiftReportSha256:sha(priorRaw),...await continueState(page,shift,prior,origin)};
 assert.equal(sha(await day()),report.continuation.onDutySha256);
 assert.deepEqual(report.continuation.movement.position,prior.duty.actor.position);
 report.nativeApproach=prior.nativeApproach;
 report.travel=prior.travel;report.travelImage=prior.travelImage;
 await note('verified entire closed profile export, on duty before app launch');
 await boot();report.held=await held();report.occupied=await occupied();
 await note('exact placed and paved saved banks');
 const [first]=row.guardRoute,[x,y,z]=row.guardRoute.at(-1);
 report.guardObserver=await position(row.observer);
 await page.evaluate(t=>window.__mythwroughtTest.aimAt(...t),[x-.5,y+.6,z-.5]);
 const trace=report.trace=[];
 const sample=async()=>{
  const s=await page.evaluate(site=>({worker:window.__mythwroughtTest?.ordinaryVillageWorkday('barracks:guard',site),
   pose:window.__mythwroughtTest?.m5ObservedPose(),frames:document.querySelector('#scene')?.dataset.renderedFrames}),scope.site);
  trace.push({ms:Math.round(performance.now()-start),...s});
  await writeFile(resolve(out,'guard-trace.json'),JSON.stringify(trace,null,2));
 };
 const sampler=setInterval(()=>sample().catch(()=>{}),2500);
 try{
   await sample();
   report.duty=await worker('on-duty',row.guardRoute.at(-1));
   assert.deepEqual([report.duty.registrationRevision,report.duty.placementRevision],[1,1]);
   await note('same grounded guard on duty in original room');
   assert.equal(report.duty.restored,true);assert.equal(report.duty.id,prior.duty.id);
   assert.deepEqual(report.duty.actor.position,prior.duty.actor.position);
   report.dutyImage=await capture('staffed.png',[x-.5,y+.6,z-.5]);
 }finally{clearInterval(sampler)}
 const seats=JSON.parse(await readFile(resolve(shift,'../continued-seats.json')));
 report.continuedSeats=seats;
 for(const [i,v] of seats.entries()) await witnessView(v,i+1);
 report.visual={pngSha256:report.views[0].imageSha256,controlledCamera:true,phase:'warm'};
 await note('captured stock exterior frames for union review');
 await position(row.observer);
 report.preSaveDuty=await worker('on-duty',row.guardRoute.at(-1));
 assert.equal(report.preSaveDuty.id,report.duty.id);
 report.preSaveOccupied=await occupied();assert.deepEqual(report.preSaveOccupied,report.occupied);
 await page.evaluate(t=>window.__mythwroughtTest.aimAt(...t),[x-.5,y+.6,z-.5]);
 await note('warm exterior complete, same grounded guard back in view');
 await page.locator('#menu').tap();
 if(await page.locator('#advancedMenu').getAttribute('open')===null)await page.locator('#advancedMenu summary').first().tap();
 await page.locator('#save').tap();
 await page.getByText('World edits verified and saved',{exact:true}).waitFor();
 report.saved=await held();report.day=await day();assert(report.day);
 await note('normal Settings Save verified');
 report.saveImage=await capture('settings.png');
 await retireSavedTab(page,origin);await context.close();context=null;await custody.closed('warm');
 await stop();await assert.rejects(fetch(origin,{signal:AbortSignal.timeout(4000)}),e=>e.cause?.code==='ECONNREFUSED');
 report.originClosed='ECONNREFUSED';await launch('cold');await boot();
 report.cold=await held();assert.deepEqual(report.cold,report.saved);
 assert.equal(report.coldDay=await day(),report.day);
 report.coldOccupied=await occupied();assert.deepEqual(report.occupied,report.coldOccupied);report.coldBytesBeforeObserver=true;await note('cold reopened exact barracks and native workday bytes');
 await position(row.observer);
 report.restored=await worker();
 assert.equal(report.restored.id,report.duty.id);
 assert.equal(report.restored.restored,true);await note('same guard restored offline');
 report.offlineImage=await capture('offline-duty.png',[x-.5,y+.6,z-.5]);
 const door=row.door;
 const [ox,oy,oz]=plot.origin;
 const entry=[ox+door.x+.5,first[1],oz+door.z-.5];
 report.entry=await position(entry);
 report.doorImage=await capture('open-door.png',[ox+door.x,first[1]+.5,oz+door.z+5]);
 assert.deepEqual(report.errors,[]);await context.close();context=null;await custody.closed('cold');
 const audit={sessions:await readSessions(profile),documentHistory:await readDocumentHistory(profile,report.custody),launcherSha256:report.custody.launcherSha256};
 checkColdCustody(report.custody,audit);
 await writeFile(resolve(out,'cold-audit.json'),JSON.stringify(audit,null,2)+'\n');
 report.ok=true;
 await note('independent cold barracks and guard complete');
}catch(error){report.error=String(error);report.ok=false;
 // Facts only: what the player saw when a step stopped.
 try{report.stoppedAt=await page.evaluate(cells=>({status:document.querySelector('#status')?.textContent,target:document.querySelector('#scene')?.dataset.targetBlock,pose:window.__mythwroughtTest?.m5ObservedPose(),health:window.__mythwroughtTest?.mobStatus()?.health,roster:window.__mythwroughtTest?.mobRoster(),road:cells.slice(0,4).map(c=>window.__mythwroughtTest?.block(...c))}),row.roads);await page.screenshot({path:resolve(out,'stopped.png')});}catch{}
 throw error;}
finally{if(context)await context.close();if(server.listening)await stop();await writeFile(resolve(out,'report.json'),JSON.stringify(report,null,2),{flag:'wx'});}


