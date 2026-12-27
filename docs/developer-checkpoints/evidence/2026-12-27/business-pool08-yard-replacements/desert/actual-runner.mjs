// Lane08 #618 detached, exact Root reservations. Stock game and signed stages unchanged.
import {assertPrestigeQualificationLaunch,armPrestigeQualification,verifyPrestigeQualification} from './helpers/civ-reviewed-offline-stage.mjs';
import {trackShopPlayer} from '../tools/civilization/shop-survival.mjs';
import {checkCustomer} from '../tools/civilization/bakery-duty-watch.mjs';
import {coldLimit} from '../tools/civilization/workday-observer.mjs';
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

const input=f=>readFile(resolve(pairPath,'..',f+'.json')),local=async f=>JSON.parse(await input(f));
const rootGo=await local('root-go'),geometry=await local('geometry'),access=await local('access'),forest=wanted.biome==='enchanted-forest';
assert.equal(sha(await input('root-go')),forest?'817dfac83c679f40438db548bb295fb65c3aa22a4a11f06178b9c2288962573b':'0b3524a783a524eceafe501faa02f650f2afe26a0f790beb12c2a9ea167d7d59');
assert.deepEqual([rootGo.scope,rootGo.origin,rootGo.turns,rootGo.version,rootGo.canonicalId,rootGo.pairSha256,rootGo.nativeSha256,rootGo.accessSha256,rootGo.geometryFileSha256,rootGo.manifestSha256],
 [scope,plot.origin,plot.turns,plot.sourceVersion,plot.canonicalId,sha(pairBytes),sha(nativeBytes),sha(await input('access')),sha(await input('geometry')),manifestSha256]);
assert.deepEqual([rootGo.contractSha256,rootGo.roleSha256,rootGo.geometrySha256,rootGo.ownerColumns,rootGo.rootGo,rootGo.head],[sha(entry.placement),sha(wanted),geometry.geometrySha256,geometry.geometry.road.length,true,'0152ac06de78999c377b9f9a6475b3424453b458']);
assert.deepEqual([geometry.pavers,access.road.pavers,access.plot,access.scope,access.pairSha256],[stage.road,stage.road,plot,scope,sha(pairBytes)]);
assert.deepEqual([stage.road.length,geometry.geometry.road.length],forest?[2,56]:[5,78]);
assert.equal(sha(await input('original-source')),plot.sourceVersion);assert.deepEqual(await local('role'),wanted);
const columns=new Set(geometry.geometry.road.map(([x,,z])=>x+','+z));
const camera=forest?[[[30306,10,-8151],[30310.5,16.97,-8171.5]],[[30311,9,-8146],[30310.5,17.92,-8171.5]]]:[[[25010,9,9610],[25010.5,18.25,9583.5]],[[25013,10,9608],[25010.5,18.32,9583.5]]];

// 2. The customer's own way in: the native approach from the road, then cell by cell over the yard to the place beside the worker.
const plan=await inspectSavedVillageStage(paving,world=>{
  const [work]=inspectVillageWorkplaces(world,[plot],[wanted]);assert.ok(work,'The mounted worker lane is refused');assert.ok(villageLumberyardStreet(world,scope,plot,roads),'The road does not reach the authored gate');
  const free=([x,y,z])=>!collides(world,x,y,z),settle=([x,y,z])=>{for(let h=y+.02;h>y-1.1;h-=.005)if(free([x,h,z])&&collides(world,x,h-.006,z))return[x,h,z];return null;};
  assert.deepEqual([work.route,work.publicCell],[access.worker.route,access.worker.publicCell]);
  const [gx,gy,gz]=work.publicCell;
  const walk=access.customer.course.map(({x,feet,z})=>{
    const p=settle([x+.5,feet,z+.5]);
    assert(p&&Math.abs(p[1]-feet)<.026,'Unsettled reserved stop '+[x,feet,z]+' '+p);
    assert(columns.has(Math.floor(p[0])+','+Math.floor(p[2])));
    return p;
  });
  const goalPoint=[gx+.5,gy,gz+.5];assert(Math.hypot(...goalPoint.map((v,i)=>v-walk.at(-1)[i]))<.03);
  const back=walk.slice(-5,-1).reverse(), [at,target]=camera[0];
  assert(camera.every(([p])=>settle([p[0]+.5,p[1],p[2]+.5])));
  assert.deepEqual(back.at(-1).map(Math.floor),forest?[30315,12,-8179]:[25017,13,9556]);
  return{work:{route:work.route,publicCell:work.publicCell},walk,back,goal:goalPoint,view:{at},target};
},{allowCompactPack1:true,resolveManual14Source:s=>resolveOriginalManual14Construction(catalog,s)});
const {work}=plan,frontDepth=entry.placement.dimensions[2]-Math.floor(entry.placement.dimensions[2]/3),rows=originalModuleStaticPlacements(blueprint,plot.sourceVersion).filter(r=>r.at[2]>=frontDepth).map(r=>({at:r.at.map((v,i)=>v+plot.origin[i])})),regions=[...new Set(rows.map(r=>physicalRegionAt(...r.at).key))].sort(),name=describeProceduralSettlement(native.site).name;
assert.ok(plan.back.length===4);
const fixtures=wanted.fixtures.map(f=>({...f,point:f.at.map((v,i)=>v+plot.origin[i])}));
const witness={scope,plot,name,role:job,workerId:citizenId,fixtures,route:work,customerWalk:plan.walk,placementContractSha256:wanted.placementContractSha256};
if(mode){console.log(JSON.stringify({ready:true,scope,plot,name,merchantLabel,worker:work.route.at(-1),customer:work.publicCell,freight,walk:plan.walk.length,back:plan.back,view:plan.view,regions:regions.length,expected,installed:false}));process.exit(0);}

// 3. Only the sealed files of this build are ever served.
assertPrestigeQualificationLaunch();await mkdir(out('.'));await writeFile(out('witness.json'),JSON.stringify(witness,null,2)+'\n');
const mime={'.html':'text/html','.mjs':'text/javascript','.js':'text/javascript','.json':'application/json','.css':'text/css','.webmanifest':'application/manifest+json','.gz':'application/gzip','.svg':'image/svg+xml','.png':'image/png'};
const server=createServer(async(q,s)=>{try{const path=new URL(q.url,'http://localhost').pathname;if(path==='/preboot')return s.writeHead(200,{'content-type':'text/html'}).end('<!doctype html><title>Village yard job</title>');const key='.'+path,valid=Object.hasOwn(assets,key);assert.ok(valid);const body=await readFile(path==='/'?'index.html':key);assert.equal(sha(body),assets[key]);s.writeHead(200,{'content-type':path==='/'?'text/html':mime[extname(key)]??'application/octet-stream','cache-control':'no-store'}).end(body);}catch{s.writeHead(404).end();}});
await new Promise((ok,no)=>server.once('error',no).listen(0,'127.0.0.1',ok));const origin='http://127.0.0.1:'+server.address().port,began=performance.now(),{chromium,executablePath,identity}=ordinaryTheaterBrowserDependency();
const report={schema:'mythwrought.village-yard-job.v1',scope,plot,expected,pairSha256:sha(pairBytes),nativeSha256:sha(nativeBytes),manifestSha256,runnerSha256:sha(await readFile(new URL(import.meta.url))),candidateOnly:true,admitted:false,installed:false,verified:false,
  rootGo,geometrySha256:geometry.geometrySha256,prestigeQualification:[],boots:[],healthChecks:[],views:[],screenshots:{},workdays:[],jobReady:false,poolCredit:false,qualificationEnv:process.env.MW_PRESTIGE_QUALIFICATION,name,role:job,workerId:citizenId,fixtures,supply,browser:identity,node:process.version,errors:[],steps:[],trades:[]};
const step=message=>{report.steps.push({message,seconds:Math.round(performance.now()-began)/1000});console.log(report.steps.at(-1).seconds+'s '+message);};
let context,page,profile,custody,player,phase;const stop=()=>new Promise(ok=>{server.close(ok);server.closeAllConnections();}),wait=(fn,arg,timeout=300000)=>page.waitForFunction(fn,arg,{timeout,polling:100}).then(h=>h.jsonValue());
async function launch(label,fresh){
  if(label==='warm')({profile,custody}=fresh);
  context=await chromium.launchPersistentContext(profile,{executablePath,headless:true,
    args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-crash-reporter'],
    viewport:{width:720,height:405},isMobile:true,hasTouch:true});
  page=context.pages()[0]??await context.newPage();page.on('pageerror',e=>report.errors.push(e.message));page.on('crash',()=>report.errors.push('renderer crashed'));
  phase=label;assertPrestigeQualificationLaunch();assert(await armPrestigeQualification(page,origin,scope,expected));await custody.begin(page,label);
  await page.addInitScript(key=>{globalThis.savedYardWorkday=localStorage.getItem(key);},V8_STORAGE_PREFIX+workdayKey);return page;}
async function guard(tag){
 await checkCustomer(player,scope.seed,tag);
 const data=await player.evaluate((handle,site)=>{
   const t=window.__mythwroughtTest,p=t.m5ObservedPose(),q=t.prestigeQualificationEcologyStatus(),s=handle.read();
   return {...s,pose:p,online:navigator.onLine,qualified:q.active&&!q.naturalBirthAllowed&&q.site===site,lease:t.ordinarySettlementStatus().saveLease,faults:t.gpuUploadFaults()};
 },scope.site);
 report.healthChecks.push({phase,tag,...data});
 assert(!data.incident&&data.health===100&&!data.online&&data.qualified&&data.lease&&data.faults.length===0&&!data.pose.creative&&data.pose.seed===scope.seed,JSON.stringify(data));
}
async function boot(){
 const cold=phase==='cold';await context.setOffline(true);
 const cdp=await context.newCDPSession(page),offline={offline:true,latency:0,downloadThroughput:-1,uploadThroughput:-1};
 await cdp.send('Network.enable');await cdp.send('Network.emulateNetworkConditions',offline);
 custody.observeNavigation(origin+'/?alpha-preview');const start=performance.now(),until=start+coldLimit;
 const response=await page.goto(origin+'/?alpha-preview',{waitUntil:'domcontentloaded'});
 assert(response.fromServiceWorker()&&sha(await response.body())===assets['./']);
 await cdp.send('Network.emulateNetworkConditions',offline);await cdp.send('Network.overrideNetworkState',offline);
 await wait(s=>{const t=window.__mythwroughtTest,p=t?.fourBiomeProfile();return !navigator.onLine&&p?.seed===s.seed&&p.generator===s.generator&&t.ordinarySettlementStatus().saveLease;},scope,cold?Math.max(1,until-performance.now()):180000);
 const readyMs=performance.now()-start;
 if(cold){report.coldReadyMs=readyMs;assert(readyMs<coldLimit);}
 report.boots.push({phase,originStopped:cold,offline:true,fromServiceWorker:true,readyMs,htmlSha256:sha(await response.body())});
 const q=await verifyPrestigeQualification(page,scope,expected);assert(q);report.prestigeQualification.push({phase,...q});
 player=await page.evaluateHandle(trackShopPlayer);
 if(await page.locator('#closeHelp').isVisible())await page.locator('#closeHelp').tap();
 report[cold?'initialColdHealth':'initialWarmHealth']=await checkCustomer(player,scope.seed,cold?'before-cold-counter':'before-warm-first-approach');
 await page.bringToFront();await page.mouse.move(355,160);await guard(phase+'-ready');
 const keys=['./','./src/main.mjs','./src/civilization/original-village-lumberyards.mjs','./src/civilization/ordinary-village-lumberyard.mjs','./src/civilization/stock-settlement-commerce.mjs','./src/age-of-discovery/commerce-settlement.mjs','./src/civilization/prestige-qualification-ecology.mjs','./src/terrain-mesh-composition.mjs','./assets/civilization/ordinary-desert-production/services/'+plot.sourceVersion+'.json.gz'];
 const cache=await page.evaluate(async keys=>{
   const entries={};for(const key of keys){const v=await caches.match(new URL(key,location.origin+'/').href);if(!v?.ok)throw Error('Missing '+key);entries[key]=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await v.arrayBuffer())),b=>b.toString(16).padStart(2,'0')).join('');}
   return {entries,controller:navigator.serviceWorker.controller.scriptURL,online:navigator.onLine};
 },keys);
 assert.equal(cache.controller,origin+'/sw-m5.js');assert(!cache.online);
 for(const k of keys)assert.equal(cache.entries[k],assets[k]);
 report[phase+'Cache']=cache;
 await page.evaluate(({job,site,id})=>{
  const t=window.__mythwroughtTest,trace=globalThis.yardObservations=[];
  function sample(){
   const w=t.ordinaryVillageWorkday(job,site),now=Math.round(performance.now()),last=trace.at(-1);
   if(w?.id===id&&(!last||last.intent!==w.intent||last.cycle!==w.completedCycles||now-last.ms>=2000))
    trace.push({ms:now,intent:w.intent,cycle:w.completedCycles,actor:w.actor?.id,position:w.actor?.position,grounded:w.actor?.grounded,restored:w.restored});
   requestAnimationFrame(sample);
  }sample();
 },{job,site:scope.site,id:citizenId});
}
const owners={includePack3:Object.hasOwn(stage.staged,'pack3'),includeConstructionFence:Object.hasOwn(stage.staged,'constructionFence')};
const actual=()=>page.evaluate(async({scope,key,owners})=>{const [{inspectCombinedVillagePlacement,combinedVillagePlacementScope},{mountainV8Storage,V8_STORAGE_PREFIX},{readVillagePlacementSave},{GAMEPLAY_DB,GAMEPLAY_STORE},{saveFingerprint}]=await Promise.all(['civilization/service-placement','manual-biomes/mountain-v8-isolated-storage','civilization/placement-save-repair','age-of-integration/gameplay-transactions','persistence'].map(s=>import('/src/'+s+'.mjs')));
  const t=window.__mythwroughtTest,storage=mountainV8Storage(localStorage),journal=await inspectCombinedVillagePlacement({indexedDB,identity:scope,isCurrent:()=>t.fourBiomeProfile().seed===scope.seed,includePaving:true}),tx=combinedVillagePlacementScope(scope),ledgerKey=JSON.stringify([tx.worldId,tx.profileId,tx.generation]);
  const ledger=await new Promise((ok,no)=>{const r=indexedDB.open(V8_STORAGE_PREFIX+GAMEPLAY_DB);r.onerror=()=>no(r.error);r.onsuccess=()=>{const db=r.result,a=db.transaction(GAMEPLAY_STORE),row=a.objectStore(GAMEPLAY_STORE).get(ledgerKey);a.oncomplete=()=>{db.close();ok(row.result);};a.onabort=()=>no(a.error);};});
  const schedule=storage.getItem(key),parsed=schedule&&JSON.parse(schedule);if(parsed&&saveFingerprint(parsed.payload)!==parsed.checksum)throw Error('Bad workday checksum');return{ownership:[journal.placementSha256,journal.pavedStageSha256],image:readVillagePlacementSave(storage,scope.seed,owners),ledger,schedule,workday:parsed?JSON.parse(parsed.payload):null,gpuFaults:t.gpuUploadFaults()};},{scope,key:workdayKey,owners});
const project=a=>{assert.ok(a.ledger,'missing ledger');const row=JSON.parse(a.ledger);return{receipts:row.receipts.map(r=>({...r,outcome:JSON.parse(r.outcome)})),state:JSON.parse(row.state)};};
const workerNow=()=>page.evaluate(([job,site])=>window.__mythwroughtTest.ordinaryVillageWorkday(job,site),[job,scope.site]);
/** The worker at the freight stock with a grounded customer beside it. */
const serving=cycles=>wait(({site,job,atStock,id,station,cell,cycles})=>{const t=window.__mythwroughtTest,w=t?.ordinaryVillageWorkday(job,site),p=t?.m5ObservedPose();return w?.id===id&&w.actor?.grounded&&w.intent===atStock&&w.completedCycles>=cycles&&Math.hypot(w.actor.position[0]-station[0],w.actor.position[2]-station[2])<=.18&&p.onGround&&!p.creative&&Math.floor(p.x)===cell[0]&&Math.floor(p.z)===cell[2]&&t.ordinaryVillageAcceptance(site).tradeAvailable&&{p,w};},{site:scope.site,job,atStock,id:citizenId,station:work.route.at(-1),cell:work.publicCell,cycles},420000);
const walk=async stops=>{
  const completed=[];
  for(let i=0;i<stops.length;i+=64){
    const r=await walkStockStopBatch(page,stops.slice(i,i+64),0,340000,true,player);
    assert.ok(!r.blocked,'The customer could not walk on: '+JSON.stringify(r.blocked));
    completed.push(...r.completed);
  }
  assert.equal(completed.length,stops.length);
  return {completed};
},aim=p=>page.evaluate(p=>window.__mythwroughtTest.aimAtStagedPoint(...p),p);
const capture=async n=>report.screenshots[n]=sha(await page.screenshot({path:out(n)}));
const picture=async(n,p)=>{await aim(p);await page.waitForTimeout(700);return sha(await page.screenshot({path:out(n)}));},dialog=()=>page.locator('dialog.stock-commerce-dialog[open]'),closeTrade=async()=>{await dialog().getByRole('button',{name:'Close',exact:true}).tap();await dialog().waitFor({state:'hidden'});};
async function openTrade(){await page.getByRole('button',{name:'Trade',exact:true}).tap({timeout:20000});await dialog().waitFor();assert.equal(await dialog().getAttribute('aria-label'),merchantLabel);}
async function trade(side,units){const offer=dialog().locator('article').filter({hasText:new RegExp('^'+side+' '+itemName,'i')});assert.equal(await offer.count(),1);await offer.getByRole('button',{name:'Review offer',exact:true}).tap();await dialog().getByText(units+' coins — confirm to trade.',{exact:true}).waitFor({timeout:20000});const quote=await dialog().innerText();await guard('offer-'+side);if(!report.trades.length)report.quoteSha256=await capture('quote.png');else await capture('quote-'+side+'-'+(report.trades.length+1)+'.png');
  await dialog().getByRole('button',{name:'Confirm trade',exact:true}).tap();await dialog().getByText('Trade confirmed.',{exact:true}).waitFor({timeout:20000});const last=project(await actual()).receipts.filter(r=>r.request.source==='civ:commerce:action').at(-1).outcome;assert.deepEqual([last.merchantId,last.itemId,last.side,last.quantity,last.totalUnits],[plot.canonicalId,itemId,side,1,units]);const {merchantAccount,inventory}=project(await actual()).state;
  assert.equal(inventory.stock[itemId]??0,side==='buy'?1:0);
  await guard("paid-"+side);report.trades.push({side,units,quote,actual:last,worker:await workerNow(),merchantAccount,stock:inventory.stock});}
async function delivered(cycle){for(const until=Date.now()+60000;Date.now()<until;await page.waitForTimeout(200)){const p=project(await actual());if(p.receipts.some(r=>r.request.source==='civ:commerce:restock'&&r.outcome.cycle===cycle))return p;}assert.fail('No delivery for finished shift '+cycle);}
async function checkpoint(message){
 step(message);
 report[phase+'Trace']=await page.evaluate(()=>window.yardObservations);
 await writeFile(out('progress.json'),JSON.stringify(report,null,2)+'\n');
}
async function moveTo([x,y,z]){
 await page.evaluate(([x,y,z])=>window.__mythwroughtTest.teleportCave(x,Math.ceil(y),z),[x,y,z]);
 await wait(([x,y,z])=>{const t=window.__mythwroughtTest,p=t.m5ObservedPose();return p.onGround&&!p.creative&&Math.hypot(p.x-x-.5,p.z-z-.5)<.12&&Math.abs(p.feet-y)<.06;},[x,y,z],30000);
}
async function yardFront(){
 await page.setViewportSize({width:1024,height:600});
 for(const [index,[at,target]] of camera.entries()){
  await moveTo(at);await aim(target);await page.evaluate(()=>window.__mythwroughtTest.startCivVisualWitness());
  try{
   let n=0,previous=-1,seen,frame;
   for(const until=Date.now()+70000;Date.now()<until&&n<4;await page.waitForTimeout(90)){
    const shot=await page.evaluate(regions=>{const t=window.__mythwroughtTest,frame=t.civVisualWitnessFrame(),{chunks,pending}=t.snapshot();return{frame,state:{missing:regions.filter(k=>!chunks.includes(k)),pending:regions.filter(k=>pending.includes(k)),faults:t.gpuUploadFaults(),pose:t.m5ObservedPose()}};},regions);
    frame=shot.frame;if(!frame||frame.frame===previous)continue;previous=frame.frame;
    const drawn=visualFrameHandoff(rows,frame,{target}),ready=drawn.ready&&!shot.state.missing.length&&!shot.state.pending.length&&!shot.state.faults.length;
    n=ready?n+1:0;seen={frame:frame.frame,...shot.state,ready,n,reason:drawn.reason,drawnInView:drawn.expected?.length,drawn};
    if(frame.frame>28&&drawn.reason==='camera-selection'&&index===0)break;
   }
   await guard('front-'+index);
   if(seen?.n>=4){
    const sha256=await capture('front.png');report.frontage={view:{at},target,required:regions,witness:seen,frame,sha256};return;
   }
   (report.otherFronts??=[]).push({at,target,seen});
  }finally{await page.evaluate(()=>window.__mythwroughtTest.stopCivVisualWitness());}
 }
 assert.fail('No complete frontage: '+JSON.stringify(report.otherFronts).slice(-720));
}
async function sampleActor(){
 return page.evaluate(({site,job})=>{
  const t=window.__mythwroughtTest,worker=t.ordinaryVillageWorkday(job,site);
  const {tracked,visible,drawn,drawCalls,gpuBytes,glError,contextLost,renderedFrames}=t.mobAcceptanceSnapshot(worker?.actor?.id);
  const {resident,bodyClear,active}=t.flightInfo(),pose=t.m5ObservedPose();
  return {pose,resident,bodyClear,active,offline:!navigator.onLine,worker,
    mob:{tracked:tracked&&{id:tracked.id,species:tracked.species.id,position:tracked.position,grounded:tracked.grounded},
     visible,drawn,drawCalls,gpuBytes,glError,contextLost,renderedFrames},frame:t.civVisualWitnessFrame(),atMs:Date.now()};
 },{site:scope.site,job});
}
async function wideAtFreight(file){
  const witness=await wait(({site,job,id,intent,station})=>{
    const t=window.__mythwroughtTest,w=t.ordinaryVillageWorkday(job,site),p=t.m5ObservedPose();
    return w?.id===id&&w.actor?.grounded&&w.intent===intent&&Math.hypot(w.actor.position[0]-station[0],w.actor.position[2]-station[2])<=.18&&p.onGround&&!p.creative&&{p,w,available:t.ordinaryVillageAcceptance(site).tradeAvailable};
  },{site:scope.site,job,id:citizenId,intent:atStock,station:work.route.at(-1)},420000);
  (report.wideArrival??={})[file]=witness;
  return portrait(file,true);
}
async function portrait(file,wide){
 const p=await workerNow(),[x,y,z]=p.actor.position,target=[x,y+(wide?.96:1.20),z];
 await aim(target);
 const prior=await page.evaluate(()=>{const t=window.__mythwroughtTest;t.startCivVisualWitness();return Number(document.querySelector('#scene').dataset.renderedFrames);});
 try{
  await wait(prior=>window.__mythwroughtTest.civVisualWitnessFrame()?.frame>prior+9,prior,25000);
  const before=await sampleActor(),pin=await capture(file),after=await sampleActor();
  const around=[{at:freight},{at:work.route.at(-1).map(Math.floor)}];
  const handoff=visualFrameHandoff(around,before.frame,{target,priorFrame:prior});
  const good=s=>s.worker?.id===citizenId&&s.worker.restored===(phase==='cold')&&s.worker.actor?.grounded&&s.worker.actor.id===s.mob.tracked?.id&&s.mob.tracked.species===citizenId&&s.mob.tracked.grounded&&s.mob.visible&&s.mob.drawn>0&&s.mob.drawCalls>0&&!s.mob.glError&&!s.mob.contextLost&&s.pose.onGround&&!s.pose.creative&&s.resident&&s.bodyClear&&!s.active&&s.offline;
  const tracked=!!(good(before)&&good(after)&&before.worker.actor.id===after.worker.actor.id&&handoff.ready);
  report.views.push({file,sha256:pin,phase,wide,prior,target,around,before,after,handoff,tracked});
  await guard('image-'+file);console.log('image',file,tracked,handoff.reason,JSON.stringify(after.worker?.actor?.position));
  return pin;
 }finally{await page.evaluate(()=>window.__mythwroughtTest.stopCivVisualWitness());}
}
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
  await yardFront();await checkpoint('complete exterior frontage from a standing position');
  await page.setViewportSize({width:830,height:465});
  const cell=([x,y,z])=>[Math.floor(x),y,Math.floor(z)];
  await moveTo(cell(plan.walk[0]));await guard('road');
  report.customerWalk=await walk(plan.walk);report.walkedIn=report.customerWalk.completed.length;
  assert.ok(report.walkedIn>=accepted.publicApproachCourse.winner.course.length);await guard('arrival');
  await checkpoint('walked all '+report.walkedIn+' reserved stops to the public freight point');
  const one=await serving(1);report.warm={serving:one};
  report.workerSha256=await portrait('worker.png',false);
  await openTrade();await delivered(1);await trade('buy',120);await trade('sell',80);await capture('first-paid.png');await closeTrade();
  await checkpoint('first shift, paid purchase 120, paid sale 80');
  const backHome=[...plan.back.slice(0,-1).reverse(),plan.goal];
  async function nextShift(prior){
    const away=await walk(plan.back);await guard('away-after-'+prior);
    const off=await wait(({site,job,prior})=>{const t=window.__mythwroughtTest,w=t.ordinaryVillageWorkday(job,site);return w?.completedCycles>prior&&w.actor?.grounded&&{p:t.m5ObservedPose(),w,available:t.ordinaryVillageAcceptance(site).tradeAvailable};},{site:scope.site,job,prior},420000);
    assert.equal(off.available,false);assert.equal(off.w.id,citizenId);await guard('off-'+off.w.completedCycles);
    return {prior,away:away.completed.length,retreat:away,off};
  }
  let cycle=one.w.completedCycles;
  while(cycle<8){
    const row=await nextShift(cycle);
    if(!report.nextShift)report.nextShift=row;
    if(cycle===1||cycle===4)await wideAtFreight(cycle===1?'warm-wide.png':'warm-counter.png');
    row.back=await walk(backHome);row.serving=await serving(cycle+1);
    cycle=row.serving.w.completedCycles;await guard('supply-'+cycle);
    await openTrade();const later=await delivered(Math.min(cycle,8));
    row.account=later.state.merchantAccount;
    assert.deepEqual([row.account.wallet,row.account.funds,row.account.stock,row.account.lastSupplyCycle],[960,1040,Math.min(cycle,8),Math.min(cycle,8)]);
    report.workdays.push(row);
    if(cycle<8)await closeTrade();
    else {
      report.paidCapacity=row.account;await capture('capacity.png');
      await trade('buy',120);report.tradeSha256=await capture('trade.png');await closeTrade();
    }
    await checkpoint('observed completed cycle '+cycle+' and shelf '+row.account.stock+' on opening');
  }
  const later=project(await actual()),restock=later.receipts.filter(r=>r.request.source==='civ:commerce:restock').map(r=>r.outcome),paid=later.receipts.filter(r=>r.request.source==='civ:commerce:action').map(r=>r.outcome);
  report.restock=restock;report.firstPaid={receipts:paid};report.account=later.state.merchantAccount;
  assert.ok(restock.length>=2&&restock[0].cycle===1);assert.equal(paid.length,3);
  assert.deepEqual([report.account.wallet,report.account.funds,report.account.stock,report.account.lastSupplyCycle,later.state.inventory.stock[itemId]],[840,1160,7,8,1]);
  await guard('before-save');await checkpoint('second paid purchase 120 from full stock, seven on shelf and one in inventory');
  await page.locator('#menu').tap();if(await page.locator('#advancedMenu').getAttribute('open')===null)await page.locator('#advancedMenu summary').first().tap();await page.locator('#save').tap();await page.getByText('World edits verified and saved',{exact:true}).waitFor({timeout:60000});report.settingsSave='World edits verified and saved';report.saveSha256=await capture('settings-save.png');
  const saved=await actual();assert.deepEqual(saved.ownership,expected);assert.deepEqual(saved.image,stage.staged);assert.deepEqual([saved.workday.id,saved.workday.placement],[citizenId,expected[0]]);assert.deepEqual(saved.gpuFaults,[]);assert.deepEqual(project(saved).state.merchantAccount,report.account);
  await writeFile(out('ledger.json'),saved.ledger);await writeFile(out('workday.json'),saved.schedule);report.saved={ledgerSha256:sha(saved.ledger),workdaySha256:sha(saved.schedule),cycle:saved.workday.movement.completedCycles,ownership:saved.ownership};
  report.warm.startedMs=custody.data.launches[0].startedMs;await guard('settings-saved');await checkpoint('normal Settings Save and live ledger verified');
  await retireSavedTab(page,origin);await context.close();context=null;await custody.closed('warm');report.warm.closedMs=custody.data.launches[0].closedMs;
  await stop();report.originClosed=await fetch(origin).then(()=>'still open',e=>e.cause?.code);assert.equal(report.originClosed,'ECONNREFUSED');step('warm profile closed and server refused connection');await launch('cold');await boot();
  const cold=await actual(),dayAtLaunch=await page.evaluate(()=>globalThis.savedYardWorkday);
  assert.deepEqual(cold.ownership,expected);assert.deepEqual(cold.image,saved.image);assert.equal(cold.ledger,saved.ledger);assert.equal(dayAtLaunch,saved.schedule);
  await writeFile(out('cold-workday.json'),dayAtLaunch);await writeFile(out('cold-ledger.json'),cold.ledger);
  await moveTo(work.publicCell);const again=await serving(saved.workday.movement.completedCycles);assert.equal(again.w.restored,true);
  await page.setViewportSize({width:830,height:465});await page.bringToFront();await page.mouse.move(430,160);report.coldWorkerSha256=await portrait('cold-worker.png',false);
  report.cold={exactLedger:true,exactWorkday:true,fromServiceWorker:true,restored:again.w,customer:again.p,ownership:cold.ownership,startedMs:custody.data.launches[1].startedMs};
  await checkpoint('offline cold launch restored exact workday, worker, ledger, yard and paved road');
  report.cold.away=await nextShift(again.w.completedCycles);await wideAtFreight('cold-wide.png');
  const last=await actual();assert.equal(last.ledger,saved.ledger);assert.deepEqual(last.ownership,expected);assert.deepEqual(last.image,saved.image);
  const {glError,contextLost}=await page.evaluate(()=>window.__mythwroughtTest.mobAcceptanceSnapshot());assert.deepEqual([glError,contextLost],[0,false]);
  Object.assign(report.cold,{glError,contextLost});await guard('cold-closedown');await checkpoint('restored worker returned on duty, ledger unchanged, no new trade or Save');
  await retireSavedTab(page,origin);await context.close();context=null;await custody.closed('cold');await writeFile(out('cold-audit.json'),JSON.stringify({sessions:custody.data.launches[1].sessions,launcherSha256:custody.data.launcherSha256,documentHistory:await readDocumentHistory(profile,custody.data)}));assert.deepEqual(report.errors,[]);step('separate cold process closed and document history read');Object.assign(report,{installed:true,verified:true,jobReady:false});
}catch(error){report.failure=String(error?.stack??error);if(page&&!page.isClosed()){report.failureState=await page.evaluate(site=>({pose:window.__mythwroughtTest?.m5ObservedPose(),worker:window.__mythwroughtTest?.ordinaryVillageWorkday('lumber-worker',site),venue:window.__mythwroughtTest?.ordinaryVillageAcceptance(site),dialog:document.querySelector('dialog[open]')?.innerText,mobs:JSON.stringify(window.__mythwroughtTest?.mobAcceptanceSnapshot?.()??null).slice(0,1500)}),scope.site).catch(()=>null);await page.screenshot({path:out('failure.png')}).catch(()=>{});}throw error;}
finally{await context?.close().catch(()=>{});if(server.listening)await stop();report.wallSeconds=Math.round(performance.now()-began)/1000;await writeFile(out('report.json'),JSON.stringify(report,null,2)+'\n');}
console.log(JSON.stringify({verified:true,admitted:false,seconds:report.wallSeconds,report:sha(await readFile(out('report.json')))}));
