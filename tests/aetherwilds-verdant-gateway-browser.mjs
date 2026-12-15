import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile,rename,writeFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {gunzipSync,gzipSync} from 'node:zlib';
import {watchGatewayColdNotice} from './helpers/aetherwilds-cold-notice.mjs';
import {gatewayReceiptExtension,isGatewayHealthReceipt} from './helpers/aetherwilds-gateway-receipts.mjs';
import {overlandStops,walkStockStop} from './helpers/aetherwilds-stock-walk.mjs';
import {GAMEPLAY_DB,GAMEPLAY_STORE} from '../src/age-of-integration/gameplay-transactions.mjs';
import {isWorldAscensionGenerator,WORLD_ASCENSION_AETHERWILDS_VERDANT_GATEWAY_GENERATOR,WORLD_ASCENSION_SURVEYED_FRONTIER_AETHERWILDS_GENERATOR}
  from '../src/environment-ground.mjs';
import {FourRegionWorld,fourRegionProfile} from '../src/manual-biomes/profile-world.mjs';
import {windcutVent} from '../src/veilreach-expansion/windcut-lift.mjs';
import {V8_STORAGE_PREFIX} from '../src/manual-biomes/mountain-v8-isolated-storage.mjs';
import {pack2StorageKey} from '../src/pack2-world.mjs';
import {SELECTED_SEED_KEY,worldSlotKey} from '../src/seeds.mjs';
import {VERDANT_AETHERWILDS_GATEWAY_SEED} from '../src/world-ascension/aetherwilds-gateway.mjs';
import {validAetherwildsHealth} from '../src/world-ascension/aetherwilds-health-owner.mjs';

const verify30248Recovery=process.argv.includes('--verify-30248-cold-return');
const preflight=process.argv.includes('--preflight');
const expectedRelease=process.env.AETHERWILDS_EXPECTED_RELEASE;
const terminalStorage=process.env.AETHERWILDS_30248_TERMINAL_STORAGE;
const coldReturnNotice='Recovered the gateway crossing';
assert.ok(!terminalStorage||verify30248Recovery,'Terminal witness is scoped to the original seed 30248 expedition');
const digest=raw=>createHash('sha256').update(raw).digest('hex');
const routeDigest=path=>digest(JSON.stringify(path));
const pinned30248=Object.freeze({
  'stock-expedition-plan.json':'9662749a5c581f174cbc3054276c97d8c1a0eb7878f0edd9eecf318bcb10d1c6',
  'stock-gateway-native.json.gz':'a84cc37a192ac2854fe6c3d72dcf928510821b1a6796c9538504a88074c03ce1',
  'stock-expedition-native.json':'dd90cd92b4814c3bd2f9f773d835b1a185f9dc7efae771af471d0e787b22d3bd',
  'meadow-native.json':'e300094aa1a6dfb9479198cd71e831d92ce920accb37872ef290db2bc5df0bad',
});
async function original30248(name){
  const bytes=await readFile(new URL('../docs/developer-checkpoints/evidence/2026-12-13/v936-business-original-seed30248-'+name,import.meta.url));
  assert.equal(digest(bytes),pinned30248[name],'The archived seed-30248 evidence bytes changed');
  return JSON.parse(name.endsWith('.gz')?gunzipSync(bytes):bytes);
}
const plan=verify30248Recovery?await original30248('stock-expedition-plan.json'):
  process.env.AETHERWILDS_GATEWAY_PLAN?JSON.parse(await readFile(process.env.AETHERWILDS_GATEWAY_PLAN,'utf8')):{
  seed:VERDANT_AETHERWILDS_GATEWAY_SEED,generator:WORLD_ASCENSION_AETHERWILDS_VERDANT_GATEWAY_GENERATOR,
  edition:'verdant-gateway',site:{id:'aw:gateway:v2:39092:136:-26:121'},keeper:[136,-25,123],pedestal:[136.5,-22.5,121.5],
  ore:[
    ['Veil Metal',[134,-19,118],[134,-25,119]],
    ['Veil Metal',[138,-19,124],[138,-25,124]],
    ['Veil Metal',[139,-19,118],[139,-25,118]],
    ['Luminal Stone',[132,-25,120],[133,-25,121]],
    ['Luminal Stone',[132,-25,121],[134,-25,121]],
  ],
  rod:{from:[138,-25,122],aim:[137.5,-24.28,120.5],returnAim:[349.5,34.72,-569.5]},
  arrival:[348.5,34,-569.5],home:[353.5,32,-583.5],returned:{dimension:'main',x:136,y:-25,z:119},
};
const {seed,generator}=plan;
const verifySurveyedFrontier=process.argv.includes('--verify-surveyed-frontier');
if(verifySurveyedFrontier){
  assert.equal(generator,WORLD_ASCENSION_SURVEYED_FRONTIER_AETHERWILDS_GENERATOR);
  assert.equal(plan.edition,undefined);
}
const stockGatewayPath=process.env.AETHERWILDS_STOCK_GATEWAY;
const stockExpeditionPath=process.env.AETHERWILDS_STOCK_EXPEDITION;
assert.equal(Boolean(stockGatewayPath),Boolean(stockExpeditionPath),'Supply the original spawn and expedition routes together');
let stockGateway,stockExpedition,originalActor;
if(verify30248Recovery){
  assert.ok(!stockGatewayPath&&!stockExpeditionPath&&!process.env.AETHERWILDS_GATEWAY_PLAN&&!verifySurveyedFrontier,
    'The exact seed-30248 recovery uses its pinned expedition and excludes the separately staged Frontier test');
  assert.deepEqual([seed,generator],[30248,'mythwrought-world-ascension-v123']);
  [stockGateway,stockExpedition,originalActor]=await Promise.all([
    original30248('stock-gateway-native.json.gz'),original30248('stock-expedition-native.json'),original30248('meadow-native.json'),
  ]);
  assert.deepEqual([originalActor.seed,originalActor.generator],[seed,generator]);
  assert.deepEqual(originalActor.chosen.home,plan.home);
  const {x,feet,z}=originalActor.originalArrival;
  assert.deepEqual([x,feet,z],plan.arrival);
  assert.ok(originalActor.chosen.coldExact&&stockGateway.exactOriginalFrontierAndDungeon);
}else if(stockGatewayPath){
  const bytes=await readFile(stockGatewayPath);
  stockGateway=JSON.parse(stockGatewayPath.endsWith('.gz')?gunzipSync(bytes):bytes);
  stockExpedition=JSON.parse(await readFile(stockExpeditionPath,'utf8'));
}
if(stockGateway){
  assert.equal(plan.edition,undefined);
  assert.deepEqual([stockGateway.seed,stockGateway.generator,stockGateway.gateway],[seed,generator,plan.site.id]);
  assert.deepEqual([stockExpedition.seed,stockExpedition.generator,stockExpedition.site],[seed,generator,plan.site]);
  assert.ok(stockGateway.originalRelicRay&&stockGateway.terrainSaveExact&&stockExpedition.originalPack2Exact);
  assert.equal(stockExpedition.stockDigest,stockGateway.routeSha256);
  assert.equal(routeDigest(stockGateway.route),stockGateway.routeSha256);
  assert.ok([stockGateway.nativeForward,stockGateway.nativeBackward].every(result=>
    result.ok&&result.reached===stockGateway.route.length));
  const {legs,start}=stockExpedition;
  assert.deepEqual(start,stockGateway.route.at(-1));
  assert.equal(legs.length,plan.ore.length+2);
  assert.deepEqual(legs.slice(0,plan.ore.length).map(({ore})=>[ore.label,ore.cell]),
    plan.ore.map(([label,cell])=>[label,cell]));
  assert.deepEqual([legs.at(-2).to,legs.at(-1).to],[start,plan.rod.from]);
  for(const [index,leg] of legs.entries()){
    assert.deepEqual(leg.from,index===0?start:legs[index-1].to);
    assert.deepEqual([leg.route[0],leg.route.at(-1)],[leg.from,leg.to]);
    assert.equal(routeDigest(leg.route),leg.sha256);
    assert.ok([leg.forward,leg.reverse].every(result=>result.ok&&result.reached===leg.route.length));
  }
}
if(preflight){
  assert.ok(stockGateway,'Supply the linked native expedition inputs for preflight');
  console.log(JSON.stringify({seed,generator,positions:stockGateway.route.length,legs:stockExpedition.legs.length,
    ore:stockExpedition.mined.length,archiveActor:originalActor?.chosen.actor.id,
    nativeEvidenceOnly:true,currentProfileRegistered:isWorldAscensionGenerator(generator)}));
  process.exit(0);
}
const output=process.env.AETHERWILDS_SURVEY_REPORT??'aetherwilds-verdant-gateway-browser.json';
if(verify30248Recovery){
  assert.ok(expectedRelease&&process.env.VEILREACH_ORIGIN&&process.env.AETHERWILDS_SURVEY_REPORT,
    'Supply the assigned current v123 release, loopback origin and a fresh report path');
  await writeFile(output,JSON.stringify({seed,generator,expectedRelease,stage:'launch the assigned browser'})+'\n',{flag:'wx'});
}

const {chromium}=createRequire(import.meta.url)('playwright');
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined});
const context=await browser.newContext({viewport:{width:720,height:360},hasTouch:true,isMobile:true});
const page=await context.newPage();
const report={seed,generator,browser:browser.version(),errors:[],ore:[],stage:'cache',
  groundedTestStaging:!stockExpedition,physicalIphone:false};
async function saveReport(){
  await writeFile(output+'.writing',JSON.stringify(report,null,2)+'\n');
  await rename(output+'.writing',output);
}
const prior={selection:SELECTED_SEED_KEY,key:worldSlotKey(179),save:JSON.stringify({schema:1,seed:179,edits:[[42,64,-42,3]]})};
const wait=(condition,arg)=>page.waitForFunction(condition,arg,{timeout:60000,polling:120});
const status=expected=>wait(label=>document.querySelector('#status').textContent===label,expected);
const tap=name=>page.getByRole('button',{name,exact:true}).tap({timeout:25000});
const gatewayRecord={dbName:V8_STORAGE_PREFIX+GAMEPLAY_DB,store:GAMEPLAY_STORE,
  key:JSON.stringify(['world:'+seed,'private-aetherwilds',generator])};
const recorded=()=>page.evaluate(({dbName,store,key})=>new Promise((resolve,reject)=>{
  const open=indexedDB.open(dbName);
  open.onerror=()=>reject(open.error);
  open.onsuccess=()=>{
    const db=open.result;
    const tx=db.transaction(store),request=tx.objectStore(store).get(key);
    tx.oncomplete=()=>{db.close();resolve(request.result);};
    tx.onabort=()=>{db.close();reject(tx.error);};
  };
}),gatewayRecord);
const ready=()=>wait(()=>document.querySelector('#scene').dataset.activeDimension==='aetherwilds_v1'&&
  Number(document.querySelector('#scene').dataset.aetherwildsRenderedVertices)>0);
const pose=()=>page.evaluate(()=>window.__mythwroughtTest.m5ObservedPose());
const terrain=()=>page.evaluate(key=>localStorage.getItem(key),V8_STORAGE_PREFIX+worldSlotKey(seed));
const pack2=()=>page.evaluate(key=>[key,key+'-journal',key+'-backup'].map(name=>localStorage.getItem(name)),
  V8_STORAGE_PREFIX+pack2StorageKey(seed));
async function preserveTerminalStorage(origin,returnedRaw,expectedTerrain,expectedPack2){
  const storageState=await context.storageState({indexedDB:true});
  const [stored]=storageState.origins;
  assert.deepEqual(storageState.cookies,[]);
  assert.deepEqual(storageState.origins.map(row=>row.origin),[new URL(origin).origin]);
  const owner=stored.indexedDB.find(row=>row.name===gatewayRecord.dbName);
  const records=owner?.stores.find(row=>row.name===gatewayRecord.store)?.records;
  assert.equal(records?.find(row=>row.key===gatewayRecord.key)?.value,returnedRaw);
  const locals=new Map(stored.localStorage.map(({name,value})=>[name,value]));
  assert.equal(locals.get(V8_STORAGE_PREFIX+worldSlotKey(seed)),expectedTerrain);
  assert.equal(locals.get(prior.key),prior.save);
  const pack2Key=V8_STORAGE_PREFIX+pack2StorageKey(seed);
  assert.deepEqual([pack2Key,pack2Key+'-journal',pack2Key+'-backup'].map(name=>locals.get(name)??null),expectedPack2);
  const witness=gzipSync(JSON.stringify({schema:1,origin:stored.origin,release:report.build,seed,generator,
    receiptSha256:digest(returnedRaw),terrainSha256:digest(expectedTerrain),pack2Sha256:routeDigest(expectedPack2),storageState}));
  await writeFile(terminalStorage,witness,{flag:'wx'});
  return {sha256:digest(witness),bytes:witness.length};
}
const aimAt=point=>page.evaluate(to=>window.__mythwroughtTest.aimAtStagedPoint(...to),point);
const settleFooting=()=>page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
async function walkStockLeg(route,record,required=[]){
  for(const target of overlandStops(route,required,true)){
    record.stops.push({target,pose:await walkStockStop(page,target)});
    if(record.stops.length%24===0)await saveReport();
  }
}
const glider=async()=>await (await wait(()=>{
  const actor=JSON.parse(document.querySelector('#scene').dataset.aetherwildsWildlife??'{}').meadowGlider;
  return actor?.species==='aw:meadow-glider'&&actor.clearance==='clear'&&actor.modelVertices>0?actor:null;
})).jsonValue();
async function approach(from,aim) {
  await page.evaluate(point=>window.__mythwroughtTest.teleportCave(...point),from);
  await wait(([x,feet,z])=>{
    const game=window.__mythwroughtTest,p=game.m5ObservedPose();
    return p.onGround&&!p.creative&&game.flightInfo().resident&&
      Math.abs(p.feet-feet)<.04&&Math.hypot(p.x-x-.5,p.z-z-.5)<.12;
  },from);
  await settleFooting();
  await aimAt(aim);
}

page.on('dialog',dialog=>dialog.accept());
page.on('pageerror',error=>report.errors.push(error.message));
try {
  await page.addInitScript(({selection,key,save})=>{
    if(localStorage.getItem(selection)!==null)return;
    localStorage.setItem(selection,'179');
    localStorage.setItem(key,save);
  },prior);
  const origin=process.env.VEILREACH_ORIGIN??'http://127.0.0.1:4316/';
  const query=new URLSearchParams('alpha-preview');
  if(plan.edition)query.set('aetherwilds-qualification',plan.edition);
  await page.goto(origin+'?'+query,{waitUntil:'domcontentloaded'});
  await wait(()=>Boolean(window.__mythwroughtTest));
  report.build=await page.locator('meta[name="mythwrought-release"]').getAttribute('content');
  if(verify30248Recovery){
    assert.equal(report.build,expectedRelease);
    assert.ok(await page.evaluate(async generator=>(await import('/src/environment-ground.mjs')).isWorldAscensionGenerator(generator),generator),
      'The installed release does not recognize the exact v123 profile');
  }
  if(stockExpedition||verifySurveyedFrontier){
    assert.equal(await page.evaluate(async()=>{
      const {ensureM5OfflineCache}=await import('/src/manual-biomes/m5-offline-registration.mjs');
      return (await ensureM5OfflineCache()).supported;
    }),true);
    await wait(()=>Boolean(navigator.serviceWorker.controller));
    await context.setOffline(true);
  }
  await page.locator('#menu').tap();
  await page.locator('#seedInput').fill(String(seed));
  await page.locator('#switchWorld').tap();
  report.stage='open the original gateway profile through the stock seed selector';
  await wait(expected=>window.__mythwroughtTest?.fourBiomeProfile()?.seed===expected,seed);
  await page.locator('#scene[data-mob-writer=active]').waitFor({timeout:60000});
  const opened=await page.evaluate(()=>window.__mythwroughtTest.fourBiomeProfile());
  report.openedGenerator=opened.generator;
  assert.equal(opened.generator,generator);
  if(verifySurveyedFrontier)assert.equal(await page.evaluate(()=>navigator.onLine),false);
  await wait(()=>Boolean(navigator.serviceWorker.controller));
  await page.evaluate(()=>{
    const status=document.querySelector('#status');
    const game=window.__mythwroughtTest;
    window.verdantStatusTrace=[];
    new MutationObserver(()=>{
      const row={status:status.textContent,health:game.mobStatus()?.health,pose:game.m5ObservedPose()};
      window.verdantStatusTrace.push(row);
    }).observe(status,{childList:true,subtree:true,characterData:true});
  });

  let editsBefore,pack2Before;
  if(stockExpedition){
    report.stage='walk the original Verdant gateway from the stock spawn';
    assert.equal(await page.evaluate(()=>navigator.onLine),false);
    if(await page.locator('#closeHelp').isVisible())await page.locator('#closeHelp').tap();
    const start=await pose(), original=stockGateway.spawn;
    assert.ok(start.onGround&&!start.creative&&Math.hypot(start.x-original.x,start.feet-original.feet,start.z-original.z)<.06);
    editsBefore=JSON.parse(await terrain());
    assert.deepEqual(editsBefore,{schema:1,seed,edits:[]});
    if(verify30248Recovery)pack2Before=await pack2();
    report.stock={spawn:{start,positions:stockGateway.route.length,stops:[]},legs:[]};
    await saveReport();
    await walkStockLeg(stockGateway.route,report.stock.spawn,[{p:stockGateway.surface}]);
    report.stock.spawn.end=await pose();
    await saveReport();
    await aimAt(plan.pedestal);
  }

  async function approachForExpedition(index,from,aim){
    if(!stockExpedition)return approach(from,aim);
    const {route,to}=stockExpedition.legs[index];
    const leg={to,positions:route.length,stops:[]};
    report.stock.legs.push(leg);
    await walkStockLeg(route,leg);
    await settleFooting();
    const position=await pose();
    assert.ok(position.onGround&&!position.creative&&
      Math.hypot(position.x-to[0]-.5,position.feet-to[1],position.z-to[2]-.5)<.16);
    await aimAt(aim);
  }

  report.stage='claim original Aetherheart';
  const {pedestal,keeper}=plan;
  if(!stockExpedition)await approach(keeper,pedestal);
  await tap('Claim Aetherheart');
  await page.getByRole('button',{name:'Inspect pedestal',exact:true}).waitFor();
  const initial=JSON.parse(await recorded());
  const [relic]=initial.receipts;
  assert.deepEqual([relic.revision,relic.request.source,relic.claim],[1,'aetherwilds:gateway-relic',plan.site.id]);
  const arrivalHealth=gatewayReceiptExtension({...initial,revision:1,receipts:[relic]},initial);
  assert.ok(arrivalHealth.every(isGatewayHealthReceipt));
  assert.ok(validAetherwildsHealth(JSON.parse(initial.state)));
  report.claim=relic.claim;
  console.log('Claimed the original Verdant gateway relic');

  for(const [index,[label,cell,from,preparedAim]] of plan.ore.entries()) {
    const before=JSON.parse(await recorded());
    const item=label==='Veil Metal'?'veil-metal':'luminal-stone';
    report.stage='mine '+cell.join(',');
    const aim=stockExpedition?.legs[index].ore.aim??preparedAim??cell.map(value=>value+.5);
    await approachForExpedition(index,from,aim);
    await wait(target=>document.querySelector('#scene').dataset.targetBlock===target.join(','),cell);
    await page.locator('#dig').tap();
    await wait(target=>window.__mythwroughtTest.block(...target)===0,cell);
    // A visible edit and an unrelated health receipt can precede ore settlement.
    let after=JSON.parse(await recorded());
    const deadline=Date.now()+60000;
    const settled=record=>record.receipts.slice(before.revision).some(row=>row.request.source==='aetherwilds:ore-settlement');
    while(!settled(after)&&Date.now()<deadline){
      await new Promise(resolve=>setTimeout(resolve,120));
      after=JSON.parse(await recorded());
    }
    const extension=gatewayReceiptExtension(before,after);
    const receipts=extension.filter(row=>!isGatewayHealthReceipt(row));
    const attempt={label,cell,from:stockExpedition?.legs[index].to??from,before:before.revision,after:after.revision,receipts,
      healthReceipts:extension.filter(isGatewayHealthReceipt)};
    report.ore.push(attempt);
    assert.equal(receipts.length,2,JSON.stringify(attempt));
    const [reservation,settlement]=receipts;
    assert.equal(reservation.request.source,'aetherwilds:ore-reservation');
    assert.deepEqual(JSON.parse(reservation.outcome),{pending:true,cell});
    assert.equal(settlement.request.source,'aetherwilds:ore-settlement');
    assert.deepEqual(JSON.parse(settlement.outcome),{item,cell,quantity:1});
    const previous=JSON.parse(before.state),current=JSON.parse(after.state);
    assert.ok(validAetherwildsHealth(current));
    assert.equal(current.inventory[item],(previous.inventory[item]??0)+1);
    assert.deepEqual(current.ore,{mined:[...(previous.ore?.mined??[]),cell.join(',')],pending:null});
    if(stockExpedition)await saveReport();
    console.log('Mined',label,cell);
  }
  const ores=JSON.parse(await recorded());
  assert.deepEqual(JSON.parse(ores.state).inventory,{aetherheart:1,'veil-metal':3,'luminal-stone':2});

  report.stage='craft, place and pair the original Lightning Rod';
  await approachForExpedition(plan.ore.length,keeper,pedestal);
  await tap('Craft Lightning Rod');
  await status('Crafted Lightning Rod');
  await approachForExpedition(plan.ore.length+1,plan.rod.from,plan.rod.aim);
  await tap('Place Lightning Rod');
  await status('Placed Lightning Rod');
  await tap('Pair Lightning Rod');
  await status('Paired Lightning Rod');
  await tap('Enter Aetherwilds');
  await ready();
  await wait(()=>window.__mythwroughtTest.m5ObservedPose().onGround);
  const arrival=await pose();
  assert.deepEqual([arrival.x,arrival.z],[plan.arrival[0],plan.arrival[2]]);
  assert.ok(Math.abs(arrival.feet-plan.arrival[1])<.04);
  const actor=await glider();
  assert.deepEqual(actor.originalHome,plan.home);
  if(originalActor)assert.equal(actor.id,originalActor.chosen.actor.id);
  report.arrival={x:arrival.x,feet:arrival.feet,z:arrival.z};
  report.actor=actor;
  console.log('Entered the native landing and observed',actor.id);

  report.stage='save and reopen the same actor offline';
  await page.locator('#menu').tap();
  const advanced=page.locator('#advancedMenu');
  if(await advanced.getAttribute('open')===null)await advanced.locator('summary').tap();
  await page.locator('#save').tap();
  await status('Aetherwilds position saved');
  const saved=await recorded();
  const state=JSON.parse(JSON.parse(saved).state);
  assert.equal(state.aetherwildsPosition.wildlife.entities[0].id,actor.id);
  const savedTerrain=stockExpedition?await terrain():null;
  if(stockExpedition)assert.deepEqual(JSON.parse(savedTerrain),{...editsBefore,edits:stockExpedition.mined});
  await context.setOffline(true);
  assert.ok((await page.reload({waitUntil:'domcontentloaded'})).fromServiceWorker());
  assert.equal(await page.evaluate(()=>navigator.onLine),false);
  await ready();
  await status('Restored your Aetherwilds position');
  assert.equal(await recorded(),saved);
  assert.equal((await glider()).id,actor.id);
  const savedPose=state.aetherwildsPosition.pose;
  const coldPose=await pose();
  assert.ok(Math.hypot(coldPose.x-savedPose.x,coldPose.feet-savedPose.feet,coldPose.z-savedPose.z)<.04);
  if(stockExpedition)assert.equal(await terrain(),savedTerrain);
  report.coldPosition={saved:savedPose,observed:coldPose};
  report.offline=true;

  report.stage='return through the original rod offline';
  await page.evaluate(aim=>window.__mythwroughtTest.aimAtStagedPoint(...aim),plan.rod.returnAim);
  await tap('Return through the rod');
  await wait(()=>document.querySelector('#scene').dataset.activeDimension==='main');
  const returnedRaw=await recorded();
  const returned=JSON.parse(returnedRaw);
  assert.deepEqual(returned.receipts.slice(0,JSON.parse(saved).revision),JSON.parse(saved).receipts);
  const returnedState=JSON.parse(returned.state);
  assert.deepEqual(returnedState.crossing.player,plan.returned);
  assert.equal(await page.evaluate(key=>localStorage.getItem(key),prior.key),prior.save);
  if(stockExpedition){
    assert.equal(await terrain(),savedTerrain);
    Object.assign(report.stock,{exactColdMiningTerrain:true,terrain:JSON.parse(savedTerrain),offlineNewWorld:true});
  }
  if(verify30248Recovery){
    report.stage='reopen the same main-world return through the disconnected worker';
    const priorCrossing=JSON.parse(saved);
    const extension=gatewayReceiptExtension(priorCrossing,returned).filter(row=>!isGatewayHealthReceipt(row));
    assert.deepEqual(extension.map(row=>row.request.source),['aetherwilds:crossing-reserved','aetherwilds:crossing-settled']);
    const [reserve,settle]=extension;
    assert.equal(settle.request.attemptId,reserve.request.attemptId);
    assert.equal(settle.request.sourceRevision,reserve.request.sourceRevision);
    assert.equal(settle.request.evidence,reserve.outcome);
    assert.equal(reserve.claim,'aw:reserve:'+reserve.request.attemptId);
    assert.equal(settle.claim,'aw:crossed:'+reserve.request.attemptId);
    assert.deepEqual(JSON.parse(settle.outcome).destination,plan.returned);
    assert.equal(returnedState.crossing.lastCrossingId,settle.request.attemptId);
    assert.equal(returnedState.crossing.pending,null);
    report.coldMain={crossing:returnedState.crossing,revision:returned.revision,receiptSha256:digest(returnedRaw),
      receipts:returned.receipts,pack2Sha256:routeDigest(pack2Before)};
    if(terminalStorage)report.coldMain.terminalStorage=await preserveTerminalStorage(origin,returnedRaw,savedTerrain,pack2Before);
    await saveReport();
    await page.addInitScript(watchGatewayColdNotice,coldReturnNotice);
    assert.ok((await page.reload({waitUntil:'domcontentloaded'})).fromServiceWorker());
    assert.equal(await page.evaluate(()=>navigator.onLine),false);
    await wait(({seed,generator,returned,notice})=>{
      const game=window.__mythwroughtTest, profile=game?.fourBiomeProfile(), current=game?.m5ObservedPose();
      return profile?.seed===seed&&profile.generator===generator&&document.querySelector('#scene').dataset.activeDimension==='main'&&
        window.aetherwildsColdNotice===notice&&current?.onGround&&!current.creative&&
        Math.hypot(current.x-returned.x-.5,current.feet-returned.y,current.z-returned.z-.5)<.04;
    },{seed,generator,returned:plan.returned,notice:coldReturnNotice});
    assert.equal(await page.locator('meta[name="mythwrought-release"]').getAttribute('content'),expectedRelease);
    assert.equal(await recorded(),returnedRaw);
    assert.equal(await terrain(),savedTerrain);
    assert.deepEqual(await pack2(),pack2Before);
    assert.equal(await page.evaluate(key=>localStorage.getItem(key),prior.key),prior.save);
    report.coldMain.pose=await pose();
    report.coldMain.recoveryNotice=await page.evaluate(()=>window.aetherwildsColdNotice);
    report.coldMain.exactColdReceiptAndOwners=true;
  }
  if(verifySurveyedFrontier){
    report.stage='use original Windcut after returning through the rod';
    const gate=new FourRegionWorld(seed,fourRegionProfile(seed,generator)).celestialFrontierGate;
    const point={...windcutVent(gate),lower:gate.launch};
    await page.evaluate(({x,z,lower})=>window.__mythwroughtTest.teleportCave(Math.floor(x),lower,Math.floor(z),
      {offsetX:x-Math.floor(x),offsetZ:z-Math.floor(z)}),point);
    await wait(()=>document.querySelector('#status').textContent.includes('Jump to ascend'));
    await page.locator('#jump').tap();
    await wait(feet=>Math.abs(window.__mythwroughtTest.m5ObservedPose().feet-feet)<.01,point.upper);
    const ascent=await pose();
    assert.equal(ascent.creative,false);
    await page.locator('#jump').tap();
    await wait(({x,z,lower})=>{
      const pose=window.__mythwroughtTest.m5ObservedPose();
      return pose.onGround&&!pose.creative&&Math.abs(pose.feet-lower)<.025&&Math.hypot(pose.x-x,pose.z-z)<.4;
    },point);
    const landing=await pose();
    assert.ok((await page.reload({waitUntil:'domcontentloaded'})).fromServiceWorker());
    await wait(expected=>window.__mythwroughtTest?.fourBiomeProfile()?.generator===expected,generator);
    await page.locator('#miniMapButton').tap();
    assert.ok(await page.locator('#navLandmarkList option[value="windcut-updraft"]').textContent({timeout:10000}));
    assert.deepEqual(JSON.parse(await recorded()),returned);
    assert.equal(await page.evaluate(key=>localStorage.getItem(key),prior.key),prior.save);
    report.surveyedFrontier={point,ascent,landing,offlineNewWorld:true,originalApproachPrepared:true,
      exactAetherwildsColdReceipts:true};
  }
  assert.deepEqual(report.errors,[]);
  report.returned=returnedState.crossing.player;
  report.scopePreserved=true;
  report.stage='complete';
  report.pass=true;
  console.log('Claimed the original relic, mined five recipe cells, paired the rod, and recovered the native glider offline.');
} catch (error) {
  report.failure=error.message;
  report.observed=await page.evaluate(()=>({status:document.querySelector('#status')?.textContent,
    target:document.querySelector('#scene')?.dataset.targetBlock,pose:window.__mythwroughtTest?.m5ObservedPose(),
    health:window.__mythwroughtTest?.mobStatus()?.health,statusTrace:window.verdantStatusTrace,
    activeDimension:document.querySelector('#scene')?.dataset.activeDimension,recoveryNotice:window.aetherwildsColdNotice,
    wildlife:document.querySelector('#scene')?.dataset.aetherwildsWildlife})).catch(()=>null);
  const lastRecord=await recorded().catch(()=>null);
  if(lastRecord){
    const last=JSON.parse(lastRecord);
    report.lastReceipts={revision:last.revision,sha256:digest(lastRecord),recent:last.receipts.slice(-6)};
  }
  throw error;
} finally {
  await saveReport();
  await browser.close();
}
