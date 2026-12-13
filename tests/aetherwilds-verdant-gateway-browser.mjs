import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {GAMEPLAY_DB,GAMEPLAY_STORE} from '../src/age-of-integration/gameplay-transactions.mjs';
import {WORLD_ASCENSION_AETHERWILDS_VERDANT_GATEWAY_GENERATOR} from '../src/environment-ground.mjs';
import {V8_STORAGE_PREFIX} from '../src/manual-biomes/mountain-v8-isolated-storage.mjs';
import {SELECTED_SEED_KEY,worldSlotKey} from '../src/seeds.mjs';
import {VERDANT_AETHERWILDS_GATEWAY_SEED} from '../src/world-ascension/aetherwilds-gateway.mjs';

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

const {chromium}=createRequire(import.meta.url)('playwright');
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined});
const context=await browser.newContext({viewport:{width:720,height:360},hasTouch:true,isMobile:true});
const page=await context.newPage();
const report={seed,generator,browser:browser.version(),errors:[],ore:[],groundedTestStaging:true,physicalIphone:false};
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
const glider=async()=>await (await wait(()=>{
  const actor=JSON.parse(document.querySelector('#scene').dataset.aetherwildsWildlife??'{}').meadowGlider;
  return actor?.species==='aw:meadow-glider'&&actor.clearance==='clear'&&actor.modelVertices>0?actor:null;
})).jsonValue();
async function approach(from,aim) {
  await page.evaluate(({from,aim})=>{
    const game=window.__mythwroughtTest;
    game.teleportCave(...from);
    game.aimAtStagedPoint(...aim);
  },{from,aim});
  await wait(([x,feet,z])=>{
    const game=window.__mythwroughtTest,p=game.m5ObservedPose();
    return p.onGround&&!p.creative&&game.flightInfo().resident&&
      Math.abs(p.feet-feet)<.04&&Math.hypot(p.x-x-.5,p.z-z-.5)<.12;
  },from);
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
  await page.locator('#menu').tap();
  await page.locator('#seedInput').fill(String(seed));
  await page.locator('#switchWorld').tap();
  await wait(expected=>window.__mythwroughtTest?.fourBiomeProfile()?.generator===expected,generator);
  await page.locator('#scene[data-mob-writer=active]').waitFor({timeout:60000});
  await wait(()=>Boolean(navigator.serviceWorker.controller));
  report.build=await page.locator('meta[name="mythwrought-release"]').getAttribute('content');

  report.stage='claim original Aetherheart';
  const {pedestal,keeper}=plan;
  await approach(keeper,pedestal);
  await tap('Claim Aetherheart');
  await page.getByRole('button',{name:'Inspect pedestal',exact:true}).waitFor();
  const initial=JSON.parse(await recorded());
  assert.equal(initial.revision,1);
  assert.equal(initial.receipts[0].claim,plan.site.id);
  report.claim=initial.receipts[0].claim;
  console.log('Claimed the original Verdant gateway relic');

  for(const [label,cell,from] of plan.ore) {
    const before=JSON.parse(await recorded());
    const item=label==='Veil Metal'?'veil-metal':'luminal-stone';
    report.stage='mine '+cell.join(',');
    await approach(from,cell.map(value=>value+.5));
    await wait(target=>document.querySelector('#scene').dataset.targetBlock===target.join(','),cell);
    await page.locator('#dig').tap();
    await wait(target=>window.__mythwroughtTest.block(...target)===0,cell);
    // A visible edit can precede the durable ore settlement.
    let after=JSON.parse(await recorded());
    const deadline=Date.now()+60000;
    while(after.revision<before.revision+2&&Date.now()<deadline){
      await new Promise(resolve=>setTimeout(resolve,120));
      after=JSON.parse(await recorded());
    }
    const attempt={label,cell,from,before:before.revision,after:after.revision,
      receipts:after.receipts.slice(before.revision)};
    report.ore.push(attempt);
    assert.equal(after.revision,before.revision+2,JSON.stringify(attempt));
    assert.deepEqual(after.receipts.slice(0,before.revision),before.receipts);
    const [reservation,settlement]=attempt.receipts;
    assert.equal(reservation.request.source,'aetherwilds:ore-reservation');
    assert.deepEqual(JSON.parse(reservation.outcome),{pending:true,cell});
    assert.equal(settlement.request.source,'aetherwilds:ore-settlement');
    assert.deepEqual(JSON.parse(settlement.outcome),{item,cell,quantity:1});
    const previous=JSON.parse(before.state),current=JSON.parse(after.state);
    assert.equal(current.inventory[item],(previous.inventory[item]??0)+1);
    assert.deepEqual(current.ore,{mined:[...(previous.ore?.mined??[]),cell.join(',')],pending:null});
    console.log('Mined',label,cell);
  }
  const ores=JSON.parse(await recorded());
  assert.deepEqual(JSON.parse(ores.state).inventory,{aetherheart:1,'veil-metal':3,'luminal-stone':2});

  report.stage='craft, place and pair the original Lightning Rod';
  await approach(keeper,pedestal);
  await tap('Craft Lightning Rod');
  await status('Crafted Lightning Rod');
  await approach(plan.rod.from,plan.rod.aim);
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
  await context.setOffline(true);
  assert.ok((await page.reload({waitUntil:'domcontentloaded'})).fromServiceWorker());
  assert.equal(await page.evaluate(()=>navigator.onLine),false);
  await ready();
  await status('Restored your Aetherwilds position');
  assert.equal(await recorded(),saved);
  assert.equal((await glider()).id,actor.id);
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
    wildlife:document.querySelector('#scene')?.dataset.aetherwildsWildlife})).catch(()=>null);
  throw error;
} finally {
  await writeFile(process.env.AETHERWILDS_SURVEY_REPORT??'aetherwilds-verdant-gateway-browser.json',
    JSON.stringify(report,null,2)+'\n');
  await browser.close();
}
