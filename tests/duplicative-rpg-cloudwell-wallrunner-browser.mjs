import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, readdir, rename, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { gunzipSync } from 'node:zlib';
import { GAMEPLAY_DB, GAMEPLAY_STORE } from '../src/age-of-integration/gameplay-transactions.mjs';
import { SELECTED_SEED_KEY, worldSlotKey } from '../src/seeds.mjs';
import { collectPadScale, witnessRetreat } from './frontier-wallrunner-stock.mjs';
import { overlandStops, walkStockStopBatch } from './helpers/aetherwilds-stock-walk.mjs';

const [output, mode, ...extra] = process.argv.slice(2);
assert.ok(output && !extra.length && (!mode || mode === '--prepare' || mode === '--verify-stage'));
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const root = new URL('../docs/developer-checkpoints/evidence/', import.meta.url);
const files = [
  '2026-12-14/cloudwell-v85-rim-circuit-orthogonal-approach-native.json.gz',
  '2026-12-14/duplicative-cloudwell-v92-stock-approach-native.json',
  '2026-12-12/v892-cloudwell-cold-sampler.json',
];
const raw = await Promise.all(files.map(path => readFile(new URL(path, root))));
assert.equal(sha(raw[0]), '88f23d744f17712774f5d63fbcd348a16b62048117e52996c61fcc84093f4be8');
assert.equal(sha(raw[1]), '58914403e1e6363c42ea7ab66917b07ec33eefee18fcc5d18b73a9266f24c708');
assert.equal(sha(raw[2]), '6126f82c3bd9008373e80120bc37f86c219270314081d8763a8ce0273ae0a1d7');
const oldRoute = JSON.parse(gunzipSync(raw[0]));
const plan = JSON.parse(raw[1]);
const { installedColdSampler: oldGuard } = JSON.parse(raw[2]);
const { seed, generator, spawn, vent, sourceVersion } = plan;
assert.deepEqual([seed, generator, sourceVersion], [27206, 'mythwrought-world-ascension-v92-cloudwell-ring',
  'celestial-frontier-botany-cloudwell-ring-v1']);
const id = 'frontier-frostcrown-wallrunner', source = 'harvest:encounter:wallrunner-pad-scale';
const itemId = 'artifice:material:frontier-wallrunner-pad-scale';
const ledger = 'gi2:frontier-gathering', gathering = 'frontier-survival-v1';
const combatLedger = 'gi2:frontier-fauna-combat', combat = 'frontier-fauna-combat-v1';
const originalPerch = [577.5,152,521.5], west = [575.5,152,521.5];
const centers = points => points.map(([x, y, z]) => [x+.5, y, z+.5]);
const surface = overlandStops(oldRoute.route, [], true);
const local = centers(plan.local.route);
const admissionIndex = local.findIndex(point => point.join() === '576.5,152,523.5');
assert.deepEqual([oldGuard.seed, oldGuard.generator, oldGuard.downed.origin], [seed, generator, originalPerch]);
assert.ok(oldGuard.pass && oldGuard.exactOfflineRecovery && oldGuard.padScale.duplicateRefused);
assert.equal(plan.legacyRouteSha, sha(raw[0]));
assert.equal(plan.legacyRoutePlanSha, sha(JSON.stringify(oldRoute.route)));
assert.ok(plan.stockTemporalPhysics && plan.exactNoPhysicalEdits && !plan.refused);
assert.equal(surface.length, plan.reachedSurface);
assert.ok(plan.local.forward.ok && plan.local.reverse.ok && plan.local.temporal.every(row => row.ok));
assert.equal(plan.local.temporal.length, local.length-1);
assert.deepEqual(local[0], [568.5,147,516.5]);
assert.deepEqual(local.at(-1), west);
assert.equal(admissionIndex,14);
const revealPoint = local[admissionIndex+1];
assert.deepEqual(revealPoint,[577.5,151,522.5]);
const perchBlock = originalPerch.map(Math.floor);
const perchCells = [[perchBlock[0],perchBlock[1]-1,perchBlock[2]],perchBlock];
const perchDistance = pose => Math.hypot(pose.x-originalPerch[0],pose.feet-originalPerch[1],pose.z-originalPerch[2]);
const report = { scope: 'actual Duplicative Cloudwell v92 stock New World, recorded spawn-to-guard inputs, combat, one Gathering receipt and disconnected recovery',
  seed, generator, sourceVersion, spawn, vent, originalPerch, west, provenance: Object.fromEntries(files.map((name,index)=>[name,sha(raw[index])])),
  route: { surfaceStops: surface.length, local }, stage: 'native route and historical original combat authenticated', errors: [], confirmations: [], pass: false };
if (mode === '--prepare') {
  await writeFile(output, JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
  console.log(JSON.stringify(report));
  process.exit(0);
}
const { VEILREACH_ORIGIN: origin, DUPLICATIVE_WALLRUNNER_PROFILE: directory, CHROMIUM_EXECUTABLE_PATH: executablePath,
  DUPLICATIVE_WALLRUNNER_RELEASE: release = '20261214-original-needlewalk-owner-rc1',
  DUPLICATIVE_WALLRUNNER_MANIFEST: manifestSha256 = '619a920b8e15a90908c3ab279500550165ab3275436f922889e5e20528bd9ec6',
  DUPLICATIVE_WALLRUNNER_WORKER_SHA256: expectedWorkerSha } = process.env;
assert.match(origin ?? '', /^http:\/\/(localhost|127\.0\.0\.1):\d+\/$/);
assert.match(manifestSha256, /^[a-f0-9]{64}$/);
async function asset(path) {
  const response=await fetch(new URL(path,origin),{signal:AbortSignal.timeout(15000)});
  assert.ok(response.ok,path+': '+response.status);
  return Buffer.from(await response.arrayBuffer());
}
const manifest=await asset('nonblock-stage-assets.json');
assert.equal(sha(manifest),manifestSha256);
const {assets,version}=JSON.parse(manifest);
const checkedAssets=['./src/main.mjs','./src/mobs/live-game.mjs','./src/duplicative-rpg/stock-world.mjs',
  './src/veilreach-expansion/gleamstep-harvest.mjs','./src/veilreach-expansion/mounted-surveyed-frontier-fauna.mjs',
  './src/veilreach/flight-stream.mjs','./src/world-height-budget.mjs'];
const combatAsset='./src/duplicative-rpg/frontier-fauna-combat.mjs';
if(Object.hasOwn(assets,combatAsset))checkedAssets.push(combatAsset);
await Promise.all(checkedAssets.map(async path=>assert.equal(sha(await asset(path)),assets[path],path)));
const [shell,worker]=await Promise.all(['index.html','sw-m5.js'].map(asset));
assert.ok(shell.toString().includes('data-mw-release="'+release+'"'));
assert.ok(worker.toString().includes("const CACHE_NAME=CACHE_PREFIX+'"+release+"'"));
const workerSha256=sha(worker);
if(expectedWorkerSha)assert.equal(workerSha256,expectedWorkerSha);
Object.assign(report,{origin,version,release,manifestSha256,workerSha256,
  checkedAssets:Object.fromEntries(checkedAssets.map(path=>[path,assets[path]])),stage:'immutable package verified'});
if (mode === '--verify-stage') {
  await writeFile(output, JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
  console.log(JSON.stringify(report));
  process.exit(0);
}
assert.ok(directory,'Use a new dedicated Chromium profile');
assert.deepEqual(await readdir(directory).catch(error=>{
  if(error.code==='ENOENT')return [];
  throw error;
}),[]);
await writeFile(output,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
async function preserve(stage) {
  if(stage)report.stage=stage;
  await writeFile(output+'.writing',JSON.stringify(report,null,2)+'\n');
  await rename(output+'.writing',output);
}

const {chromium}=createRequire(import.meta.url)('playwright');
const url=new URL('?alpha-preview&frontier-botany=cloudwell-ring',origin).href;
const legacy=[179,180,-743,19,-88,27051,27193].map(seed=>[worldSlotKey(seed),JSON.stringify({schema:1,seed,edits:[]})]);
const cacheName='mythwrought-m5-shell-'+release;
const collectButton=()=>page.getByRole('button',{name:'Collect Wallrunner Pad Scale',exact:true});
let context,page;
async function open(offline) {
  context=await chromium.launchPersistentContext(directory,{executablePath,offline,viewport:{width:844,height:390},isMobile:true,hasTouch:true});
  page=offline?await context.newPage():context.pages()[0]??await context.newPage();
  await Promise.all(context.pages().filter(tab=>tab!==page).map(tab=>tab.close()));
  if(offline)await context.setOffline(true);
  page.setDefaultTimeout(120000);
  page.on('pageerror',error=>report.errors.push(error.message));
  page.on('crash',()=>report.errors.push('Browser renderer crashed'));
  page.on('console',message=>{if(message.type()==='error'&&/webgl/i.test(message.text()))report.errors.push(message.text());});
  page.on('dialog',dialog=>{report.confirmations.push(dialog.message());void dialog.accept();});
  const cdp=await context.newCDPSession(page);
  try{
    report[offline?'coldBrowser':'firstBrowser']=await cdp.send('Browser.getVersion');
    if(offline){
      await cdp.send('Network.setBypassServiceWorker',{bypass:true});
      try{
        const disconnected=await cdp.send('Page.navigate',{url:new URL('nonblock-stage-assets.json?cloudwell-offline=1',origin).href});
        assert.equal(disconnected.errorText,'net::ERR_INTERNET_DISCONNECTED');
        report.coldTransport=disconnected.errorText;
      }finally{await cdp.send('Network.setBypassServiceWorker',{bypass:false});}
    }
  }finally{await cdp.detach();}
  if(!offline)await page.addInitScript(({selection,legacy})=>{
    if(localStorage.getItem(selection)!==null)return;
    localStorage.setItem(selection,'179');
    for(const [key,value] of legacy)localStorage.setItem(key,value);
  },{selection:SELECTED_SEED_KEY,legacy});
  const response=await page.goto(url,{waitUntil:'domcontentloaded'});
  if(offline)assert.equal(response?.fromServiceWorker(),true);
  assert.equal(await page.locator('meta[data-mw-release]').getAttribute('content'),release);
  await page.waitForFunction(()=>Boolean(window.__mythwroughtTest));
}
const wait=(predicate,arg,timeout=100000)=>page.waitForFunction(predicate,arg,{timeout,polling:90});
const ready=()=>wait(({seed,generator})=>{
  const game=window.__mythwroughtTest,profile=game?.fourBiomeProfile(),state=game?.duplicativeStatus();
  return !navigator.onLine&&profile?.seed===seed&&profile.generator===generator&&
    document.querySelector('#scene')?.dataset.gameMode==='duplicative-rpg'&&state?.player.id===1&&!state.paused&&!state.replayBacklog;
},{seed,generator});
async function closeMenu(){
  if(await page.locator('#closeHelp').isVisible())await page.locator('#closeHelp').tap();
}
async function playLease(){
  const name='mythwrought-duplicative-rpg-play-v1:'+seed;
  const actual=await page.evaluate(async name=>{
    const {held,pending}=await navigator.locks.query();
    return {held:held.filter(lock=>lock.name===name).map(({name,mode})=>({name,mode})),
      pending:pending.filter(lock=>lock.name===name).length};
  },name);
  assert.deepEqual(actual,{held:[{name,mode:'exclusive'}],pending:0});
  return actual;
}
async function saveLife(){
  if(!await page.locator('#closeHelp').isVisible())await page.locator('#menu').tap();
  const advanced=page.locator('#advancedMenu');
  if(await advanced.getAttribute('open')===null)await advanced.locator('summary').tap();
  await page.locator('#save').tap();
  await page.getByText('Lifetime and discoveries verified and saved',{exact:true}).waitFor();
  await ready();
}
const cache=()=>page.evaluate(name=>caches.has(name),cacheName);
const observe=()=>page.evaluate(id=>{
  const game=window.__mythwroughtTest,scene=document.querySelector('#scene');
  return {pose:game?.m5ObservedPose(),state:game?.duplicativeStatus(),actor:game?.frontierWildlife(id),
    health:game?.mobStatus()?.health,sky:scene?.dataset.skyClockTime,errors:game?.gpuUploadFaults(),
    profile:game?.fourBiomeProfile(),gameMode:scene?.dataset.gameMode,offline:!navigator.onLine};
},id);
function proof(includeRecording=false){
  return page.evaluate(async ({seed,generator,source,gathering,combat,legacy,includeRecording,dbName,storeName})=>{
    const [{openCheckpointStore},{LifetimeRecording},{duplicativeLifePorts}]=await Promise.all([
      import('/src/duplicative-rpg/checkpoint-store.mjs'),import('/src/duplicative-rpg/recording.mjs'),
      import('/src/duplicative-rpg/stock-world-slots.mjs')]);
    const owner=await openCheckpointStore(indexedDB,'mythwrought-duplicative-rpg-checkpoints-v1',{existingOnly:true});
    let saved;
    try{saved=await owner.load(String(seed));}finally{owner.close();}
    const {state,revision,runtime}=saved;
    const result={revision,identity:state.identity,lives:state.lives,clock:state.clock,runtime,legacy:legacy.map(([key])=>[key,localStorage.getItem(key)]),
      banks:Object.keys(localStorage).filter(key=>key.startsWith('mythwrought-duplicative-rpg-source-v1:'+seed+':')).sort()
        .map(key=>[key,localStorage.getItem(key)])};
    const [bytes,combatBytes]=await new Promise((resolve,reject)=>{
      const request=duplicativeLifePorts(localStorage,indexedDB,seed,1).indexedDB.open(dbName);
      request.onupgradeneeded=()=>request.transaction.abort();
      request.onerror=()=>reject(request.error);
      request.onsuccess=()=>{
        const db=request.result,tx=db.transaction(storeName,'readonly');
        const store=tx.objectStore(storeName);
        const records=(includeRecording?[gathering,combat]:[gathering])
          .map(generation=>store.get(JSON.stringify(['world:'+seed,generator,generation])));
        tx.oncomplete=()=>{db.close();resolve(records.map(record=>record.result??null));};
        tx.onabort=()=>{db.close();reject(tx.error);};
      };
    });
    if(!includeRecording)return bytes;
    const recorded=[],edits=[],strikes=[];
    const cursor=new LifetimeRecording(state.active,false).cursor();
    for(let row;(row=cursor.read());){
      if(row.receipt?.provenance?.source===source)recorded.push(row);
      if(row.receipt?.operation==='base-voxel')edits.push(row);
      if(row.receipt?.operation==='frontier-fauna-strike')strikes.push(row);
    }
    const sha=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',state.active.data)),
      byte=>byte.toString(16).padStart(2,'0')).join('');
    return {...result,sha,recorded,edits,strikes,bytes,combatBytes};
  },{seed,generator,source,gathering,combat,legacy,includeRecording,dbName:GAMEPLAY_DB,storeName:GAMEPLAY_STORE});
}
async function walk(key,targets){
  report[key]??=[];
  for(let index=0;index<targets.length;index+=24){
    const points=targets.slice(index,index+24);
    const result=await walkStockStopBatch(page,points,0,45000);
    report[key].push(...result.completed);
    if(result.blocked)report.walkRefusal=result.blocked;
    await preserve();
    assert.ok(!result.blocked&&result.completed.length===points.length,JSON.stringify(result.blocked));
  }
}
async function receipt(generation,claim){
  assert.equal(generation,gathering);
  const end=performance.now()+16000;
  do{
    const raw=await proof();
    const found=JSON.parse(raw)?.receipts.find(row=>row.claim===claim);
    if(found)return found;
    await page.waitForTimeout(150);
  }while(performance.now()<end);
  assert.fail('Missing exact original Wallrunner receipt '+claim);
}
try{
  await open(false);
  assert.equal(await page.evaluate(async()=>
    (await (await import('/src/manual-biomes/m5-offline-registration.mjs')).ensureM5OfflineCache()).supported),true);
  await wait(()=>Boolean(navigator.serviceWorker.controller));
  assert.equal(await cache(),true);
  await context.setOffline(true);
  await preserve('create original v92 in the stock Duplicative RPG New World menu');
  // Use the existing stock v93 test's single deterministic candidate draw.
  // New World still owns admission, profile creation and the initial lifetime.
  await page.evaluate(seed=>{
    const actual=crypto.getRandomValues.bind(crypto);
    let used=false;
    crypto.getRandomValues=values=>{
      if(!used&&values instanceof Int32Array&&values.length===1){used=true;values[0]=seed;return values;}
      return actual(values);
    };
  },seed);
  if(!await page.locator('#closeHelp').isVisible())await page.locator('#menu').tap();
  await page.getByLabel('New world mode').selectOption('duplicative-rpg');
  await page.locator('#newWorld').tap();
  await ready();
  await wait(()=>window.__mythwroughtTest.m5ObservedPose().onGround);
  const initial=await observe();
  assert.deepEqual([initial.state.original.spawn.x,initial.state.original.spawn.y,initial.state.original.spawn.z],spawn);
  assert.ok(initial.pose.onGround&&!initial.pose.creative&&Math.hypot(initial.pose.x-spawn[0],initial.pose.z-spawn[2])<.14&&
    Math.abs(initial.pose.feet-spawn[1])<.045);
  assert.equal(report.confirmations.length,1);
  assert.match(report.confirmations[0],/unused seed 27206 in Duplicative RPG/);
  report.created=initial;
  report.createdLease=await playLease();
  await page.locator('#frontierInventory').waitFor({state:'attached'});
  const before=await proof(true);
  assert.deepEqual(before.legacy,legacy);
  assert.deepEqual(before.edits,[]);
  assert.ok(before.banks.length>=2);
  assert.equal(JSON.parse(before.bytes).revision,0);
  await closeMenu();
  await preserve('walk the original ground runway, updraft and Terrace span');
  await walk('surface',[...surface,[vent.x,vent.lower,vent.z]]);
  await page.evaluate(()=>window.__mythwroughtTest.setOrientation(0,-.22));
  await page.keyboard.press('Space');
  await wait(({x,z,upper})=>{
    const pose=window.__mythwroughtTest.m5ObservedPose();
    return Math.hypot(pose.x-x,pose.z-z)<.18&&Math.abs(pose.feet-upper)<.035;
  },vent,60000);
  report.crest=await observe();
  await walk('span',[[496.5,147,516.5],local[0]]);
  await preserve('save the reached original Terrace through the stock menu');
  await saveLife();
  const approach=await proof(true);
  assert.deepEqual(approach.legacy,legacy);
  assert.deepEqual(approach.banks,before.banks);
  assert.deepEqual(approach.edits,[]);
  assert.deepEqual(approach.bytes,before.bytes);
  assert.deepEqual(approach.combatBytes,before.combatBytes);
  assert.deepEqual(approach.strikes,[]);
  assert.deepEqual(approach.recorded,[]);
  assert.equal(approach.runtime.pending,null);
  report.approachSave={head:{revision:approach.revision,clock:approach.clock,sha:approach.sha,identity:approach.identity},
    runtime:approach.runtime,observed:await observe(),lease:await playLease()};
  await closeMenu();
  await preserve('walk the live guard approach and retain the actual health and sky');
  report.beforeGuard=await observe();
  assert.equal(report.beforeGuard.health,100);
  await walk('terraces',local.slice(1,admissionIndex+1));
  const perchResidency=()=>page.evaluate(cells=>window.__mythwroughtTest.frontierFormationResidency(cells),perchCells);
  report.admission={first:await observe(),supportBefore:await perchResidency()};
  const arm=report.admission.first.pose;
  assert.ok(arm.onGround&&!arm.creative&&perchDistance(arm)>=2&&perchDistance(arm)<=19&&
    Math.floor(arm.x/16)===Math.floor(originalPerch[0]/16)&&Math.floor(arm.z/16)===Math.floor(originalPerch[2]/16));
  if(report.admission.supportBefore[0].value===0){
    await preserve('reveal the original perch column from the next stock waypoint');
    await walk('admissionReveal',[revealPoint]);
    report.admission.reveal=await observe();
    assert.ok(report.admission.reveal.pose.onGround&&perchDistance(report.admission.reveal.pose)<2);
    report.admission.supportRevealed=await perchResidency();
    assert.deepEqual(report.admission.supportRevealed.map(row=>row.value),[401,0]);
    await walk('admissionReveal',[local[admissionIndex]]);
  }
  report.admission.returned=await observe();
  const returned=report.admission.returned.pose;
  assert.ok(returned.onGround&&!returned.creative&&perchDistance(returned)>=2&&perchDistance(returned)<=19);
  report.admission.supportAtAnnulus=await perchResidency();
  assert.deepEqual(report.admission.supportAtAnnulus.map(row=>row.value),[401,0]);
  await preserve('wait within the original Wallrunner spawn annulus with the revealed perch');
  report.admission.naturalActor=await wait(({id,perch,cells})=>{
    const game=window.__mythwroughtTest;
    const [support,body]=game.frontierFormationResidency(cells);
    return support.value===401&&body.resident&&
      game.frontierWildlife(id).find(actor=>actor.origin.join()===perch.join());
  },{id,perch:originalPerch,cells:perchCells},12000).then(handle=>handle.jsonValue());
  report.admission.residentAtSpawn=await perchResidency();
  await walk('terraces',local.slice(admissionIndex+1));
  report.guardEntry=await observe();
  assert.ok(report.guardEntry.pose.onGround && !report.guardEntry.pose.creative);
  await preserve('verify the original guard strike, climb, downing and pending Gathering settlement');
  await witnessRetreat({page,wait,report,id,stockCamera:true});
  await collectPadScale({page,wait,report,id,stockCamera:true,
    records:generation=>{assert.equal(generation,gathering);return proof();},waitReceipt:receipt});
  const encountered=await observe();
  assert.equal(encountered.state.player.id,1);
  assert.equal(encountered.state.inventory[itemId],1);
  assert.equal(await page.evaluate(item=>window.__mythwroughtTest.duplicativeActor(1).inventory[item]?.count,itemId),1);
  assert.equal(await collectButton().isVisible(),false);
  await saveLife();
  const saved=report.saved=await proof(true);
  const exact=report.padScale.receipt;
  assert.deepEqual(JSON.parse(saved.bytes).receipts,[exact]);
  assert.deepEqual(saved.edits,[]);
  assert.deepEqual(saved.banks,before.banks);
  assert.deepEqual(saved.legacy,legacy);
  assert.equal(saved.runtime.pending,null);
  assert.equal(saved.lives,0);
  assert.equal(saved.recorded.length,1);
  const [{receipt:recorded}]=saved.recorded;
  assert.equal(recorded.operation,'frontier-yield');
  assert.deepEqual(recorded.inventory,[[itemId,{count:1}]]);
  assert.deepEqual(recorded.provenance,{ledger,revision:exact.revision,actor:exact.request.actorId,source,
    sourceRevision:exact.request.sourceRevision,attempt:exact.request.attemptId,claim:exact.claim});
  assert.deepEqual(JSON.parse(exact.request.evidence).origin,originalPerch);
  assert.equal(JSON.parse(exact.request.evidence).sourceVersion,sourceVersion);
  const combatReceipts=JSON.parse(saved.combatBytes).receipts;
  assert.equal(combatReceipts.length,6);
  const outcomes=combatReceipts.map(row=>JSON.parse(row.outcome));
  assert.deepEqual(outcomes.map(row=>[row.healthBefore,row.actor.health]),[[24,20],[20,16],[16,12],[12,8],[8,4],[4,0]]);
  assert.ok(outcomes.every(row=>row.actor.id===report.downed.id&&row.sourceVersion===sourceVersion));
  assert.deepEqual(outcomes.at(-1).defeatPoint,JSON.parse(exact.request.evidence).point);
  assert.equal(saved.strikes.length,combatReceipts.length);
  for(const [index,{receipt}] of saved.strikes.entries()){
    const {revision,claim,request}=combatReceipts[index];
    assert.deepEqual(receipt.outcome,outcomes[index]);
    assert.deepEqual(receipt.provenance,{ledger:combatLedger,revision,claim,actor:request.actorId,source:request.source,
      sourceRevision:request.sourceRevision,attempt:request.attemptId});
  }
  await preserve('exact active lifetime and one Pad Scale persisted before shutdown');
  await context.close();context=undefined;

  await open(true);
  await ready();
  await page.locator('#frontierInventory').waitFor({state:'attached'});
  await closeMenu();
  assert.equal(await cache(),true);
  const cold=await proof(true);
  assert.deepEqual(cold,saved);
  const recovered=await observe();
  assert.equal(recovered.state.inventory[itemId],1);
  assert.equal(recovered.state.player.id,1);
  assert.equal(await page.evaluate(item=>window.__mythwroughtTest.duplicativeActor(1).inventory[item]?.count,itemId),1);
  assert.deepEqual(recovered.errors,[]);
  assert.equal(await collectButton().isVisible(),false);
  assert.deepEqual(report.errors,[]);
  Object.assign(report,{cold:{revision:cold.revision,sha:cold.sha,lease:await playLease(),exact:true},pass:true});
  await preserve('complete');
}catch(error){
  report.failure=error.message;
  report.observed=page?await observe().catch(()=>null):null;
  await preserve();
  throw error;
}finally{
  await context?.close();
}
