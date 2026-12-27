// Adapted from docs/developer-checkpoints/evidence/2026-12-25/snow-large-yard-1-catalog-493/actual-installed-runner.mjs for the current cached shell and cold custody.
// One real worker's day at a registered village or town lumberyard, in a detached build that already carries its candidate-only catalogue row.
//   CHROMIUM_EXECUTABLE_PATH=... node tests/civ-hunter-yard-browser.mjs MANIFEST_SHA256 NATIVE_REPORT PAIR NEW_OUTPUT [--preflight]     (run from the root of that build)
// The customer walks from the paved road through the gate to the freight stock and trades with the worker (buy, sell). A later finished shift delivers one more lot.
// After the normal Settings Save the server stops, and a separate offline browser start must recover the same worker and records.
import assert from 'node:assert/strict';import {createHash} from 'node:crypto';import {mkdir,readFile,writeFile} from 'node:fs/promises';import {createServer} from 'node:http';import {extname,resolve} from 'node:path';import {pathToFileURL} from 'node:url';
import {installPrestigeShell} from './helpers/civ-prestige-install.mjs';
import {ordinaryTheaterBrowserDependency} from '../tools/civilization/ordinary-theater-browser-dependency.mjs';
import {resolveOriginalManual14Construction} from '../src/civilization/manual14-expanded-world.mjs';
const load=p=>import(pathToFileURL(resolve(p))),[manifestSha256,nativePath,pairPath,outputArgument,mode,...extra]=process.argv.slice(2);
assert.ok(outputArgument&&!extra.length&&(mode===undefined||mode==='--preflight')&&/^[a-f0-9]{64}$/.test(manifestSha256),'Pass MANIFEST_SHA256 NATIVE_REPORT PAIR NEW_OUTPUT [--preflight]');
const [{openVillagePlacementStage,villagePlacementStageScope,consecutiveVillageRoadStages},{describeProceduralSettlement},{inspectSavedVillageStage},{inspectVillageWorkplaces},{villageLumberyardForPlot,villageLumberyardStreet},{openOrdinaryDesertProduction},{deliveryStockForPolicy},
  {originalModuleStaticPlacements},{collides},{physicalRegionAt},{V8_STORAGE_PREFIX},{recoverScopedSettlementFixture},{readDocumentHistory,retireSavedTab},{walkStockStopBatch},{visualFrameHandoff}]=await Promise.all(['src/civilization/placement-stage.mjs','src/civilization/settlement-identity.mjs','tools/civilization/village-plot-replay.mjs','src/civilization/desert-village-workplaces.mjs','src/civilization/ordinary-village-lumberyard.mjs','src/civilization/ordinary-desert-production.mjs','src/age-of-discovery/commerce-settlement.mjs',
  'src/civilization/settlement-materializer.mjs','src/voxel.mjs','src/world-height.mjs','src/manual-biomes/mountain-v8-isolated-storage.mjs','tests/helpers/civ-reviewed-offline-stage.mjs','tests/helpers/civ-prestige-cold-custody-observed.mjs','tests/helpers/aetherwilds-stock-walk.mjs','tests/helpers/civ-prestige-visual-handoff.mjs'].map(load));
const sha=v=>createHash('sha256').update(typeof v==='string'||Buffer.isBuffer(v)?v:JSON.stringify(v)).digest('hex'),out=n=>resolve(outputArgument,n);

// 1. The exact build, signed pair, native report, catalogue row and mounted worker lane.
const manifestBytes=await readFile('nonblock-stage-assets.json'),{assets}=JSON.parse(manifestBytes);assert.equal(sha(manifestBytes),manifestSha256,'This is not the pinned build');
const pairBytes=await readFile(pairPath),{placement,paving}=JSON.parse(pairBytes),scope=villagePlacementStageScope(placement),expected=[sha(placement),sha(paving)];assert.ok(consecutiveVillageRoadStages(placement,paving,scope),'The placement and road are not one signed pair');
const {stage}=openVillagePlacementStage(paving,scope),[plot]=stage.plots,wanted=villageLumberyardForPlot(plot);assert.ok(wanted&&stage.plots.length===1,'The pair does not hold one registered Village yard');
const nativeBytes=await readFile(nativePath),native=JSON.parse(nativeBytes),accepted=native.results.find(r=>r.canonicalId===plot.canonicalId)?.accepted;
assert.deepEqual([native.saveUnchanged,native.site.id,native.site.classification,native.site.biome,accepted?.origin,accepted?.stageSha256,accepted?.pavedStageSha256],[true,scope.site,wanted.classification??'village',wanted.biome,plot.origin,...expected],'The native report describes a different placement');
const root=new URL('http://localhost/assets/civilization/'),{catalog}=await openOrdinaryDesertProduction({assets:root,fetcher:async url=>new Response(await readFile('assets/civilization/'+new URL(url).pathname.slice(root.pathname.length)))}),entry=catalog.get(plot.canonicalId);
assert.ok(entry?.sourceVersion===plot.sourceVersion&&entry.settlements?.includes(wanted.classification??'village')&&sha(entry.placement)===wanted.placementContractSha256,"This build's own catalogue carries no row for this yard under its pinned contract");
const blueprint=await catalog.loadBlueprint(plot.canonicalId,{settlement:wanted.classification??'village',version:plot.sourceVersion}),roads=stage.road.map(r=>r.at.join());
assert.equal(sha(blueprint), plot.sourceVersion);
assert.equal(blueprint.id,plot.canonicalId);
assert.equal(accepted.publicApproachCourse.contractSha256,wanted.placementContractSha256);
assert.ok(accepted.publicApproachCourse.winner.forward.ok && accepted.publicApproachCourse.winner.reverse.ok);
assert.equal(accepted.interiors.courses.length,blueprint.navigation.edges.length);
assert.ok(accepted.interiors.courses.every(c=>c.movementTicks.length===2&&c.movementTicks.every(n=>n>0)));
const itemId='artifice:material:splitwood-slat',itemName='Splitwood Slat',job=wanted.occupation,[atStock]=wanted.intents.rest,citizenId=scope.site+':'+wanted.key+':'+job,merchantLabel='Trade at '+wanted.building,workdayKey='mythwrought-civ-'+scope.site+':'+wanted.key+'-workday-v1:'+scope.seed;
const supply=deliveryStockForPolicy(wanted.stockPolicyRevision),freight=wanted.fixtures.at(-1).at.map((v,i)=>v+plot.origin[i]);assert.deepEqual(supply,{canonicalId:plot.canonicalId,itemId,capacity:8});

// 2. The customer's own way in: the native approach from the road, then cell by cell over the yard to the place beside the worker.
const plan=await inspectSavedVillageStage(paving,world=>{
  const [work]=inspectVillageWorkplaces(world,[plot],[wanted]);assert.ok(work,'The mounted worker lane is refused');assert.ok(villageLumberyardStreet(world,scope,plot,roads),'The road does not reach the authored gate');
  const free=([x,y,z])=>!collides(world,x,y,z),settle=([x,y,z])=>{for(let h=y+.02;h>y-1.1;h-=.005)if(free([x,h,z])&&collides(world,x,h-.006,z))return[x,h,z];return null;};
  const approach=accepted.publicApproachCourse.winner.course.map(({x,feet,z})=>[x+.5,feet,z+.5]).map(p=>settle(p)??p),last=approach.at(-1),[gx,gy,gz]=work.publicCell,goal=[gx,gz].join(),start=[Math.floor(last[0]),Math.floor(last[2])],queue=[[start]],seen=new Set([start.join()]),heights=new Map([[start.join(),last[1]]]),stand=work.route.at(-1).map(Math.floor);let inside;
  for(const path of queue){const [x,z]=path.at(-1);if([x,z].join()===goal){inside=path;break;}for(const [dx,dz] of [[0,-1],[1,0],[-1,0],[0,1]]){const n=[x+dx,z+dz]; if(seen.has(n.join())||Math.abs(n[0]-start[0])>entry.placement.dimensions[0]+8||Math.abs(n[1]-start[1])>entry.placement.dimensions[2]+8)continue; const p=settle([n[0]+.5,gy+.5,n[1]+.5]),edge=p&&[x+.5+dx/2,Math.max(p[1],heights.get([x,z].join())),z+.5+dz/2];
    if(seen.has(n.join())||n.join()===[stand[0],stand[2]].join()||!p||Math.abs(p[1]-heights.get([x,z].join()))>.55||!free(edge))continue;seen.add(n.join());heights.set(n.join(),p[1]);queue.push([...path,n]);}}
  assert.ok(inside,'No walkable way from the gate to the worker');const goalPoint=[gx+.5,gy,gz+.5],walk=[...approach,...inside.slice(1).map(([x,z])=>[x+.5,heights.get(x+','+z),z+.5])].filter((p,i,a)=>!i||p.join()!==a[i-1].join());
  // Two clear cells back, so the worker can finish the next shift.
  const away=[1,2].map(n=>settle([gx+.5+n*(gx-stand[0]),gy+.5,gz+.5+n*(gz-stand[2])])),back=away.every(Boolean)?away:inside.slice(-3,-1).reverse().map(([x,z])=>[x+.5,heights.get(x+','+z),z+.5]),[door]=accepted.mountedEntrances,target=[door.at[0]+1,door.at[1]+2.4,door.at[2]+.5],front=[];
  const inBuilding=([x,,z])=>x>=plot.origin[0]&&z>=plot.origin[2]&&x<plot.origin[0]+entry.placement.dimensions[0]&&z<plot.origin[2]+entry.placement.dimensions[2];
  for(let reach=9;reach<=16;reach++)for(let side=-18;side<=15;side++){const x=door.at[0]+side,z=door.at[2]+reach,feet=Array.from({length:14},(_,d)=>door.at[1]+3-d).find(y=>free([x+.5,y,z+.5])&&collides(world,x+.5,y-.002,z+.5));if(feet===undefined||inBuilding([x,feet,z]))continue;
    const eye=[x+.5,feet+1.55,z+.5],clear=[[0,0],[-4,0],[4,0],[-6,2],[6,2],[0,4],[-4,5],[4,5]].filter(([a,u])=>{const g=[target[0]+a,target[1]+u,target[2]],n=Math.ceil(Math.hypot(...g.map((v,i)=>v-eye[i]))*5);for(let k=1;k<n;k++){const c=g.map((v,i)=>Math.floor(eye[i]+(v-eye[i])*k/n));if(inBuilding(c))return true;if(world.get(...c)||world.manual14Layer?.get(c)||world.pack5Layer?.cell(c))return false;}return true;}).length;
    front.push({at:[x,feet,z],clear,score:clear*100-Math.abs(reach-13)*5-Math.abs(side)*4});}
  // For wide yards prefer a clear angle nearer the middle of the full frontage.
  // Try distinct exterior blocks when the live camera cannot include the whole source.
  if (entry.placement.dimensions[0] >= 60) {
    for (const v of front) v.score = v.clear*100-Math.abs(v.at[2]-door.at[2]-9)*10-Math.abs(v.at[0]-door.at[0]+13)*3;
  }
  front.sort((a,b)=>b.score-a.score);assert.ok(front[0]?.clear>=5,'No clear standing view of the yard front');return{work:{route:work.route,publicCell:work.publicCell},walk,back,goal:goalPoint,view:front[0],views:front.filter(v=>v.clear>=5),target};
},{allowCompactPack1:true,resolveManual14Source:s=>resolveOriginalManual14Construction(catalog,s)});
const {work}=plan,frontDepth=entry.placement.dimensions[2]-Math.floor(entry.placement.dimensions[2]/3),rows=originalModuleStaticPlacements(blueprint,plot.sourceVersion).filter(r=>r.at[2]>=frontDepth).map(r=>({at:r.at.map((v,i)=>v+plot.origin[i])})),regions=[...new Set(rows.map(r=>physicalRegionAt(...r.at).key))].sort(),name=describeProceduralSettlement(native.site).name;
assert.ok(plan.back.length===2);
const fixtures=wanted.fixtures.map(f=>({...f,point:f.at.map((v,i)=>v+plot.origin[i])}));
const witness={scope,plot,name,role:job,workerId:citizenId,fixtures,route:work,customerWalk:plan.walk,placementContractSha256:wanted.placementContractSha256};
if(mode){console.log(JSON.stringify({ready:true,scope,plot,name,merchantLabel,worker:work.route.at(-1),customer:work.publicCell,freight,walk:plan.walk.length,back:plan.back,view:plan.view,regions:regions.length,expected,installed:false}));process.exit(0);}

// 3. Only the sealed files of this build are ever served.
await mkdir(out('.'));await writeFile(out('witness.json'),JSON.stringify(witness,null,2)+'\n');
const mime={'.html':'text/html','.mjs':'text/javascript','.js':'text/javascript','.json':'application/json','.css':'text/css','.webmanifest':'application/manifest+json','.gz':'application/gzip','.svg':'image/svg+xml','.png':'image/png'};
const server=createServer(async(q,s)=>{try{const path=new URL(q.url,'http://localhost').pathname;if(path==='/preboot')return s.writeHead(200,{'content-type':'text/html'}).end('<!doctype html><title>Village yard job</title>');const key='.'+path,valid=Object.hasOwn(assets,key);assert.ok(valid);const body=await readFile(path==='/'?'index.html':key);assert.equal(sha(body),assets[key]);s.writeHead(200,{'content-type':path==='/'?'text/html':mime[extname(key)]??'application/octet-stream','cache-control':'no-store'}).end(body);}catch{s.writeHead(404).end();}});
await new Promise((ok,no)=>server.once('error',no).listen(0,'127.0.0.1',ok));const origin='http://127.0.0.1:'+server.address().port,began=performance.now(),{chromium,executablePath,identity}=ordinaryTheaterBrowserDependency();
const report={schema:'mythwrought.village-yard-job.v1',scope,plot,expected,pairSha256:sha(pairBytes),nativeSha256:sha(nativeBytes),manifestSha256,runnerSha256:sha(await readFile(new URL(import.meta.url))),candidateOnly:true,admitted:false,installed:false,verified:false,
  name,role:job,workerId:citizenId,fixtures,supply,browser:identity,node:process.version,errors:[],steps:[],trades:[]};
const step=message=>{report.steps.push({message,seconds:Math.round(performance.now()-began)/1000});console.log(report.steps.at(-1).seconds+'s '+message);};
let context,page,profile,custody;const stop=()=>new Promise(ok=>{server.close(ok);server.closeAllConnections();}),wait=(fn,arg,timeout=300000)=>page.waitForFunction(fn,arg,{timeout,polling:100}).then(h=>h.jsonValue());
async function launch(label,fresh){
  if(label==='warm')({profile,custody}=fresh);
  context=await chromium.launchPersistentContext(profile,{executablePath,headless:true,
    args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-crash-reporter'],
    viewport:{width:720,height:405},isMobile:true,hasTouch:true});
  page=context.pages()[0]??await context.newPage();page.on('pageerror',e=>report.errors.push(e.message));page.on('crash',()=>report.errors.push('renderer crashed'));
  await custody.begin(page,label);
  await page.addInitScript(key=>{globalThis.savedYardWorkday=localStorage.getItem(key);},V8_STORAGE_PREFIX+workdayKey);return page;}
async function boot(){await context.setOffline(true);custody.observeNavigation(origin+'/?alpha-preview');const response=await page.goto(origin+'/?alpha-preview',{waitUntil:'domcontentloaded'});assert.ok(response.fromServiceWorker()&&sha(await response.body())===assets['./']);
  await wait(s=>{const t=window.__mythwroughtTest,p=t?.fourBiomeProfile();return p?.seed===s.seed&&p.generator===s.generator&&t.ordinarySettlementStatus().saveLease;},scope);if(await page.locator('#closeHelp').isVisible())await page.locator('#closeHelp').tap();}
const owners={includePack3:Object.hasOwn(stage.staged,'pack3'),includeConstructionFence:Object.hasOwn(stage.staged,'constructionFence')};
const actual=()=>page.evaluate(async({scope,key,owners})=>{const [{inspectCombinedVillagePlacement,combinedVillagePlacementScope},{mountainV8Storage,V8_STORAGE_PREFIX},{readVillagePlacementSave},{GAMEPLAY_DB,GAMEPLAY_STORE},{saveFingerprint}]=await Promise.all(['civilization/service-placement','manual-biomes/mountain-v8-isolated-storage','civilization/placement-save-repair','age-of-integration/gameplay-transactions','persistence'].map(s=>import('/src/'+s+'.mjs')));
  const t=window.__mythwroughtTest,storage=mountainV8Storage(localStorage),journal=await inspectCombinedVillagePlacement({indexedDB,identity:scope,isCurrent:()=>t.fourBiomeProfile().seed===scope.seed,includePaving:true}),tx=combinedVillagePlacementScope(scope),ledgerKey=JSON.stringify([tx.worldId,tx.profileId,tx.generation]);
  const ledger=await new Promise((ok,no)=>{const r=indexedDB.open(V8_STORAGE_PREFIX+GAMEPLAY_DB);r.onerror=()=>no(r.error);r.onsuccess=()=>{const db=r.result,a=db.transaction(GAMEPLAY_STORE),row=a.objectStore(GAMEPLAY_STORE).get(ledgerKey);a.oncomplete=()=>{db.close();ok(row.result);};a.onabort=()=>no(a.error);};});
  const schedule=storage.getItem(key),parsed=schedule&&JSON.parse(schedule);if(parsed&&saveFingerprint(parsed.payload)!==parsed.checksum)throw Error('Bad workday checksum');return{ownership:[journal.placementSha256,journal.pavedStageSha256],image:readVillagePlacementSave(storage,scope.seed,owners),ledger,schedule,workday:parsed?JSON.parse(parsed.payload):null,gpuFaults:t.gpuUploadFaults()};},{scope,key:workdayKey,owners});
const project=a=>{assert.ok(a.ledger,'missing ledger');const row=JSON.parse(a.ledger);return{receipts:row.receipts.map(r=>({...r,outcome:JSON.parse(r.outcome)})),state:JSON.parse(row.state)};};
const workerNow=()=>page.evaluate(([job,site])=>window.__mythwroughtTest.ordinaryVillageWorkday(job,site),[job,scope.site]);
/** The worker at the freight stock with a grounded customer beside it. */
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
 const at=()=>Math.round(performance.now()-began);
 const done=(async()=>{while(!stop&&!failure){
  const t=await readThreat().catch(()=>null);
  if(t&&t.health!==null){
   if(t.health<=0){failure="Player died during stock workday";break;}
   if(last!==null&&t.health<last){
    const target=t.inReach[0]??null;
    log.push({ms:at(),event:'observed-hit',from:last,health:t.health,attacker:target&&{id:target.id,species:target.species,d:target.d},
      nearest:t.hostiles[0]&&{id:t.hostiles[0].id,species:t.hostiles[0].species,d:t.hostiles[0].d,clear:t.hostiles[0].clear}});
    if(target&&!attacker)attacker=target.id;
   }
   last=t.health;
   const a=attacker&&t.hostiles.find(h=>h.id===attacker);
   if(!attacker&&t.inReach.length&&t.health<=70)attacker=t.inReach[0].id;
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


async function whileDefending(task){report.defense??=[];const d=startDefense(report.defense);try{return await task();}finally{await d.stop();}}
const serving=cycles=>wait(({site,job,atStock,id,station,cell,cycles})=>{const t=window.__mythwroughtTest,w=t?.ordinaryVillageWorkday(job,site),p=t?.m5ObservedPose();return w?.id===id&&w.actor?.grounded&&w.intent===atStock&&w.completedCycles>=cycles&&Math.hypot(w.actor.position[0]-station[0],w.actor.position[2]-station[2])<=.18&&p.onGround&&!p.creative&&Math.floor(p.x)===cell[0]&&Math.floor(p.z)===cell[2]&&t.ordinaryVillageAcceptance(site).tradeAvailable&&{p,w};},{site:scope.site,job,atStock,id:citizenId,station:work.route.at(-1),cell:work.publicCell,cycles},420000);
const walk=async stops=>{
  const completed=[];
  for(let i=0;i<stops.length;i+=64){
    const r=await walkStockStopBatch(page,stops.slice(i,i+64),0,340000,true);
    assert.ok(!r.blocked,'The customer could not walk on: '+JSON.stringify(r.blocked));
    completed.push(...r.completed);
  }
  assert.equal(completed.length,stops.length);
  return {completed};
},aim=p=>page.evaluate(p=>window.__mythwroughtTest.aimAtStagedPoint(...p),p);
const capture=async n=>sha(await page.screenshot({path:out(n)}));
const picture=async(n,p)=>{await aim(p);await page.waitForTimeout(700);return sha(await page.screenshot({path:out(n)}));},dialog=()=>page.locator('dialog.stock-commerce-dialog[open]'),closeTrade=async()=>{await dialog().getByRole('button',{name:'Close',exact:true}).tap();await dialog().waitFor({state:'hidden'});};
async function openTrade(){await page.getByRole('button',{name:'Trade',exact:true}).tap({timeout:20000});await dialog().waitFor();assert.equal(await dialog().getAttribute('aria-label'),merchantLabel);}
async function trade(side,units){const offer=dialog().locator('article').filter({hasText:new RegExp('^'+side+' '+itemName,'i')});assert.equal(await offer.count(),1);await offer.getByRole('button',{name:'Review offer',exact:true}).tap();await dialog().getByText(units+' coins — confirm to trade.',{exact:true}).waitFor({timeout:20000});const quote=await dialog().innerText();if(side==='buy')report.quoteSha256=await capture('quote.png');
  await dialog().getByRole('button',{name:'Confirm trade',exact:true}).tap();await dialog().getByText('Trade confirmed.',{exact:true}).waitFor({timeout:20000});const last=project(await actual()).receipts.filter(r=>r.request.source==='civ:commerce:action').at(-1).outcome;assert.deepEqual([last.merchantId,last.itemId,last.side,last.quantity,last.totalUnits],[plot.canonicalId,itemId,side,1,units]);const {merchantAccount,inventory}=project(await actual()).state;
  assert.equal(inventory.stock[itemId]??0,side==='buy'?1:0);
  report.trades.push({side,units,quote,actual:last,worker:await workerNow(),merchantAccount,stock:inventory.stock});}
async function delivered(cycle){for(const until=Date.now()+60000;Date.now()<until;await page.waitForTimeout(200)){const p=project(await actual());if(p.receipts.some(r=>r.request.source==='civ:commerce:restock'&&r.outcome.cycle===cycle))return p;}assert.fail('No delivery for finished shift '+cycle);}
async function yardFront(){
 // Keep the gate and the adjacent authored walls as targets. Every view still
 // requires four consecutive healthy frames with ALL frontage regions resident.
 const gate=plan.target, center=plot.origin[0]+entry.placement.dimensions[0]/2;
 const choices=[0,.5,1].flatMap((fraction,i)=>{
   const angles=new Set(),views=[];
   for (const v of plan.views) {
     const key=[Math.floor(v.at[0]/16),Math.floor(v.at[2]/16)].join(',');
     if (angles.has(key)) continue;
     angles.add(key);
     const x=gate[0]+(center-gate[0])*fraction;
     views.push({view:v,target:[x,gate[1],gate[2]],order:i+views.length*3});
   }
   return views;
 });
 for (const {view,target} of choices.sort((a,b)=>a.order-b.order)) {
   plan.view=view;
   plan.target=target;
   step('checking the exterior from '+view.at.join(',')+' toward '+target.join(','));
   if(await tryView())return;
 }
 assert.fail('No standing view drew all required regions');
}
async function tryView(){await page.evaluate(([x,y,z])=>window.__mythwroughtTest.teleportCave(x,y,z),plan.view.at);await wait(([x,feet,z])=>{const p=window.__mythwroughtTest.m5ObservedPose();return p.onGround&&!p.creative&&Math.hypot(p.x-x-.5,p.z-z-.5)<.12&&Math.abs(p.feet-feet)<.6;},plan.view.at);await aim(plan.target);await page.evaluate(()=>window.__mythwroughtTest.startCivVisualWitness());
  try{let n=0,previous=-1,seen,first;for(const until=Date.now()+120000;Date.now()<until&&n<4;await page.waitForTimeout(90)){const {frame,state}=await page.evaluate(regions=>{const t=window.__mythwroughtTest,frame=t.civVisualWitnessFrame(),{chunks,pending}=t.snapshot();return{frame,state:{missing:regions.filter(k=>!chunks.includes(k)),pending:regions.filter(k=>pending.includes(k)),faults:t.gpuUploadFaults(),pose:t.m5ObservedPose()}};},regions);if(!frame||frame.frame===previous)continue;previous=frame.frame;first??=frame.frame;
    const drawn=visualFrameHandoff(rows,frame,{target:plan.target}),ready=drawn.ready&&!state.missing.length&&!state.pending.length&&!state.faults.length;n=ready?n+1:0;seen={frame:frame.frame,...state,ready,n,reason:drawn.reason,drawnInView:drawn.expected?.length};
    if ((seen.reason==='camera-selection'||seen.missing.length)&&frame.frame>=first+24&&!seen.pending.length&&!seen.faults.length) {
      (report.rejectedViews??=[]).push({view:plan.view,target:plan.target,seen});step('incomplete angle '+JSON.stringify(seen.missing));return false;
    }
  }
    report.frontage={view:plan.view,target:plan.target,required:regions,witness:seen,sha256:sha(await page.screenshot({path:out('front.png')}))};assert.ok(seen?.n>=4,'The yard front never finished drawing: '+JSON.stringify(seen));return true;}finally{await page.evaluate(()=>window.__mythwroughtTest.stopCivVisualWitness());}}

try{
  await installPrestigeShell({origin,server,assets,report,launch});
  assert.deepEqual(await page.evaluate(async()=>[localStorage.length,(await indexedDB.databases()).length]),[0,0]);
  assert.ok(await recoverScopedSettlementFixture(page,{identity:scope,placement,paving,expected,name}));
  await page.evaluate(async()=>{
    const {RENDER_PREF}=await import('/src/render-budget.mjs');
    const {mountainV8Storage}=await import('/src/manual-biomes/mountain-v8-isolated-storage.mjs');
    mountainV8Storage(localStorage).setItem(RENDER_PREF,'economy');
  });
  await boot();
  report.preset=await page.locator('#renderPreset').inputValue();
  assert.equal(report.preset,'economy');
  let a=await actual();assert.deepEqual(a.ownership,expected);assert.deepEqual(a.image,stage.staged);const first=project(a);assert.ok(!first.receipts.some(r=>/^civ:commerce:(restock|action)$/.test(r.request.source)));step('exact sealed yard, paved street and saved owners opened by the installed game; nothing delivered or sold yet');
  await yardFront();step('the whole yard front drew from a standing place outside');
  // A long public walk can outlast the very first delivery. Inspect the first
  // lot at the live counter, without trading. Then repeat the complete public
  // approach for the paid visit. No receipt is inferred from the stock total.
  if (plan.walk.length>64) {
    const aisle=plan.walk.slice(-6);
    await page.evaluate(([x,y,z])=>window.__mythwroughtTest.teleportCave(Math.floor(x),Math.ceil(y),Math.floor(z)),aisle[0]);
    await wait(()=>{const p=window.__mythwroughtTest.m5ObservedPose();return p.onGround&&!p.creative;});
    const visit=await walk(aisle), firstShift=await whileDefending(()=>serving(1));
    assert.equal(firstShift.w.completedCycles,1);
    await openTrade();
    const stock=await delivered(1);
    const lots=stock.receipts.filter(r=>r.request.source==='civ:commerce:restock').map(r=>r.outcome);
    assert.equal(lots.length,1);
    assert.equal(lots[0].quantity,1);
    assert.equal(stock.receipts.filter(r=>r.request.source==='civ:commerce:action').length,0);
    report.firstInspection={visit,firstShift,lots};
    await closeTrade();
    step('inspected the first finished lot at the counter with no purchase');
  }
  await page.evaluate(([x,y,z])=>window.__mythwroughtTest.teleportCave(Math.floor(x),Math.ceil(y),Math.floor(z)),plan.walk[0]);await wait(()=>{const p=window.__mythwroughtTest.m5ObservedPose();return p.onGround&&!p.creative;});report.customerWalk=await walk(plan.walk);
  report.walkedIn=report.customerWalk.completed.length;
  assert.ok(report.walkedIn>=accepted.publicApproachCourse.winner.course.length);
  step('the customer walked from the paved road through the gate to the worker');
  const one=await whileDefending(()=>serving(1));report.warm={serving:one};report.workerSha256=await picture('worker.png',[work.route.at(-1)[0],work.route.at(-1)[1]+1.4,work.route.at(-1)[2]]);await openTrade();await delivered(1);await trade('buy',120);await trade('sell',80);report.tradeSha256=await capture('trade.png');await closeTrade();step('the worker finished a real shift, delivered one lot, and traded: buy 120, sell 80');
  const prior=(await workerNow()).completedCycles;report.nextShift={prior,away:(await walk(plan.back)).completed.length};report.nextShift.off=await whileDefending(()=>wait(({site,job,prior})=>{const t=window.__mythwroughtTest,w=t.ordinaryVillageWorkday(job,site);return w?.completedCycles>prior&&w.actor?.grounded&&{p:t.m5ObservedPose(),w,available:t.ordinaryVillageAcceptance(site).tradeAvailable};},{site:scope.site,job,prior},420000));assert.equal(report.nextShift.off.available,false);await walk([plan.back[0],plan.goal]);await whileDefending(()=>serving(prior+1));
  await openTrade();const later=await delivered(prior+1);await closeTrade();
  const restock=later.receipts.filter(r=>r.request.source==='civ:commerce:restock').map(r=>r.outcome),paid=later.receipts.filter(r=>r.request.source==='civ:commerce:action').map(r=>r.outcome);report.restock=restock;report.firstPaid={receipts:paid};report.account=later.state.merchantAccount;
  assert.ok(restock.length>=2 && restock[0].cycle===1);
  assert.deepEqual([report.account.wallet,report.account.funds,report.account.stock,report.account.lastSupplyCycle],[960,1040,restock.at(-1).cycle,restock.at(-1).cycle]);
  step('the next finished shift delivered one more: '+later.state.merchantAccount.stock+' on the shelf after '+restock.length+' deliveries');
  await page.locator('#menu').tap();if(await page.locator('#advancedMenu').getAttribute('open')===null)await page.locator('#advancedMenu summary').first().tap();await page.locator('#save').tap();await page.getByText('World edits verified and saved',{exact:true}).waitFor({timeout:60000});report.settingsSave='World edits verified and saved';report.saveSha256=await capture('settings-save.png');
  const saved=await actual();assert.deepEqual(saved.ownership,expected);assert.deepEqual(saved.image,stage.staged);assert.deepEqual([saved.workday.id,saved.workday.placement],[citizenId,expected[0]]);assert.deepEqual(saved.gpuFaults,[]);await writeFile(out('ledger.json'),saved.ledger);await writeFile(out('workday.json'),saved.schedule);report.saved={ledgerSha256:sha(saved.ledger),workdaySha256:sha(saved.schedule),cycle:saved.workday.movement.completedCycles,ownership:saved.ownership};
  report.warm.startedMs=custody.data.launches[0].startedMs;await retireSavedTab(page,origin);await context.close();context=null;await custody.closed('warm');report.warm.closedMs=custody.data.launches[0].closedMs;step('the normal Settings Save kept the paid and delivered records');
  await stop();report.originClosed=await fetch(origin).then(()=>'still open',e=>e.cause?.code);assert.equal(report.originClosed,'ECONNREFUSED');await launch('cold');await boot();const cold=await actual();assert.deepEqual(cold.ownership,expected);assert.deepEqual(cold.image,saved.image);assert.equal(cold.ledger,saved.ledger);assert.equal(await page.evaluate(()=>globalThis.savedYardWorkday),saved.schedule);
  await page.evaluate(([x,y,z])=>window.__mythwroughtTest.teleportCave(x,Math.ceil(y),z),work.publicCell);const again=await serving(saved.workday.movement.completedCycles);assert.equal(again.w.restored,true);report.coldWorkerSha256=await picture('cold-worker.png',[work.route.at(-1)[0],work.route.at(-1)[1]+1.4,work.route.at(-1)[2]]);assert.equal((await actual()).ledger,saved.ledger);const {glError,contextLost}=await page.evaluate(()=>window.__mythwroughtTest.mobAcceptanceSnapshot());
  assert.deepEqual([glError,contextLost],[0,false]);report.cold={exactLedger:true,exactWorkday:true,fromServiceWorker:true,restored:again.w,customer:again.p,glError,contextLost,startedMs:custody.data.launches[1].startedMs};await retireSavedTab(page,origin);await context.close();context=null;await custody.closed('cold');await writeFile(out('cold-audit.json'),JSON.stringify({sessions:custody.data.launches[1].sessions,launcherSha256:custody.data.launcherSha256,documentHistory:await readDocumentHistory(profile,custody.data)}));assert.deepEqual(report.errors,[]);step('a separate offline start recovered the same worker, workday, ledger, yard and road');Object.assign(report,{installed:true,verified:true,jobReady:true});
}catch(error){report.failure=String(error?.stack??error);if(page&&!page.isClosed()){report.failureState=await page.evaluate(site=>({pose:window.__mythwroughtTest?.m5ObservedPose(),worker:window.__mythwroughtTest?.ordinaryVillageWorkday('lumber-worker',site),venue:window.__mythwroughtTest?.ordinaryVillageAcceptance(site),dialog:document.querySelector('dialog[open]')?.innerText,mobs:JSON.stringify(window.__mythwroughtTest?.mobAcceptanceSnapshot?.()??null).slice(0,1500)}),scope.site).catch(()=>null);await page.screenshot({path:out('failure.png')}).catch(()=>{});}throw error;}
finally{await context?.close().catch(()=>{});if(server.listening)await stop();report.wallSeconds=Math.round(performance.now()-began)/1000;await writeFile(out('report.json'),JSON.stringify(report,null,2)+'\n');}
console.log(JSON.stringify({verified:true,admitted:false,seconds:report.wallSeconds,report:sha(await readFile(out('report.json')))}));
