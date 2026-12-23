import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {mkdir,readFile,rename,writeFile} from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';
import {V8_STORAGE_PREFIX} from '../src/manual-biomes/mountain-v8-isolated-storage.mjs';
import {GAMEPLAY_DB,GAMEPLAY_STORE} from '../src/age-of-integration/gameplay-transactions.mjs';
import {NAVIGATION_LANDMARK_STORAGE_PREFIX} from '../src/navigation00/navigation-observation-catalog.mjs';
import {SELECTED_SEED_KEY,worldSlotKey} from '../src/seeds.mjs';
import {GENERATED_AETHERWILDS_GATEWAY_SEED} from '../src/world-ascension/aetherwilds-gateway.mjs';
import {verifyLinkedMimicLedger} from './helpers/linked-mimic-receipts.mjs';

const linkedMimicPreflight=process.argv.includes('--linked-mimic-preflight');
const linkedMimic=linkedMimicPreflight||process.argv.includes('--linked-mimic');
const output=process.env.ALPHA_WA_ADVENTURE_REPORT;
if(!linkedMimicPreflight)assert.ok(output,'Set ALPHA_WA_ADVENTURE_REPORT');
const adventureOrigin=process.env.VEILREACH_ORIGIN??'http://127.0.0.1:4331/';
const plan=new URL('../docs/developer-checkpoints/evidence/2026-12-12/v866-native-ordinary-adventure.json',import.meta.url);
const [ordinary]=JSON.parse(await readFile(plan,'utf8'));
const {ingress,caves}=ordinary;
assert.equal(caves.length,3);
const landingCoursePath=process.env.ALPHA_WA_DUNGEON_ROUTE;
async function readCourse(path){
  if(!path)return null;
  const bytes=await readFile(path);
  return JSON.parse(path.endsWith('.gz')?gunzipSync(bytes):bytes);
}
const landingCourse=await readCourse(landingCoursePath);
const approachPath=process.env.ALPHA_WA_SURFACE_APPROACH;
const deeperPath=process.env.ALPHA_WA_DUNGEON_FIRST_HATCH;
const puzzlePath=process.env.ALPHA_WA_DUNGEON_PUZZLE;
const rotatedSwitch=process.argv.includes('--rotated-switch-secret');
assert.ok([approachPath,landingCoursePath,deeperPath,puzzlePath,rotatedSwitch].filter(Boolean).length<=1,'Choose one original route scope');
if(rotatedSwitch)assert.ok(!['--cold-at-original-secret','--defend-original-e7','--dial-first','--read-stations-in-action-order']
  .some(flag=>process.argv.includes(flag)),'Use the exact rotated switch scope without older station options');
const rotatedPuzzle=rotatedSwitch?await (await import('./helpers/rotated-dungeon-puzzle.mjs')).prepareRotatedSwitchCourse():null;
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const landingOnly=process.argv.includes('--landing-to-hub-only');
const rotatedSurface=process.argv.includes('--rotated-surface-to-hub');
const mineOriginalScenery=process.argv.includes('--mine-original-scenery');
const fullDescent=landingCourse?.surface?landingCourse:null;
const spawnPath=process.env.ALPHA_WA_SPAWN_ROUTE;
const spawnCourse=await readCourse(spawnPath);
const mimicCourse=await readCourse(process.env.ALPHA_WA_MIMIC_COURSE);
if(spawnCourse){
  assert.ok(rotatedSurface&&fullDescent,'The original spawn prefix belongs to the complete rotated route');
  assert.deepEqual([spawnCourse.seed,spawnCourse.generator,spawnCourse.fixtureCells.at(-1)],
    [fullDescent.seed,fullDescent.generator,fullDescent.surface]);
}
let mimicStage;
let mimicKeyCourse;
if(linkedMimic){
  assert.ok(mimicCourse,'The linked encounter requires the exact source-to-bridge course');
  const receipt=await readFile(new URL('../docs/developer-checkpoints/evidence/2026-12-16/business-v1260-linked-mimic-k0-native-continuation.json',import.meta.url));
  assert.equal(sha(receipt),'637befc5d520b54232950fc5f6499d8799154b16e27613965f874bd3780f3cc1');
  mimicKeyCourse=JSON.parse(receipt);
  assert.deepEqual([mimicKeyCourse.seed,mimicKeyCourse.generator,mimicKeyCourse.courseSha256],
    [mimicCourse.seed,mimicCourse.generator,mimicCourse.courseSha256]);
}
if(mimicCourse){
  assert.ok(spawnCourse&&rotatedSurface&&!mineOriginalScenery);
  const {seed,generator,dungeon,originalRoom,result,courseSha256}=mimicCourse;
  assert.deepEqual([seed,generator,dungeon.graph,originalRoom,result.bridge.roomId,result.revision],
    [30248,spawnCourse.generator,'fd1:3108ee8d7a856891','r1.15','r1.15',15]);
  assert.equal(courseSha256,'c6d90b00586f6c52c4cbfb899091849c4344b89a725de34cb99c22575c1193cc');
  assert.equal(sha(JSON.stringify(result.course)),courseSha256);
  if(!linkedMimicPreflight){
    const release=process.env.ALPHA_WA_EXPECTED_RELEASE;
    const manifestSha256=process.env.ALPHA_WA_EXPECTED_MANIFEST_SHA256;
    assert.ok(release&&/^[a-f0-9]{64}$/.test(manifestSha256??''));
    const response=await fetch(new URL('nonblock-stage-assets.json',adventureOrigin),{signal:AbortSignal.timeout(15000)});
    assert.ok(response.ok);
    const bytes=Buffer.from(await response.arrayBuffer());
    assert.equal(sha(bytes),manifestSha256);
    mimicStage={release,manifestSha256,version:JSON.parse(bytes).version};
  }
}
if(landingOnly)assert.ok(landingCourse?.saveUnchanged&&!fullDescent&&landingCourse.forward?.ok&&landingCourse.reverse?.ok);
if(rotatedSurface){
  assert.ok(fullDescent?.saveUnchanged&&fullDescent.mountedScenery?.forward.ok&&fullDescent.mountedScenery?.reverse.ok);
  assert.equal(sha(JSON.stringify(fullDescent.route)),fullDescent.routeSha256,'Original mounted descent route digest changed');
}
if(mineOriginalScenery)assert.ok(rotatedSurface&&fullDescent.scenerySidecar?.length===2&&
  fullDescent.removals?.length&&fullDescent.removals.every(row=>row.direction==='forward'&&row.hit?.instanceKey));
const {seed,generator}=rotatedPuzzle??(landingOnly||rotatedSurface?landingCourse:ordinary);
const randomRotated=process.argv.includes('--random-rotated-world');
if(randomRotated)assert.ok(landingOnly&&generator==='mythwrought-world-ascension-v120');
const occupiedWorlds=randomRotated?[180,-743,19,-88,27051,GENERATED_AETHERWILDS_GATEWAY_SEED].map(seed=>
  [worldSlotKey(seed),JSON.stringify({schema:1,seed,edits:[]})]):[];
if(randomRotated)assert.ok(occupiedWorlds.every(([key])=>key!==worldSlotKey(seed)),'The generated seed must be unused');
const lowest=rotatedSurface?fullDescent.route[fullDescent.landingIndex]:landingOnly?landingCourse.route[0]:ordinary.lowest;
if(landingCourse)assert.deepEqual([landingCourse.seed,landingCourse.generator,
  landingCourse.route[fullDescent?.landingIndex??0]],[seed,generator,lowest]);
if(fullDescent){
  assert.deepEqual(fullDescent.route[0],fullDescent.surface);
  if(!rotatedSurface)assert.deepEqual(fullDescent.route[fullDescent.firstDescentIndex],ingress.end);
}
const dungeonGeneration='fd-v48-generated-site-r1';
const linkedMimicProof=linkedMimic?await readLinkedMimicProof():null;
if(linkedMimicPreflight){
  const { nativeSha256, bridge, combat, completed }=linkedMimicProof;
  console.log(JSON.stringify({seed,generator,originalRevision:mimicCourse.result.revision,deck:bridge.bridge.walkway.deck,
    nativeSha256,terminalReceiptSha256:completed.exactReceiptSha256,combatStrikes:combat.attacks.length}));
  process.exit(0);
}
const linkedProfile=process.env.ALPHA_WA_ADVENTURE_PROFILE;
if(linkedMimic){
  assert.ok(linkedProfile,'Set ALPHA_WA_ADVENTURE_PROFILE to a fresh path');
  await mkdir(linkedProfile);
  await writeFile(output,JSON.stringify({seed,generator,stage:'before linked stock launch'})+'\n',{flag:'wx'});
}

async function readLinkedMimicProof(){
  const bytes=await readFile(new URL('../docs/developer-checkpoints/evidence/2026-12-14/'+
    'original-underworld-30248-v1260-linked-mimic-native.json',import.meta.url));
  const nativeSha256='2ec541f048e303cef955f1c9d70d18bb7045596acebb77f34cf66dc5f1ebf081';
  assert.equal(sha(bytes),nativeSha256);
  const proof=JSON.parse(bytes), {bridge,combat,completed,installedBridge}=proof;
  assert.deepEqual([proof.seed,proof.generator,proof.inheritedRevision,bridge.bridge,installedBridge.receiptSha256],
    [seed,generator,15,mimicCourse.result.bridge,mimicCourse.receiptSha256]);
  assert.deepEqual([bridge.completed.revision,combat.inheritedReceiptSha256,completed.revision,
    completed.coldTerminalExact,completed.exactReceiptSha256,completed.defeat],[
    17,bridge.completed.exactReceiptSha256,18,true,
    'c87509b6458489e84f33852e7b89ff74f6412f277f7cb26fb3b2a62f602c7f2b',combat.completed.defeat]);
  assert.deepEqual(combat.attacks.map(strike=>strike.healthAfter),[34,26,18,10,2,0]);
  return {...proof,nativeSha256};
}
const historical={select:SELECTED_SEED_KEY,key:worldSlotKey(179),raw:JSON.stringify({schema:1,seed:179,edits:[[42,64,-42,3]]})};
const {chromium}=createRequire(import.meta.url)('playwright');
const browserOptions={executablePath:process.env.CHROMIUM_EXECUTABLE_PATH};
const contextOptions={viewport:{width:932,height:430},isMobile:true,hasTouch:true};
const browser=linkedMimic?null:await chromium.launch(browserOptions);
const launchLinkedContext=()=>chromium.launchPersistentContext(linkedProfile,{...browserOptions,...contextOptions});
let context=linkedMimic?await launchLinkedContext():await browser.newContext(contextOptions);
let page=context.pages()[0]??await context.newPage();
const report={seed,generator,lowest,...(fullDescent||landingOnly?{}:{ingress,caves}),errors:[],stage:'cache'};
if(mineOriginalScenery)report.sceneryRemovals=[];
async function saveReport(){
  const temporary=output+'.writing';
  await writeFile(temporary,JSON.stringify(report,null,2)+'\n');
  await rename(temporary,output);
}
let journal,entry;
function observePage(){
  journal=page.locator('dialog.adventure-fixture-dialog[open]:not(.stock-commerce-dialog)');
  entry=page.getByRole('button',{name:'Adventure Journal',exact:true});
  page.on('pageerror',error=>report.errors.push(error.message));
  page.on('dialog',dialog=>dialog.accept());
}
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

async function walkGroundedCourse(route,{terminal=new Set(),boundedLegs=false,timeoutPerBlock=0,saveProgress}={}){
  const visited=[];
  let anchor=0;
  for(let index=1;index<route.length;index++){
    const point=route[index],prior=route[index-1],next=route[index+1];
    const fractional=!Number.isInteger(point[0])||!Number.isInteger(point[2]);
    const straight=next&&prior[1]===point[1]&&point[1]===next[1]&&
      [0,2].every(axis=>point[axis]-prior[axis]===next[axis]-point[axis]);
    if(!fractional&&straight&&!terminal.has(point.join(','))&&(!boundedLegs||index-anchor<12))continue;
    anchor=index;
    const [x,feet,z]=point;
    await page.evaluate(([x,z])=>{
      document.activeElement?.blur();
      const game=window.__mythwroughtTest,p=game.m5ObservedPose();
      game.setOrientation(Math.atan2(x+.5-p.x,z+.5-p.z),0);
    },[x,z]);
    await page.keyboard.down('w');
    try{
      const stopped=await page.evaluate(({x,feet,z,fractional,timeoutPerBlock})=>new Promise(resolve=>{
        const start=performance.now();
        const game=window.__mythwroughtTest;
        const initial=game.m5ObservedPose();
        const initialDistance=Math.hypot(initial.x-x-.5,initial.z-z-.5);
        const timeout=timeoutPerBlock?Math.max(24000,initialDistance*timeoutPerBlock):initialDistance>30?100000:24000;
        let walking=true;
        const forward=next=>{
          if(next===walking)return;
          walking=next;
          document.dispatchEvent(new KeyboardEvent(next?'keydown':'keyup',{key:'w',code:'KeyW',bubbles:true}));
        };
        function sample(){
          const pose=game.m5ObservedPose(), dx=x+.5-pose.x, dz=z+.5-pose.z;
          const distance=Math.hypot(dx,dz);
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
            forward(false);
            resolve(pose);
          }else if(performance.now()-start>timeout){
            forward(false);
            resolve(null);
          }else{
            const steering=fractional ? .03 : .085;
            if(distance>steering)game.setOrientation(Math.atan2(dx,dz),0);
            forward(distance>steering);
            requestAnimationFrame(sample);
          }
        }
        requestAnimationFrame(sample);
      }),{x,feet,z,fractional,timeoutPerBlock});
      if(!stopped){
        const actual=await page.evaluate(()=>window.__mythwroughtTest.m5ObservedPose());
        throw Error('Original Survival route did not reach '+JSON.stringify({point,actual}));
      }
      visited.push({point,stance:stopped});
    }finally{await page.keyboard.up('w');}
    if(saveProgress&&visited.length%24===0)await saveProgress(visited);
  }
  return visited;
}

const readScenerySidecar=()=>page.evaluate(({prefix,rows})=>rows.map(([key])=>[key,localStorage.getItem(prefix+key)]),
  {prefix:V8_STORAGE_PREFIX,rows:fullDescent.scenerySidecar});
async function walkOriginalCourse(route,options){
  if(!mineOriginalScenery)return walkGroundedCourse(route,options);
  const walked=[];
  let offset=0;
  for(const {stance,target,hit} of fullDescent.removals){
    if(report.sceneryRemovals.some(row=>row.instanceKey===hit.instanceKey))continue;
    const next=route.findIndex((point,index)=>index>=offset&&point.every((value,axis)=>value===stance[axis]));
    if(next<0)continue;
    walked.push(...await walkGroundedCourse(route.slice(offset,next+1),options));
    offset=next;
    report.stage='mine the original '+hit.sceneId.split(':').at(-1)+' from the verified stance';
    await page.evaluate(point=>window.__mythwroughtTest.aimAtStagedPoint(...point),target);
    await wait(instance=>document.querySelector('#scene').dataset.nonblockTarget===instance,hit.instanceKey,30000);
    await page.locator('#dig').tap();
    await page.getByText('Scenery removed · staged save verified',{exact:true}).waitFor({timeout:35000});
    const pose=await page.evaluate(()=>window.__mythwroughtTest.m5ObservedPose());
    assert.ok(pose.onGround&&!pose.creative&&Math.hypot(pose.x-stance[0]-.5,pose.feet-stance[1],pose.z-stance[2]-.5)<.23);
    report.sceneryRemovals.push({instanceKey:hit.instanceKey,stance,target,pose});
    const rows=await readScenerySidecar();
    assert.ok(rows[0][1]);
    assert.equal(rows[0][1],rows[1][1]);
    assert.deepEqual(JSON.parse(rows[0][1]).tombstones,report.sceneryRemovals.map(row=>row.instanceKey).sort());
    await saveReport();
  }
  walked.push(...await walkGroundedCourse(route.slice(offset),options));
  return walked;
}

async function walkLandingCourse(course,{boundedLegs=false,timeoutPerBlock=0}={}){
  const {route,site,dungeon}=course;
  const identity=()=>page.evaluate(()=>window.__mythwroughtTest.forgottenDepthsSource());
  assert.deepEqual(await identity(),dungeon);
  const terminal=new Set([...site.approach,site.connection,dungeon.socket,dungeon.entrance,dungeon.hub].map(cell=>cell.join(',')));
  const visited=await walkOriginalCourse(route,{terminal,boundedLegs,timeoutPerBlock});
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

async function walkOriginalBridgeCourse(hub){
  assert.equal(sha(hub.receiptBytes),mimicCourse.inheritedReceiptSha256);
  assert.deepEqual(hub.dungeon,mimicCourse.dungeon);
  const closeEnough=({x,feet,z},target)=>Math.hypot(x-target.x,feet-target.feet,z-target.z)<.23;
  const pose=()=>page.evaluate(()=>window.__mythwroughtTest.m5ObservedPose());
  const start=await pose();
  assert.ok(start.onGround&&!start.creative&&closeEnough(start,mimicCourse.inheritedGroundedStance));
  const {result,addedReceipts,courseSha256,receiptSha256}=mimicCourse;
  const expected=[...JSON.parse(hub.receiptBytes).receipts,...addedReceipts];
  const buttons={key:'Take dungeon key',hatch:'Open stair hatch'};
  const stages=[];
  report.bridgeApproach={stage:mimicStage,courseSha256,start,stages};
  report.stage='walk from the original hub to the bridge without moving the player by fixture';
  await saveReport();
  let cursor=[start.x-.5,start.feet,start.z-.5], visited=[];
  for(const step of result.course){
    if(step.kind==='walk'){
      const previous=stages.at(-1);
      const rearm=mimicKeyCourse?.stage.manifestSha256===mimicStage.manifestSha256&&
        previous?.kind==='key'&&previous.id==='k0'&&previous.revision===5&&
        JSON.stringify(mimicKeyCourse.stops.at(-1).point)===JSON.stringify(step.point);
      if(rearm)assert.deepEqual(cursor,[843,-146,99],'The native k0 control requires its original grounded corridor');
      const points=rearm?mimicKeyCourse.stops.map(({point})=>point):[step.point];
      const inputTrace=rearm?(report.bridgeApproach.postKeyTrustedStops=[]):null;
      for(const point of points){
        const observation=inputTrace&&{point,startedAtMs:performance.now()};
        if(observation){
          inputTrace.push(observation);
          observation.foreground=await page.evaluate(()=>document.hasFocus()&&!document.hidden);
        }
        const leg=await walkGroundedCourse([cursor,point]);
        visited.push(...leg);
        cursor=point;
        if(observation){
          observation.elapsedMs=performance.now()-observation.startedAtMs;
          observation.stance=leg.at(-1).stance;
          await saveReport();
        }
      }
      continue;
    }
    assert.ok(step.kind==='observe'||Object.hasOwn(buttons,step.kind));
    report.stage='verify original '+step.kind+' '+step.id;
    if(step.kind!=='observe')await page.getByRole('button',{name:buttons[step.kind],exact:true}).tap();
    await wait(revision=>window.__mythwroughtTest.forgottenDepthsDiscovery()?.revision>=revision,step.revision,45000);
    const live=JSON.parse(await read(dungeonGeneration));
    assert.deepEqual(live.receipts.slice(0,step.revision),expected.slice(0,step.revision));
    stages.push({kind:step.kind,id:step.id,revision:step.revision,visited});
    visited=[];
    await saveReport();
  }
  const end=await pose();
  assert.ok(end.onGround&&!end.creative&&closeEnough(end,result.groundedPose));
  const receiptBytes=await read(dungeonGeneration);
  assert.equal(sha(receiptBytes),receiptSha256);
  const deck=await page.evaluate(cells=>cells.map(cell=>window.__mythwroughtTest.block(...cell)),result.bridge.walkway.deck);
  assert.deepEqual(deck,mimicCourse.deckBlocks);
  Object.assign(report.bridgeApproach,{end,visited,receiptSha256,deckIntact:true});
  return receiptBytes;
}

async function walkLinkedMimicCombat(inherited){
  const { bridge:bridgeProof, combat:combatProof, completed, nativeSha256 }=linkedMimicProof;
  const { walkway, id }=bridgeProof.bridge, { deck }=walkway;
  const encounterId='encounter:'+id, actorId=bridgeProof.completed.currentActor.id;
  const pose=()=>page.evaluate(()=>window.__mythwroughtTest.m5ObservedPose());
  const deckNow=()=>page.evaluate(cells=>cells.map(cell=>window.__mythwroughtTest.block(...cell)),deck);
  const actorNow=()=>page.evaluate(id=>window.__mythwroughtTest.forgottenDepthsLiveEncounter(id)?.actor??null,actorId);
  const health=()=>page.evaluate(()=>window.__mythwroughtTest.mobStatus().health);
  const shape=({x,feet,z})=>[x-.5,feet,z-.5];
  const revision=expected=>wait(value=>window.__mythwroughtTest.forgottenDepthsDiscovery()?.revision===value,expected,45000);
  const start=await pose();
  assert.ok(start.onGround&&!start.creative);
  assert.equal(sha(inherited),mimicCourse.receiptSha256);
  assert.deepEqual(await deckNow(),mimicCourse.deckBlocks);
  assert.equal(await actorNow(),null);
  const proof=report.linkedMimic={nativeSha256,actorId,encounterId,deck,start,
    inheritedReceiptSha256:sha(inherited),approach:[],strikes:[]};
  async function step(label,stage){
    const [x,feet,z]=stage.target;
    const route=[shape(await pose()),[x-.5,feet,z-.5]];
    const [step]=await walkGroundedCourse(route);
    assert.ok(step.stance.onGround&&!step.stance.creative);
    proof.approach.push({label,step});
    await saveReport();
  }

  report.stage='walk the stock approach to the original Mimic deck';
  await saveReport();
  const stage=label=>bridgeProof.stages.find(step=>step.label===label);
  await step('walkway approach',stage('walkway approach'));
  await step('walkway entry',stage('walkway entry'));
  const warning=page.getByText('The stone walkway is twitching',{exact:true});
  await Promise.all([warning.waitFor({timeout:35000}),step('original deck contact',stage('original deck contact'))]);
  await revision(16);
  const landed=await wait(feet=>{
    const p=window.__mythwroughtTest.m5ObservedPose();
    return p.onGround&&!p.creative&&Math.abs(p.feet-feet)<.04?p:null;
  },walkway.y+1,30000).then(value=>value.jsonValue());
  proof.landed=landed;
  assert.deepEqual(await deckNow(),deck.map(()=>0));
  const collapsed=await read(dungeonGeneration), collapseReceipt=JSON.parse(collapsed).receipts.at(-1);
  const collapseTick=JSON.parse(collapseReceipt.request.evidence).tick;
  proof.collapse={tick:collapseTick,receipt:collapseReceipt,receiptSha256:sha(collapsed)};
  await saveReport();
  verifyLinkedMimicLedger(collapsed,inherited,linkedMimicProof,16,collapseTick);

  report.stage='admit the original Mimic after the supported deck collapse';
  await saveReport();
  await step('original socket clearance',stage('original socket clearance'));
  await revision(17);
  proof.actor=await wait(id=>{
    const hit=window.__mythwroughtTest.forgottenDepthsLiveEncounter(id);
    return hit?.visible&&hit.actor?.grounded?hit.actor:null;
  },actorId,80000).then(value=>value.jsonValue());
  assert.equal(proof.actor.health,42);
  const admitted=await read(dungeonGeneration);
  proof.admission={receiptSha256:sha(admitted),receipt:JSON.parse(admitted).receipts.at(-1)};
  await saveReport();
  proof.admission.nativeEquivalentSha256=verifyLinkedMimicLedger(admitted,inherited,linkedMimicProof,17,collapseTick);
  const healthBefore=await health();
  assert.equal(healthBefore,100);

  report.stage='survive the original snap-lunge and defeat the same actor with stock Mine';
  await saveReport();
  await step('original snap-lunge reach',combatProof.stages[0]);
  proof.healthAfterLunge=await wait(before=>{
    const after=window.__mythwroughtTest.mobStatus().health;
    return after>0&&after<before?after:null;
  },healthBefore,30000).then(value=>value.jsonValue());
  assert.equal(healthBefore-proof.healthAfterLunge,10);

  for(const expected of combatProof.attacks){
    const aim=await page.evaluate(id=>{
      const game=window.__mythwroughtTest, player=game.m5ObservedPose();
      const actor=game.forgottenDepthsLiveEncounter(id).actor;
      const [x,y,z]=actor.position, dx=x-player.x, dz=z-player.z;
      const dy=y+actor.height*.58-(player.feet+1.55);
      game.setOrientation(Math.atan2(dx,dz),Math.atan2(dy,Math.hypot(dx,dz)));
      return {player,target:actor.position,actorHealth:actor.health};
    },actorId);
    assert.ok(aim.player.onGround&&!aim.player.creative);
    assert.equal(aim.actorHealth,expected.healthBefore);
    await page.locator('#dig').tap();
    const hit='Hit Dungeon Mimic ? '+(expected.healthAfter?expected.healthAfter+' health':'downed');
    await page.getByText(hit,{exact:true}).waitFor({timeout:35000});
    const observed=await actorNow();
    if(expected.healthAfter)assert.equal(observed?.health,expected.healthAfter);
    else if(observed)assert.deepEqual([observed.health,observed.state],[0,'downed']);
    proof.strikes.push({...aim,expectedHealth:expected.healthAfter,observedHealth:observed?.health??null});
    await saveReport();
  }
  await revision(18);
  const terminal=await read(dungeonGeneration);
  const nativeEquivalentSha256=verifyLinkedMimicLedger(terminal,inherited,linkedMimicProof,18,collapseTick);
  assert.deepEqual(JSON.parse(terminal).receipts,[...JSON.parse(admitted).receipts,completed.defeat]);
  await wait(({actorId,encounterId})=>window.__mythwroughtTest.forgottenDepthsEncounterTerminal(actorId,encounterId)&&
    !window.__mythwroughtTest.forgottenDepthsLiveEncounter(actorId)?.actor,{actorId,encounterId},30000);
  proof.terminal={revision:18,receiptSha256:sha(terminal),nativeEquivalentSha256,receipt:completed.defeat,health:await health()};
  assert.ok(proof.terminal.health>0&&proof.terminal.health<=proof.healthAfterLunge);
  await saveReport();
  return terminal;
}

async function walkAdditionalOriginalHub(){
  const terrainKey=V8_STORAGE_PREFIX+worldSlotKey(seed);
  const terrain=await page.evaluate(key=>localStorage.getItem(key),terrainKey);
  assert.ok(terrain);
  report.stage='walk from the original lowest landing to the native hub';
  await place(lowest);
  const hub=await walkLandingCourse(landingCourse,{boundedLegs:true});
  report.hub={...hub,originalPositions:landingCourse.route.length,originalCutDigest:landingCourse.cutDigest,
    initialStagedLowestLanding:true};
  report.stage='cold reopen the two original room receipts';
  assert.ok((await page.reload({waitUntil:'domcontentloaded'})).fromServiceWorker());
  await active();
  assert.equal(await read(dungeonGeneration),hub.receiptBytes);
  assert.deepEqual(await page.evaluate(()=>window.__mythwroughtTest.forgottenDepthsSource()),hub.dungeon);
  assert.equal(await page.evaluate(key=>localStorage.getItem(key),terrainKey),terrain);
  assert.equal(await page.evaluate(key=>localStorage.getItem(key),historical.key),historical.raw);
  assert.equal(await page.evaluate(()=>navigator.onLine),false);
  assert.deepEqual(report.errors,[]);
  Object.assign(report.hub,{exactOfflineReceipts:true,exactTerrainAndHistoricalSave:true});
  report.stage='complete';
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
  report.stage='walk from the original lowest landing to the v48 dungeon hub';
  await place(lowest);
  const hub=await walkLandingCourse(approach);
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
  report.stage='accept Forgotten Passages at the original hub';
  await pause();
  await journalTap('Begin Forgotten Passages');
  await journalTap('Close');
  let revision=3;
  let current=await expectRecord(revision);
  assert.equal(current.receipts.at(-1).claim,questId);
  const seen=new Set(hub.rooms);
  for(const {from,to,edge,route} of prelude){
    report.stage='walk the original '+edge+' passage to '+to;
    const walked=await walkGroundedCourse(route,{boundedLegs:true});
    report.dungeonQuest.walked.push({from,to,edge,walked});
    if(!seen.has(to)){
      current=await expectRecord(++revision);
      const receipt=current.receipts.at(-1);
      assert.equal(receipt.request.attemptId,to);
      const observed=JSON.parse(receipt.outcome);
      assert.deepEqual([observed.fromRoom,observed.edgeId],[from,edge]);
      seen.add(to);
    }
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
  const progress=journal.getByText('Discover previously unrecorded rooms — 5/5',{exact:true});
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
  const opened=await openedGateBlocks(key.gateCells,plan.closed);
  report.stage='walk down the original first stair into '+lower;
  report.dungeonQuest.stair=await walkGroundedCourse(stair.route,{boundedLegs:true});
  current=await expectRecord(++revision);
  assert.deepEqual([current.decoded.quest.status,current.decoded.dungeon.openDoors],['completed',[key.gateId]]);
  const landing=JSON.parse(current.receipts.at(-1).outcome);
  assert.ok(landing.semanticId.endsWith('/'+lower));
  assert.deepEqual([landing.fromRoom,landing.edgeId],[key.upperRoom,key.gateId]);
  const first=current, firstRevision=revision;
  const second=plan.secondHatch;
  const third=plan.thirdHatch;
  const crushing=plan.crushingCeiling;
  assert.ok(!third || second && !crushing,'The third-hatch and Crushing Ceiling routes diverge at r2.0');
  seen.add(lower);
  for(const {field,ordinal,next,receiptCount} of [
    {field:'secondHatch',ordinal:'second',next:second,receiptCount:6},
    {field:'thirdHatch',ordinal:'third',next:third,receiptCount:7},
  ]){
    if(!next)continue;
    const hatchReport=report[field]={walked:[]};
    const nextKey=next.key, predecessor=current;
    for(const {from,to,edge,route} of next.course){
      report.stage='walk the original '+edge+' passage to '+to;
      const walked=await walkGroundedCourse(route,{boundedLegs:true});
      hatchReport.walked.push({from,to,edge,walked});
      if(!seen.has(to)){
        current=await expectRecord(++revision);
        const receipt=current.receipts.at(-1);
        assert.equal(receipt.request.attemptId,to);
        const observed=JSON.parse(receipt.outcome);
        assert.deepEqual([observed.fromRoom,observed.edgeId],[from,edge]);
        seen.add(to);
      }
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
      ['completed',[...nextKey.prior,nextKey.gateId]]);
    assert.deepEqual(current.receipts.slice(0,predecessor.revision),predecessor.receipts);
    const arrived=JSON.parse(current.receipts.at(-1).outcome);
    assert.ok(arrived.semanticId.endsWith('/'+next.lower));
    assert.deepEqual([arrived.fromRoom,arrived.edgeId],[nextKey.upperRoom,nextKey.gateId]);
    assert.equal(revision-predecessor.revision,receiptCount);
    seen.add(next.lower);
    Object.assign(hatchReport,{opened:nextOpened,landing:arrived,stair:nextStair,
      originalReceiptsPreserved:true,receipts:current.receipts.slice(predecessor.revision),revision});
    if(next===second&&(third||crushing)){
      const previous=JSON.parse(await readFile(new URL(
        '../docs/developer-checkpoints/evidence/2026-12-12/v918-underworld-second-hatch.json',import.meta.url),'utf8'));
      assert.equal(current.revision,previous.installed.revision);
      assert.deepEqual(hatchReport.receipts,previous.installed.receipts);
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
  report.stage='cold recover the original journal and opened stairs offline';
  assert.ok((await page.reload({waitUntil:'domcontentloaded'})).fromServiceWorker());
  await active();
  assert.equal(await page.evaluate(()=>navigator.onLine),false);
  assert.equal((await expectRecord(revision)).bytes,current.bytes);
  await wait(({opened,cells})=>opened.every((block,index)=>block===window.__mythwroughtTest.block(...cells[index])),
    {opened,cells:key.gateCells},30000);
  for(const [field,next] of [['secondHatch',second],['thirdHatch',third]]){
    if(!next)continue;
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
  assert.equal(await page.evaluate(key=>localStorage.getItem(key),terrainKey),terrainBefore);
  assert.equal(await page.evaluate(key=>localStorage.getItem(key),historical.key),historical.raw);
  assert.deepEqual(report.errors,[]);
  Object.assign(report.dungeonQuest,{stage:'complete',exactOfflineReceipts:true,exactTerrainAndPriorSave:true,
    landing,opened,receipts:first.receipts,stagedAtLowestLanding:true,revision:firstRevision});
  report.stage='complete';
}

async function enterOriginalPuzzleDungeon(plan){
  assert.deepEqual([plan.seed,plan.generator],[seed,generator]);
  const approach=rotatedSwitch?plan.approach:JSON.parse(await readFile(new URL(
    '../docs/developer-checkpoints/evidence/2026-12-12/v898-native-lowest-to-dungeon-hub.json',import.meta.url),'utf8'));
  assert.deepEqual(approach.dungeon,plan.dungeon);
  const socketIndex=approach.route.findIndex(cell=>cell.join(',')===plan.dungeon.socket.join(','));
  assert.ok(socketIndex>0);
  const incoming=approach.route.slice(socketIndex-1);
  const terrainKey=V8_STORAGE_PREFIX+worldSlotKey(seed);
  const original=await page.evaluate(key=>localStorage.getItem(key),terrainKey);
  report.stage='enter the original dungeon through its connector';
  await place(incoming[0]);
  const hub=await walkLandingCourse({...approach,route:incoming});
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
  return {hub:{connectorStart:incoming[0],entrance:plan.dungeon.entrance,visited:hub.visited},terrainKey,original,current};
}

async function solveOriginalStations(plan){
  const coldAtSecret=process.argv.includes('--cold-at-original-secret');
  const defendReturn=process.argv.includes('--defend-original-e7');
  const dialFirst=process.argv.includes('--dial-first');
  const readDuringActions=process.argv.includes('--read-stations-in-action-order');
  if(defendReturn)assert.ok(!coldAtSecret&&plan.stations.at(-1)?.concealed?.id==='e24');
  if(dialFirst)assert.ok(defendReturn&&plan.stations.length===2);
  if(readDuringActions)assert.ok(dialFirst,'Read and use the original stations in the dial-first replay');
  const stations=dialFirst?plan.stations.toReversed():plan.stations;
  if(coldAtSecret)assert.ok(plan.stations.at(-1)?.concealed,'The last original case must contain the concealed passage');
  const {hub,terrainKey,original,current}=await enterOriginalPuzzleDungeon(plan);
  const cases=report.stations={hub,puzzles:[],...(dialFirst?{dialFirst:true}:{}),
    ...(readDuringActions?{readDuringActions:true}:{})};
  if(rotatedSwitch){
    assert.equal(sha(original),plan.terrainSha256);
    cases.originalNativeProof=plan.proofSha256;
  }
  const use=page.getByRole('button',{name:'Use dungeon station',exact:true});
  const openDoor=page.getByRole('button',{name:'Open concealed stone door',exact:true});
  const gateBlocks=cells=>page.evaluate(cells=>cells.map(cell=>window.__mythwroughtTest.block(...cell)),cells);
  const aimAtDoor=async({cells,anchor})=>{
    const target=cells.find(cell=>cell[0]===anchor[0]&&cell[1]===anchor[1]+1);
    assert.ok(target);
    await page.evaluate(([x,y,z])=>window.__mythwroughtTest.aimAtStagedPoint(x+.5,y+.5,z+.5),target);
  };
  let latest=await current(record=>record.revision===2);
  const seen=new Set(['r0.0','r0.1']);
  for(const {spec,course,visits,sequence,progress,receipts,concealed} of stations){
    const result={spec:spec.id,kind:spec.kind,approach:[],clues:[],receipts:[],return:[]};
    cases.puzzles.push(result);
    for(const {from,to,edge,route} of course){
      report.stage='walk the original '+edge+' passage to '+to;
      let walked;
      if(defendReturn&&from==='r0.4'&&edge==='e7'){
        const stance=route.findIndex(([x,feet,z])=>x===847&&feet===-146&&z===99);
        assert.ok(stance>0);
        const approach=await walkGroundedCourse(route.slice(0,stance+1),{boundedLegs:true});
        const id=[plan.dungeon.id,plan.dungeon.graph,'encounter:r0.4:member:0'].join('/');
        const guard=()=>page.evaluate(id=>window.__mythwroughtTest.forgottenDepthsLiveEncounter(id),id);
        report.stage='fight the original Hollow Sentinel on e7 with stock Mine';
        await wait(id=>{
          const current=window.__mythwroughtTest.forgottenDepthsLiveEncounter(id);
          return current?.visible&&current.actor?.grounded;
        },id,12000);
        const start=await guard();
        assert.equal(start.actor.health,74);
        const box=await page.locator('#dig').boundingBox();
        assert.ok(box&&box.width>0&&box.height>0);
        const defense=result.defense={id,start,hits:[],strikes:[]};
        for(const remaining of [66,58,50,42,34,26,18,10,2,0]){
          const witness=await page.evaluate(id=>{
            const game=window.__mythwroughtTest;
            const {position:[x,y,z],height,health}=game.forgottenDepthsLiveEncounter(id).actor;
            const pose=game.m5ObservedPose();
            game.aimAtStagedPoint(x,y+height*.58,z);
            return {pose,actor:[x,y,z],actorHealth:health,health:game.mobStatus().health};
          },id);
          assert.ok(witness.pose.onGround&&!witness.pose.creative&&witness.health>0);
          await page.touchscreen.tap(box.x+box.width/2,box.y+box.height/2);
          const updated=await guard();
          defense.strikes.push({...witness,observedActorHealth:updated.actor?.health??null});
          if(remaining>0)assert.equal(updated.actor.health,remaining);
          else if(updated.actor)assert.deepEqual([updated.actor.health,updated.actor.state],[0,'downed']);
          defense.hits.push(remaining);
        }
        const settled=await current(record=>record.receipts.at(-1)?.request.attemptId===id);
        assert.equal(settled.record.revision,latest.record.revision+1);
        assert.deepEqual(settled.record.receipts.slice(0,-1),latest.record.receipts);
        const receipt=settled.record.receipts.at(-1),defeat=JSON.parse(receipt.outcome);
        assert.deepEqual([receipt.request.source,defeat.kind,defeat.receipt.actorIds],
          [DUNGEON_DEFEAT_SOURCE,'dungeon-defeat',[id]]);
        latest=settled;
        Object.assign(defense,{receipt,health:await page.evaluate(()=>window.__mythwroughtTest.mobStatus().health)});
        report.stage='finish the original e7 passage in Survival';
        walked=[...approach,...await walkGroundedCourse(route.slice(stance),{boundedLegs:true})];
      }else walked=await walkGroundedCourse(route,{boundedLegs:true});
      result.approach.push({edge,walked});
      assert.equal(seen.has(to),false);
      const observed=await current(record=>record.receipts.at(-1)?.request.attemptId===to);
      assert.equal(observed.record.revision,latest.record.revision+1);
      assert.deepEqual(observed.record.receipts.slice(0,-1),latest.record.receipts);
      const outcome=JSON.parse(observed.record.receipts.at(-1).outcome);
      assert.deepEqual([outcome.fromRoom,outcome.edgeId],[from,edge]);
      latest=observed;
      seen.add(to);
    }
    const readClue=async({station,clue})=>{
      report.stage='read the original '+spec.kind+' clue '+station.id;
      const label=clue.title+' · '+clue.clue;
      await use.waitFor({state:'visible'});
      await page.getByText(label,{exact:true}).waitFor({state:'visible'});
      result.clues.push({station:station.id,label});
    };
    for(const [index,visit] of visits.entries()){
      if(readDuringActions&&sequence.includes(index))continue;
      const {station,route}=visit;
      report.stage='approach the original '+spec.kind+' clue '+station.id;
      await walkGroundedCourse(route);
      await readClue(visit);
      await walkGroundedCourse(route.toReversed());
    }
    await use.waitFor({state:'hidden'});
    assert.equal(await read(dungeonGeneration),latest.bytes);
    if(concealed){
      report.stage='verify the original concealed door refuses entry before the puzzle';
      await walkGroundedCourse(concealed.approach.route);
      await aimAtDoor(concealed);
      await openDoor.tap();
      await page.getByText('Solve the room’s puzzle to reveal this passage',{exact:true}).waitFor({state:'visible'});
      assert.deepEqual(await gateBlocks(concealed.cells),concealed.closed);
      assert.equal(await read(dungeonGeneration),latest.bytes);
      result.concealed={id:concealed.id,lockedRefused:true};
      await walkGroundedCourse(concealed.approach.route.toReversed());
    }
    let atStation;
    for(const [step,index] of sequence.entries()){
      const visit=visits[index], {station,route}=visit;
      if(atStation!==index){
        report.stage='approach the original '+spec.kind+' station '+station.id;
        if(atStation!==undefined)await walkGroundedCourse(visits[atStation].route.toReversed());
        await walkGroundedCourse(route);
        atStation=index;
        if(readDuringActions&&!result.clues.some(row=>row.station===station.id)){
          await readClue(visit);
          assert.equal(await read(dungeonGeneration),latest.bytes);
        }
      }
      report.stage='use the original '+spec.kind+' station '+station.id;
      await use.tap();
      const native=receipts[step];
      const next=await current(record=>record.receipts.at(-1)?.request.attemptId===native.request.attemptId);
      assert.equal(next.record.revision,latest.record.revision+1);
      assert.deepEqual(next.record.receipts.slice(0,-1),latest.record.receipts);
      const receipt=next.record.receipts.at(-1),outcome=JSON.parse(receipt.outcome);
      const expected=JSON.parse(native.outcome);
      if(expected.receipt)expected.receipt.receiptId='gi2:'+receipt.revision;
      assert.equal(receipt.request.source,native.request.source);
      assert.deepEqual(outcome,expected);
      result.receipts.push(receipt);
      latest=next;
      if(rotatedSwitch&&step===0){
        report.stage='cold recover the first original switch before solving';
        await saveReport();
        assert.equal(sha(latest.bytes),plan.partialDigest);
        assert.ok((await page.reload({waitUntil:'domcontentloaded'})).fromServiceWorker());
        await active();
        await wait(revision=>window.__mythwroughtTest.forgottenDepthsDiscovery()?.revision===revision,latest.record.revision);
        assert.equal(await read(dungeonGeneration),latest.bytes);
        assert.deepEqual(await gateBlocks(concealed.cells),concealed.closed);
        assert.equal(await page.evaluate(key=>localStorage.getItem(key),terrainKey),original);
        assert.equal(await page.evaluate(key=>localStorage.getItem(key),historical.key),historical.raw);
        assert.equal(await page.evaluate(()=>navigator.onLine),false);
        // Restore only the previously walked stance for this scoped replay.
        // Ordinary cold player-position recovery is a separate acceptance case.
        await place(station.cell);
        result.partialCold={revision:latest.record.revision,digest:plan.partialDigest,resumedAt:station.cell};
        await saveReport();
      }
    }
    assert.equal(result.clues.length,visits.length);
    await use.waitFor({state:'hidden'});
    assert.deepEqual(JSON.parse(latest.record.state).puzzleProgress.find(row=>row.id===spec.id),progress[0]);
    await walkGroundedCourse(visits[atStation].route.toReversed());
    if(concealed){
      report.stage='open the original concealed door after solving '+spec.id;
      await walkGroundedCourse(concealed.approach.route);
      await aimAtDoor(concealed);
      await openDoor.tap();
      const revealed=await current(record=>record.receipts.at(-1)?.request.attemptId===concealed.id);
      assert.equal(revealed.record.revision,latest.record.revision+1);
      assert.deepEqual(revealed.record.receipts.slice(0,-1),latest.record.receipts);
      const receipt=revealed.record.receipts.at(-1);
      assert.equal(receipt.request.source,'dungeon:concealed-door:reveal');
      assert.deepEqual(JSON.parse(receipt.outcome),{kind:'dungeon-concealed-door-revealed',
        receipt:{...concealed.receipt,receiptId:'gi2:'+receipt.revision}});
      await wait(({cells,opened})=>cells.every((cell,index)=>window.__mythwroughtTest.block(...cell)===opened[index]),
        {cells:concealed.cells,opened:concealed.opened},30000);
      const passage=concealed.passage.route;
      const connector=passage.findIndex(cell=>cell.join(',')===concealed.anchor.join(','));
      assert.ok(connector>0);
      result.concealed.entry=await walkGroundedCourse(passage.slice(connector),{boundedLegs:true});
      const entered=await current(record=>record.receipts.at(-1)?.request.attemptId===concealed.to);
      assert.equal(entered.record.revision,revealed.record.revision+1);
      assert.deepEqual(entered.record.receipts.slice(0,-1),revealed.record.receipts);
      const enteredRoom=JSON.parse(entered.record.receipts.at(-1).outcome);
      assert.deepEqual([enteredRoom.fromRoom,enteredRoom.edgeId],[spec.roomId,concealed.id]);
      latest=entered;
      Object.assign(result.concealed,{receipt,enteredRoom,exactObservedBytes:latest.bytes});
      if(coldAtSecret)break;
      await walkGroundedCourse(passage.toReversed(),{boundedLegs:true});
    }
    for(const {edge,route} of course.toReversed()){
      report.stage='return to the hub through original passage '+edge;
      result.return.push({edge,walked:await walkGroundedCourse(route.toReversed(),{boundedLegs:true})});
    }
    assert.equal(await read(dungeonGeneration),latest.bytes);
  }
  report.stage='cold recover the original station receipts';
  const expectedRevision=2+Number(defendReturn)+plan.stations.reduce((count,{course,sequence,concealed})=>
    count+course.length+sequence.length+(concealed?2:0),0);
  assert.equal(latest.record.revision,expectedRevision);
  if(rotatedSwitch)assert.equal(sha(latest.bytes),plan.finalDigest);
  assert.ok((await page.reload({waitUntil:'domcontentloaded'})).fromServiceWorker());
  await active();
  if(rotatedSwitch)await wait(revision=>window.__mythwroughtTest.forgottenDepthsDiscovery()?.revision===revision,expectedRevision);
  assert.equal(await read(dungeonGeneration),latest.bytes);
  for(const {concealed} of plan.stations)if(concealed)assert.deepEqual(await gateBlocks(concealed.cells),concealed.opened);
  assert.equal(await page.evaluate(key=>localStorage.getItem(key),terrainKey),original);
  assert.equal(await page.evaluate(key=>localStorage.getItem(key),historical.key),historical.raw);
  assert.equal(await page.evaluate(()=>navigator.onLine),false);
  assert.deepEqual(report.errors,[]);
  Object.assign(cases,{revision:latest.record.revision,exactOfflineReceipts:true,exactTerrainAndPriorSave:true,
    ...(rotatedSwitch?{finalColdDigest:plan.finalDigest}:{}),
    ...(coldAtSecret?{coldInterruptedAtOriginalSecret:true}:{})});
  report.stage='complete';
}

async function solveOriginalWeightedPuzzle(plan){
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
  if(fullDescent){
    const {route,firstDescentIndex,passageCells}=fullDescent;
    if(spawnCourse){
      report.stage='walk from the stock spawn to the original surface entrance';
      const {spawn,fixtureCells,routeSha256}=spawnCourse;
      const current=()=>page.evaluate(()=>window.__mythwroughtTest.m5ObservedPose());
      const initial=await current();
      assert.ok(initial.onGround&&!initial.creative&&
        Math.hypot(initial.x-spawn.x,initial.feet-spawn.feet,initial.z-spawn.z)<.05,JSON.stringify(initial));
      report.spawnApproach={initial,visited:[],routeSha256,nativePositions:fixtureCells.length};
      await saveReport();
      report.spawnApproach.visited=await walkGroundedCourse(fixtureCells,{boundedLegs:true,async saveProgress(visited){
        report.spawnApproach.visited=visited;
        await saveReport();
      }});
      report.spawnApproach.entrance=await current();
      await saveReport();
    }else await place(route[0]);
    const visited=await walkOriginalCourse(route.slice(0,firstDescentIndex+1),{
      terminal:new Set(passageCells.map(cell=>cell.join(','))),boundedLegs:true,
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
    if(spawnCourse){
      report.surface.firstDescentReceipts=before.revision;
      await saveReport();
    }
    report.surface.toLowest=await walkOriginalCourse(route.slice(firstDescentIndex,landingIndex+1),{boundedLegs:true});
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
  if(spawnCourse){
    report.lowestLandingObserved=true;
    await saveReport();
  }
  let reachedHub=null;
  let bridgeReceiptBytes, terminalMimicBytes;
  if(landingCourse){
    report.stage='walk continuously from the original lowest landing to the mounted dungeon hub';
    const course=fullDescent?{...fullDescent,route:fullDescent.route.slice(fullDescent.landingIndex)}:landingCourse;
    reachedHub=await walkLandingCourse(course,spawnCourse||mineOriginalScenery?{boundedLegs:true,timeoutPerBlock:5500}:undefined);
    assert.deepEqual(await receiptCount(before.revision),before);
    if(mimicCourse)bridgeReceiptBytes=await walkOriginalBridgeCourse(reachedHub);
    if(linkedMimic)terminalMimicBytes=await walkLinkedMimicCombat(bridgeReceiptBytes);
  }
  await page.locator('#menu').tap();
  const advanced=page.locator('#advancedMenu');
  if(await advanced.getAttribute('open')===null)await advanced.locator('summary').tap();
  await page.locator('#save').tap();
  report.stage='offline cold recovery';
  if(linkedMimic){
    await saveReport();
    await context.close();
    context=await launchLinkedContext();
    await context.setOffline(true);
    page=context.pages()[0]??await context.newPage();
    observePage();
    const reopened=await page.goto(adventureOrigin+'?alpha-preview&linked-mimic-cold=1',{waitUntil:'domcontentloaded'});
    assert.ok(reopened?.fromServiceWorker());
  }else await page.reload();
  await active();
  assert.equal(await page.evaluate(()=>navigator.onLine),false);
  await pause();
  assert.match(await journal.innerText(),fullDescent?/First Descent/:/Cave Surveyor/);
  assert.deepEqual(await receiptCount(before.revision),before);
  assert.equal(await page.evaluate(key=>localStorage.getItem(key),landingSlot),landingBefore);
  if(reachedHub){
    assert.equal(await read(dungeonGeneration),terminalMimicBytes??bridgeReceiptBytes??reachedHub.receiptBytes);
    assert.deepEqual(await page.evaluate(()=>window.__mythwroughtTest.forgottenDepthsSource()),reachedHub.dungeon);
    assert.equal(await page.evaluate(key=>localStorage.getItem(key),terrainKey),terrainBefore);
    report.hub={...reachedHub,originalPositions:landingCourse.route.length-(fullDescent?.landingIndex??0),
      coldDungeonReceiptsExact:true,terrainSaveExact:true};
    if(fullDescent)Object.assign(report.surface,{nativePositions:fullDescent.route.length,stagedSurfaceStartOnly:!spawnCourse,
      fullRouteContinuous:true,exactOfflineRecovery:true});
    if(spawnCourse)report.spawnApproach.stockSpawnThroughHubAndColdRecovery=true;
    if(bridgeReceiptBytes){
      const deck=await page.evaluate(cells=>cells.map(cell=>window.__mythwroughtTest.block(...cell)),mimicCourse.result.bridge.walkway.deck);
      assert.equal(await page.locator('meta[data-mw-release]').getAttribute('content'),mimicStage.release);
      if(terminalMimicBytes){
        const { actorId,encounterId }=report.linkedMimic;
        await wait(revision=>window.__mythwroughtTest.forgottenDepthsDiscovery()?.revision===revision,18,45000);
        assert.deepEqual(deck,mimicCourse.deckBlocks.map(()=>0));
        const terminal=await page.evaluate(({actorId,encounterId})=>{
          const game=window.__mythwroughtTest;
          return {defeated:game.forgottenDepthsEncounterTerminal(actorId,encounterId),
            actor:game.forgottenDepthsLiveEncounter(actorId)?.actor??null};
        },{actorId,encounterId});
        assert.deepEqual(terminal,{defeated:true,actor:null});
        report.linkedMimic.exactColdRecovery=true;
        report.linkedMimic.independentChromiumRestart=true;
      }else{
        assert.deepEqual(deck,mimicCourse.deckBlocks);
        report.bridgeApproach.exactColdRecovery=true;
      }
    }
  }
  assert.equal(await page.evaluate(key=>localStorage.getItem(key),historical.key),historical.raw);
  if(mineOriginalScenery){
    assert.equal(report.sceneryRemovals.length,fullDescent.removals.length);
    const cold=await readScenerySidecar();
    assert.deepEqual(cold,fullDescent.scenerySidecar);
    report.coldScenerySidecar=cold;
    report.exactColdScenerySidecar=true;
  }
  assert.deepEqual(report.errors,[]);
  Object.assign(report,{stage:'complete',receipts:before.receipts.map(({revision,claim})=>({revision,claim})),
    ordinaryCreation:true,originDisconnected:true,coldReceiptsExact:true,coldLandingMarkerExact:true,historicalPreserved:true});
}

observePage();
try {
  await page.addInitScript(({select,key,raw,randomSeed,occupiedWorlds})=>{
    if(randomSeed!==null){
      const original=crypto.getRandomValues.bind(crypto);
      crypto.getRandomValues=value=>{
        if(value instanceof Int32Array&&value.length===1){
          value[0]=randomSeed;
          const key='alpha-test-random-seed-requests';
          sessionStorage.setItem(key,String(Number(sessionStorage.getItem(key))+1));
          return value;
        }
        return original(value);
      };
    }
    if(localStorage.getItem(select)!==null)return;
    localStorage.setItem(select,'179');
    localStorage.setItem(key,raw);
    for(const [key,bytes] of occupiedWorlds)localStorage.setItem(key,bytes);
  },{...historical,randomSeed:randomRotated?seed:null,occupiedWorlds});
  const launch=adventureOrigin+'?alpha-preview';
  await page.goto(launch);
  await wait(()=>Boolean(window.__mythwroughtTest));
  assert.equal(await page.evaluate(async()=>{
    const {ensureM5OfflineCache}=await import('/src/manual-biomes/m5-offline-registration.mjs');
    return (await ensureM5OfflineCache()).supported;
  }),true);
  await wait(()=>Boolean(navigator.serviceWorker.controller));
  report.release=await page.locator('meta[data-mw-release]').getAttribute('content');
  if(mimicStage)assert.equal(report.release,mimicStage.release);
  await context.setOffline(true);
  report.stage='ordinary '+generator.split('-').at(-1)+' creation';
  await page.locator('#menu').tap();
  if(randomRotated)await page.locator('#newWorld').tap();
  else{
    await page.locator('#seedInput').fill(String(seed));
    await page.locator('#switchWorld').tap();
  }
  if(linkedMimic){
    const selected=await wait(requested=>{
      const profile=window.__mythwroughtTest?.fourBiomeProfile();
      return profile?.seed===requested?profile.generator:null;
    },seed,150000).then(value=>value.jsonValue());
    assert.equal(selected,generator,'The original stock linked proof requires the v56 Dungeon profile');
    report.linkedStockGenerator=selected;
    await saveReport();
  }
  await active();
  assert.equal(await page.evaluate(()=>navigator.onLine),false);
  if(randomRotated){
    const requests=await page.evaluate(()=>Number(sessionStorage.getItem('alpha-test-random-seed-requests')));
    assert.ok(requests>0);
    report.randomCreation={requests,seed,generator,stockNewWorld:true};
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
  if(landingOnly)await walkAdditionalOriginalHub();
  else if(approachPath)await walkOriginalSurfaceApproach();
  else if(deeperPath)await walkOriginalFirstHatch();
  else if(rotatedPuzzle)await solveOriginalStations(rotatedPuzzle);
  else if(puzzlePath){
    const plan=JSON.parse(await readFile(puzzlePath,'utf8'));
    if(plan.stations)await solveOriginalStations(plan);
    else await solveOriginalWeightedPuzzle(plan);
  }
  else await runUnderworldPassage();
  if(randomRotated){
    assert.deepEqual(await page.evaluate(worlds=>worlds.map(([key])=>[key,localStorage.getItem(key)]),occupiedWorlds),occupiedWorlds);
    report.randomCreation.occupiedWorldsPreserved=true;
  }
} catch(error) {
  report.failure=String(error);
  report.trace=await page.evaluate(()=>window.__alphaDescentTrace).catch(()=>null);
  throw error;
} finally {
  await saveReport();
  if(linkedMimic)await context.close();
  else await browser.close();
}
console.log(JSON.stringify(report));
