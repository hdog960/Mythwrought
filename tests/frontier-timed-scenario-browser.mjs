import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFile,writeFile} from 'node:fs/promises';
import {GAMEPLAY_DB,GAMEPLAY_STORE} from '../src/age-of-integration/gameplay-transactions.mjs';
import {frontierScenarioGeneration} from '../src/age-of-integration/frontier-timed-scenario.mjs';
import {V8_STORAGE_PREFIX} from '../src/manual-biomes/mountain-v8-isolated-storage.mjs';
import {SELECTED_SEED_KEY,worldSlotKey} from '../src/seeds.mjs';
import {frontierProgressAchievements} from '../src/veilreach-expansion/frontier-progress-achievements.mjs';
import {frontierScenarioForGenerator,worldGeneratorForFrontierScenario} from '../src/veilreach-expansion/frontier-scenario-profiles.mjs';

const slug=process.env.FRONTIER_SCENARIO_SLUG,generator=worldGeneratorForFrontierScenario(slug);
const {scenario}=frontierScenarioForGenerator(generator);
const {seed,output}=JSON.parse(await readFile(process.env.FRONTIER_SCENARIO_PLAN,'utf8'));
const plan=output.find(row=>row.id===slug);
const ringbat=plan.ringbat?JSON.parse(await readFile(process.env.FRONTIER_SCENARIO_RINGBAT,'utf8')).paths[0]:null;
const award=frontierProgressAchievements.find(({requires})=>requires.some(({source})=>source===scenario.id));
assert.ok(plan);
const prior={key:worldSlotKey(179),save:JSON.stringify({schema:1,seed:179,edits:[[42,64,-42,3]]})};
const {chromium}=createRequire(import.meta.url)('playwright');
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined});
const context=await browser.newContext({viewport:{width:932,height:430},hasTouch:true,isMobile:true});
const page=await context.newPage();
const report={seed,generator,scenario:scenario.id,errors:[],groundedStartStaging:true,waypoints:[]};
const awards='adventure:frontier-achievements';
const gathering='frontier-survival-v1';
const openKind='frontier-scenario-opened',finishKind='frontier-scenario-completed',expiryKind='frontier-scenario-expired';
const wait=(predicate,arg,timeout=45000)=>page.waitForFunction(predicate,arg,{timeout,polling:80});
const ready=()=>wait(expected=>window.__mythwroughtTest?.fourBiomeProfile()?.generator===expected&&
  document.querySelector('#scene')?.dataset.mobWriter==='active',generator);
const journal=page.locator('dialog.adventure-fixture-dialog');
const tap=(name,root=page)=>root.getByRole('button',{name,exact:true}).tap();
let offline=false;

function records(generation){
  return page.evaluate(({database,store,key})=>new Promise((resolve,reject)=>{
    const open=indexedDB.open(database);
    open.onerror=()=>reject(open.error);
    open.onsuccess=()=>{
      const db=open.result;
      if(!db.objectStoreNames.contains(store)){db.close();resolve(null);return;}
      const tx=db.transaction(store),get=tx.objectStore(store).get(key);
      tx.oncomplete=()=>{db.close();resolve(get.result??null);};
      tx.onabort=()=>{db.close();reject(tx.error);};
    };
  }),{database:V8_STORAGE_PREFIX+GAMEPLAY_DB,store:GAMEPLAY_STORE,key:JSON.stringify(['world:'+seed,generator,generation])});
}
async function waitReceipt(generation,accept){
  for(let attempt=0;attempt<420;attempt++){
    const saved=JSON.parse(await records(generation))?.receipts.find(accept);
    if(saved)return saved;
    await page.waitForTimeout(100);
  }
  assert.fail('Missing scenario receipt in '+generation);
}
const event=(kind,after=0)=>waitReceipt(frontierScenarioGeneration,
  row=>row.request.source===kind&&row.revision>after);
const point=({x,feet,z})=>[x,feet,z];
const onGround=([x,y,z])=>wait(([x,y,z])=>{
  const game=window.__mythwroughtTest,pose=game.m5ObservedPose();
  return pose.onGround&&game.flightInfo().resident&&Math.abs(y-pose.feet)<.04&&Math.hypot(x+.5-pose.x,z+.5-pose.z)<.34;
},[x,y,z],15000);

async function place(cell){
  await page.evaluate(([x,y,z])=>window.__mythwroughtTest.teleportCave(x,y,z),cell);
  await onGround(cell);
}

async function walkTo(cell){
  const [a,,b]=cell,x=a+.5,z=b+.5;
  const from=await page.evaluate(()=>window.__mythwroughtTest.m5ObservedPose());
  const dx=x-from.x,dz=z-from.z,length=Math.hypot(dx,dz);
  if(length>.12){
    await page.evaluate(yaw=>{
      document.activeElement?.blur();
      window.__mythwroughtTest.setOrientation(yaw,0);
    },Math.atan2(dx,dz));
    await page.keyboard.down('w');
    try{
      assert.ok(await page.evaluate(({x,z,ux,uz})=>new Promise(resolve=>{
        const deadline=performance.now()+30000;
        function sample(){
          const at=window.__mythwroughtTest.m5ObservedPose();
          const arrived=(x-at.x)*ux+(z-at.z)*uz<=.08;
          if(!arrived&&performance.now()<deadline){requestAnimationFrame(sample);return;}
          document.dispatchEvent(new KeyboardEvent('keyup',{key:'w',code:'KeyW',bubbles:true}));
          resolve(arrived);
        }
        requestAnimationFrame(sample);
      }),{x,z,ux:dx/length,uz:dz/length}),'Native walking missed '+JSON.stringify(cell));
    }finally{await page.keyboard.up('w');}
  }
  await onGround(cell);
  report.waypoints.push(cell);
}

async function setSky(day){
  await page.locator('#menu').tap();
  await page.locator(day?'#skySetDay':'#skySetNight').tap();
  await page.locator('#closeHelp').tap();
}

async function gatherOriginal({stance,aim,cell}){
  await page.evaluate(({stance:[x,y,z],aim})=>{
    const game=window.__mythwroughtTest,atX=Math.floor(x),atZ=Math.floor(z);
    game.teleportCave(atX,y,atZ,{offsetX:x-atX,offsetZ:z-atZ});
    game.aimAtStagedPoint(...aim);
  },{stance,aim});
  await wait(expected=>{
    const game=window.__mythwroughtTest;
    return game.m5ObservedPose().onGround&&game.flightInfo().resident&&
      document.querySelector('#scene').dataset.targetBlock===expected.join(',');
  },cell);
  const revision=JSON.parse(await records(gathering)).revision;
  for(let attempt=0;attempt<6;attempt++){
    await page.locator('#dig').tap();
    if(await wait(cell=>window.__mythwroughtTest.block(...cell)===0,cell,6000).then(()=>true,error=>{
      if(error.name!=='TimeoutError')throw error;
      return false;
    }))break;
  }
  const result=await waitReceipt(gathering,row=>row.revision===revision+1);
  assert.deepEqual(JSON.parse(result.outcome).cell,cell);
  return result;
}

async function prepareBoundWedge(){
  const {twig,shards,fiber}=JSON.parse(await readFile(new URL(
    '../docs/developer-checkpoints/evidence/2026-12-12/v664-bound-wedge-quartz-native-course.json',import.meta.url),'utf8'));
  for(const witness of [twig,...shards]){
    const stance=witness.stance??witness.pose??[witness.body.x,witness.body.feet,witness.body.z];
    await gatherOriginal({...witness,stance});
  }
  const stance=fiber.stance??fiber.pose??[fiber.body.x,fiber.body.feet,fiber.body.z];
  const first=await gatherOriginal({...fiber,stance});
  await page.clock.setSystemTime(new Date(JSON.parse(first.outcome).readyAt));
  await wait(({cell,block})=>window.__mythwroughtTest.block(...cell)===block,fiber);
  await gatherOriginal({...fiber,stance});
  await page.locator('#menu').tap();
  const inventory=page.locator('#frontierInventory'),advanced=page.locator('#advancedMenu');
  if(await advanced.getAttribute('open')===null)await advanced.locator('summary').tap();
  await tap('Craft Bound Wedge',inventory);
  await waitReceipt(gathering,row=>row.request.source==='artifice:recipe:bound-wedge');
  await tap('Equip Bound Wedge',inventory);
  await page.locator('#closeHelp').tap();
}

async function dungeonControl(label,source){
  const generation=plan.sourceVersion;
  const previous=JSON.parse(await records(generation))?.revision??0;
  await tap(label);
  return waitReceipt(generation,row=>row.revision>previous&&row.request.source===source);
}

async function finishDungeonWatch(){
  const {dungeon}=plan;
  await place(dungeon.approach);
  await walkTo(dungeon.entry);
  if(dungeon.room){
    await walkTo(dungeon.room);
    return;
  }
  for(const index of dungeon.solution){
    await place(dungeon.puzzle.stations[index].cell);
    const label=dungeon.puzzle.kind==='paired-switches'?'Flip switch '+(index+1):'Turn '+(index+1)+' dial';
    await dungeonControl(new RegExp('^'+label+' · '),'dungeon:puzzle:interact');
  }
  if(scenario.complete.kind!=='dungeon-reward-inspected-verified')return;
  await place(dungeon.doorStand.map(Math.floor));
  await dungeonControl('Open concealed stone panel','dungeon:concealed-door:reveal');
  await place(dungeon.rewardStand.map(Math.floor));
  const title=dungeon.reward.item.split(':').at(-1).split('-').map(word=>word[0].toUpperCase()+word.slice(1)).join(' ');
  report.dungeonReward=await dungeonControl('Take '+title,'artifice:loot:dungeon-site');
}

async function observeSpringhare(){
  await place(plan.hare.stances[0].at.map(Math.floor));
  await page.evaluate(id=>{
    function follow(){
      const game=window.__mythwroughtTest,animal=game.frontierWildlife(id).find(row=>row.grounded);
      if(animal){
        const [x,y,z]=animal.position;
        game.aimAtStagedPoint(x,y+animal.species.body.height*.6,z);
      }
      requestAnimationFrame(follow);
    }
    requestAnimationFrame(follow);
  },plan.goal);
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
  await page.clock.install();
  await page.addInitScript(({selection,key,save})=>{
    if(localStorage.getItem(selection)!==null)return;
    localStorage.setItem(selection,'179');
    localStorage.setItem(key,save);
  },{...prior,selection:SELECTED_SEED_KEY});
  await page.goto((process.env.VEILREACH_ORIGIN??'http://127.0.0.1:4326/')+'?alpha-preview&frontier-scenario='+slug,
    {waitUntil:'domcontentloaded'});
  await wait(()=>Boolean(window.__mythwroughtTest));
  await page.locator('#menu').tap();
  await page.locator('#seedInput').fill(String(seed));
  await page.locator('#switchWorld').tap();
  await ready();
  await wait(()=>Boolean(navigator.serviceWorker.controller));
  await page.getByRole('button',{name:'Adventure Journal',exact:true}).waitFor();
  report.build=await page.locator('meta[name="mythwrought-release"]').getAttribute('content');
  report.stage='refuse opening outside the authored interval';
  await setSky(false);
  if(plan.found){
    if(plan.tool)await prepareBoundWedge();
    report.beforeWatch=await gatherOriginal(plan.found[0]);
  }
  await place(plan.start);
  await page.waitForTimeout(350);
  assert.equal(JSON.parse(await records(frontierScenarioGeneration)).revision,0);
  report.outsideIntervalRefused=true;
  await setSky(true);
  const openingHour=plan.hare?17.45:ringbat?19:scenario.opensAt+.25;
  const advanceMinutes=(openingHour-12+24)%24;
  if(advanceMinutes)await page.clock.fastForward(advanceMinutes*60000);
  await place(plan.start);
  report.stage='open the timed scenario';
  let opening=await event(openKind);
  if(slug==='four-gates-south'){
    report.stage='refuse a staged shortcut and expire the uncompleted attempt';
    await place(plan.end);
    await page.waitForTimeout(350);
    assert.equal(JSON.parse(await records(frontierScenarioGeneration)).revision,1);
    report.shortcutRefused=true;
    await page.clock.fastForward(scenario.durationMs+1200);
    const expired=await event(expiryKind,opening.revision);
    assert.deepEqual(JSON.parse(expired.outcome),{opening:null,completed:null});
    report.expiredRevision=expired.revision;
    await place(plan.start);
    opening=await event(openKind,expired.revision);
  }
  const started=await records(frontierScenarioGeneration);
  await reopen();
  assert.equal(await records(frontierScenarioGeneration),started);
  if(plan.found){
    await place(plan.start);
    await page.waitForTimeout(350);
    assert.equal(await records(frontierScenarioGeneration),started);
    report.previousGatheringRefused=true;
    if(plan.tool){
      await page.locator('#menu').tap();
      const inventory=page.locator('#frontierInventory'),advanced=page.locator('#advancedMenu');
      if(await advanced.getAttribute('open')===null)await advanced.locator('summary').tap();
      await tap('Equip Bound Wedge',inventory);
      await page.locator('#closeHelp').tap();
    }
  }
  if(plan.legs&&slug!=='four-gates-south'){
    report.stage='refuse the endpoint without the original approaches';
    await place(plan.end);
    await page.waitForTimeout(350);
    assert.equal(await records(frontierScenarioGeneration),started);
    report.shortcutRefused=true;
    if(plan.legs.length>1){
      report.stage='refuse the last span without its earlier spans';
      await place(point(plan.legs.at(-2).course.at(-1)));
      await walkTo(plan.end);
      assert.equal(await records(frontierScenarioGeneration),started);
      report.lastSpanAloneRefused=true;
    }
  }
  await place(plan.start);
  report.stage=scenario.complete.sourceRef;
  if(plan.legs){
    for(const leg of plan.legs)await walkTo(point(leg.course.at(-1)));
  }else if(plan.found)report.newGathering=await gatherOriginal(plan.found[1]);
  else if(plan.end)await walkTo(plan.end);
  else if(plan.hare)await observeSpringhare();
  else if(plan.cavern){
    await place(plan.cavern.approach);
    for(const cell of plan.cavern.course.slice(1))await walkTo(cell);
  }else if(plan.dungeon)await finishDungeonWatch();
  else if(plan.structure){
    const readingRoute=plan.path?.slice(1)??plan.structure.walk.toReversed();
    for(const cell of readingRoute)await walkTo(cell);
    await tap('Read inscription');
  }else{
    for(const cell of ringbat.route.slice(1).map(point))await walkTo(cell);
    await page.evaluate(id=>{
      function follow(){
        const game=window.__mythwroughtTest,actors=game.frontierWildlife(id);
        const animal=actors.find(row=>row.motionMode==='fly'&&!row.grounded);
        if(animal){
          const [x,y,z]=animal.position;
          game.aimAtStagedPoint(x,y+animal.species.body.height*.6,z);
        }
        requestAnimationFrame(follow);
      }
      requestAnimationFrame(follow);
    },plan.goal);
  }
  const result=await event(finishKind,opening.revision);
  const completion=JSON.parse(result.outcome).completed;
  const finishProof=JSON.parse(result.request.evidence).proof;
  if(plan.found){
    assert.equal(finishProof.resourceId,plan.expected);
    assert.equal(finishProof.claim,report.newGathering.claim);
    assert.equal(finishProof.revision,report.newGathering.revision);
    assert.equal(finishProof.takenAt,JSON.parse(report.newGathering.request.evidence).time);
    assert.ok(finishProof.takenAt>completion.open.committedMs);
  }
  if(plan.hare){
    assert.equal(finishProof.grounded,true);
    assert.equal(finishProof.airborne,false);
    assert.deepEqual(finishProof.perch,plan.hare.perch);
  }
  if(plan.cavern)assert.deepEqual(finishProof.point,plan.cavern.point);
  if(plan.dungeon?.room)assert.deepEqual(finishProof.point,plan.dungeon.room);
  if(report.dungeonReward)assert.equal(finishProof.claim,report.dungeonReward.claim);
  if(plan.legs){
    const spans=finishProof.spans??[finishProof.span];
    assert.deepEqual(spans.map(({source})=>source),plan.legs.map(({from,to})=>from+':'+to));
    report.originalSpans=spans.length;
  }
  assert.equal(completion.open.revision,opening.revision);
  assert.equal(completion.finish.sourceRef,scenario.complete.sourceRef);
  assert.ok(completion.finish.committedMs-completion.open.committedMs<=scenario.durationMs);
  const generations=[frontierScenarioGeneration];
  if(plan.found)generations.push(gathering);
  if(plan.dungeon)generations.push(plan.sourceVersion);
  if(award){
    const badge=await waitReceipt(awards,row=>row.claim===award.id);
    assert.equal(JSON.parse(badge.outcome).revision,result.revision);
    generations.push(awards);
  }
  const snapshots=await Promise.all(generations.map(records));
  await reopen();
  await tap('Adventure Journal');
  await journal.getByRole('region',{name:'Frontier watches'}).getByRole('heading',{name:scenario.name,exact:true}).waitFor();
  if(award)await journal.getByRole('heading',{name:award.name,exact:true}).waitFor();
  assert.deepEqual(await Promise.all(generations.map(records)),snapshots);
  assert.equal(await page.evaluate(key=>localStorage.getItem(key),prior.key),prior.save);
  assert.deepEqual(report.errors,[]);
  Object.assign(report,{stage:'complete',pass:true,completion,proof:finishProof,
    badge:award?.id??null,exactOfflineRecovery:true,priorSavePreserved:true});
  console.log('Recovered',scenario.name,'and the original timed observations offline');
}catch(error){
  report.failure=error.message;
  report.observed=await page.evaluate(id=>({status:document.querySelector('#status')?.textContent,
    sky:document.querySelector('#scene')?.dataset.skyClockTime,pose:window.__mythwroughtTest?.m5ObservedPose(),
    animals:window.__mythwroughtTest?.frontierWildlife(id)??[]}),plan.goal).catch(()=>null);
  throw error;
}finally{
  await writeFile(process.env.FRONTIER_SCENARIO_REPORT,JSON.stringify(report,null,2)+'\n');
  await browser.close();
}
