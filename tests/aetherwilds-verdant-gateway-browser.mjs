import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile,rename,writeFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {gunzipSync} from 'node:zlib';
import {gatewayReceiptExtension,isGatewayHealthReceipt} from './helpers/aetherwilds-gateway-receipts.mjs';
import {overlandStops,walkStockStop} from './helpers/aetherwilds-stock-walk.mjs';
import {GAMEPLAY_DB,GAMEPLAY_STORE} from '../src/age-of-integration/gameplay-transactions.mjs';
import {WORLD_ASCENSION_AETHERWILDS_VERDANT_GATEWAY_GENERATOR,WORLD_ASCENSION_SURVEYED_FRONTIER_AETHERWILDS_GENERATOR}
  from '../src/environment-ground.mjs';
import {FourRegionWorld,fourRegionProfile} from '../src/manual-biomes/profile-world.mjs';
import {windcutVent} from '../src/veilreach-expansion/windcut-lift.mjs';
import {V8_STORAGE_PREFIX} from '../src/manual-biomes/mountain-v8-isolated-storage.mjs';
import {SELECTED_SEED_KEY,worldSlotKey} from '../src/seeds.mjs';
import {VERDANT_AETHERWILDS_GATEWAY_SEED} from '../src/world-ascension/aetherwilds-gateway.mjs';
import {validAetherwildsHealth} from '../src/world-ascension/aetherwilds-health-owner.mjs';

const plan=process.env.AETHERWILDS_GATEWAY_PLAN?JSON.parse(await readFile(process.env.AETHERWILDS_GATEWAY_PLAN,'utf8')):{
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
let stockGateway,stockExpedition;
if(stockGatewayPath){
  const bytes=await readFile(stockGatewayPath);
  stockGateway=JSON.parse(stockGatewayPath.endsWith('.gz')?gunzipSync(bytes):bytes);
  stockExpedition=JSON.parse(await readFile(stockExpeditionPath,'utf8'));
  const digest=path=>createHash('sha256').update(JSON.stringify(path)).digest('hex');
  assert.equal(plan.edition,undefined);
  assert.deepEqual([stockGateway.seed,stockGateway.generator,stockGateway.gateway],[seed,generator,plan.site.id]);
  assert.deepEqual([stockExpedition.seed,stockExpedition.generator,stockExpedition.site],[seed,generator,plan.site]);
  assert.ok(stockGateway.originalRelicRay&&stockGateway.terrainSaveExact&&stockExpedition.originalPack2Exact);
  assert.equal(stockExpedition.stockDigest,stockGateway.routeSha256);
  assert.equal(digest(stockGateway.route),stockGateway.routeSha256);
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
    assert.equal(digest(leg.route),leg.sha256);
    assert.ok([leg.forward,leg.reverse].every(result=>result.ok&&result.reached===leg.route.length));
  }
}
const stockWindcutPath=process.env.AETHERWILDS_STOCK_RETURN_WINDCUT;
let stockWindcut;
if(stockWindcutPath){
  assert.ok(verifySurveyedFrontier&&stockGateway&&stockExpedition);
  stockWindcut=JSON.parse(await readFile(stockWindcutPath,'utf8'));
  const {positions,forward,reverse,returned,sourceRoutes}=stockWindcut;
  assert.deepEqual([stockWindcut.seed,stockWindcut.generator],[seed,generator]);
  assert.deepEqual(returned,[plan.returned.x,plan.returned.y,plan.returned.z]);
  assert.deepEqual(positions[0],returned);
  assert.equal(sourceRoutes[0],stockGateway.routeSha256);
  assert.deepEqual(stockWindcut.originalFiveOreEdits,stockExpedition.mined);
  assert.equal(createHash('sha256').update(JSON.stringify(positions)).digest('hex'),stockWindcut.digest);
  assert.ok(stockWindcut.originalTerrainAndPack2Exact&&[forward,reverse].every(result=>
    result.ok&&result.reached===positions.length));
}

const {chromium}=createRequire(import.meta.url)('playwright');
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined});
const context=await browser.newContext({viewport:{width:720,height:360},hasTouch:true,isMobile:true});
const page=await context.newPage();
const report={seed,generator,browser:browser.version(),errors:[],ore:[],stage:'cache',
  groundedTestStaging:!stockExpedition,physicalIphone:false};
const output=process.env.AETHERWILDS_SURVEY_REPORT??'aetherwilds-verdant-gateway-browser.json';
async function saveReport(){
  await writeFile(output+'.writing',JSON.stringify(report,null,2)+'\n');
  await rename(output+'.writing',output);
}
const prior={selection:SELECTED_SEED_KEY,key:worldSlotKey(179),save:JSON.stringify({schema:1,seed:179,edits:[[42,64,-42,3]]})};
const wait=(condition,arg)=>page.waitForFunction(condition,arg,{timeout:60000,polling:120});
const status=expected=>wait(label=>document.querySelector('#status').textContent===label,expected);
const tap=name=>page.getByRole('button',{name,exact:true}).tap({timeout:25000});
const recorded=()=>page.evaluate(({dbName,store,key})=>new Promise((resolve,reject)=>{
  const open=indexedDB.open(dbName);
  open.onerror=()=>reject(open.error);
  open.onsuccess=()=>{
    const db=open.result;
    const tx=db.transaction(store),request=tx.objectStore(store).get(key);
    tx.oncomplete=()=>{db.close();resolve(request.result);};
    tx.onabort=()=>{db.close();reject(tx.error);};
  };
}),{dbName:V8_STORAGE_PREFIX+GAMEPLAY_DB,store:GAMEPLAY_STORE,
  key:JSON.stringify(['world:'+seed,'private-aetherwilds',generator])});
const ready=()=>wait(()=>document.querySelector('#scene').dataset.activeDimension==='aetherwilds_v1'&&
  Number(document.querySelector('#scene').dataset.aetherwildsRenderedVertices)>0);
const pose=()=>page.evaluate(()=>window.__mythwroughtTest.m5ObservedPose());
const terrain=()=>page.evaluate(key=>localStorage.getItem(key),V8_STORAGE_PREFIX+worldSlotKey(seed));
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

  let editsBefore;
  if(stockExpedition){
    report.stage='walk the original Verdant gateway from the stock spawn';
    assert.equal(await page.evaluate(()=>navigator.onLine),false);
    if(await page.locator('#closeHelp').isVisible())await page.locator('#closeHelp').tap();
    const start=await pose(), original=stockGateway.spawn;
    assert.ok(start.onGround&&!start.creative&&Math.hypot(start.x-original.x,start.feet-original.feet,start.z-original.z)<.06);
    editsBefore=JSON.parse(await terrain());
    assert.deepEqual(editsBefore,{schema:1,seed,edits:[]});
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
  const returned=JSON.parse(await recorded());
  assert.deepEqual(returned.receipts.slice(0,JSON.parse(saved).revision),JSON.parse(saved).receipts);
  const returnedState=JSON.parse(returned.state);
  assert.deepEqual(returnedState.crossing.player,plan.returned);
  assert.equal(await page.evaluate(key=>localStorage.getItem(key),prior.key),prior.save);
  if(stockExpedition){
    assert.equal(await terrain(),savedTerrain);
    Object.assign(report.stock,{exactColdMiningTerrain:true,terrain:JSON.parse(savedTerrain),offlineNewWorld:true});
  }
  if(verifySurveyedFrontier){
    report.stage='use original Windcut after returning through the rod';
    const gate=new FourRegionWorld(seed,fourRegionProfile(seed,generator)).celestialFrontierGate;
    const point={...windcutVent(gate),lower:gate.launch};
    let approach;
    if(stockWindcut){
      report.stage='walk from the paired rod to original Windcut through the native terrain';
      assert.deepEqual(point,stockWindcut.windcut);
      await wait(([x,feet,z])=>{
        const p=window.__mythwroughtTest.m5ObservedPose();
        return p.onGround&&!p.creative&&Math.abs(p.feet-feet)<.03&&Math.hypot(p.x-x-.5,p.z-z-.5)<.08;
      },stockWindcut.returned);
      approach={initial:await pose(),stops:[],nativePositions:stockWindcut.positions.length,digest:stockWindcut.digest};
      report.surveyedFrontier={point,approach,originalApproachPrepared:false};
      await saveReport();
      await walkStockLeg(stockWindcut.positions,approach);
      approach.arrival=await pose();
      assert.ok(approach.arrival.onGround&&!approach.arrival.creative&&
        Math.abs(approach.arrival.feet-point.lower)<.03&&
        Math.hypot(approach.arrival.x-point.x,approach.arrival.z-point.z)<.15);
    }else{
      await page.evaluate(({x,z,lower})=>window.__mythwroughtTest.teleportCave(Math.floor(x),lower,Math.floor(z),
        {offsetX:x-Math.floor(x),offsetZ:z-Math.floor(z)}),point);
    }
    report.stage='ascend through original Windcut';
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
    const recordedBeforeCold=stockWindcut?await recorded():null;
    if(stockWindcut){
      const additional=gatewayReceiptExtension(returned,JSON.parse(recordedBeforeCold));
      assert.ok(additional.every(isGatewayHealthReceipt));
      assert.equal(await terrain(),savedTerrain);
      approach.healthReceipts=additional;
    }
    assert.ok((await page.reload({waitUntil:'domcontentloaded'})).fromServiceWorker());
    await wait(expected=>window.__mythwroughtTest?.fourBiomeProfile()?.generator===expected,generator);
    await page.locator('#miniMapButton').tap();
    assert.ok(await page.locator('#navLandmarkList option[value="windcut-updraft"]').textContent({timeout:10000}));
    if(stockWindcut){
      assert.equal(await recorded(),recordedBeforeCold);
      assert.equal(await terrain(),savedTerrain);
    }else assert.deepEqual(JSON.parse(await recorded()),returned);
    assert.equal(await page.evaluate(key=>localStorage.getItem(key),prior.key),prior.save);
    report.surveyedFrontier={point,ascent,landing,offlineNewWorld:true,originalApproachPrepared:!stockWindcut,
      ...(approach?{approach}:{}),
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
    wildlife:document.querySelector('#scene')?.dataset.aetherwildsWildlife})).catch(()=>null);
  const lastRecord=await recorded().catch(()=>null);
  if(lastRecord){
    const last=JSON.parse(lastRecord);
    report.lastReceipts={revision:last.revision,recent:last.receipts.slice(-6)};
  }
  throw error;
} finally {
  await saveReport();
  await browser.close();
}
