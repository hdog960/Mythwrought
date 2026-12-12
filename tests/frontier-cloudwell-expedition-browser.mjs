import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFile,writeFile} from 'node:fs/promises';
import {GAMEPLAY_DB,GAMEPLAY_STORE} from '../src/age-of-integration/gameplay-transactions.mjs';
import {FourRegionWorld,fourRegionProfile} from '../src/manual-biomes/profile-world.mjs';
import {V8_STORAGE_PREFIX} from '../src/manual-biomes/mountain-v8-isolated-storage.mjs';
import {Pack2LiveWorld} from '../src/pack2-world.mjs';
import {SELECTED_SEED_KEY,worldSlotKey} from '../src/seeds.mjs';
import {frontierExpeditionChains,frontierExpeditionLore} from '../src/veilreach-expansion/frontier-expedition-quests.mjs';
import {frontierProgressAchievements} from '../src/veilreach-expansion/frontier-progress-achievements.mjs';
import {BLOCK,collides,raycast} from '../src/voxel.mjs';

const plan=JSON.parse(await readFile(process.env.FRONTIER_EXPEDITION_PLAN??process.env.CLOUDWELL_EXPEDITION_PLAN,'utf8'));
const {seed,generator,sourceVersion,dungeon}=plan;
const slug=plan.slug??'cloudwell';
const chain=frontierExpeditionChains.find(row=>slug==='gleamstep'?row.id==='gleamstep-two-readings':
  row.profile===sourceVersion&&row.dungeonId===dungeon.id);
const finalAward=frontierProgressAchievements.find(row=>row.requires.some(need=>
  need.kind==='quest-settled'&&need.source===chain.quests.at(-1).id));
assert.ok(finalAward);
const scope='adventure:'+chain.id,harvestScope='frontier-survival-v1',awardScope='adventure:frontier-achievements';
const prior={selection:SELECTED_SEED_KEY,key:worldSlotKey(179),save:JSON.stringify({schema:1,seed:179,edits:[[42,64,-42,3]]})};
const {chromium}=createRequire(import.meta.url)('playwright');
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined});
const context=await browser.newContext({viewport:{width:932,height:430},hasTouch:true,isMobile:true});
const page=await context.newPage();
const report={seed,generator,sourceVersion,errors:[],chapters:[],groundedTestStaging:true};
const wait=(predicate,arg)=>page.waitForFunction(predicate,arg,{timeout:60000,polling:120});
const tap=(name,root=page)=>root.getByRole('button',{name,exact:typeof name==='string'}).tap({timeout:30000});
const journal=page.locator('dialog.adventure-fixture-dialog');
let questRevision=0,harvestRevision=0,opened=false,wedge=false;

function read(generation) {
  return page.evaluate(({database,store,key})=>new Promise((resolve,reject)=>{
    const open=indexedDB.open(database);
    open.onerror=()=>reject(open.error);
    open.onsuccess=()=>{
      const db=open.result;
      if(!db.objectStoreNames.contains(store)){db.close();resolve(null);return;}
      const tx=db.transaction(store),get=tx.objectStore(store).get(key);
      tx.oncomplete=()=>{db.close();resolve(get.result);};
      tx.onabort=()=>{db.close();reject(tx.error);};
    };
  }),{database:V8_STORAGE_PREFIX+GAMEPLAY_DB,store:GAMEPLAY_STORE,key:JSON.stringify(['world:'+seed,generator,generation])});
}
async function receipt(generation,revision) {
  const deadline=Date.now()+20000;
  for(;;){
    const raw=await read(generation);
    if(raw&&JSON.parse(raw).revision>=revision)return JSON.parse(raw).receipts[revision-1];
    assert.ok(Date.now()<deadline,'Missing '+generation+' revision '+revision);
    await page.waitForTimeout(100);
  }
}
const ground=point=>wait(([x,feet,z])=>{
  const game=window.__mythwroughtTest,pose=game.m5ObservedPose();
  return pose.onGround&&!pose.creative&&game.flightInfo().resident&&Math.abs(pose.feet-feet)<.04&&
    Math.hypot(pose.x-x,pose.z-z)<.15;
},point);
async function stage(point,aim) {
  await page.evaluate(({point:[x,y,z],aim})=>{
    const game=window.__mythwroughtTest;
    game.teleportCave(Math.floor(x),y,Math.floor(z),{offsetX:x-Math.floor(x),offsetZ:z-Math.floor(z)});
    if(aim)game.aimAtStagedPoint(...aim);
  },{point,aim});
  await ground(point);
}
async function gather({cell,aim,stance}) {
  await stage(stance,aim);
  await wait(expected=>document.querySelector('#scene').dataset.targetBlock===expected.join(','),cell);
  await page.locator('#dig').tap();
  const event=await receipt(harvestScope,++harvestRevision);
  assert.deepEqual(JSON.parse(event.outcome).cell,cell);
  await wait(expected=>window.__mythwroughtTest.block(...expected)===0,cell);
}
async function journalAction(label) {
  await tap('Adventure Journal');
  await tap(label,journal);
  const event=await receipt(scope,++questRevision);
  await tap('Close',journal);
  return event;
}
async function visit(reference,locations) {
  await stage(locations[reference]);
  const objective=await receipt(scope,++questRevision);
  assert.equal(JSON.parse(objective.outcome).proof.id,reference);
}
function ready() {
  return wait(expected=>window.__mythwroughtTest?.fourBiomeProfile()?.generator===expected&&
    document.querySelector('#scene')?.dataset.mobWriter==='active',generator);
}
async function reopenOffline() {
  await context.setOffline(true);
  assert.ok((await page.reload({waitUntil:'domcontentloaded'})).fromServiceWorker());
  assert.equal(await page.evaluate(()=>navigator.onLine),false);
  await ready();
}
async function chapter(index,walk) {
  const definition=chain.quests[index];
  report.stage=definition.name;
  assert.equal((await journalAction('Begin '+definition.name)).claim,definition.id);
  await walk();
  const finished=await journalAction('Complete '+definition.name);
  assert.equal(finished.claim,definition.id+':complete');
  report.chapters.push({id:definition.id,name:definition.name,revision:finished.revision});
  console.log('Completed',definition.name);
}
const island=id=>visit('veilreach:island:'+id,plan.islands);
const room=id=>visit(dungeon.id+':'+id,plan.rooms);
const centered=([x,y,z])=>[x+.5,y,z+.5];

async function crossRavine(id) {
  const index=plan.crossings.findIndex(row=>row.id===id);
  assert.ok(index>=0);
  const from=plan.vents[index],to=plan.vents[1-index];
  await stage([from.x,from.lower,from.z]);
  await page.evaluate(heading=>{
    if(document.activeElement instanceof HTMLElement)document.activeElement.blur();
    window.__mythwroughtTest.setOrientation(heading,0);
  },index===0?0:Math.PI);
  await page.keyboard.press('Space');
  await wait(({x,z,upper})=>{
    const pose=window.__mythwroughtTest.m5ObservedPose();
    return Math.hypot(pose.x-x,pose.z-z)<.36&&Math.abs(pose.feet-upper)<.035;
  },from);
  await page.keyboard.down('w');
  try {
    const arrived=await page.evaluate(({x,z,upper})=>new Promise(resolve=>{
      const deadline=performance.now()+60000;
      const key=(type,key,code)=>document.dispatchEvent(new KeyboardEvent(type,{key,code,bubbles:true}));
      function travel(){
        const pose=window.__mythwroughtTest.m5ObservedPose();
        const reached=Math.hypot(pose.x-x,pose.z-z)<.265&&Math.abs(pose.feet-upper)<.25;
        if(!reached&&performance.now()<deadline){requestAnimationFrame(travel);return;}
        key('keyup','w','KeyW');
        if(reached){key('keydown',' ','Space');key('keyup',' ','Space');}
        resolve(reached);
      }
      requestAnimationFrame(travel);
    }),to);
    assert.ok(arrived,'The player must cross the upper ravine before descending');
  }finally{await page.keyboard.up('w');}
  await wait(({x,z,lower})=>{
    const pose=window.__mythwroughtTest.m5ObservedPose();
    return pose.onGround&&Math.hypot(pose.x-x,pose.z-z)<.35&&Math.abs(pose.feet-lower)<.04;
  },to);
  const record=await receipt(scope,++questRevision);
  assert.deepEqual(JSON.parse(record.outcome).proof,plan.crossings[index]);
  (report.crossings??=[]).push({revision:record.revision,...plan.crossings[index]});
}

async function craftWedge() {
  if(wedge)return;
  for(const source of plan.starter)await gather(source);
  await page.locator('#menu').tap();
  const advanced=page.locator('#advancedMenu');
  if(await advanced.getAttribute('open')===null)await advanced.locator('summary').tap();
  const inventory=page.locator('#frontierInventory');
  await tap('Craft Bound Wedge',inventory);
  await receipt(harvestScope,++harvestRevision);
  await tap('Equip Bound Wedge',inventory);
  await page.locator('#closeHelp').tap();
  wedge=true;
}

async function dungeonAction(label,source) {
  const before=JSON.parse(await read(sourceVersion)??'null')?.revision??0;
  await tap(label);
  const deadline=Date.now()+20000;
  for(;;){
    const saved=JSON.parse(await read(sourceVersion)??'null');
    const record=saved?.receipts.slice(before).find(row=>row.request.source===source);
    if(record)return record;
    assert.ok(Date.now()<deadline,'Missing dungeon receipt for '+String(label));
    await page.waitForTimeout(100);
  }
}

async function solvePuzzle() {
  const {kind,target,stations}=dungeon.puzzle;
  if(kind==='weighted-pedestals'){
    const world=new Pack2LiveWorld(new FourRegionWorld(seed,fourRegionProfile(seed,generator)));
    const offsets=[[2,0],[-2,0],[0,2],[0,-2],[1,1],[-1,-1]];
    for(const index of target.slice(0,2)){
      const [x,y,z]=stations[index].cell,aim=[x+.5,y-.015,z+.5];
      const stance=offsets.map(([dx,dz])=>[x+dx+.5,y,z+dz+.5]).find(([a,b,c])=>{
        if(collides(world,a,b,c)||!collides(world,a,b-.002,c))return false;
        const eye=[a,b+1.55,c],hit=raycast(world,eye,aim.map((n,axis)=>n-eye[axis]),6);
        return hit?.hit.join()===[x,y-1,z].join()&&hit.adjacent.join()===[x,y,z].join();
      });
      assert.ok(stance,'No grounded ray to '+[x,y,z].join(','));
      await stage(stance,aim);
      await wait(target=>document.querySelector('#scene').dataset.targetBlock===target.join(','),[x,y-1,z]);
      await page.locator('#place').tap();
      await wait(cell=>window.__mythwroughtTest.block(...cell)===3,[x,y,z]);
      assert.ok(world.set(x,y,z,BLOCK.STONE));
    }
    const workshop=world.base.celestialFrontierDungeon.rooms.find(room=>room.id===dungeon.puzzle.roomId);
    await stage(centered(workshop.point));
    await dungeonAction(/^Inspect weighted pedestals · /,'dungeon:puzzle:interact');
    return;
  }
  for(const index of dungeon.solution??target){
    await stage(centered(stations[index].cell));
    const label=kind==='rune-sequence'?'Activate rune '+(index+1):kind==='paired-switches'?
      'Flip switch '+(index+1):'Turn '+(index+1)+' dial';
    await dungeonAction(new RegExp('^'+label+' · '),'dungeon:puzzle:interact');
  }
}

async function doObjective({kind,sourceRef}) {
  if(kind==='frontier-crossing-completed')return crossRavine(sourceRef);
  if(kind==='frontier-site-visited')return sourceRef.startsWith('veilreach:island:')?
    island(sourceRef.slice('veilreach:island:'.length)):visit(sourceRef,plan.sites);
  if(kind==='dungeon-room-visited-verified'){
    if(sourceRef===dungeon.id+':'+dungeon.reward.room&&!opened){
      await stage(dungeon.doorStand??[561.5,144,596.5]);
      await dungeonAction('Open concealed stone panel','dungeon:concealed-door:reveal');
      opened=true;
    }
    return room(sourceRef.slice(dungeon.id.length+1));
  }
  if(kind==='frontier-mineral-acquired'){
    await craftWedge();
    await gather(plan.ore);
  }else if(kind==='frontier-plant-harvest-verified'){
    await gather(plan.bloom);
  }else if(kind==='dungeon-puzzle-inspected-verified'){
    await solvePuzzle();
  }else if(kind==='dungeon-reward-inspected-verified'){
    const label=sourceRef.split(':').at(-1).split('-').map(token=>token[0].toUpperCase()+token.slice(1)).join(' ');
    const reward=await dungeonAction('Take '+label,'artifice:loot:dungeon-site');
    assert.deepEqual(JSON.parse(reward.outcome).awards,[{itemId:dungeon.reward.item,quantity:1}]);
  }else{
    assert.fail('Unknown expedition objective '+kind);
  }
  assert.equal(JSON.parse((await receipt(scope,++questRevision)).outcome).proof.id,sourceRef);
}

page.on('pageerror',error=>report.errors.push(error.message));
page.on('dialog',dialog=>dialog.accept());
try {
  await page.addInitScript(({selection,key,save})=>{
    if(localStorage.getItem(selection)!==null)return;
    localStorage.setItem(selection,'179');
    localStorage.setItem(key,save);
  },prior);
  const origin=process.env.VEILREACH_ORIGIN??'http://127.0.0.1:4319/';
  await page.goto(origin+'?alpha-preview&frontier-expedition='+slug,{waitUntil:'domcontentloaded'});
  await wait(()=>Boolean(window.__mythwroughtTest));
  await page.locator('#menu').tap();
  await page.locator('#seedInput').fill(String(seed));
  await page.locator('#switchWorld').tap();
  await ready();
  await wait(()=>Boolean(navigator.serviceWorker.controller));
  report.build=await page.locator('meta[name="mythwrought-release"]').getAttribute('content');
  await tap('Adventure Journal');
  assert.equal(await journal.getByRole('button',{name:'Begin '+chain.quests[1].name,exact:true}).count(),0);
  await tap('Close',journal);

  for(const [index,definition] of chain.quests.entries())await chapter(index,async()=>{
    for(const [order,objective] of definition.stages.flat().entries()){
      await doObjective(objective);
      if(slug==='gleamstep'?index===5&&order===0:index===2&&order===1){
        const midway=await read(scope);
        await reopenOffline();
        assert.equal(await read(scope),midway);
      }
    }
  });
  const deadline=Date.now()+20000;
  let badge;
  while(!badge){
    badge=JSON.parse(await read(awardScope)??'null')?.receipts.find(row=>row.claim===finalAward.id);
    assert.ok(Date.now()<deadline,'Missing final achievement '+finalAward.id);
    if(!badge)await page.waitForTimeout(100);
  }
  const generations=[scope,harvestScope,awardScope,...(dungeon?[sourceVersion]:[])];
  const snapshots=await Promise.all(generations.map(read));
  await reopenOffline();
  await tap('Adventure Journal');
  await journal.getByRole('heading',{name:finalAward.name,exact:true}).waitFor();
  for(const book of frontierExpeditionLore.filter(book=>book.entries.some(row=>chain.quests.some(quest=>quest.id===row.unlockedBy)))){
    const region=journal.getByRole('region',{name:book.name,exact:true});
    await region.waitFor();
    for(const entry of book.entries)await region.getByRole('heading',{name:entry.title,exact:true}).waitFor();
  }
  assert.deepEqual(await Promise.all(generations.map(read)),snapshots);
  assert.equal(await page.evaluate(key=>localStorage.getItem(key),prior.key),prior.save);
  assert.deepEqual(report.errors,[]);
  Object.assign(report,{stage:'complete',pass:true,questRevision,harvestRevision,
    ...(dungeon?{dungeonRevision:JSON.parse(snapshots[3]).revision}:{}),badge,
    recoveredLoreEntries:6,exactOfflineRecovery:true,priorSavePreserved:true});
  console.log('Recovered all six original chapters, both lore collections and',finalAward.name,'offline');
}catch(error){
  report.failure=error.message;
  report.observed=await page.evaluate(()=>({status:document.querySelector('#status')?.textContent,
    pose:window.__mythwroughtTest?.m5ObservedPose(),target:document.querySelector('#scene')?.dataset.targetBlock,
    journal:document.querySelector('dialog.adventure-fixture-dialog')?.textContent})).catch(()=>null);
  throw error;
}finally{
  await writeFile(process.env.CLOUDWELL_EXPEDITION_REPORT??'frontier-cloudwell-expedition-browser.json',JSON.stringify(report,null,2)+'\n');
  await browser.close();
}
