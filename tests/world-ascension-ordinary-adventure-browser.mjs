import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFile,writeFile} from 'node:fs/promises';
import {V8_STORAGE_PREFIX} from '../src/manual-biomes/mountain-v8-isolated-storage.mjs';
import {GAMEPLAY_DB,GAMEPLAY_STORE} from '../src/age-of-integration/gameplay-transactions.mjs';
import {NAVIGATION_LANDMARK_STORAGE_PREFIX} from '../src/navigation00/navigation-observation-catalog.mjs';
import {SELECTED_SEED_KEY,worldSlotKey} from '../src/seeds.mjs';

const output=process.env.ALPHA_WA_ADVENTURE_REPORT;
assert.ok(output,'Set ALPHA_WA_ADVENTURE_REPORT');
const plan=new URL('../docs/developer-checkpoints/evidence/2026-12-12/v866-native-ordinary-adventure.json',import.meta.url);
const [{seed,generator,ingress,lowest,caves}]=JSON.parse(await readFile(plan,'utf8'));
assert.equal(caves.length,3);
const landingCoursePath=process.env.ALPHA_WA_DUNGEON_ROUTE;
const landingCourse=landingCoursePath?JSON.parse(await readFile(landingCoursePath,'utf8')):null;
if(landingCourse)assert.deepEqual([landingCourse.seed,landingCourse.generator,landingCourse.route[0]],[seed,generator,lowest]);
const dungeonGeneration='fd-v48-generated-site-r1';
const historical={select:SELECTED_SEED_KEY,key:worldSlotKey(179),raw:JSON.stringify({schema:1,seed:179,edits:[[42,64,-42,3]]})};
const {chromium}=createRequire(import.meta.url)('playwright');
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH});
const context=await browser.newContext({viewport:{width:932,height:430},isMobile:true,hasTouch:true});
const page=await context.newPage();
const report={seed,generator,ingress,lowest,caves,errors:[],stage:'cache'};
const journal=page.locator('dialog.adventure-fixture-dialog[open]:not(.stock-commerce-dialog)');
const entry=page.getByRole('button',{name:'Adventure Journal',exact:true});
const journalTap=name=>journal.getByRole('button',{name,exact:true}).tap();
const wait=(fn,arg,timeout=90000)=>page.waitForFunction(fn,arg,{timeout,polling:90});
const active=()=>wait(({seed,generator})=>{
  const game=window.__mythwroughtTest?.fourBiomeProfile();
  return game?.seed===seed&&game.generator===generator&&document.querySelector('#notice').hidden&&
    document.querySelector('#scene').dataset.mobWriter==='active';
},{seed,generator},150000);
const pause=async()=>{await entry.tap(); await journal.waitFor({state:'visible'});};
const read=(generation='alpha-first-descent')=>page.evaluate(async ({name,store,key})=>new Promise((resolve,reject)=>{
  const req=indexedDB.open(name);
  req.onerror=()=>reject(req.error);
  req.onsuccess=()=>{
    const db=req.result;
    if(!db.objectStoreNames.contains(store)){db.close();return resolve(null);}
    const tx=db.transaction(store),query=tx.objectStore(store).get(key);
    tx.oncomplete=()=>{db.close();resolve(query.result??null);};
    tx.onabort=()=>{db.close();reject(tx.error);};
  };
}),{name:V8_STORAGE_PREFIX+GAMEPLAY_DB,store:GAMEPLAY_STORE,key:JSON.stringify(['world:'+seed,generator,generation])});
async function receiptCount(count){
  for(let i=0;i<150;i++){
    const raw=await read();
    const value=raw&&JSON.parse(raw);
    if(value?.receipts.length===count)return value;
    if(value?.receipts.length>count)throw Error('Unexpected journal revision '+value.revision);
    await page.waitForTimeout(120);
  }
  assert.fail('Missing journal receipt '+count);
}
async function place([x,y,z]){
  await page.evaluate(cell=>window.__mythwroughtTest.teleportCave(...cell),[x,y,z]);
  await wait(([x,y,z])=>{
    const g=window.__mythwroughtTest,p=g.m5ObservedPose();
    return p.onGround&&!p.creative&&g.flightInfo().resident&&
      Math.hypot(p.x-x-.5,p.feet-y,p.z-z-.5)<.10;
  },[x,y,z]);
}
async function walk(start,end){
  await place(start);
  await page.evaluate(([a,b])=>{
    document.activeElement?.blur();
    window.__mythwroughtTest.setOrientation(Math.atan2(b[0]-a[0],b[2]-a[2]),0);
  },[start,end]);
  await page.keyboard.down('w');
  try{
    await wait(([x,y,z])=>{
      const p=window.__mythwroughtTest.m5ObservedPose();
      return p.onGround&&!p.creative&&Math.floor(p.x)===x&&Math.floor(p.z)===z&&Math.abs(p.feet-y)<.04;
    },end,12000);
  }finally{await page.keyboard.up('w');}
}

async function walkLandingCourse(course){
  const {route,site,dungeon}=course;
  const identity=()=>page.evaluate(()=>window.__mythwroughtTest.forgottenDepthsSource());
  assert.deepEqual(await identity(),dungeon);
  const terminal=new Set([...site.approach,site.connection,dungeon.socket,dungeon.entrance,dungeon.hub].map(cell=>cell.join(',')));
  const visited=[];
  for(let index=1;index<route.length;index++){
    const point=route[index],prior=route[index-1],next=route[index+1];
    const straight=next&&prior[1]===point[1]&&point[1]===next[1]&&
      [0,2].every(axis=>point[axis]-prior[axis]===next[axis]-point[axis]);
    if(straight&&!terminal.has(point.join(',')))continue;
    const [x,feet,z]=point;
    await page.evaluate(([x,z])=>{
      document.activeElement?.blur();
      const game=window.__mythwroughtTest,p=game.m5ObservedPose();
      game.setOrientation(Math.atan2(x+.5-p.x,z+.5-p.z),0);
    },[x,z]);
    await page.keyboard.down('w');
    try{
      const stopped=await page.evaluate(({x,feet,z})=>new Promise(resolve=>{
        const start=performance.now();
        const game=window.__mythwroughtTest;
        const initial=game.m5ObservedPose();
        const timeout=Math.hypot(initial.x-x-.5,initial.z-z-.5)>30?100000:24000;
        let walking=true;
        const forward=next=>{
          if(next===walking)return;
          walking=next;
          document.dispatchEvent(new KeyboardEvent(next?'keydown':'keyup',{key:'w',code:'KeyW',bubbles:true}));
        };
        function sample(){
          const pose=game.m5ObservedPose(), dx=x+.5-pose.x, dz=z+.5-pose.z;
          const distance=Math.hypot(dx,dz);
          if(pose.onGround&&!pose.creative&&Math.abs(pose.feet-feet)<.05&&
             distance<.12){
            forward(false);
            resolve(pose);
          }else if(performance.now()-start>timeout){
            forward(false);
            resolve(null);
          }else{
            if(distance>.085)game.setOrientation(Math.atan2(dx,dz),0);
            forward(distance>.085);
            requestAnimationFrame(sample);
          }
        }
        requestAnimationFrame(sample);
      }),{x,feet,z});
      if(!stopped){
        const actual=await page.evaluate(()=>window.__mythwroughtTest.m5ObservedPose());
        throw Error('Original Survival route did not reach '+JSON.stringify({point,actual}));
      }
      visited.push({point,stance:stopped});
    }finally{await page.keyboard.up('w');}
  }
  const rooms=['r0.0','r0.1'];
  await wait(rooms=>{
    const state=window.__mythwroughtTest.forgottenDepthsDiscovery();
    return state&&rooms.every(room=>state.dungeon.discovered.includes(room));
  },rooms,45000);
  const receiptBytes=await read(dungeonGeneration);
  assert.ok(receiptBytes);
  const {revision,receipts,state}=JSON.parse(receiptBytes);
  const saved=JSON.parse(state);
  assert.equal(revision,rooms.length);
  assert.equal(saved.dungeonId,dungeon.id);
  assert.equal(saved.layoutDigest,dungeon.graph);
  assert.deepEqual(saved.discovered,rooms);
  assert.deepEqual(receipts.map(row=>row.request.source),['adventure:dungeon-room:observe','adventure:dungeon-room:observe']);
  for(const [index,room] of rooms.entries()){
    const semanticId=[dungeon.id,dungeon.graph,room].join('/');
    assert.equal(receipts[index].claim,semanticId);
    assert.deepEqual(JSON.parse(receipts[index].outcome),{
      scope:{worldId:'world:'+seed,profileId:generator,generation:dungeonGeneration,actorId:'player:forgotten-depths'},
      sourceRevision:dungeon.graph,semanticId,kind:'dungeon-room-observed',sourceType:'dungeon-room',
      fromRoom:index===0?null:rooms[index-1],edgeId:index===0?null:'e0',
    });
  }
  if(process.env.ALPHA_WA_DUNGEON_IMAGE)
    await page.screenshot({path:process.env.ALPHA_WA_DUNGEON_IMAGE});
  return {visited,rooms,receiptBytes,dungeon};
}
page.on('pageerror',error=>report.errors.push(error.message));
page.on('dialog',dialog=>dialog.accept());
try {
  await page.addInitScript(({select,key,raw})=>{
    if(localStorage.getItem(select)!==null)return;
    localStorage.setItem(select,'179');
    localStorage.setItem(key,raw);
  },historical);
  const launch=(process.env.VEILREACH_ORIGIN??'http://127.0.0.1:4331/')+'?alpha-preview';
  await page.goto(launch);
  await wait(()=>Boolean(window.__mythwroughtTest));
  assert.equal(await page.evaluate(async()=>{
    const {ensureM5OfflineCache}=await import('/src/manual-biomes/m5-offline-registration.mjs');
    return (await ensureM5OfflineCache()).supported;
  }),true);
  await wait(()=>Boolean(navigator.serviceWorker.controller));
  report.release=await page.locator('meta[data-mw-release]').getAttribute('content');
  await context.setOffline(true);
  report.stage='ordinary v48 creation';
  await page.locator('#menu').tap();
  await page.locator('#seedInput').fill(String(seed));
  await page.locator('#switchWorld').tap();
  await active();
  assert.equal(await page.evaluate(()=>navigator.onLine),false);
  report.stage='first descent';
  await pause();
  await journalTap('Begin First Descent');
  await receiptCount(1);
  await journalTap('Close');
  await walk(ingress.start,ingress.end);
  const descent=await receiptCount(2);
  assert.deepEqual(JSON.parse(descent.state).observation.cell,ingress.end);
  await pause();
  await journalTap('Complete First Descent');
  await receiptCount(3);
  await journalTap('Begin Cave Surveyor');
  await receiptCount(4);
  await journalTap('Close');
  report.stage='native cave survey';
  for(const [i,cave] of caves.entries()){
    await place(cave.cell);
    const current=await receiptCount(5+i);
    assert.equal(current.receipts.at(-1).claim,cave.id);
    assert.deepEqual(JSON.parse(current.receipts.at(-1).outcome).cell,cave.cell);
  }
  await pause();
  await journalTap('Complete Cave Surveyor');
  const before=await receiptCount(8);
  await journalTap('Close');
  report.stage='lowest landing';
  await place(lowest);
  const landingSlot=V8_STORAGE_PREFIX+NAVIGATION_LANDMARK_STORAGE_PREFIX+seed;
  await wait(key=>JSON.parse(localStorage.getItem(key))?.marks.some(mark=>mark.id==='underworld-lowest'),
    landingSlot,30000);
  const landingBefore=await page.evaluate(key=>localStorage.getItem(key),landingSlot);
  const terrainKey=V8_STORAGE_PREFIX+worldSlotKey(seed);
  const terrainBefore=await page.evaluate(key=>localStorage.getItem(key),terrainKey);
  let reachedHub=null;
  if(landingCourse){
    report.stage='walk continuously from the original lowest landing to the mounted dungeon hub';
    reachedHub=await walkLandingCourse(landingCourse);
    assert.deepEqual(await receiptCount(8),before);
  }
  await page.locator('#menu').tap();
  const advanced=page.locator('#advancedMenu');
  if(await advanced.getAttribute('open')===null)await advanced.locator('summary').tap();
  await page.locator('#save').tap();
  report.stage='offline cold recovery';
  await page.reload();
  await active();
  assert.equal(await page.evaluate(()=>navigator.onLine),false);
  await pause();
  assert.match(await journal.innerText(),/Cave Surveyor/);
  assert.deepEqual(await receiptCount(8),before);
  assert.equal(await page.evaluate(key=>localStorage.getItem(key),landingSlot),landingBefore);
  if(reachedHub){
    assert.equal(await read(dungeonGeneration),reachedHub.receiptBytes);
    assert.deepEqual(await page.evaluate(()=>window.__mythwroughtTest.forgottenDepthsSource()),reachedHub.dungeon);
    assert.equal(await page.evaluate(key=>localStorage.getItem(key),terrainKey),terrainBefore);
    report.hub={...reachedHub,originalPositions:landingCourse.route.length,coldDungeonReceiptsExact:true,terrainSaveExact:true};
  }
  assert.equal(await page.evaluate(key=>localStorage.getItem(key),historical.key),historical.raw);
  assert.deepEqual(report.errors,[]);
  Object.assign(report,{stage:'complete',receipts:before.receipts.map(({revision,claim})=>({revision,claim})),
    ordinaryCreation:true,originDisconnected:true,coldReceiptsExact:true,coldLandingMarkerExact:true,historicalPreserved:true});
} finally {
  await writeFile(output,JSON.stringify(report,null,2)+'\n');
  await browser.close();
}
console.log(JSON.stringify(report));
