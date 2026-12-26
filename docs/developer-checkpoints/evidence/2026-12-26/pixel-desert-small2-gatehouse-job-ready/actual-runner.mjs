import {gunzipSync} from 'node:zlib';import {originalModuleStaticPlacements} from './src/civilization/settlement-materializer.mjs';import {visualFrameHandoff} from './tests/helpers/civ-prestige-visual-handoff.mjs';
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
const start=performance.now(),raw=await readFile(file);
assert.equal(sha(raw),pin);
const setup=JSON.parse(await readFile('gatehouse-installed-setup.json'));
const {placement,paving}=JSON.parse(raw),scope=villagePlacementStageScope(placement);
const stage=openVillagePlacementStage(paving,scope).stage;
const [plot]=stage.plots,placementSha256=sha(placement),pavingSha256=sha(paving);
assert(consecutiveVillageRoadStages(placement,paving,scope));
const row=setup.cases.find(r=>r.pair===pin);
assert(row);assert.deepEqual([row.scope,row.plot,row.placementSha256,row.pavingSha256],[scope,plot,placementSha256,pavingSha256]);
const panels=row.gate.length;assert(panels>0);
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
  if(path==='/preboot')return res.writeHead(200,{'content-type':'text/html'}).end('<title>Exact local Gatehouse custody</title>');
  const key='.'+path;if(!Object.hasOwn(assets,key))throw Error('not sealed');
  const body=await readFile(path==='/'?'index.html':key);assert.equal(sha(body),assets[key]);
  res.writeHead(200,{'content-type':mim[extname(path)]??(path==='/'?'text/html':'application/octet-stream'),'cache-control':'no-store'}).end(body);
 }catch{res.writeHead(404).end();}
});
await new Promise((ok,no)=>server.once('error',no).listen(0,'127.0.0.1',ok));
const origin='http://127.0.0.1:'+server.address().port;
const stop=()=>new Promise(ok=>{server.close(ok);server.closeAllConnections()});
let context,page,custody;
const executablePath=process.env.CHROMIUM_EXECUTABLE_PATH??'C:/Program Files/Google/Chrome/Application/chrome.exe';
const wait=(fn,arg,timeout=45000)=>page.waitForFunction(fn,arg,{timeout,polling:90}).then(h=>h.jsonValue());
const label=(name,role='button')=>page.getByRole(role,{name,exact:true});
async function launch(which){
 context=await chromium.launchPersistentContext(profile,{executablePath,headless:true,viewport:process.env.PRESTIGE_NATIVE_GPU==='0'?{width:640,height:360}:{width:1168,height:656},isMobile:true,hasTouch:true,args:[...process.env.PRESTIGE_NATIVE_GPU==='0'?['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']:['--enable-gpu'],'--disable-crash-reporter']});
 page=context.pages()[0]??await context.newPage();
 page.setDefaultTimeout(45000);page.on('pageerror',e=>report.errors.push(e.message));
 await custody.begin(page,which);
}
async function boot(){
 await context.setOffline(true);
 const resp=await page.goto(origin+'/?alpha-preview',{waitUntil:'domcontentloaded'});
 assert(resp?.fromServiceWorker());assert.equal(sha(await resp.body()),assets['./']);
 await wait(s=>{const t=window.__mythwroughtTest,p=t?.fourBiomeProfile();return p?.seed===s.seed&&p.generator===s.generator&&t.ordinarySettlementStatus().saveLease;},scope,90000);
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
 return mountainV8Storage(localStorage).getItem('mythwrought-civ-'+site+':gatehouse:guard-workday-v1:'+seed);
},scope);
async function held(open){
 const receipts=await readOrdinaryPlacementReceipts(page,scope);
 assert.deepEqual(receipts,{placementSha256,pavedStageSha256:pavingSha256,plots:[plot]});
 const road=await page.evaluate(cells=>cells.map(c=>window.__mythwroughtTest.block(...c)),row.roads);
 assert.deepEqual(road,row.roads.map(()=>71));
 const save=await banks();assert.deepEqual(Object.keys(save).sort(),Object.keys(stage.staged).sort());
 const gate=JSON.parse(save.pack2[0]).cells;
 const old=JSON.parse(stage.staged.pack2[0]).cells;
 const key=cell=>cell.slice(0,3).join(','), gated=new Set(row.gate.map(c=>c.join(',')));
 const gateRows=gate.filter(c=>gated.has(key(c)));assert.equal(gateRows.length,row.gate.length);
 const liveGate=await page.evaluate(cells=>cells.map(c=>window.__mythwroughtTest.block(...c)),row.gate);
 assert.deepEqual(liveGate,row.gate.map(()=>67));
 assert(gateRows.every(c=>c[3]===67&&c[4]?.rotation===2&&c[4]?.open===open),JSON.stringify(gateRows[0]));
 assert.deepEqual(gate.filter(c=>!gated.has(key(c))),old.filter(c=>!gated.has(key(c))));
 for(const k of ['manual14','pack3','pack5','profile',...(fenced?['constructionFence']:[])])assert.deepEqual(save[k],stage.staged[k],k);
 return {receipts,road,open,owners:Object.fromEntries(Object.entries(save).map(([k,v])=>[k,sha(JSON.stringify(v))]))};
}
// Same standing cells as the two stock runners: one cell back on a half-slab floor, two cells back on a full-block floor.
const picked=row.gateSeats.find(s=>s.at[1]%1!==0||s.at[2]===s.gate[2]-1.5), [gx,gy,gz]=picked.gate;
const insideGate=picked.at;
const watcher=row.guardRoute[0];
async function position(where,external=false){
 return page.evaluate(([x,y,z])=>window.__mythwroughtTest.teleportCave(Math.floor(x),Math.ceil(y)+(y%1===0?0:1),Math.floor(z)),where).then(()=>
 wait(({where:[x,y,z],external})=>{const t=window.__mythwroughtTest,p=t.m5ObservedPose();
   return t.flightInfo().resident&&p.onGround&&!p.creative&&Math.hypot(p.x-x,p.z-z)<.12&&(external||Math.abs(p.feet-y)<.08)&&p;
 },{where,external},45000));
}
async function toggle(open){
 await page.locator('#menu').tap();
 const advanced=page.locator('#advancedMenu');
 if(await advanced.getAttribute('open')===null)await advanced.locator('summary').tap();
 await page.locator('#pack2Materials [data-block="67"]').tap();
 await page.locator('#closeHelp').tap();
 const pose=await position(insideGate);
 // The guard and the grouped gate open in one step. A tap before that moves a single leaf, so wait for the service first.
 report.gateServiceOpen=(await worker()).id;
 const aim=[gx+.83,gy+.54,gz+.5];
 await page.evaluate(aim=>window.__mythwroughtTest.aimAtStagedPoint(...aim),aim);
 await wait(key=>document.querySelector('#scene').dataset.targetBlock===key,[gx,gy,gz].join(','));
 await page.locator('#place').tap();
 await wait(expected=>document.querySelector('#status').textContent===expected,(open?'Opened':'Closed')+' city gate · saved');
 return {pose,aim,open};
}
const worker=(intent,endpoint)=>wait(({site,intent,endpoint})=>{
 const t=window.__mythwroughtTest,p=t?.m5ObservedPose(),status=t?.mobStatus();if(p&&Math.hypot(p.x-endpoint?.[0],p.z-endpoint?.[2])>28)throw Error('Guard qualification lost observer region (death or relocation)');const w=t?.ordinaryVillageWorkday('guard',site);
 return w?.id===site+':gatehouse:guard'&&w.actor?.grounded&&(!intent||w.intent===intent)&&
  (!endpoint||Math.hypot(...w.actor.position.map((v,i)=>v-endpoint[i]))<.18)&&w;
},{site:scope.site,intent,endpoint},Number(process.env.MW_GUARD_WAIT_MS??120000));
const MELEE=2.4,SWING_MS=650;
const readThreat=()=>page.evaluate(async melee=>{
 const g=window.__mythwroughtTest,p=g?.m5ObservedPose();if(!g||!p)return null;
 const {getSpecies}=await import('/src/mobs/species.mjs');const eye=[p.x,p.feet+1.55,p.z];
 const hostiles=g.mobRoster().filter(m=>getSpecies(m.species)?.classification==='hostile'&&['active','idle'].includes(m.state)).map(m=>{
  const center=[m.position[0],m.position[1]+getSpecies(m.species).body.height*.58,m.position[2]];
  const d=Math.hypot(...center.map((v,i)=>v-eye[i]));let clear=true;
  for(let k=1;k<20&&clear;k++){const q=center.map((v,i)=>eye[i]+(v-eye[i])*k/20);if(g.block(...q.map(Math.floor))!==0)clear=false;}
  return {id:m.id,species:m.species,state:m.state,center,d:+d.toFixed(2),clear};
 }).filter(h=>h.d<=24).sort((a,b)=>a.d-b.d);
 return {health:g.mobStatus()?.health??null,hostiles,inReach:hostiles.filter(h=>h.d<=melee&&h.clear)};
},MELEE);
const trackedHealth=id=>page.evaluate(id=>{const a=window.__mythwroughtTest.mobAcceptanceSnapshot(id).tracked;
 return a&&['active','idle'].includes(a.state)?a.health??null:0;},id);
function startDefense(log){
 let stop=false,last=null,attacker=null,lastSwing=-Infinity,failure=null;
 const at=()=>Math.round(performance.now()-start);
 const done=(async()=>{while(!stop&&!failure){
  const t=await readThreat().catch(()=>null);
  if(t&&t.health!==null){
   if(last!==null&&t.health<last){
    const target=t.inReach[0]??null;
    log.push({ms:at(),event:'observed-hit',from:last,health:t.health,attacker:target&&{id:target.id,species:target.species,d:target.d},
      nearest:t.hostiles[0]&&{id:t.hostiles[0].id,species:t.hostiles[0].species,d:t.hostiles[0].d,clear:t.hostiles[0].clear}});
    if(target&&!attacker)attacker=target.id;
   }
   last=t.health;
   const a=attacker&&t.hostiles.find(h=>h.id===attacker);
   if(attacker&&!a){log.push({ms:at(),event:'attacker-gone',id:attacker});attacker=null;}
   else if(a&&a.d<=MELEE&&a.clear&&performance.now()-lastSwing>=SWING_MS&&t.health>0){
    const before=await trackedHealth(a.id);
    await page.evaluate(center=>window.__mythwroughtTest.aimAtStagedPoint(...center),a.center);await page.locator('#dig').tap();lastSwing=performance.now();
    const status=await page.locator('#status').innerText().catch(()=>''),after=await trackedHealth(a.id);
    const hit=/^Hit /.test(status)||(before!==null&&after!==null&&after<before);
    log.push({ms:at(),event:'swing',id:a.id,species:a.species,d:a.d,before,after,status,hit});
    if(!hit)failure='custody: defense swing did not register as a creature hit: '+status;
   }
  }
  await new Promise(ok=>setTimeout(ok,200));
 }})();
 return {async stop(){stop=true;await done;if(failure)throw Error(failure);}};
}

const originalBytes=gunzipSync(await readFile('assets/civilization/ordinary-desert-production/services/'+plot.sourceVersion+'.json.gz'));
assert.equal(sha(originalBytes),plot.sourceVersion);const bp=JSON.parse(originalBytes),roleByCell=new Map(bp.modules.flatMap(m=>m.cells.map(c=>[c.slice(0,3).join(),m.role]))),visualRows=originalModuleStaticPlacements(bp,plot.sourceVersion).map(p=>({at:p.at.map((v,i)=>v+plot.origin[i]),role:roleByCell.get(p.at.join())??'fixture'}));
async function settledPicture(name,target,pose){
 const prior=await page.evaluate(()=>Number(document.querySelector('#scene').dataset.renderedFrames));await page.evaluate(target=>{const g=window.__mythwroughtTest;g.aimAtStagedPoint(...target);g.startCivVisualWitness();},target);
 let witness;try{const until=Date.now()+8000;do{const f=await page.evaluate(()=>window.__mythwroughtTest.civVisualWitnessFrame());witness=visualFrameHandoff(visualRows,f,{target,priorFrame:prior});if(witness.ready)break;await page.waitForTimeout(150);}while(Date.now()<until);const png=await page.locator('#scene').screenshot({path:resolve(out,name),timeout:10000});return {name,target,pose,witness,pngSha256:sha(png)};}finally{await page.evaluate(()=>window.__mythwroughtTest.stopCivVisualWitness());}
}
async function visual(){
 const {camera,target}=row.view;
 const pose=await position(camera,true);
 const before=await page.evaluate(()=>Number(document.querySelector('#scene').dataset.renderedFrames));
 await page.evaluate(target=>window.__mythwroughtTest.aimAt(...target),target);
 const frame=await wait(n=>{const d=document.querySelector('#scene').dataset;
   return Number(d.renderedFrames)>n+4&&d.skyDrawn==='true'&&{frames:Number(d.renderedFrames),yaw:Number(d.cameraYaw),pitch:Number(d.cameraPitch)};
 },before);
 const png=await page.locator('#scene').screenshot({path:resolve(out,'gatehouse-exterior.png'),timeout:10000});
 return {camera,pose,target,frame,pngSha256:sha(png),controlledCamera:true};
}
try{
 custody=await startColdCustody(profile,origin);report.custody=custody.data;
 await launch('warm');
 await page.goto(origin+'/preboot');
 await page.evaluate(async()=>{await navigator.serviceWorker.register('/sw-m5.js',{scope:'/',updateViaCache:'none'})});
 await wait(()=>navigator.serviceWorker.controller?.state==='activated',null,110000);
 await note('same trial shell active');
 assert(await recoverScopedSettlementFixture(page,{identity:scope,placement,paving,expected:[placementSha256,pavingSha256],name}));

 await boot();report.held=await held(true);
 await note('exact placed and paved saved banks');
 report.close=await toggle(false);report.closed=await held(false);
 await note('normal stock Place closed all '+panels+' panels');
 report.guardObserver=await position(row.observer);await page.evaluate(([x,y,z])=>window.__mythwroughtTest.aimAt(x,y,z),[row.observer[0],row.observer[1]+1,row.observer[2]+1]);
 report.defense=[]; const defense=startDefense(report.defense);
 try{report.guardRoom=await worker('staff-guard-room',row.guardRoute.at(-1));
 try{const pose=await position(row.observer);const target=report.guardRoom.actor.position.map((n,i)=>i===1?n+1.1:n);report.guardVisual=await settledPicture('guard-room-actual.png',target,pose);}catch(e){report.guardVisual={unaccepted:String(e)};}await note('same grounded guard staffing original room');
 const trace=[];const sampler=setInterval(async()=>{try{const state=await page.evaluate(site=>({guard:window.__mythwroughtTest?.ordinaryVillageWorkday('guard',site),pose:window.__mythwroughtTest?.m5ObservedPose(),body:window.__mythwroughtTest?.flightInfo(),health:window.__mythwroughtTest?.mobStatus()?.health,frames:document.querySelector('#scene')?.dataset.renderedFrames,roster:window.__mythwroughtTest?.mobRoster()}),scope.site);trace.push({ms:Math.round(performance.now()-start),...state,day:await day()});await writeFile(resolve(out,'guard-trace.json'),JSON.stringify(trace,null,2));}catch{}},2000);try{report.guardGateway=await worker('watch-gateway',watcher);}finally{clearInterval(sampler);report.guardTrace=trace;}}finally{await defense.stop();}
 await note('same grounded guard watching gateway');
 await page.locator('#menu').tap();
 if(await page.locator('#advancedMenu').getAttribute('open')===null)await page.locator('#advancedMenu summary').first().tap();
 await page.locator('#save').tap();
 await page.getByText('World edits verified and saved',{exact:true}).waitFor();
 report.saved=await held(false);report.day=await day();assert(report.day);
 await note('normal Settings Save verified');
 await retireSavedTab(page,origin);await context.close();context=null;await custody.closed('warm');
 await stop();await assert.rejects(fetch(origin,{signal:AbortSignal.timeout(4000)}),e=>e.cause?.code==='ECONNREFUSED');
 report.originClosed='ECONNREFUSED';await launch('cold');await boot();
 report.cold=await held(false);assert.deepEqual(report.cold,report.saved);
 assert.equal(await day(),report.day);
 report.coldBytesBeforeObserver=true;await note('cold reopened exact gate and native workday bytes');
 await position(row.observer);
 report.restored=await worker();
 assert.equal(report.restored.id,report.guardGateway.id);
 assert.equal(report.restored.restored,true);await note('same guard restored offline');
 report.reopen=await toggle(true);report.coldOpenedGate=await held(true);
 await note('normal stock Place reopened all '+panels+' panels with origin stopped');
 if(visualFlag==='--visual'){report.visual=await visual();await note('one exact cold exterior visual');}
 assert.deepEqual(report.errors,[]);await context.close();context=null;await custody.closed('cold');report.ok=true;
 await note('independent cold gate and guard complete');
}catch(error){report.error=String(error);report.ok=false;
 // Facts only: what the player saw when a step stopped.
 try{report.stoppedAt=await page.evaluate(cells=>({status:document.querySelector('#status')?.textContent,target:document.querySelector('#scene')?.dataset.targetBlock,pose:window.__mythwroughtTest?.m5ObservedPose(),health:window.__mythwroughtTest?.mobStatus()?.health,roster:window.__mythwroughtTest?.mobRoster(),gate:cells.slice(0,4).map(c=>window.__mythwroughtTest?.block(...c))}),row.gate);await page.screenshot({path:resolve(out,'stopped.png')});}catch{}
 throw error;}
finally{if(context)await context.close();if(server.listening)await stop();await writeFile(resolve(out,'report.json'),JSON.stringify(report,null,2),{flag:'wx'});}



