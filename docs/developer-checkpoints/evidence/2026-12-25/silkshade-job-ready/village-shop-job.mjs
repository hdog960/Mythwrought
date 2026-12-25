// One exact Village shop job on a sealed candidate-only build. Run from that build's root:
//   CHROMIUM_EXECUTABLE_PATH=CHROME node village-shop-job.mjs SOURCE_ID NATIVE_REPORT PAIR SEAL OUT
// PRESTIGE_NATIVE_GPU=1 uses a real GPU. Grants nothing: a fresh profile, the game's own worker, trade panel and
// Settings Save, then the origin is stopped and the same shop is reopened offline.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createServer} from 'node:http';
import {createRequire} from 'node:module';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {extname,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

const [sourceId,reportFile,pairFile,seal,outDir]=process.argv.slice(2),root=process.cwd();
assert(sourceId&&reportFile&&pairFile&&/^[a-f0-9]{64}$/.test(seal??'')&&outDir,'SOURCE_ID NATIVE_REPORT PAIR SEAL OUT');
const repo=path=>import(pathToFileURL(resolve(root,path))),started=performance.now();
const sha=value=>createHash('sha256').update(typeof value==='string'||Buffer.isBuffer(value)?value:JSON.stringify(value)).digest('hex');
const [{openVillagePlacementStage,consecutiveVillageRoadStages,villagePlacementStageScope},{describeProceduralSettlement},{inspectSavedVillageStage},
  {inspectVillageWorkplaces},{openOrdinaryDesertProduction},{prepareReviewedGeneralStore,generalStoreSources},{deliveryStockForPolicy},{originalShopWares},
  {recoverScopedSettlementFixture},{startColdCustody,retireSavedTab},{readOrdinaryPlacementReceipts,readOrdinaryServiceLedger},{walkStockStopBatch,aimStockVoxel}]=await Promise.all([
  'src/civilization/placement-stage.mjs','src/civilization/settlement-identity.mjs','tools/civilization/village-plot-replay.mjs',
  'src/civilization/desert-village-workplaces.mjs','src/civilization/ordinary-desert-production.mjs','src/civilization/original-general-store.mjs',
  'src/age-of-discovery/commerce-settlement.mjs','src/civilization/original-shop-wares.mjs','tests/helpers/civ-reviewed-offline-stage.mjs',
  'tests/helpers/civ-prestige-cold-custody.mjs','tests/helpers/civ-ordinary-service-ledger.mjs','tests/helpers/aetherwilds-stock-walk.mjs'].map(repo));

// Exact inputs: signed native pair, sealed build, stock catalogue row and the source's own role.
const raw=await readFile(pairFile),native=await readFile(reportFile),{placement,paving}=JSON.parse(raw),scope=villagePlacementStageScope(placement);
assert(consecutiveVillageRoadStages(placement,paving,scope));
const final=openVillagePlacementStage(paving,scope).stage,[plot]=final.plots,source=generalStoreSources.find(s=>s.canonicalId===sourceId);
const row=JSON.parse(native).results.find(r=>r.canonicalId===sourceId),placementSha256=sha(placement),pavingSha256=sha(paving);
assert.deepEqual([final.plots.length,plot.canonicalId,plot.sourceVersion,plot.turns],[1,sourceId,source.sourceVersion,0]);
assert.deepEqual([row.state,row.accepted.stageSha256,row.accepted.pavedStageSha256,row.accepted.origin],['native-placement',placementSha256,pavingSha256,plot.origin]);
const manifest=await readFile('nonblock-stage-assets.json'),{assets}=JSON.parse(manifest);assert.equal(sha(manifest),seal);
const stock=await openOrdinaryDesertProduction({assets:new URL('http://localhost/'),fetcher:async p=>new Response(await readFile('assets/civilization/'+new URL(p).pathname.slice(1)))});
const entry=stock.catalog.get(sourceId);assert(entry.sourceVersion===source.sourceVersion&&entry.settlements.includes('village')&&sha(entry.placement)===source.placementSha256);
const blueprint=await stock.catalog.loadBlueprint(sourceId,{settlement:'village',version:source.sourceVersion}),{role}=await prepareReviewedGeneralStore(blueprint,source.sourceVersion);
const workers=await inspectSavedVillageStage(paving,world=>inspectVillageWorkplaces(world,[plot],[role]),{allowCompactPack1:true});assert.equal(workers.length,1);
const delivery=deliveryStockForPolicy(source.stockPolicyRevision),ware=originalShopWares.find(w=>w.canonicalId===sourceId);assert.equal(ware.item.id,delivery.itemId);
const at=local=>local.map((v,i)=>v+plot.origin[i]),centre=p=>[p[0]+.5,p[1],p[2]+.5],counter=at(role.publicCell),station=centre(at(role.route.at(-1))),bench=centre(at(role.route[0]));
const workerId=scope.site+':'+role.key+':'+role.occupation,workdayKey='mythwrought-civ-'+scope.site+':'+role.key+'-workday-v1:'+scope.seed;
const name=describeProceduralSettlement({id:scope.site,classification:'village',biome:source.biome}).name;
const report={schema:'mythwrought.village-shop-job.v1',scope,plot,settlement:name,pairSha256:sha(raw),reportPin:sha(native),manifestSha256:seal,role:{...role,route:role.route},
  ware:{...ware.item,policy:ware.policy,capacity:ware.capacity,dailyTopUp:ware.dailyTopUp===true},candidateOnly:true,installed:true,admitted:false,verified:false,errors:[],steps:[],trades:[]};
await mkdir(outDir);const file=n=>resolve(outDir,n),profile=file('profile');
const note=async message=>{report.steps.push({message,seconds:(performance.now()-started)/1000});console.log(Math.round(report.steps.at(-1).seconds)+'s',message);await writeFile(file('progress.json'),JSON.stringify(report,null,2));};
const mime={'.mjs':'text/javascript','.js':'text/javascript','.html':'text/html','.json':'application/json','.png':'image/png','.css':'text/css','.svg':'image/svg+xml','.webmanifest':'application/manifest+json','.gz':'application/gzip'};
const server=createServer(async(req,res)=>{try{const path=new URL(req.url,'http://localhost').pathname;if(path==='/preboot')return res.writeHead(200,{'content-type':'text/html'}).end('<!doctype html><title>Isolated shop job</title>');
  const key='.'+path;if(!Object.hasOwn(assets,key))throw Error('unsealed path');const body=await readFile(path==='/'?'index.html':key);assert.equal(sha(body),assets[key]);
  res.writeHead(200,{'content-type':mime[extname(key)]??(path==='/'?'text/html':'application/octet-stream'),'cache-control':'no-store'}).end(body);}catch{res.writeHead(404).end();}});
await new Promise((ok,no)=>server.once('error',no).listen(0,'127.0.0.1',ok));
const origin='http://127.0.0.1:'+server.address().port,stop=()=>new Promise(ok=>{server.close(ok);server.closeAllConnections();}),custody=await startColdCustody(profile,origin);
const require=createRequire(import.meta.url),{chromium}=require('playwright'),executablePath=process.env.CHROMIUM_EXECUTABLE_PATH;
report.browserDependency={version:require('playwright/package.json').version,...(executablePath&&{executableSha256:sha(await readFile(executablePath))})};
let context,page,stopped=false;
const wait=(fn,arg,timeout=60000)=>page.waitForFunction(fn,arg,{timeout,polling:100}).then(h=>h.jsonValue());
async function launch(label){
  context=await chromium.launchPersistentContext(profile,{executablePath,headless:true,viewport:{width:932,height:520},isMobile:true,hasTouch:true,
    args:process.env.PRESTIGE_NATIVE_GPU==='1'?['--enable-gpu','--disable-crash-reporter']:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-crash-reporter']});
  page=context.pages()[0]??await context.newPage();page.setDefaultTimeout(30000);page.on('pageerror',e=>report.errors.push(e.message));await custody.begin(page,label);
  if(label==='cold')await page.addInitScript(key=>{globalThis.shopWorkdayAtStart=localStorage.getItem(key);},'mythwrought-mountain-v8-isolated-v1:'+workdayKey);
}
async function boot(){
  await context.setOffline(true);const response=await page.goto(origin+'/?alpha-preview',{waitUntil:'domcontentloaded'});assert(response?.fromServiceWorker());assert.equal(sha(await response.body()),assets['./']);
  await wait(s=>{const t=window.__mythwroughtTest,p=t?.fourBiomeProfile();return p?.seed===s.seed&&p.generator===s.generator&&t.ordinarySettlementStatus().saveLease;},scope,120000);
  if(await page.locator('#closeHelp').isVisible())await page.locator('#closeHelp').tap();
}
// Every save bank equals the signed stage, every paver is real, and each authored fixture is mounted exactly.
const wanted=role.fixtures.map(f=>({at:at(f.at),asset:f.asset,...(f.pack2?{pack2:true,numericId:f.numericId}:f.asset.startsWith('pack5:')?{variant:f.variant,orientation:f.orientation}:{numericId:f.numericId,orientation:f.orientation})}));
async function held(){
  const receipt=await readOrdinaryPlacementReceipts(page,scope);assert.deepEqual(receipt,{placementSha256,pavedStageSha256:pavingSha256,plots:final.plots});
  const live=await page.evaluate(async({seed,road,fixtures})=>{
    const [{readVillagePlacementSave},{mountainV8Storage}]=await Promise.all([import('/src/civilization/placement-save-repair.mjs'),import('/src/manual-biomes/mountain-v8-isolated-storage.mjs')]),t=window.__mythwroughtTest;
    return {banks:readVillagePlacementSave(mountainV8Storage(localStorage),seed,{includePack3:true}),road:road.map(p=>t.block(...p)),fixtures:fixtures.map(f=>{
      if(f.pack2)return {at:f.at,asset:f.asset,pack2:true,numericId:t.block(...f.at)};
      if(f.asset.startsWith('pack5:')){const c=t.pack5Block(...f.at);return {at:f.at,asset:c?.symbolicId,variant:c?.variant,orientation:c?.rotation};}
      const c=t.manual14Block(...f.at);return {at:f.at,asset:f.asset,numericId:c?.numericId,orientation:c?.orientation};})};
  },{seed:scope.seed,road:final.road.map(r=>r.at),fixtures:wanted});
  assert.deepEqual(live.road,final.road.map(()=>71));assert.deepEqual(live.fixtures,wanted);
  const base=text=>{const v=JSON.parse(text);return {...v,edits:[...v.edits].sort((a,b)=>a[0]-b[0]||a[1]-b[1]||a[2]-b[2]||a[3]-b[3])};};
  assert.deepEqual(base(live.banks.base[0]),base(final.staged.base[0]));for(const key of Object.keys(final.staged).filter(k=>k!=='base'))assert.deepEqual(live.banks[key],final.staged[key],key);
  return {receipt,physical:live.road,fixtures:live.fixtures,owners:{base:sha(base(live.banks.base[0])),...Object.fromEntries(Object.entries(live.banks).filter(([k])=>k!=='base').map(([k,v])=>[k,sha(v)]))}};
}
const stand=async cell=>{await page.evaluate(p=>window.__mythwroughtTest.teleportCave(...p),cell);
  return wait(([x,y,z])=>{const t=window.__mythwroughtTest,p=t.m5ObservedPose();return t.flightInfo().resident&&p.onGround&&!p.creative&&Math.hypot(p.x-x-.5,p.z-z-.5)<.12&&Math.abs(p.feet-y)<.08&&p;},cell);};
const look=()=>page.evaluate(({site,occupation})=>{const t=window.__mythwroughtTest,w=t.ordinaryVillageWorkday(occupation,site);return {w,p:t.m5ObservedPose(),available:t.ordinaryVillageAcceptance(site).tradeAvailable};},{site:scope.site,occupation:role.occupation});
// Only the grounded worker at the staff side, with a finished workday behind them, may serve.
async function served(minimum=1,timeout=150000){
  await wait(({site,occupation,id,intent,minimum})=>{const t=window.__mythwroughtTest,w=t?.ordinaryVillageWorkday(occupation,site);return w?.id===id&&w.actor?.grounded&&w.intent===intent&&w.completedCycles>=minimum&&t.ordinaryVillageAcceptance(site).tradeAvailable;},
    {site:scope.site,occupation:role.occupation,id:workerId,intent:role.intents.rest[0],minimum},timeout);
  const {w,p}=await look();assert(Math.hypot(w.actor.position[0]-station[0],w.actor.position[2]-station[2])<=.18&&Math.abs(w.actor.position[1]-station[1])<=.025);
  assert(p.onGround&&!p.creative&&Math.floor(p.x)===counter[0]&&Math.floor(p.z)===counter[2]);return {p,w};
}
const workday=()=>page.evaluate(async key=>{const {mountainV8Storage}=await import('/src/manual-biomes/mountain-v8-isolated-storage.mjs');return mountainV8Storage(localStorage).getItem(key);},workdayKey);
const ledger=async()=>{const bytes=await readOrdinaryServiceLedger(page,scope);return {bytes,doc:JSON.parse(bytes)};};
const outcomes=(doc,kind)=>doc.receipts.filter(r=>r.request.source===kind).map(r=>JSON.parse(r.outcome));
async function openTrade(){
  await page.getByRole('button',{name:'Trade',exact:true}).tap();const panel=page.locator('dialog.stock-commerce-dialog[open]');await panel.waitFor();
  assert.equal(await panel.getAttribute('aria-label'),'Trade at '+role.building);return panel;
}
async function trade(panel,side,units){
  const offer=panel.locator('article').filter({hasText:(side==='buy'?'Buy ':'Sell ')+ware.item.name});await offer.waitFor();assert.equal(await offer.count(),1);
  const before=(await ledger()).doc;await offer.getByRole('button',{name:'Review offer',exact:true}).tap();await panel.getByText(units+' coins — confirm to trade.',{exact:true}).waitFor();
  await panel.getByRole('button',{name:'Confirm trade',exact:true}).tap();await panel.getByText('Trade confirmed.',{exact:true}).waitFor();
  const {doc}=await ledger(),actual=outcomes(doc,'civ:commerce:action').at(-1);assert.equal(outcomes(doc,'civ:commerce:action').length,outcomes(before,'civ:commerce:action').length+1);
  assert.deepEqual([actual.kind,actual.merchantId,actual.itemId,actual.side,actual.quantity,actual.totalUnits],['adventure-trade',sourceId,ware.item.id,side,1,units]);
  report.trades.push({side,units,actual,worker:(await look()).w});
}
const account=doc=>{const state=JSON.parse(doc.state);return {...(state.merchantOffer?.terms?.merchantId===sourceId?state.merchantAccount:state.additionalMerchants?.find(m=>m.binding.terms.merchantId===sourceId)?.account),inventory:state.inventory.stock};};
const photo=async n=>{await page.waitForTimeout(700);const bytes=await page.screenshot({path:file(n+'.png')});(report.pictures??={})[n]=sha(bytes);};

try{
  await launch('warm');await page.goto(origin+'/preboot');await page.evaluate(async()=>{await navigator.serviceWorker.register('/sw-m5.js',{scope:'/',updateViaCache:'none'});});
  await wait(()=>navigator.serviceWorker.controller?.state==='activated',null,180000);
  assert(await recoverScopedSettlementFixture(page,{identity:scope,placement,paving,expected:[placementSha256,pavingSha256],name}));await boot();report.warm={startedMs:Date.now()};
  report.held=await held();await note('exact source, paved street, six save banks and every authored fixture are live');
  // Watch the worker from the first frame, so a shop that opened without a finished workday would show here.
  await page.evaluate(({site,occupation})=>{const rows=globalThis.shopTimeline=[];let last;setInterval(()=>{const t=window.__mythwroughtTest,w=t?.ordinaryVillageWorkday(occupation,site);if(!w)return;
    const available=t.ordinaryVillageAcceptance(site).tradeAvailable,key=[w.intent,w.completedCycles,available].join();if(key===last)return;last=key;
    rows.push({ms:Math.round(performance.now()),intent:w.intent,completedCycles:w.completedCycles,tradeAvailable:available,position:w.actor?.position.map(v=>Math.round(v*1000)/1000)});},50);},{site:scope.site,occupation:role.occupation});
  await stand(counter);report.first=await look();
  report.firstService=await served();const timeline=await page.evaluate(()=>globalThis.shopTimeline),near=(row,p)=>row.position&&Math.hypot(row.position[0]-p[0],row.position[2]-p[2])<=.18;
  assert(!timeline.some(r=>r.tradeAvailable&&!(r.completedCycles>=1)),'The shop opened before a completed workday');
  assert(timeline.some(r=>r.intent===role.intents.rest[1]&&near(r,bench)),'The worker never reached the authored workroom');assert(timeline.some(r=>r.intent===role.intents.rest[0]&&near(r,station)));
  await aimStockVoxel(page,[Math.floor(station[0]),station[1]+1,Math.floor(station[2])]);await photo('counter');await note('the worker walked workroom to counter and back, finished a workday, then opened the shop');
  let panel=await openTrade();await trade(panel,'buy',120);await trade(panel,'sell',80);await trade(panel,'buy',120);await panel.getByRole('button',{name:'Close',exact:true}).tap();
  const first=(await ledger()).doc,[delivered]=outcomes(first,'civ:commerce:restock');const founding=cycle=>delivery.dailyTopUp?delivery.capacity:Math.min(cycle,delivery.capacity);
  assert.deepEqual([outcomes(first,'civ:commerce:restock').length,delivered.itemId,delivered.quantity],[1,ware.item.id,founding(delivered.cycle)]);
  report.afterTrades=account(first);assert.deepEqual([report.afterTrades.wallet,report.afterTrades.funds,report.afterTrades.stock],[840,1160,delivered.quantity-1]);await note('paid trades: bought at 120, sold at 80, bought at 120');
  // Leave on foot so that the worker returns to the workroom, then come back for the next delivery.
  const away=[[counter[0]+1.5,counter[1],counter[2]+.5],[counter[0]+2.5,counter[1],counter[2]+.5]],walk=await walkStockStopBatch(page,away,0,60000);assert(!walk.blocked,JSON.stringify(walk.blocked));
  const target=Math.max(delivered.cycle,(await look()).w.completedCycles)+1;
  await wait(({site,occupation,target})=>window.__mythwroughtTest.ordinaryVillageWorkday(occupation,site)?.completedCycles>=target,{site:scope.site,occupation:role.occupation,target},150000);
  const off=await look();assert.equal(off.available,false);const back=await walkStockStopBatch(page,[away[0],centre(counter)],0,60000);assert(!back.blocked,JSON.stringify(back.blocked));
  report.restockMovement={walk,off:{p:off.p,w:off.w,available:off.available},back};const second=await served(target);panel=await openTrade();await panel.getByRole('button',{name:'Close',exact:true}).tap();
  const later=(await ledger()).doc,next=outcomes(later,'civ:commerce:restock').at(-1);assert.equal(outcomes(later,'civ:commerce:restock').length,2);assert(next.cycle>delivered.cycle);
  assert.equal(next.quantity,delivery.dailyTopUp?delivery.capacity-report.afterTrades.stock:founding(next.cycle)-founding(delivered.cycle));
  report.production={deliveries:[delivered,next],perCompletedWorkday:delivery.dailyTopUp?'top-up to capacity':1,afterSecond:account(later),worker:second.w};assert.equal(report.production.afterSecond.stock,report.afterTrades.stock+next.quantity);
  await note('a further completed workday delivered '+next.quantity+' more to stock');
  await page.locator('#menu').tap();if(await page.locator('#advancedMenu').getAttribute('open')===null)await page.locator('#advancedMenu summary').first().tap();await page.locator('#save').tap();
  assert(await wait(()=>document.querySelector('#status')?.textContent==='World edits verified and saved',null,30000));report.saved='World edits verified and saved';
  const savedWorkday=await workday(),savedLedger=(await ledger()).bytes;assert(savedWorkday);await writeFile(file('ledger.json'),savedLedger);await writeFile(file('workday.json'),savedWorkday);
  report.timeline=await page.evaluate(()=>globalThis.shopTimeline);report.warm={...report.warm,workers:[report.firstService,second],ledgerSha256:sha(savedLedger),workdaySha256:[sha(savedWorkday)]};
  await note('normal Settings Save verified');await retireSavedTab(page,origin);await context.close();context=null;await custody.closed('warm');report.warm.closedMs=Date.now();
  await stop();stopped=true;await assert.rejects(fetch(origin,{signal:AbortSignal.timeout(4000)}),e=>{report.originClosed=e.cause?.code;return report.originClosed==='ECONNREFUSED';});
  report.cold={startedMs:Date.now(),fromServiceWorker:true};await launch('cold');await boot();
  assert.equal(await page.evaluate(()=>globalThis.shopWorkdayAtStart),savedWorkday);assert.deepEqual(await held(),report.held);assert.equal((await ledger()).bytes,savedLedger);
  await stand(counter);const recovered=await wait(({site,id,occupation})=>{const w=window.__mythwroughtTest?.ordinaryVillageWorkday(occupation,site);return w?.id===id&&w.actor?.grounded&&w;},{site:scope.site,id:workerId,occupation:role.occupation},60000);
  assert.equal(recovered.restored,true);assert.equal((await ledger()).bytes,savedLedger);const again=await served(JSON.parse(JSON.parse(savedWorkday).payload).movement.completedCycles);
  assert.equal((await ledger()).bytes,savedLedger);await aimStockVoxel(page,[Math.floor(station[0]),station[1]+1,Math.floor(station[2])]);await photo('cold-counter');
  const gpu=await page.evaluate(()=>window.__mythwroughtTest.mobAcceptanceSnapshot());assert.equal(gpu.glError,0);assert.equal(gpu.contextLost,false);
  report.cold={...report.cold,recovered,workers:[again],ledgerSha256:sha(savedLedger),workdaySha256:[sha(savedWorkday)],sameWorker:recovered.id===workerId,exactOwners:true,offline:true,glError:gpu.glError,contextLost:gpu.contextLost};
  await note('offline reopen restored the same worker, ledger, workday and save banks, and the shop is staffed again');
  // Pictures last: nothing above depends on them. The street side, then the workroom with the worker at the bench.
  const road=final.road.map(r=>r.at).sort((a,b)=>Math.hypot(b[0]-plot.origin[0]-14,b[2]-plot.origin[2])-Math.hypot(a[0]-plot.origin[0]-14,a[2]-plot.origin[2])),doors=source.paired?.doors??[];
  const front=road.find(p=>Math.hypot(p[0]-plot.origin[0]-doors[0]?.at[0],p[2]-plot.origin[2]-doors[0]?.at[2])<=14)??road[0];await stand([front[0],front[1]+1,front[2]]);await aimStockVoxel(page,at([doors[0].at[0],4,doors[0].at[2]]));await photo('exterior');
  if(role.workstations){const w=role.workstations[0],viewer=at([w.at[0]-4,w.at[1],w.at[2]-1]);await stand(viewer);await wait(({site,occupation,intent})=>window.__mythwroughtTest.ordinaryVillageWorkday(occupation,site)?.intent===intent,{site:scope.site,occupation:role.occupation,intent:role.intents.rest[1]},60000);
    await aimStockVoxel(page,at(w.at),.9);await photo('workroom');}
  assert.deepEqual(report.errors,[]);report.verified=true;report.jobReady=true;await note('job ready');
}catch(error){report.failure=error.stack??error.message;console.error(report.failure);try{report.failureState=await page.evaluate(({site,occupation})=>({pose:window.__mythwroughtTest?.m5ObservedPose(),worker:window.__mythwroughtTest?.ordinaryVillageWorkday(occupation,site),
    acceptance:window.__mythwroughtTest?.ordinaryVillageAcceptance(site),status:document.querySelector('#status')?.textContent,timeline:globalThis.shopTimeline,dialogs:[...document.querySelectorAll('dialog[open]')].map(d=>d.innerText)}),{site:scope.site,occupation:role.occupation});await page.screenshot({path:file('failure.png')});}catch{}
}finally{
  if(context){if(report.verified)await retireSavedTab(page,origin).catch(()=>{});await context.close().catch(()=>{});await custody.closed(custody.data.launches.at(-1)?.label).catch(e=>{report.custodyError=e.message;report.verified=false;});}
  if(!stopped)await stop().catch(()=>{});report.custody=custody.data;report.wallSeconds=(performance.now()-started)/1000;await writeFile(file('report.json'),JSON.stringify(report,null,2)+'\n');
  console.log(JSON.stringify({verified:report.verified,seconds:Math.round(report.wallSeconds),errors:report.errors.length,custody:report.custodyError??'ok'}));if(!report.verified)process.exitCode=1;
}
