import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFile,writeFile} from 'node:fs/promises';
import {GAMEPLAY_DB,GAMEPLAY_STORE} from '../src/age-of-integration/gameplay-transactions.mjs';
import {V8_STORAGE_PREFIX} from '../src/manual-biomes/mountain-v8-isolated-storage.mjs';
import {SELECTED_SEED_KEY,worldSlotKey} from '../src/seeds.mjs';
import {frontierExpeditionChains,frontierExpeditionLore} from '../src/veilreach-expansion/frontier-expedition-quests.mjs';

const plan=JSON.parse(await readFile(process.env.CLOUDWELL_EXPEDITION_PLAN,'utf8'));
const {seed,generator,sourceVersion,dungeon}=plan;
const chain=frontierExpeditionChains.find(row=>row.profile===sourceVersion&&row.dungeonId===dungeon.id);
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
let questRevision=0,harvestRevision=0,dungeonRevision=0;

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

page.on('pageerror',error=>report.errors.push(error.message));
page.on('dialog',dialog=>dialog.accept());
try {
  await page.addInitScript(({selection,key,save})=>{
    if(localStorage.getItem(selection)!==null)return;
    localStorage.setItem(selection,'179');
    localStorage.setItem(key,save);
  },prior);
  const origin=process.env.VEILREACH_ORIGIN??'http://127.0.0.1:4319/';
  await page.goto(origin+'?alpha-preview&frontier-expedition=cloudwell',{waitUntil:'domcontentloaded'});
  await wait(()=>Boolean(window.__mythwroughtTest));
  await page.locator('#menu').tap();
  await page.locator('#seedInput').fill(String(seed));
  await page.locator('#switchWorld').tap();
  await ready();
  await wait(()=>Boolean(navigator.serviceWorker.controller));
  report.build=await page.locator('meta[name="mythwrought-release"]').getAttribute('content');
  await tap('Adventure Journal');
  assert.equal(await journal.getByRole('button',{name:'Begin A Clean Sounding',exact:true}).count(),0);
  await tap('Close',journal);

  await chapter(0,async()=>{
    await island('cloudwell-shelf');
    await island('cloudwell-terraces');
  });
  await chapter(1,async()=>{
    for(const source of plan.starter)await gather(source);
    await page.locator('#menu').tap();
    const advanced=page.locator('#advancedMenu');
    if(await advanced.getAttribute('open')===null)await advanced.locator('summary').tap();
    const inventory=page.locator('#frontierInventory');
    await tap('Craft Bound Wedge',inventory);
    await receipt(harvestScope,++harvestRevision);
    await tap('Equip Bound Wedge',inventory);
    await page.locator('#closeHelp').tap();
    await gather(plan.ore);
    assert.equal(JSON.parse((await receipt(scope,++questRevision)).outcome).proof.id,'veilreach:resource:honey-opal');
    await gather(plan.bloom);
    assert.equal(JSON.parse((await receipt(scope,++questRevision)).outcome).proof.id,'veilreach:flora:basin-star');
  });
  await chapter(2,async()=>{
    await room('rim-entry');
    await room('return-bench');
    const midway=await read(scope);
    await reopenOffline();
    assert.equal(await read(scope),midway);
    await room('rib-workshop');
  });
  await chapter(3,async()=>{
    for(const index of dungeon.puzzle.target){
      await stage(centered(dungeon.puzzle.stations[index].cell));
      await tap(new RegExp('^Activate rune '+(index+1)+' · '));
      await receipt(sourceVersion,++dungeonRevision);
    }
    const puzzle=await receipt(scope,++questRevision);
    assert.equal(JSON.parse(puzzle.outcome).proof.id,'puzzle:resonance-table');
    await room('echo-lane');
  });
  await chapter(4,async()=>{
    await stage([561.5,144,596.5]);
    await tap('Open concealed stone panel');
    await receipt(sourceVersion,++dungeonRevision);
    await room('fifth-sounding');
    await tap('Take Cloudwell Resonator');
    const reward=await receipt(sourceVersion,++dungeonRevision);
    assert.deepEqual(JSON.parse(reward.outcome).awards,[{itemId:dungeon.reward.item,quantity:1}]);
    const objective=await receipt(scope,++questRevision);
    assert.equal(JSON.parse(objective.outcome).proof.id,dungeon.reward.item);
  });
  await chapter(5,async()=>{
    await room('return-bench');
    await island('cloudwell-crown');
    await island('cloudwell-shelf');
  });
  const awards=JSON.parse(await read(awardScope))?.receipts??[];
  const badge=awards.find(row=>row.claim==='veilreach:achievement:carry-the-sounding')??await receipt(awardScope,2);
  assert.equal(badge.claim,'veilreach:achievement:carry-the-sounding');
  const snapshots=await Promise.all([scope,harvestScope,sourceVersion,awardScope].map(read));
  await reopenOffline();
  await tap('Adventure Journal');
  await journal.getByRole('heading',{name:'Carry the Sounding',exact:true}).waitFor();
  for(const book of frontierExpeditionLore.filter(book=>book.entries.some(row=>chain.quests.some(quest=>quest.id===row.unlockedBy)))){
    const region=journal.getByRole('region',{name:book.name,exact:true});
    await region.waitFor();
    for(const entry of book.entries)await region.getByRole('heading',{name:entry.title,exact:true}).waitFor();
  }
  assert.deepEqual(await Promise.all([scope,harvestScope,sourceVersion,awardScope].map(read)),snapshots);
  assert.equal(await page.evaluate(key=>localStorage.getItem(key),prior.key),prior.save);
  assert.deepEqual(report.errors,[]);
  Object.assign(report,{stage:'complete',pass:true,questRevision,harvestRevision,dungeonRevision,badge,
    recoveredLoreEntries:6,exactOfflineRecovery:true,priorSavePreserved:true});
  console.log('Recovered all six original Cloudwell Soundings chapters, both lore collections and the final award offline');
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
