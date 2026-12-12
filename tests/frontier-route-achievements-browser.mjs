import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFile,writeFile} from 'node:fs/promises';
import {GAMEPLAY_DB,GAMEPLAY_STORE} from '../src/age-of-integration/gameplay-transactions.mjs';
import {frontierRouteGeneration} from '../src/age-of-integration/frontier-route-owner.mjs';
import {FourRegionWorld,fourRegionProfile} from '../src/manual-biomes/profile-world.mjs';
import {V8_STORAGE_PREFIX} from '../src/manual-biomes/mountain-v8-isolated-storage.mjs';
import {SELECTED_SEED_KEY,worldSlotKey} from '../src/seeds.mjs';
import {frontierProgressAchievements} from '../src/veilreach-expansion/frontier-progress-achievements.mjs';

const {seed,proofs}=JSON.parse(await readFile(process.env.FRONTIER_ROUTE_PLAN,'utf8'));
const layout=process.env.FRONTIER_ROUTE_LAYOUT;
const routes=proofs.filter(row=>row.layout===layout);
assert.ok(routes.length&&routes.every(row=>row.results.forward.ok&&row.results.reverse.ok));
const generator=routes[0].generator;
const definition=frontierProgressAchievements.find(({requires})=>requires.some(({source})=>
  source===routes[0].from+':'+routes[0].to)&&requires.every(({kind,source})=>
  kind==='frontier-site-visited'||routes.some(row=>source===row.from+':'+row.to)));
assert.ok(definition);
const base=new FourRegionWorld(seed,fourRegionProfile(seed,generator));
const islands=new Map(base.celestialFrontierArchipelago.islands.map(row=>['veilreach:island:'+row.id,row]));
const {chromium}=createRequire(import.meta.url)('playwright');
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined});
const context=await browser.newContext({viewport:{width:932,height:430},hasTouch:true,isMobile:true});
const page=await context.newPage();
const report={seed,layout,generator,errors:[],groundedEndpointStaging:true,witnesses:[]};
const prior={key:worldSlotKey(179),save:JSON.stringify({schema:1,seed:179,edits:[[42,64,-42,3]]})};
const journal=page.locator('dialog.adventure-fixture-dialog');
const awards='adventure:frontier-achievements';
const wait=(predicate,arg,timeout=60000)=>page.waitForFunction(predicate,arg,{timeout,polling:80});
const tap=(name,root=page)=>root.getByRole('button',{name,exact:true}).tap();
const center=({x,feet,z})=>[x+.5,feet,z+.5];
const ready=()=>wait(expected=>window.__mythwroughtTest?.fourBiomeProfile()?.generator===expected&&
  document.querySelector('#scene')?.dataset.mobWriter==='active',generator);
let offline=false;

async function records(generation){
  return page.evaluate(({database,store,key})=>new Promise((resolve,reject)=>{
    const open=indexedDB.open(database);
    open.onerror=()=>reject(open.error);
    open.onsuccess=()=>{
      const db=open.result,tx=db.transaction(store),get=tx.objectStore(store).get(key);
      tx.oncomplete=()=>{db.close();resolve(get.result??null);};
      tx.onabort=()=>{db.close();reject(tx.error);};
    };
  }),{database:V8_STORAGE_PREFIX+GAMEPLAY_DB,store:GAMEPLAY_STORE,key:JSON.stringify(['world:'+seed,generator,generation])});
}

async function untilReceipt(generation,claim){
  for(let attempt=0;attempt<95;attempt++){
    const row=JSON.parse(await records(generation))?.receipts.find(row=>row.claim===claim);
    if(row)return row;
    await page.waitForTimeout(100);
  }
  assert.fail('Missing receipt '+claim);
}

async function place([x,y,z]){
  await page.evaluate(([x,y,z])=>window.__mythwroughtTest.teleportCave(Math.floor(x),y,Math.floor(z),
    {offsetX:x-Math.floor(x),offsetZ:z-Math.floor(z)}),[x,y,z]);
  await wait(([x,y,z])=>{
    const game=window.__mythwroughtTest,pose=game.m5ObservedPose();
    return pose.onGround&&game.flightInfo().resident&&Math.abs(y-pose.feet)<.04&&Math.hypot(pose.x-x,pose.z-z)<.12;
  },[x,y,z]);
}

function endpoints(row){
  const a=islands.get('veilreach:island:'+row.from),b=islands.get('veilreach:island:'+row.to);
  return a[row.span.axis]<b[row.span.axis]?[row.first,row.last]:[row.last,row.first];
}

async function walk(row){
  const [start,end]=endpoints(row),destination=center(end);
  await place(center(start));
  await page.evaluate(yaw=>{
    document.activeElement?.blur();
    window.__mythwroughtTest.setOrientation(yaw,0);
  },Math.atan2(end.x-start.x,end.z-start.z));
  await page.keyboard.down('w');
  try{
    await wait(([x,y,z])=>{
      const pose=window.__mythwroughtTest.m5ObservedPose();
      return pose.onGround&&Math.abs(y-pose.feet)<.04&&Math.hypot(pose.x-x,pose.z-z)<.38;
    },destination,45000);
  }finally{
    await page.keyboard.up('w');
  }
  return {start,end};
}

async function reopen(){
  if(!offline){await context.setOffline(true);offline=true;}
  assert.ok((await page.reload({waitUntil:'domcontentloaded'})).fromServiceWorker());
  assert.equal(await page.evaluate(()=>navigator.onLine),false);
  await ready();
  await page.getByRole('button',{name:'Adventure Journal',exact:true}).waitFor();
}

page.on('pageerror',error=>report.errors.push(error.message));
page.on('dialog',dialog=>dialog.accept());
try{
  await page.addInitScript(({selection,key,save})=>{
    if(localStorage.getItem(selection)!==null)return;
    localStorage.setItem(selection,'179');
    localStorage.setItem(key,save);
  },{...prior,selection:SELECTED_SEED_KEY});
  await page.goto((process.env.VEILREACH_ORIGIN??'http://127.0.0.1:4322/')+'?alpha-preview&frontier-archipelago='+layout,
    {waitUntil:'domcontentloaded'});
  await wait(()=>Boolean(window.__mythwroughtTest));
  await page.locator('#menu').tap();
  await page.locator('#seedInput').fill(String(seed));
  await page.locator('#switchWorld').tap();
  await ready();
  await wait(()=>Boolean(navigator.serviceWorker.controller));
  await page.getByRole('button',{name:'Adventure Journal',exact:true}).waitFor();
  report.build=await page.locator('meta[name="mythwrought-release"]').getAttribute('content');
  const [first,last]=endpoints(routes[0]);
  await place(center(first));
  await place(center(last));
  if(layout==='lockwater-courts'){
    const second=islands.get('veilreach:island:locks-second-court');
    await place([second.x+.5,second.floor+1,second.z+.5]);
  }
  await page.waitForTimeout(350);
  assert.equal(JSON.parse(await records(frontierRouteGeneration)).revision,0);
  report.shortcutRejected=true;
  for(const [index,{kind,source}] of definition.requires.entries()){
    report.stage=source;
    const row=routes.find(({from,to})=>source===from+':'+to);
    let endpoints;
    if(kind==='frontier-site-visited'){
      const island=islands.get(source);
      await place([island.x+.5,island.floor+1,island.z+.5]);
    }else{
      endpoints=await walk(row);
    }
    const receipt=await untilReceipt(frontierRouteGeneration,source);
    assert.equal(receipt.revision,index+1);
    assert.equal(receipt.request.source,kind);
    report.witnesses.push({source,kind,revision:receipt.revision,...endpoints});
    if(index===0){
      const halfway=await records(frontierRouteGeneration);
      await reopen();
      assert.equal(await records(frontierRouteGeneration),halfway);
    }
  }
  const badge=await untilReceipt(awards,definition.id);
  assert.equal(JSON.parse(badge.outcome).routes.length,definition.requires.length);
  const snapshots=await Promise.all([frontierRouteGeneration,awards].map(records));
  await reopen();
  await tap('Adventure Journal');
  await journal.getByRole('heading',{name:definition.name,exact:true}).waitFor();
  assert.deepEqual(await Promise.all([frontierRouteGeneration,awards].map(records)),snapshots);
  assert.equal(await page.evaluate(key=>localStorage.getItem(key),prior.key),prior.save);
  assert.deepEqual(report.errors,[]);
  Object.assign(report,{pass:true,stage:'complete',badge:definition.id,exactOfflineRecovery:true,priorSavePreserved:true});
  console.log('Recovered',definition.name,'from',report.witnesses.length,'original witnesses offline');
}catch(error){
  report.failure=error.message;
  report.observed=await page.evaluate(()=>({status:document.querySelector('#status')?.textContent,
    pose:window.__mythwroughtTest?.m5ObservedPose(),
    journal:document.querySelector('dialog.adventure-fixture-dialog')?.textContent})).catch(()=>null);
  throw error;
}finally{
  await writeFile(process.env.FRONTIER_ROUTE_REPORT,JSON.stringify(report,null,2)+'\n');
  await browser.close();
}
