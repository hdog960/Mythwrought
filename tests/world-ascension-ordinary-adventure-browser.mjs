import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {readFile,rename,writeFile} from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';
import {V8_STORAGE_PREFIX} from '../src/manual-biomes/mountain-v8-isolated-storage.mjs';
import {GAMEPLAY_DB,GAMEPLAY_STORE} from '../src/age-of-integration/gameplay-transactions.mjs';
import {DUNGEON_DEFEAT_SOURCE} from '../src/age-of-integration/dungeon-defeat-settlement.mjs';
import {NAVIGATION_LANDMARK_STORAGE_PREFIX} from '../src/navigation00/navigation-observation-catalog.mjs';
import {SELECTED_SEED_KEY,worldSlotKey} from '../src/seeds.mjs';
import {fightStockDungeonBoss} from './helpers/forgotten-depths-stock-boss.mjs';

const output=process.env.ALPHA_WA_ADVENTURE_REPORT;
assert.ok(output,'Set ALPHA_WA_ADVENTURE_REPORT');
const progressPath=process.env.ALPHA_WA_ADVENTURE_PROGRESS;
if(progressPath)assert.notEqual(progressPath,output);
const plan=new URL('../docs/developer-checkpoints/evidence/2026-12-12/v866-native-ordinary-adventure.json',import.meta.url);
const [{seed,generator,ingress,lowest,caves}]=JSON.parse(await readFile(plan,'utf8'));
assert.equal(caves.length,3);
const landingCoursePath=process.env.ALPHA_WA_DUNGEON_ROUTE;
const landingCourse=landingCoursePath?JSON.parse(await readFile(landingCoursePath,'utf8')):null;
const approachPath=process.env.ALPHA_WA_SURFACE_APPROACH;
const deeperPath=process.env.ALPHA_WA_DUNGEON_FIRST_HATCH;
const continuousDungeonWalk=Boolean(deeperPath)&&process.argv.includes('--continuous-dungeon-walk');
const defendOriginalEastPassage=process.argv.includes('--defend-original-e75');
if(defendOriginalEastPassage)assert.ok(continuousDungeonWalk,'Use the original third hatch fixture and continuous dungeon walking');
const e75ApproachPath=process.env.ALPHA_WA_E75_ROOM_APPROACH;
const e75Room=e75ApproachPath?JSON.parse(await readFile(e75ApproachPath,'utf8')):null;
if(e75Room){
  assert.ok(defendOriginalEastPassage&&e75Room.terrainExact&&e75Room.qualified?.witness.visible);
  assert.deepEqual([e75Room.seed,e75Room.generator],[seed,generator]);
  assert.ok(e75Room.qualified.witness.range<2.3&&e75Room.qualified.forward.ok&&e75Room.qualified.back.ok);
}
const defendUpper=process.argv.includes('--defend-original-upper-guards');
const upperBaselinePath=process.env.ALPHA_WA_UPPER_GUARD_BASELINE;
if(defendUpper)assert.ok(defendOriginalEastPassage&&e75Room&&upperBaselinePath,
  'Upper defense uses the exact original room approach and prior installed receipt baseline');
const upperBaselineBytes=defendUpper?await readFile(upperBaselinePath):null;
const upperBaseline=upperBaselineBytes?JSON.parse(upperBaselinePath.endsWith('.gz')?
  gunzipSync(upperBaselineBytes):upperBaselineBytes):null;
const dungeonGeneration='fd-v48-generated-site-r1';
const dungeonRecordKey=JSON.stringify(['world:'+seed,generator,dungeonGeneration]);
const secondLandingPath=process.env.ALPHA_WA_ORIGINAL_SECOND_LANDING;
const thirdLandingPath=process.env.ALPHA_WA_ORIGINAL_THIRD_LANDING;
const undefendedThirdLandingPath=process.env.ALPHA_WA_ORIGINAL_UNDEFENDED_THIRD_LANDING;
assert.ok([secondLandingPath,thirdLandingPath,undefendedThirdLandingPath].filter(Boolean).length<=1,
  'Choose one captured original landing');
const resumePath=secondLandingPath??thirdLandingPath??undefendedThirdLandingPath;
const resumeBytes=resumePath?await readFile(resumePath):null;
const resumeLanding=resumeBytes?JSON.parse(resumePath.endsWith('.gz')?gunzipSync(resumeBytes):resumeBytes):null;
const landingTargetRelease=process.env.ALPHA_WA_LANDING_TARGET_RELEASE;
if(landingTargetRelease)assert.ok(resumeLanding&&resumeLanding.release!==landingTargetRelease,
  'Use an authentic original capture from an earlier release');
if(resumeLanding){
  assert.ok(deeperPath,'Use the original course alongside its captured journal');
  if(undefendedThirdLandingPath)assert.ok(!defendOriginalEastPassage&&!defendUpper);
  else assert.ok(defendUpper,'The captured landing must retain the authentic upper defenses');
  const [room,revision]=secondLandingPath?['r2.0',20]:['r3.0',undefendedThirdLandingPath?25:28];
  assert.deepEqual([resumeLanding.stage,resumeLanding.revision,resumeLanding.seed,resumeLanding.generator],[room,revision,seed,generator]);
  const record=JSON.parse(resumeLanding.bytes);
  assert.deepEqual([record.revision,record.receipts,JSON.parse(record.state)],
    [resumeLanding.revision,resumeLanding.receipts,resumeLanding.state]);
  assert.equal(record.scope,dungeonRecordKey);
}
const puzzlePath=process.env.ALPHA_WA_DUNGEON_PUZZLE;
const fullDescent=landingCourse?.surface?landingCourse:null;
const stockDescent=process.argv.includes('--stock-spawn-to-oracle');
const spawnPath=process.env.ALPHA_WA_SPAWN_ROUTE;
assert.ok(!spawnPath||stockDescent,'Use the original spawn course with the stock descent');
assert.ok(stockDescent||[approachPath,landingCoursePath,deeperPath,puzzlePath].filter(Boolean).length<=1,
  'Choose one original route scope');
let stockSpawn;
if(stockDescent){
  assert.ok(continuousDungeonWalk&&fullDescent&&spawnPath&&!resumeLanding&&!approachPath&&!puzzlePath);
  stockSpawn=JSON.parse(await readFile(spawnPath,'utf8'));
  const {fixtureCells,routeSha256}=stockSpawn;
  assert.deepEqual([stockSpawn.seed,stockSpawn.generator,fixtureCells.at(-1)],
    [seed,generator,fullDescent.surface]);
  assert.equal(createHash('sha256').update(JSON.stringify(fixtureCells)).digest('hex'),routeSha256);
}
if(landingCourse)assert.deepEqual([landingCourse.seed,landingCourse.generator,
  landingCourse.route[fullDescent?.landingIndex??0]],[seed,generator,lowest]);
if(fullDescent){
  assert.deepEqual(fullDescent.route[0],fullDescent.surface);
  assert.deepEqual(fullDescent.route[fullDescent.firstDescentIndex],ingress.end);
}
const historical={select:SELECTED_SEED_KEY,key:worldSlotKey(179),raw:JSON.stringify({schema:1,seed:179,edits:[[42,64,-42,3]]})};
const {chromium}=createRequire(import.meta.url)('playwright');
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH});
const context=await browser.newContext({viewport:{width:932,height:430},isMobile:true,hasTouch:true});
const page=await context.newPage();
const report={seed,generator,lowest,...(fullDescent?{}:{ingress,caves}),errors:[],stage:'cache'};
const saveDungeonProgress=async (stage,record)=>{
  if(!progressPath)return;
  const {revision,receipts,decoded,bytes}=record;
  const health=await page.evaluate(()=>window.__mythwroughtTest.mobStatus().health);
  const milestone={seed,generator,release:report.release,stage,revision,health,receipts,state:decoded,bytes,
    scope:'Installed progress observed before the final cold recovery'};
  const temporary=progressPath+'.writing';
  await writeFile(temporary,JSON.stringify(milestone,null,2)+'\n');
  await rename(temporary,progressPath);
};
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
async function restoreInstalledLanding(launch,observer){
  assert.equal(report.release,landingTargetRelease??resumeLanding.release);
  if(landingTargetRelease)report.capturedLandingRelease=resumeLanding.release;
  report.stage='restore the exact original '+resumeLanding.stage+' journal while disconnected';
  const terrainKey=V8_STORAGE_PREFIX+worldSlotKey(seed);
  const terrain=await page.evaluate(key=>localStorage.getItem(key),terrainKey);
  await page.goto('about:blank');
  const location={name:V8_STORAGE_PREFIX+GAMEPLAY_DB,store:GAMEPLAY_STORE,
    key:dungeonRecordKey};
  await observer.evaluate(({name,store,key,bytes})=>new Promise((resolve,reject)=>{
    const opening=indexedDB.open(name,1);
    opening.onupgradeneeded=()=>opening.result.createObjectStore(store);
    opening.onerror=()=>reject(opening.error);
    opening.onsuccess=()=>{
      const db=opening.result;
      const tx=db.transaction(store,'readwrite',{durability:'strict'});
      const request=tx.objectStore(store).get(key);
      request.onsuccess=()=>{
        const value=request.result;
        if(value!==undefined&&JSON.parse(value)?.revision!==0){tx.abort();return;}
        tx.objectStore(store).put(bytes,key);
      };
      tx.oncomplete=()=>{db.close();resolve();};
      tx.onabort=()=>{db.close();reject(tx.error??Error('The captured landing could not be restored in a fresh practice world'));};
    };
  }),{...location,bytes:resumeLanding.bytes});
  assert.ok((await page.goto(launch,{waitUntil:'domcontentloaded'})).fromServiceWorker());
  await active();
  assert.equal(await read(dungeonGeneration),resumeLanding.bytes);
  assert.equal(await page.evaluate(key=>localStorage.getItem(key),terrainKey),terrain);
  assert.equal(await page.evaluate(()=>navigator.onLine),false);
}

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

async function walkGroundedCourse(route,{terminal=new Set(),boundedLegs=false,separateStops=false,
  timeoutPerBlock=0,saveProgress}={}){
  const points=[];
  let anchor=0;
  for(let index=1;index<route.length;index++){
    const point=route[index],prior=route[index-1],next=route[index+1];
    const fractional=!Number.isInteger(point[0])||!Number.isInteger(point[2]);
    const straight=next&&prior[1]===point[1]&&point[1]===next[1]&&
      [0,2].every(axis=>point[axis]-prior[axis]===next[axis]-point[axis]);
    if(!fractional&&straight&&!terminal.has(point.join(','))&&(!boundedLegs||index-anchor<12))continue;
    anchor=index;
    points.push({point,fractional});
  }
  const visited=[];
  const groups=continuousDungeonWalk&&boundedLegs&&!separateStops?[points]:points.map(point=>[point]);
  for(const group of groups){
    if(!group.length)continue;
    await page.evaluate(([x,,z])=>{
      document.activeElement?.blur();
      const game=window.__mythwroughtTest,p=game.m5ObservedPose();
      game.setOrientation(Math.atan2(x+.5-p.x,z+.5-p.z),0);
    },group[0].point);
    await page.keyboard.down('w');
    try{
      const result=await page.evaluate(({group,timeoutPerBlock})=>new Promise(resolve=>{
        const game=window.__mythwroughtTest;
        const reached=[];
        let index=0,start;
        let walking=true;
        const forward=next=>{
          if(next===walking)return;
          walking=next;
          document.dispatchEvent(new KeyboardEvent(next?'keydown':'keyup',{key:'w',code:'KeyW',bubbles:true}));
        };
        function sample(){
          const {point:[x,feet,z],fractional}=group[index];
          const pose=game.m5ObservedPose(), dx=x+.5-pose.x, dz=z+.5-pose.z;
          const distance=Math.hypot(dx,dz);
          start??={time:performance.now(),timeout:timeoutPerBlock?Math.max(24000,distance*timeoutPerBlock):
            distance>30?100000:24000};
          const trace=window.__alphaDescentTrace;
          if(trace){
            const scene=document.querySelector('#scene');
            const health=scene.dataset.mobHealth;
            const last=trace.samples.at(-1);
            if(!last||last.health!==health||Math.hypot(pose.x-last.pose.x,pose.z-last.pose.z)>4){
              trace.samples.push({target:[x,feet,z],pose,health,notice:document.querySelector('#status')?.textContent,
                label:document.querySelector('#targetInfo')?.textContent});
            }
          }
          if(pose.onGround&&!pose.creative&&Math.abs(pose.feet-feet)<.05&&
             distance<(fractional ? .045 : .12)){
            reached.push({point:[x,feet,z],stance:pose});
            index++;
            if(index===group.length){forward(false);resolve({reached});return;}
            start=undefined;
            const [nextX,,nextZ]=group[index].point;
            game.setOrientation(Math.atan2(nextX+.5-pose.x,nextZ+.5-pose.z),0);
            forward(true);
            requestAnimationFrame(sample);
            return;
          }
          if(performance.now()-start.time>start.timeout||feet<-27&&pose.feet>5&&distance>24){
            forward(false);
            resolve({reached,point:[x,feet,z],actual:pose});
            return;
          }
          const steering=fractional ? .03 : .085;
          if(distance>steering)game.setOrientation(Math.atan2(dx,dz),0);
          forward(distance>steering);
          requestAnimationFrame(sample);
        }
        sample();
      }),{group,timeoutPerBlock});
      if(result.point)throw Error('Original Survival route did not reach '+JSON.stringify({point:result.point,actual:result.actual}));
      visited.push(...result.reached);
    }finally{await page.keyboard.up('w');}
    if(saveProgress&&visited.length%24===0)await saveProgress(visited);
  }
  return visited;
}

async function walkLandingCourse(course,{boundedLegs=false,separateStops=false,timeoutPerBlock=0}={}){
  const {route,site,dungeon}=course;
  const identity=()=>page.evaluate(()=>window.__mythwroughtTest.forgottenDepthsSource());
  assert.deepEqual(await identity(),dungeon);
  const terminal=new Set([...site.approach,site.connection,dungeon.socket,dungeon.entrance,dungeon.hub].map(cell=>cell.join(',')));
  const visited=await walkGroundedCourse(route,{terminal,boundedLegs,separateStops,timeoutPerBlock});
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
async function walkOriginalSurfaceApproach(){
  const approach=JSON.parse(await readFile(approachPath,'utf8'));
  assert.deepEqual([approach.seed,approach.generator],[seed,generator]);
  const {fixtureCells}=approach;
  assert.deepEqual(fixtureCells[0],[0,6,0]);
  assert.deepEqual(fixtureCells.at(-1),[579,8,114]);
  const terrainKey=V8_STORAGE_PREFIX+worldSlotKey(seed);
  const terrainBefore=await page.evaluate(key=>localStorage.getItem(key),terrainKey);
  const currentPose=()=>page.evaluate(()=>window.__mythwroughtTest.m5ObservedPose());
  const startPose=await currentPose();
  assert.ok(startPose.onGround&&!startPose.creative);
  assert.ok(Math.hypot(startPose.x-.5,startPose.feet-6,startPose.z-.5)<.04,JSON.stringify(startPose));
  report.stage='walk the original surface approach from stock spawn';
  const visited=await walkGroundedCourse(fixtureCells,{boundedLegs:true});
  const endPose=await currentPose();
  assert.ok(endPose.onGround&&!endPose.creative);
  assert.ok(Math.hypot(endPose.x-579.5,endPose.feet-8,endPose.z-114.5)<.23);
  assert.equal(await page.evaluate(key=>localStorage.getItem(key),terrainKey),terrainBefore);
  assert.equal(await page.evaluate(key=>localStorage.getItem(key),historical.key),historical.raw);
  assert.equal(await page.evaluate(()=>navigator.onLine),false);
  assert.deepEqual(report.errors,[]);
  Object.assign(report,{stage:'complete',startPose,endPose,visited,routeSha256:approach.routeSha256,
    originalPositions:fixtureCells.length,ordinaryCreation:true,originDisconnected:true,terrainUnchanged:true,
    historicalPreserved:true});
}

async function walkOriginalFirstHatch(){
  const plan=JSON.parse(await readFile(deeperPath,'utf8'));
  assert.deepEqual([plan.seed,plan.generator],[seed,generator]);
  const approach=JSON.parse(await readFile(new URL(
    '../docs/developer-checkpoints/evidence/2026-12-12/v898-native-lowest-to-dungeon-hub.json',import.meta.url),'utf8'));
  assert.deepEqual(approach.dungeon,plan.dungeon);
  assert.deepEqual(approach.route[0],lowest);
  const terrainKey=V8_STORAGE_PREFIX+worldSlotKey(seed);
  const terrainBefore=await page.evaluate(key=>localStorage.getItem(key),terrainKey);
  let hub;
  let stockPrelude;
  if(stockDescent){
    assert.equal(plan.lowestArena?.plan?.roomId,'r5.6');
    assert.deepEqual(fullDescent.dungeon,plan.dungeon);
    assert.deepEqual(fullDescent.route.at(-1),plan.prelude[0].route[0]);
    stockPrelude=await runUnderworldPassage();
    hub=stockPrelude.reachedHub;
  }else if(!resumeLanding){
    report.stage='walk from the original lowest landing to the v48 dungeon hub';
    await place(lowest);
    hub=await walkLandingCourse(approach,{boundedLegs:true});
  }
  const questId='discovery:quest:forgotten-passages';
  const {key,prelude,stair,lower}=plan;
  const originalGateBlocks=(cells=key.gateCells)=>page.evaluate(points=>
    points.map(cell=>window.__mythwroughtTest.block(...cell)),cells);
  const openedGateBlocks=async (cells,closed)=>{
    await wait(({cells,closed})=>cells.every((cell,index)=>window.__mythwroughtTest.block(...cell)!==closed[index]),
      {cells,closed},30000);
    return originalGateBlocks(cells);
  };
  async function expectRecord(count){
    const deadline=Date.now()+30000;
    while(Date.now()<deadline){
      const bytes=await read(dungeonGeneration);
      const record=JSON.parse(bytes);
      if(record?.revision===count)return {bytes,...record,decoded:JSON.parse(record.state)};
      assert.ok((record?.revision??0)<count,'Unexpected original dungeon revision '+record?.revision);
      await page.waitForTimeout(150);
    }
    assert.fail('Missing original dungeon revision '+count);
  }
  report.dungeonQuest={hub,walked:[],approach:[],stair:[]};
  if(!resumeLanding){
    report.stage='accept Forgotten Passages at the original hub';
    await pause();
    await journalTap('Begin Forgotten Passages');
    await journalTap('Close');
  }
  let revision=resumeLanding?.revision??3;
  let current=await expectRecord(revision);
  if(!resumeLanding)assert.equal(current.receipts.at(-1).claim,questId);
  const seen=new Set(resumeLanding?current.decoded.dungeon.discovered:hub.rooms);
  async function observePassage(from,to,edge){
    if(seen.has(to))return;
    current=await expectRecord(++revision);
    const receipt=current.receipts.at(-1);
    assert.equal(receipt.request.attemptId,to);
    const observed=JSON.parse(receipt.outcome);
    assert.deepEqual([observed.fromRoom,observed.edgeId],[from,edge]);
    seen.add(to);
  }
  function liveGuard(id){
    return page.evaluate(id=>window.__mythwroughtTest.forgottenDepthsLiveEncounter(id),id);
  }
  async function aimGuardInReach(id,feet,timeout){
    return (await wait(({id,feet})=>{
      const game=window.__mythwroughtTest;
      const encounter=game.forgottenDepthsLiveEncounter(id), pose=game.m5ObservedPose();
      if(!encounter?.visible||!encounter.actor?.grounded||!pose.onGround||pose.creative||
         Math.abs(pose.feet-feet)>.05)return false;
      const {position:[x,y,z],height,health:actorHealth}=encounter.actor;
      const targetY=y+height*.58;
      const distance=Math.hypot(x-pose.x,targetY-(pose.feet+1.55),z-pose.z);
      const health=game.mobStatus().health;
      if(distance>2.3||distance<.1||health<=0)return false;
      game.aimAtStagedPoint(x,targetY,z);
      return {pose,actor:[x,y,z],actorHealth,health,distance};
    },{id,feet},timeout)).jsonValue();
  }
  const upperTargets=defendUpper?[
    {edge:'e12',room:'r0.10',member:0,health:74,firstX:845,lastX:852,afterOriginalRevision:7},
    {edge:'e15',room:'r0.12',member:2,health:24,firstX:875,lastX:881,afterOriginalRevision:8},
  ].map(target=>({...target,id:[plan.dungeon.id,plan.dungeon.graph,
    'encounter:'+target.room+':member:'+target.member].join('/')})):[];
  if(defendUpper){
    assert.equal(upperBaseline.stage,'r2.6:hollow-beast');
    assert.deepEqual([upperBaseline.seed,upperBaseline.generator,upperBaseline.revision],[seed,generator,21]);
    assert.equal(upperBaseline.receipts.at(-1).request.source,DUNGEON_DEFEAT_SOURCE);
    report.upperGuardDefense=[];
  }
  const shiftRevision=original=>original+upperTargets.filter(target=>target.afterOriginalRevision<original).length;
  function shiftOriginalReceipt(original){
    const revision=shiftRevision(original.revision);
    const outcome=JSON.parse(original.outcome);
    if(Number.isInteger(outcome.lastObjectiveRevision))outcome.lastObjectiveRevision=shiftRevision(outcome.lastObjectiveRevision);
    for(const field of ['keyReceiptId','receiptId']){
      const identity=outcome.receipt?.[field];
      if(typeof identity!=='string')continue;
      const match=/^gi2:(\d+)$/.exec(identity);
      assert.ok(match,identity);
      outcome.receipt[field]='gi2:'+shiftRevision(Number(match[1]));
    }
    return {...original,revision,request:{...original.request,expectedRevision:revision-1},outcome:JSON.stringify(outcome)};
  }
  function verifyUpperPrelude(originalCount,receipts=current.receipts){
    if(!defendUpper)return;
    const extras=upperTargets.map(({id})=>id);
    const added=receipts.filter(row=>row.request.source===DUNGEON_DEFEAT_SOURCE);
    assert.deepEqual(added.map(row=>row.request.attemptId),extras);
    assert.deepEqual(receipts.filter(row=>row.request.source!==DUNGEON_DEFEAT_SOURCE),
      upperBaseline.receipts.slice(0,originalCount).map(shiftOriginalReceipt));
  }
  async function defendUpperPassage(target,route){
    const first=route.findIndex(([x])=>x===target.firstX);
    const last=route.findIndex(([x])=>x===target.lastX);
    assert.ok(first>0&&last>first);
    const walked=await walkGroundedCourse(route.slice(0,first),{boundedLegs:true});
    const defense={id:target.id,room:target.room,approach:[],strikes:[]};
    report.upperGuardDefense.push(defense);
    report.stage='approach the original upper guard in '+target.room;
    let witness,index=first;
    while(index<=last){
      const leg=await walkGroundedCourse(route.slice(index-1,index+1),{boundedLegs:true});
      walked.push(...leg);
      defense.approach.push({point:route[index],actor:await liveGuard(target.id)});
      try{
        witness=await aimGuardInReach(target.id,route[index][1],index===last?2800:350);
        break;
      }catch(error){
        if(error.name!=='TimeoutError'||index===last)throw error;
        index++;
      }
    }
    assert.equal(witness.actorHealth,target.health);
    report.stage='defend against the original upper guard in '+target.room+' with stock Mine';
    const box=await page.locator('#dig').boundingBox();
    assert.ok(box&&box.width>0&&box.height>0);
    const count=Math.ceil(target.health/8);
    for(let hit=0;hit<count;hit++){
      const next=hit===0?witness:await aimGuardInReach(target.id,route[index][1],3200);
      const before=target.health-8*hit;
      const after=Math.max(0,before-8);
      assert.equal(next.actorHealth,before);
      await page.touchscreen.tap(box.x+box.width/2,box.y+box.height/2);
      const observed=await liveGuard(target.id);
      defense.strikes.push({...next,observedActorHealth:observed.actor?.health??null});
      if(after>0)assert.equal(observed.actor?.health,after);
      else if(observed.actor)assert.deepEqual([observed.actor.health,observed.actor.state],[0,'downed']);
    }
    const earlier=current;
    current=await expectRecord(++revision);
    assert.deepEqual(current.receipts.slice(0,-1),earlier.receipts);
    const receipt=current.receipts.at(-1),outcome=JSON.parse(receipt.outcome);
    assert.deepEqual([receipt.request.source,receipt.request.attemptId,outcome.kind,outcome.receipt.actorIds],
      [DUNGEON_DEFEAT_SOURCE,target.id,'dungeon-defeat',[target.id]]);
    assert.equal(receipt.revision,shiftRevision(target.afterOriginalRevision)+1);
    Object.assign(defense,{receipt,health:await page.evaluate(()=>window.__mythwroughtTest.mobStatus().health)});
    await saveDungeonProgress(target.room+':original-upper-guard',current);
    report.stage='finish original '+target.edge+' in Survival';
    return [...walked,...await walkGroundedCourse(route.slice(index),{boundedLegs:true})];
  }
  const progress=journal.getByText('Discover previously unrecorded rooms — 5/5',{exact:true});
  let opened,landing;
  const reopenedHatches=[];
  if(resumeLanding){
    const defeats=current.receipts.filter(row=>row.request.source===DUNGEON_DEFEAT_SOURCE).map(row=>row.request.attemptId);
    if(undefendedThirdLandingPath)assert.deepEqual(defeats,[]);
    else{
      verifyUpperPrelude(18,current.receipts.slice(0,20));
      assert.deepEqual(defeats,[...upperTargets.map(({id})=>id),...(thirdLandingPath?
        [[plan.dungeon.id,plan.dungeon.graph,'encounter:r2.6:member:0'].join('/')]:[])]);
    }
    const capturedHatches=secondLandingPath?[plan.secondHatch]:[plan.secondHatch,plan.thirdHatch];
    const prior=capturedHatches.at(-1);
    assert.equal(prior?.lower,resumeLanding.stage);
    assert.deepEqual(current.decoded.dungeon.openDoors,[key.gateId,...capturedHatches.map(({key})=>key.gateId)].sort());
    const point=prior.stair.route.at(-1);
    report.stage='start at the independently verified original '+prior.lower+' landing';
    await place(point);
    opened=await openedGateBlocks(key.gateCells,plan.closed);
    for(const hatch of capturedHatches){
      const cells=hatch.key.gateCells;
      reopenedHatches.push({id:hatch.key.gateId,cells,blocks:await openedGateBlocks(cells,hatch.closed)});
    }
    landing=JSON.parse(current.receipts.at(-1).outcome);
    assert.ok(landing.semanticId.endsWith('/'+prior.lower));
    assert.deepEqual([landing.fromRoom,landing.edgeId],[prior.key.upperRoom,prior.key.gateId]);
    assert.equal((await expectRecord(revision)).bytes,current.bytes);
    const initialHealth=await page.evaluate(()=>window.__mythwroughtTest.mobStatus().health);
    report.dungeonQuest.resumedLanding={point,initial:current.revision,initialHealth,
      openedHatches:[key.gateId,...reopenedHatches.map(({id})=>id)],originalReceiptBytesExact:true};
    assert.deepEqual(report.errors,[]);
    await saveDungeonProgress(prior.lower+':restored',current);
  }else{
    for(const {from,to,edge,route} of prelude){
      report.stage='walk the original '+edge+' passage to '+to;
      const target=upperTargets.find(row=>row.edge===edge&&row.room===from);
      const walked=target?await defendUpperPassage(target,route):await walkGroundedCourse(route,{boundedLegs:true});
      report.dungeonQuest.walked.push({from,to,edge,walked});
      await observePassage(from,to,edge);
      if(to===key.roomId){
        report.stage='take the original key at its authored station';
        await page.getByRole('button',{name:'Take dungeon key',exact:true}).tap();
        current=await expectRecord(++revision);
        const pickup=JSON.parse(current.receipts.at(-1).outcome);
        assert.equal(pickup.kind,'dungeon-key-claimed');
        assert.equal(pickup.receipt.keyId,key.keyId);
        report.dungeonQuest.pickup=pickup;
      }
    }
    assert.deepEqual(current.decoded.quest.seen,[...seen].slice(hub.rooms.length).map(room=>
      [plan.dungeon.id,plan.dungeon.graph,room].join('/')));
    await pause();
    await progress.waitFor({state:'visible'});
    await journalTap('Complete Forgotten Passages');
    await journal.getByText('completed',{exact:true}).waitFor({state:'visible'});
    await journalTap('Close');
    current=await expectRecord(++revision);
    assert.equal(current.receipts.at(-1).claim,questId+':complete');
    report.stage='reach the original closed hatch and open it with the collected key';
    report.dungeonQuest.approach=await walkGroundedCourse(plan.approach.route,{boundedLegs:true});
    assert.deepEqual(await originalGateBlocks(),plan.closed);
    await page.getByRole('button',{name:'Open stair hatch',exact:true}).tap();
    current=await expectRecord(++revision);
    const hatch=JSON.parse(current.receipts.at(-1).outcome);
    assert.equal(hatch.kind,'dungeon-stair-hatch-opened');
    assert.equal(hatch.receipt.keyReceiptId,report.dungeonQuest.pickup.receipt.receiptId);
    assert.equal(hatch.receipt.settledRevision,plan.dungeon.graph);
    report.dungeonQuest.hatch=hatch;
    opened=await openedGateBlocks(key.gateCells,plan.closed);
    report.stage='walk down the original first stair into '+lower;
    report.dungeonQuest.stair=await walkGroundedCourse(stair.route,{boundedLegs:true});
    current=await expectRecord(++revision);
    assert.deepEqual([current.decoded.quest.status,current.decoded.dungeon.openDoors],['completed',[key.gateId]]);
    landing=JSON.parse(current.receipts.at(-1).outcome);
    assert.ok(landing.semanticId.endsWith('/'+lower));
    assert.deepEqual([landing.fromRoom,landing.edgeId],[key.upperRoom,key.gateId]);

    await saveDungeonProgress(lower,current);
  }
  const first=current, firstRevision=revision;
  const second=plan.secondHatch;
  const third=plan.thirdHatch;
  const [fourth,fifth]=plan.remainingHatches??[];
  const crushing=plan.crushingCeiling;
  const combat=plan.lowestArenaCombat;
  assert.ok(!third || second && !crushing,'The third-hatch and Crushing Ceiling routes diverge at r2.0');
  if(defendOriginalEastPassage)assert.ok(third);
  assert.ok(!plan.remainingHatches || third && fourth && fifth && plan.remainingHatches.length===2,
    'Continue both lower hatches from the original third landing');
  seen.add(lower);
  const followingHatches=[
    {field:'secondHatch',ordinal:'second',next:second,receiptCount:6},
    {field:'thirdHatch',ordinal:'third',next:third,receiptCount:7},
    {field:'fourthHatch',ordinal:'fourth',next:fourth,receiptCount:10},
    {field:'fifthHatch',ordinal:'fifth',next:fifth,receiptCount:9},
  ].filter(({next},index)=>next&&index>=reopenedHatches.length);
  for(const {field,ordinal,next,receiptCount} of followingHatches){
    const hatchReport=report[field]={walked:[]};
    const nextKey=next.key, predecessor=current;
    for(const {from,to,edge,route} of next.course){
      report.stage='walk the original '+edge+' passage to '+to;
      let walked;
      if(defendOriginalEastPassage&&edge==='e75'&&to==='r2.6'){
        const stance=route.findIndex(([x,feet,z])=>x===878&&feet===-170&&z===159);
        assert.ok(stance>0);
        const approach=await walkGroundedCourse(route.slice(0,stance+1),{boundedLegs:true});
        await observePassage(from,to,edge);
        await saveDungeonProgress(to,current);
        const id=[plan.dungeon.id,plan.dungeon.graph,'encounter:r2.6:member:0'].join('/');
        const guard=()=>liveGuard(id);
        verifyUpperPrelude(20);
        report.stage='fight the original Hollow Beast on e75 with stock Mine';
        await wait(id=>{
          const current=window.__mythwroughtTest.forgottenDepthsLiveEncounter(id);
          return current?.visible&&current.actor?.grounded;
        },id,12000);
        const start=await guard();
        assert.equal(start.actor.health,74);
        const box=await page.locator('#dig').boundingBox();
        assert.ok(box&&box.width>0&&box.height>0);
        const defense=hatchReport.originalHollowBeast={id,start,hits:[],strikes:[]};
        const aimInReach=timeout=>aimGuardInReach(id,route[stance][1],timeout);
        let firstWitness, lastStance=stance;
        let enteredRoomRoute=null;
        try{
          firstWitness=await aimInReach(e75Room?350:12000);
        }catch(error){
          if(error.name!=='TimeoutError')throw error;
          defense.outOfReach=await guard();
          lastStance=stance+3;
          report.stage='advance to the original e75 center approach';
          approach.push(...await walkGroundedCourse(route.slice(stance,lastStance+1),{boundedLegs:true}));
          try{
            firstWitness=await aimInReach(e75Room?350:15000);
          }catch(centerError){
            if(!e75Room||centerError.name!=='TimeoutError')throw centerError;
            const original=e75Room.qualified.route;
            assert.deepEqual(original[0],route[lastStance]);
            report.stage='walk the original grounded r2.6 room approach';
            defense.roomApproach={before:await guard(),walked:[]};
            for(let index=1;index<original.length;index++){
              enteredRoomRoute=original.slice(0,index+1);
              defense.roomApproach.walked.push(...await walkGroundedCourse(original.slice(index-1,index+1),{boundedLegs:true}));
              try{
                firstWitness=await aimInReach(index+1===original.length?10000:350);
                break;
              }catch(roomError){
                if(roomError.name!=='TimeoutError'||index+1===original.length)throw roomError;
              }
            }
          }
        }
        report.stage='fight the original Hollow Beast on e75 with stock Mine';
        for(const remaining of [66,58,50,42,34,26,18,10,2,0]){
          const witness=remaining===66?firstWitness:await aimInReach(8000);
          assert.equal(witness.actorHealth,remaining===0?2:remaining+8);
          await page.touchscreen.tap(box.x+box.width/2,box.y+box.height/2);
          const updated=await guard();
          defense.strikes.push({...witness,observedActorHealth:updated.actor?.health??null});
          if(remaining>0)assert.equal(updated.actor.health,remaining);
          else if(updated.actor)assert.deepEqual([updated.actor.health,updated.actor.state],[0,'downed']);
          defense.hits.push(remaining);
        }
        const preceding=current;
        current=await expectRecord(++revision);
        assert.deepEqual(current.receipts.slice(0,-1),preceding.receipts);
        const receipt=current.receipts.at(-1),defeat=JSON.parse(receipt.outcome);
        assert.deepEqual([receipt.request.source,receipt.request.attemptId,defeat.kind,defeat.receipt.actorIds],
          [DUNGEON_DEFEAT_SOURCE,id,'dungeon-defeat',[id]]);
        Object.assign(defense,{receipt,defeat,health:await page.evaluate(()=>window.__mythwroughtTest.mobStatus().health)});
        await saveDungeonProgress(to+':hollow-beast',current);
        if(enteredRoomRoute){
          report.stage='walk from the original r2.6 strike position back to e75';
          defense.roomApproach.returned=await walkGroundedCourse(enteredRoomRoute.toReversed(),{boundedLegs:true});
        }
        report.stage='finish the original e75 passage in Survival';
        walked=[...approach,...await walkGroundedCourse(route.slice(lastStance),{boundedLegs:true})];
      }else walked=await walkGroundedCourse(route,{boundedLegs:true});
      hatchReport.walked.push({from,to,edge,walked});
      await observePassage(from,to,edge);
      if(to===nextKey.roomId){
        report.stage='take the original '+ordinal+' key in '+to;
        await page.getByRole('button',{name:'Take dungeon key',exact:true}).tap();
        current=await expectRecord(++revision);
        const pickup=JSON.parse(current.receipts.at(-1).outcome);
        assert.equal(pickup.kind,'dungeon-key-claimed');
        assert.equal(pickup.receipt.keyId,nextKey.keyId);
        hatchReport.pickup=pickup;
      }
    }
    report.stage='walk to and open the original '+ordinal+' stair hatch';
    hatchReport.approach=await walkGroundedCourse(next.approach.route,{boundedLegs:true});
    assert.deepEqual(await originalGateBlocks(nextKey.gateCells),next.closed);
    await page.getByRole('button',{name:'Open stair hatch',exact:true}).tap();
    current=await expectRecord(++revision);
    const outcome=JSON.parse(current.receipts.at(-1).outcome);
    assert.equal(outcome.kind,'dungeon-stair-hatch-opened');
    assert.equal(outcome.receipt.keyReceiptId,hatchReport.pickup.receipt.receiptId);
    assert.equal(outcome.receipt.settledRevision,plan.dungeon.graph);
    hatchReport.hatch=outcome;
    const nextOpened=await openedGateBlocks(nextKey.gateCells,next.closed);
    report.stage='walk into the original '+ordinal+' lower-floor landing';
    const nextStair=await walkGroundedCourse(next.stair.route,{boundedLegs:true});
    current=await expectRecord(++revision);
    assert.deepEqual([current.decoded.quest.status,current.decoded.dungeon.openDoors],
      ['completed',[...nextKey.prior,nextKey.gateId].sort()]);
    assert.deepEqual(current.receipts.slice(0,predecessor.revision),predecessor.receipts);
    const arrived=JSON.parse(current.receipts.at(-1).outcome);
    assert.ok(arrived.semanticId.endsWith('/'+next.lower));
    assert.deepEqual([arrived.fromRoom,arrived.edgeId],[nextKey.upperRoom,nextKey.gateId]);
    assert.equal(revision-predecessor.revision,receiptCount+(hatchReport.originalHollowBeast?1:0));
    seen.add(next.lower);
    Object.assign(hatchReport,{opened:nextOpened,landing:arrived,stair:nextStair,
      originalReceiptsPreserved:true,receipts:current.receipts.slice(predecessor.revision),revision});
    await saveDungeonProgress(next.lower,current);
    if(next===second&&(third||crushing)){
      const previous=JSON.parse(await readFile(new URL(
        '../docs/developer-checkpoints/evidence/2026-12-12/v918-underworld-second-hatch.json',import.meta.url),'utf8'));
      if(defendUpper)verifyUpperPrelude(previous.installed.revision);
      else {
        assert.equal(current.revision,previous.installed.revision);
        assert.deepEqual(hatchReport.receipts,previous.installed.receipts);
      }
    }
  }
  if(crushing){
    assert.ok(second);
    const {spec,passage,center}=crushing;
    const span=route=>walkGroundedCourse(route,{boundedLegs:true});
    const trap=phase=>page.waitForFunction(({id,phase})=>{
      const state=window.__mythwroughtTest.forgottenDepthsTrap();
      if(state?.id!==id || state.phase!==phase || phase==='active'&&!state.exposure.length)return null;
      const vertices=Number(document.querySelector('#scene').dataset.dungeonTrapVertices);
      if((phase==='warning'||phase==='active')?!(vertices>0):vertices!==0)return null;
      return { ...state,vertices };
    },{id:spec.id,phase},{timeout:45000}).then(handle=>handle.jsonValue());
    const health=()=>page.evaluate(()=>window.__mythwroughtTest.mobStatus()?.health);
    report.stage='return up e80 and walk e38 to the original Crushing Ceiling';
    const returnStair=await span(second.stair.route.toReversed());
    const upperRoom=await span(second.approach.route.toReversed());
    const approach=await span(crushing.approach.route);
    const predecessor=current;
    current=await expectRecord(++revision);
    assert.deepEqual(current.receipts.slice(0,-1),predecessor.receipts);
    const roomReceipt=current.receipts.at(-1);
    assert.ok(roomReceipt.claim.endsWith('/'+spec.roomId));
    const {fromRoom,edgeId}=JSON.parse(roomReceipt.outcome);
    assert.deepEqual([fromRoom,edgeId],[passage.from,passage.id]);
    const ready=await trap('ready');
    assert.deepEqual(ready,{id:spec.id,family:spec.family,phase:'ready',cycle:0,exposure:[],vertices:0});
    const healthBefore=await health();
    assert.ok(Number.isFinite(healthBefore)&&healthBefore>13);
    report.crushingCeiling={returnStair,upperRoom,approach,roomReceipt,ready,healthBefore};

    report.stage='take the original Crushing Ceiling warning and strike in Survival';
    const [entered,warning,exposed]=await Promise.all([span(crushing.trigger.route),trap('warning'),trap('active')]);
    assert.equal(warning.cycle,1);
    assert.ok(warning.vertices>0);
    assert.deepEqual(warning.exposure,[]);
    assert.equal(exposed.cycle,1);
    assert.ok(exposed.vertices>0);
    assert.ok(exposed.exposure.every(cell=>cell[0]===center[0]&&spec.path.some(point=>
      point.every((coordinate,axis)=>coordinate===cell[axis]))));
    const healthAfter=healthBefore-13;
    await page.getByText('The crushing ceiling hit you',{exact:true}).waitFor({timeout:30000});
    assert.equal(await health(),healthAfter);
    const cooldown=await trap('cooldown');
    assert.equal(cooldown.cycle,1);
    assert.equal(cooldown.vertices,0);
    assert.equal(await health(),healthAfter);
    assert.equal(await page.evaluate(()=>document.querySelector('#scene').getContext('webgl2').getError()),0);
    Object.assign(report.crushingCeiling,{entered,warning,exposed,cooldown,healthAfter,revision});
  }
  if(combat){
    assert.ok(fifth&&!crushing);
    const {approach,passage,plan:arena}=plan.lowestArena;
    const {strikeCourse,rewardCourse,rewardSite}=combat;
    const item='artifice:material:oracle-lens';
    const span=route=>walkGroundedCourse(route,{boundedLegs:true});
    report.stage='walk through e140 into the original Shattered Oracle arena';
    const walked=await span(approach.route);
    const previous=current;
    current=await expectRecord(++revision);
    assert.deepEqual(current.receipts.slice(0,-1),previous.receipts);
    const roomReceipt=current.receipts.at(-1);
    const arrival=JSON.parse(roomReceipt.outcome);
    assert.deepEqual([roomReceipt.request.attemptId,arrival.fromRoom,arrival.edgeId],
      [arena.roomId,fifth.lower,passage]);
    report.lowestArena={walked,roomReceipt,arrival};
    await saveDungeonProgress(arena.roomId,current);
    report.stage='fight the original lowest Shattered Oracle with stock Mine';
    const fight=await fightStockDungeonBoss(page,{name:arena.type.name,phases:arena.type.moves.map(move=>move.name),
      walkToStrike:()=>span(strikeCourse.route)});
    assert.deepEqual([fight.id,fight.encounterId],[arena.actorId,arena.id]);
    report.lowestArena.fight=fight;
    const entered=current;
    current=await expectRecord(++revision);
    assert.deepEqual(current.receipts.slice(0,-1),entered.receipts);
    const defeat=JSON.parse(current.receipts.at(-1).outcome);
    assert.equal(defeat.kind,'dungeon-defeat');
    assert.deepEqual(defeat.receipt.actorIds,[arena.actorId]);
    assert.deepEqual(current.decoded.dungeon.defeatedBosses,[arena.id]);
    assert.equal(current.decoded.inventory,undefined);
    report.lowestArena.defeat=defeat;
    await saveDungeonProgress(arena.id,current);

    report.stage='walk to the original reward and settle one Oracle Lens with stock Place';
    const rewardWalk=await span(rewardCourse.route);
    await wait(claim=>window.__mythwroughtTest.forgottenDepthsReward()?.site.claimId===claim,rewardSite.claimId,60000);
    await page.locator('#place').tap();
    const defeated=current;
    current=await expectRecord(++revision);
    assert.deepEqual(current.receipts.slice(0,-1),defeated.receipts);
    const claim=current.receipts.at(-1);
    assert.equal(claim.claim,rewardSite.claimId);
    assert.deepEqual(JSON.parse(claim.outcome).awards,[{itemId:item,quantity:1}]);
    assert.deepEqual(current.decoded.inventory.stock,{[item]:1});
    await page.locator('#place').tap();
    assert.equal(await page.evaluate(()=>window.__mythwroughtTest.forgottenDepthsReward()),null);
    assert.equal((await expectRecord(revision)).bytes,current.bytes);
    Object.assign(report.lowestArena,{rewardWalk,claim,revision});
    await saveDungeonProgress(rewardSite.id,current);
  }
  report.stage='cold recover the original journal and opened stairs offline';
  assert.ok((await page.reload({waitUntil:'domcontentloaded'})).fromServiceWorker());
  await active();
  assert.equal(await page.evaluate(()=>navigator.onLine),false);
  assert.equal((await expectRecord(revision)).bytes,current.bytes);
  await wait(({opened,cells})=>opened.every((block,index)=>block===window.__mythwroughtTest.block(...cells[index])),
    {opened,cells:key.gateCells},30000);
  for(const {blocks,cells} of reopenedHatches){
    await wait(({blocks,cells})=>blocks.every((block,index)=>block===window.__mythwroughtTest.block(...cells[index])),
      {blocks,cells},30000);
  }
  for(const {field,next} of followingHatches){
    await wait(({blocks,cells})=>blocks.every((block,index)=>block===window.__mythwroughtTest.block(...cells[index])),
      {blocks:report[field].opened,cells:next.key.gateCells},30000);
    report[field].exactOfflineReceiptsAndGates=true;
  }
  if(crushing){
    assert.equal(await page.evaluate(()=>window.__mythwroughtTest.forgottenDepthsTrap()),null);
    report.crushingCeiling.exactOfflineDungeonReceipts=true;
    report.crushingCeiling.noTrapReplayAtSpawn=true;
  }
  await pause();
  await progress.waitFor({state:'visible'});
  await journal.getByText('completed',{exact:true}).waitFor({state:'visible'});
  assert.equal(await journal.getByRole('button',{name:'Complete Forgotten Passages',exact:true}).count(),0);
  if(combat){
    const {actorId,id}=plan.lowestArena.plan;
    assert.equal(await page.evaluate(({actorId,id})=>window.__mythwroughtTest.forgottenDepthsEncounterTerminal(actorId,id),
      {actorId,id}),true);
    await journalTap('Close');
    await page.locator('#menu').tap();
    if(!await page.locator('#advancedMenu').evaluate(menu=>menu.open))await page.locator('#advancedMenu > summary').tap();
    const lens=page.locator('[aria-label="Dungeon inventory"] li').filter({hasText:'1 × Oracle Lens'});
    await lens.waitFor();
    await lens.locator('img').evaluate(image=>image.decode());
    assert.equal(await lens.locator('button').count(),0);
    report.lowestArena.exactColdRewardAndTerminal=true;
  }
  assert.equal(await page.evaluate(key=>localStorage.getItem(key),terrainKey),terrainBefore);
  if(stockPrelude){
    const {before,landingSlot,landingBefore}=stockPrelude;
    assert.deepEqual(await receiptCount(before.revision),before);
    assert.equal(await page.evaluate(key=>localStorage.getItem(key),landingSlot),landingBefore);
    assert.equal(report.lowestArena?.exactColdRewardAndTerminal,true);
    report.spawnApproach.stockSpawnThroughOracleAndColdRecovery=true;
  }
  assert.equal(await page.evaluate(key=>localStorage.getItem(key),historical.key),historical.raw);
  assert.deepEqual(report.errors,[]);
  Object.assign(report.dungeonQuest,{stage:'complete',exactOfflineReceipts:true,exactTerrainAndPriorSave:true,
    landing,opened,receipts:first.receipts,stagedAtLowestLanding:!resumeLanding&&!stockDescent,revision:firstRevision});
  report.stage='complete';
}

async function solveOriginalWeightedPuzzle(){
  const plan=JSON.parse(await readFile(puzzlePath,'utf8'));
  assert.deepEqual([plan.seed,plan.generator],[seed,generator]);
  const approach=JSON.parse(await readFile(new URL(
    '../docs/developer-checkpoints/evidence/2026-12-12/v898-native-lowest-to-dungeon-hub.json',import.meta.url),'utf8'));
  assert.deepEqual(approach.dungeon,plan.dungeon);
  const socketIndex=approach.route.findIndex(cell=>cell.join(',')===plan.dungeon.socket.join(','));
  assert.ok(socketIndex>0);
  const incoming=approach.route.slice(socketIndex-1);
  const terrainKey=V8_STORAGE_PREFIX+worldSlotKey(seed);
  const original=await page.evaluate(key=>localStorage.getItem(key),terrainKey);
  report.stage='enter the original v48 dungeon and walk to the weighted-pedestal room';
  await place(incoming[0]);
  const hub=await walkLandingCourse({...approach,route:incoming});
  const [leg]=plan.prelude;
  const walked=await walkGroundedCourse(leg.route,{boundedLegs:true});
  const current=async predicate=>{
    const end=Date.now()+30000;
    while(Date.now()<end){
      const bytes=await read(dungeonGeneration);
      const record=JSON.parse(bytes);
      if(record&&predicate(record))return {bytes,record};
      await page.waitForTimeout(150);
    }
    assert.fail('Missing original puzzle state');
  };
  const {center,visits,spec}=plan.puzzle;
  const discovered=await current(record=>record.receipts.at(-1)?.request.attemptId===spec.roomId);
  const entryReceipt=JSON.parse(discovered.record.receipts.at(-1).outcome);
  assert.deepEqual([entryReceipt.fromRoom,entryReceipt.edgeId],[leg.from,leg.edge]);
  const clueRows=[];
  report.puzzle={hub:{connectorStart:incoming[0],entrance:plan.dungeon.entrance,visited:hub.visited},
    walked,entryReceipt,clueRows,weights:[]};
  for(const {station,clue,readClue} of visits){
    report.stage='read the original pedestal clue '+station.id;
    await walkGroundedCourse(readClue.route);
    const message=clue.title+' · '+clue.clue;
    await page.getByText(message,{exact:true}).waitFor({state:'visible'});
    clueRows.push({station:station.id,message});
    await walkGroundedCourse(readClue.route.toReversed());
  }
  const use=page.getByRole('button',{name:'Use dungeon station',exact:true});
  await use.tap();
  await page.getByText('Dungeon station did not change',{exact:true}).waitFor({state:'visible'});
  assert.equal(await read(dungeonGeneration),discovered.bytes);
  report.puzzle.emptyRefused=true;
  await page.getByRole('button',{name:'Stone',exact:true}).tap();
  for(const {station,placeWeight} of visits.filter(row=>row.offering)){
    report.stage='place a native stone weight on the original '+station.id+' pedestal';
    await walkGroundedCourse(placeWeight.route);
    await page.evaluate(([x,y,z])=>window.__mythwroughtTest.aimAtStagedPoint(x+.5,y-.10,z+.5),station.cell);
    await wait(cell=>document.querySelector('#scene').dataset.targetPlace===cell.join(','),station.cell,25000);
    await page.getByRole('button',{name:'Place selected block',exact:true}).tap();
    await wait(cell=>window.__mythwroughtTest.block(...cell)===3,station.cell,15000);
    report.puzzle.weights.push(station.cell);
    await walkGroundedCourse(placeWeight.route.toReversed());
  }
  report.stage='verify the native weighted puzzle solution';
  await use.tap();
  const solved=await current(record=>record.receipts.at(-1)?.request.attemptId===spec.id+'/1');
  assert.equal(solved.record.revision,discovered.record.revision+1);
  const receipt=solved.record.receipts.at(-1),outcome=JSON.parse(receipt.outcome);
  assert.equal(outcome.kind,'dungeon-puzzle-solved');
  assert.equal(outcome.receipt.puzzleId,spec.id);
  assert.deepEqual(outcome.progress,plan.puzzle.nativeProjectedWeights);
  assert.deepEqual(JSON.parse(solved.record.state).dungeon.solvedPuzzles,[spec.id]);
  await use.waitFor({state:'hidden'});
  await page.locator('#menu').tap();
  const advanced=page.locator('#advancedMenu');
  if(await advanced.getAttribute('open')===null)await advanced.locator('summary').tap();
  await page.locator('#save').tap();
  const terrain=await page.evaluate(key=>localStorage.getItem(key),terrainKey);
  const {edits}=JSON.parse(terrain);
  const preexisting=original===null?[]:JSON.parse(original).edits;
  assert.deepEqual(edits.map(row=>row.slice(0,4)).sort(),[...preexisting,...report.puzzle.weights.map(cell=>[...cell,3])].sort());
  report.stage='cold recover the exact puzzle and the two original weights';
  assert.ok((await page.reload({waitUntil:'domcontentloaded'})).fromServiceWorker());
  await active();
  await current(record=>record.receipts.at(-1)?.request.attemptId===spec.id+'/1');
  assert.equal(await read(dungeonGeneration),solved.bytes);
  const allWeights=await page.evaluate(stations=>stations.map(({cell})=>window.__mythwroughtTest.block(...cell)),spec.stations);
  assert.deepEqual(allWeights,visits.map(({offering})=>offering?3:0));
  assert.equal(await page.evaluate(key=>localStorage.getItem(key),terrainKey),terrain);
  assert.equal(await page.evaluate(key=>localStorage.getItem(key),historical.key),historical.raw);
  assert.equal(await page.evaluate(()=>navigator.onLine),false);
  assert.deepEqual(report.errors,[]);
  Object.assign(report.puzzle,{spec:spec.id,nativeCenter:center,receipt,revision:solved.record.revision,
    exactColdPuzzleAndWeights:true,exactHistoricalSave:true,stagedOnOriginalConnector:true});
  report.stage='complete';
}

async function runUnderworldPassage(){
  report.stage='first descent';
  await pause();
  await journalTap('Begin First Descent');
  await receiptCount(1);
  await journalTap('Close');
  const terrainKey=V8_STORAGE_PREFIX+worldSlotKey(seed);
  const terrainBefore=await page.evaluate(key=>localStorage.getItem(key),terrainKey);
  const movement={boundedLegs:true,separateStops:stockDescent};
  const saveApproach=async ()=>{
    const temporary=output+'.walking';
    await writeFile(temporary,JSON.stringify(report,null,2)+'\n');
    await rename(temporary,output);
  };
  if(fullDescent){
    const {route,firstDescentIndex,passageCells}=fullDescent;
    if(stockDescent){
      report.stage='walk from the stock spawn to the original surface entrance';
      const {spawn,fixtureCells,routeSha256,requiredStops=[]}=stockSpawn;
      const current=()=>page.evaluate(()=>window.__mythwroughtTest.m5ObservedPose());
      const initial=await current();
      assert.ok(initial.onGround&&!initial.creative&&
        Math.hypot(initial.x-spawn.x,initial.feet-spawn.feet,initial.z-spawn.z)<.05);
      report.spawnApproach={initial,visited:[],routeSha256,nativePositions:fixtureCells.length};
      await saveApproach();
      report.spawnApproach.visited=await walkGroundedCourse(fixtureCells,{...movement,
        terminal:new Set(requiredStops.map(point=>point.join(','))),
        async saveProgress(visited){report.spawnApproach.visited=visited;await saveApproach();}});
      report.spawnApproach.entrance=await current();
      await saveApproach();
    }else await place(route[0]);
    const visited=await walkGroundedCourse(route.slice(0,firstDescentIndex+1),{
      terminal:new Set(passageCells.map(cell=>cell.join(','))),...movement,
    });
    report.surface={begin:route[0],toFirstDescent:visited,detour:fullDescent.detour};
  }else await walk(ingress.start,ingress.end);
  const descent=await receiptCount(2);
  const observation=JSON.parse(descent.state).observation;
  if(fullDescent){
    assert.ok(fullDescent.passageCells.some(cell=>cell.every((value,axis)=>value===observation.cell[axis])));
    report.surface.firstDescentObservation=observation.cell;
  }else assert.deepEqual(observation.cell,ingress.end);
  await pause();
  await journalTap('Complete First Descent');
  let before=await receiptCount(3);
  if(fullDescent){
    await journalTap('Close');
    const {route,firstDescentIndex,landingIndex}=fullDescent;
    report.stage='walk the selected original descent from First Descent to the lowest landing';
    report.surface.toLowest=await walkGroundedCourse(route.slice(firstDescentIndex,landingIndex+1),movement);
  }else{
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
    before=await receiptCount(8);
    await journalTap('Close');
  }
  report.stage='lowest landing';
  if(!fullDescent)await place(lowest);
  const landingSlot=V8_STORAGE_PREFIX+NAVIGATION_LANDMARK_STORAGE_PREFIX+seed;
  await wait(key=>JSON.parse(localStorage.getItem(key))?.marks.some(mark=>mark.id==='underworld-lowest'),
    landingSlot,30000);
  const landingBefore=await page.evaluate(key=>localStorage.getItem(key),landingSlot);
  let reachedHub=null;
  if(landingCourse){
    report.stage='walk continuously from the original lowest landing to the mounted dungeon hub';
    const course=fullDescent?{...fullDescent,route:fullDescent.route.slice(fullDescent.landingIndex)}:landingCourse;
    reachedHub=await walkLandingCourse(course,stockDescent?{...movement,timeoutPerBlock:5500}:undefined);
    assert.deepEqual(await receiptCount(before.revision),before);
  }
  if(stockDescent){
    assert.ok(reachedHub&&landingBefore);
    assert.equal(await page.evaluate(key=>localStorage.getItem(key),terrainKey),terrainBefore);
    report.hub={...reachedHub,ordinarySpawn:true,terrainSaveExact:true,firstDescentReceiptCount:before.revision};
    await saveApproach();
    return {reachedHub,before,landingSlot,landingBefore};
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
  assert.match(await journal.innerText(),fullDescent?/First Descent/:/Cave Surveyor/);
  assert.deepEqual(await receiptCount(before.revision),before);
  assert.equal(await page.evaluate(key=>localStorage.getItem(key),landingSlot),landingBefore);
  if(reachedHub){
    assert.equal(await read(dungeonGeneration),reachedHub.receiptBytes);
    assert.deepEqual(await page.evaluate(()=>window.__mythwroughtTest.forgottenDepthsSource()),reachedHub.dungeon);
    assert.equal(await page.evaluate(key=>localStorage.getItem(key),terrainKey),terrainBefore);
    report.hub={...reachedHub,originalPositions:landingCourse.route.length-(fullDescent?.landingIndex??0),
      coldDungeonReceiptsExact:true,terrainSaveExact:true};
    if(fullDescent)Object.assign(report.surface,{nativePositions:fullDescent.route.length,stagedSurfaceStartOnly:true,
      fullRouteContinuous:true,exactOfflineRecovery:true});
  }
  assert.equal(await page.evaluate(key=>localStorage.getItem(key),historical.key),historical.raw);
  assert.deepEqual(report.errors,[]);
  Object.assign(report,{stage:'complete',receipts:before.receipts.map(({revision,claim})=>({revision,claim})),
    ordinaryCreation:true,originDisconnected:true,coldReceiptsExact:true,coldLandingMarkerExact:true,historicalPreserved:true});
}

page.on('pageerror',error=>report.errors.push(error.message));
page.on('dialog',dialog=>dialog.accept());
try {
  await page.addInitScript(({select,key,raw})=>{
    if(location.origin==='null'||localStorage.getItem(select)!==null)return;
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
  let landingObserver;
  if(resumeLanding){
    landingObserver=await context.newPage();
    const icon=await landingObserver.goto(new URL('assets/icon.svg',launch).href,{waitUntil:'domcontentloaded'});
    assert.ok(icon?.ok());
    assert.equal(await landingObserver.evaluate(()=>document.documentElement.localName),'svg');
    await page.bringToFront();
  }
  await context.setOffline(true);
  report.stage='ordinary v48 creation';
  await page.locator('#menu').tap();
  await page.locator('#seedInput').fill(String(seed));
  await page.locator('#switchWorld').tap();
  await active();
  assert.equal(await page.evaluate(()=>navigator.onLine),false);
  if(resumeLanding){
    await restoreInstalledLanding(launch,landingObserver);
    await landingObserver.close();
  }
  await page.evaluate(()=>{
    const trace={messages:[],samples:[]};
    window.__alphaDescentTrace=trace;
    const status=document.querySelector('#status');
    new MutationObserver(()=>{
      trace.messages.push({status:status.textContent,pose:window.__mythwroughtTest.m5ObservedPose(),
        health:document.querySelector('#scene').dataset.mobHealth});
    }).observe(status,{childList:true,subtree:true,characterData:true});
  });
  if(approachPath)await walkOriginalSurfaceApproach();
  else if(deeperPath)await walkOriginalFirstHatch();
  else if(puzzlePath)await solveOriginalWeightedPuzzle();
  else await runUnderworldPassage();
} catch(error) {
  report.failure=String(error);
  report.trace=await page.evaluate(()=>window.__alphaDescentTrace).catch(()=>null);
  throw error;
} finally {
  await writeFile(output,JSON.stringify(report,null,2)+'\n');
  await browser.close();
}
console.log(JSON.stringify(report));
