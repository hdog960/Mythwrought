const __prestigeInstalledDependency=installedBrowserDependency({requireFromLauncher:createRequire(import.meta.url)});
import { installedBrowserDependency } from '../tools/civilization/ordinary-theater-browser-dependency.mjs';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readdir,readFile,writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { gunzipSync } from 'node:zlib';
import { consecutiveVillageRoadStages,openVillagePlacementStage } from '../src/civilization/placement-stage.mjs';
import { worldSlotKey } from '../src/seeds.mjs';
import { recoverScopedSettlementFixture } from './helpers/civ-reviewed-offline-stage.mjs';
import { aimStockVoxel,walkStockStop } from './helpers/aetherwilds-stock-walk.mjs';

// node tests/civ-small-desert-forge-browser.mjs --native-preflight
// node tests/civ-small-desert-forge-browser.mjs --warm FRESH_PROFILE FRESH_REPORT
// node tests/civ-small-desert-forge-browser.mjs --cold CLOSED_WARM_PROFILE FRESH_REPORT WARM_REPORT
const [mode,profile,output,warmReportPath]=process.argv.slice(2);
assert.ok(['--native-preflight','--warm','--cold'].includes(mode));
const cold=mode==='--cold';
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const evidence=new URL('../docs/developer-checkpoints/evidence/2026-12-14/',import.meta.url);
const proofBytes=await readFile(new URL('original-desert-small-blacksmith-copperfold-town-stock-fixture.json',evidence));
const native=JSON.parse(proofBytes);
const [target]=native.observations, expected=[target.exactStageSha256,target.paving.sha256];
const archive=await readFile(new URL('original-desert-small-blacksmith-copperfold-town-stock-pair.json.gz',evidence));
const {placement,paving}=JSON.parse(gunzipSync(archive));
const {scope}=native;
assert.equal(native.settlement,'Coppermarket');
assert.deepEqual([sha(placement),sha(paving)],expected);
assert.ok(consecutiveVillageRoadStages(placement,paving,scope));
const {stage}=openVillagePlacementStage(paving,scope);
const [building]=stage.plots;
assert.deepEqual([building.canonicalId,building.sourceVersion,building.origin,building.turns],
  [native.original,native.sourceVersion,target.origin,0]);
const [draw]=target.paving.indexed;
const manualCells=JSON.parse(stage.staged.manual14[0]).entries.map(({at})=>at);
assert.equal(manualCells.length,target.paving.manualRows);
assert.ok(target.publicEntrance&&target.paving.entrance&&target.workday.forward.ok&&target.workday.reverse.ok);
assert.equal(target.workday.registeredStockPolicy,null);
if(mode==='--native-preflight'){
  console.log(JSON.stringify({scope,original:building,receipts:expected,draw,collisionAndSelection:target.paving.manualCollisionAndSelectionSha256}));
  process.exit(0);
}

const {VEILREACH_ORIGIN:origin,CHROMIUM_EXECUTABLE_PATH:executablePath,CIV_SMALL_FORGE_RELEASE:release,
  CIV_SMALL_FORGE_MANIFEST_SHA256:manifestSha256,CIV_SMALL_FORGE_EXPECT_WORKER:workerMode}=process.env;
const expectWorker=workerMode==='1';
assert.ok(profile&&output&&/^http:\/\/127\.0\.0\.1:\d+\/$/.test(origin)&&release&&/^[a-f0-9]{64}$/.test(manifestSha256));
assert.equal(Boolean(warmReportPath),cold);
const list=await readdir(profile).catch(error=>{if(error.code==='ENOENT')return [];throw error;});
assert.ok(cold?list.length>0:list.length===0);
const warmBytes=cold&&await readFile(warmReportPath), warm=warmBytes&&JSON.parse(warmBytes);
const requiredAssets=['./src/main.mjs','./src/civilization/settlement-materializer.mjs','./src/builder-assets/manual14-layer.mjs',
  './src/builder-assets/manual14-mesh.mjs','./src/terrain-mesh-composition.mjs','./src/civilization/original-blacksmith-hearth.mjs'];
const manifest=Buffer.from(await (await fetch(new URL('nonblock-stage-assets.json',origin))).arrayBuffer());
assert.equal(sha(manifest),manifestSha256);
const {version,assets}=JSON.parse(manifest);
const checkedAssets=Object.fromEntries(await Promise.all(requiredAssets.map(async path=>{
  assert.match(assets[path],/^[0-9a-f]{64}$/);
  const response=await fetch(new URL(path,origin));
  assert.ok(response.ok);
  assert.equal(sha(Buffer.from(await response.arrayBuffer())),assets[path],path);
  return [path,assets[path]];
})));
const report={scope,original:building,stage:'verified immutable preview and matching native receipt pair',mode,release,manifestSha256,version,
  assets:checkedAssets,fixtureSha256:sha(archive),nativePlanSha256:sha(proofBytes),receipts:expected,
  ...(expectWorker&&{expectWorker:true}),productionQualified:false,functionalQualified:false,errors:[],walk:[]};
if(cold)assert.deepEqual([warm.stage,warm.scope,warm.receipts,warm.release,warm.manifestSha256,warm.errors],
  ['original Small forge stock draw and circulation verified',scope,expected,release,manifestSha256,[]]);
if(cold&&expectWorker)assert.ok(warm.worker.workday.movement.completedCycles>=1);
const legacyKey=worldSlotKey(179);
const independentSave=JSON.stringify({schema:1,seed:179,edits:[[42,64,-42,3]]});
await writeFile(output,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
const {chromium}=__prestigeInstalledDependency;
const viewport={width:844,height:390};
const context=await chromium.launchPersistentContext(profile,{executablePath,viewport,isMobile:true,hasTouch:true,
  args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await context.newPage();
await Promise.all(context.pages().filter(tab=>tab!==page).map(tab=>tab.close()));
page.on('pageerror',error=>report.errors.push(error.message));
page.on('dialog',dialog=>dialog.accept());
const wait=(fn,arg)=>page.waitForFunction(fn,arg,{timeout:150000,polling:150}).then(handle=>handle.jsonValue());
const saved=()=>writeFile(output,JSON.stringify(report,null,2)+'\n');

function captureGroundBuffer(witness){
  const data=new WeakMap();
  const digest=async view=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',view)),
    value=>value.toString(16).padStart(2,'0')).join('');
  window.__smallForgeDraws=[];
  const proto=WebGL2RenderingContext.prototype,put=proto.bufferData,draw=proto.drawElements;
  proto.bufferData=function(target,value,...extra){
    put.call(this,target,value,...extra);
    const vertex=target===this.ARRAY_BUFFER&&value instanceof Float32Array&&value.byteLength===witness.vertexBytes;
    const element=target===this.ELEMENT_ARRAY_BUFFER&&value instanceof Uint16Array&&value.byteLength===witness.indexBytes;
    if(!vertex&&!element)return;
    const handle=this.getParameter(vertex?this.ARRAY_BUFFER_BINDING:this.ELEMENT_ARRAY_BUFFER_BINDING);
    if(handle)data.set(handle,{digest:digest(value),observed:false});
  };
  proto.drawElements=function(mode,count,type,offset){
    draw.call(this,mode,count,type,offset);
    if(mode!==this.TRIANGLES||count!==witness.indexCount||type!==this.UNSIGNED_SHORT||offset!==0)return;
    const vertex=data.get(this.getParameter(this.ARRAY_BUFFER_BINDING));
    const element=data.get(this.getParameter(this.ELEMENT_ARRAY_BUFFER_BINDING));
    if(!vertex||!element||vertex.observed)return;
    const program=this.getParameter(this.CURRENT_PROGRAM),aPos=this.getAttribLocation(program,'aPos'),aMat=this.getAttribLocation(program,'aMat');
    const stockState=aPos>=0&&aMat>=0&&this.getVertexAttrib(aPos,this.VERTEX_ATTRIB_ARRAY_STRIDE)===36&&
      this.getVertexAttrib(aMat,this.VERTEX_ATTRIB_ARRAY_ENABLED)===true;
    vertex.observed=true;
    void Promise.all([vertex.digest,element.digest]).then(([vertexSha256,indexSha256])=>{
      if(vertexSha256===witness.vertexSha256&&indexSha256===witness.indexSha256)
        window.__smallForgeDraws.push({vertexSha256,indexSha256,count,stockState});
    });
  };
}
await page.addInitScript(captureGroundBuffer,draw);

async function readBack(){
  return page.evaluate(async ({scope,manualCells,hearth,anvil,legacyKey})=>{
    const [{inspectCombinedVillagePlacement},{readVillagePlacementSave},{mountainV8Storage}]=await Promise.all([
      import('/src/civilization/service-placement.mjs'),import('/src/civilization/placement-save-repair.mjs'),
      import('/src/manual-biomes/mountain-v8-isolated-storage.mjs')]);
    const game=window.__mythwroughtTest,storage=mountainV8Storage(localStorage);
    const receipt=await inspectCombinedVillagePlacement({indexedDB,identity:scope,isCurrent:()=>true,includePaving:true});
    const rows=manualCells.map(at=>{
      const row=game.manual14Block(...at);
      if(!row)throw Error('Original manual fixture is missing at '+at.join(','));
      return [at,row.asset,row.orientation,row.variant,row.shape.collisionBoxes,row.shape.selectionBoxes];
    });
    const payload=new TextEncoder().encode(JSON.stringify(rows));
    const physical=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',payload)),n=>n.toString(16).padStart(2,'0')).join('');
    const exterior=game.manual14Block(...hearth),bench=game.pack5Block(...anvil);
    const {glError,contextLost}=game.mobAcceptanceSnapshot();
    return {offline:!navigator.onLine,ownership:[receipt.placementSha256,receipt.pavedStageSha256],
      image:readVillagePlacementSave(storage,scope.seed),physical,hearth:exterior?.variant,anvil:bench,
      legacy:localStorage.getItem(legacyKey),glError,contextLost,faults:game.gpuUploadFaults()};
  },{scope,manualCells,hearth:target.workday.hearth,anvil:target.workday.anvil,legacyKey});
}
async function verifySaved(){
  const actual=await readBack();
  assert.deepEqual(actual.ownership,expected);
  assert.deepEqual(actual.image,stage.staged);
  assert.deepEqual([actual.offline,actual.physical,actual.hearth,actual.legacy,actual.glError,actual.contextLost,actual.faults],
    [true,target.paving.manualCollisionAndSelectionSha256,'open-flue',independentSave,0,false,[]]);
  assert.deepEqual([actual.anvil.anchor,actual.anvil.symbolicId,actual.anvil.rotation,actual.anvil.variant],
    [target.workday.anvil,'pack5:088',0,'blackiron-horn']);
  return {physical:actual.physical,anvil:actual.anvil,offline:true,gpuErrors:actual.glError,contextLost:actual.contextLost,
    exactImage:true,legacy:true,ownership:actual.ownership};
}

async function verifyWorker(){
  const id=scope.site+':blacksmith';
  const station=target.workday.route.at(-1);
  const citizen=await wait(({scope,id,station,cold,minimum})=>{
    const row=window.__mythwroughtTest.ordinaryVillageWorkday('blacksmith',scope.site);
    if(row?.id!==id||!row.actor?.grounded||row.completedCycles<minimum)return false;
    if(cold)return row.restored&&row;
    return row.intent==='work-at-anvil'&&Math.hypot(...row.actor.position.map((value,i)=>value-station[i]))<.18&&row;
  },{scope,id,station,cold,minimum:warm?.worker?.workday.movement.completedCycles??1});
  const savedWorkday=await page.evaluate(async ({scope,id})=>{
    const [{mountainV8Storage},{saveFingerprint}]=await Promise.all([
      import('/src/manual-biomes/mountain-v8-isolated-storage.mjs'),import('/src/persistence.mjs')]);
    const bytes=mountainV8Storage(localStorage).getItem('mythwrought-civ-'+id+'-workday-v1:'+scope.seed);
    const row=JSON.parse(bytes);
    if(saveFingerprint(row.payload)!==row.checksum)throw Error('Small forge workday checksum differs');
    return JSON.parse(row.payload);
  },{scope,id});
  assert.deepEqual([savedWorkday.id,savedWorkday.placement],[id,expected[0]]);
  assert.ok(savedWorkday.movement.completedCycles>=1);
  if(cold)assert.deepEqual([citizen.registrationRevision,citizen.placementRevision],
    [warm.worker.citizen.registrationRevision,warm.worker.citizen.placementRevision]);
  return {citizen,workday:savedWorkday};
}

try{
  if(!cold){
    report.stage='install exact worker and commit the scoped reviewed stage pair';
    const blank=new URL('native-stage-start',origin).href;
    await page.route(blank,route=>route.fulfill({status:200,contentType:'text/html',body:'<!doctype html>'}));
    await page.goto(blank);
    await page.unroute(blank);
    assert.equal(await page.evaluate(async ({legacyKey,independentSave})=>{
      localStorage.setItem(legacyKey,independentSave);
      const {ensureM5OfflineCache}=await import('/src/manual-biomes/m5-offline-registration.mjs');
      return (await ensureM5OfflineCache()).supported;
    },{legacyKey,independentSave}),true);
    await wait(()=>Boolean(navigator.serviceWorker.controller));
    await context.setOffline(true);
    assert.ok(await recoverScopedSettlementFixture(page,{identity:scope,placement,paving,expected,name:native.settlement}));
  }else{
    report.warmReportSha256=sha(warmBytes);
    await context.setOffline(true);
  }
  report.stage='open the native Town through the installed offline worker';
  await saved();
  const launch=new URL(cold?'?alpha-preview&small-forge-cold=1':'?alpha-preview',origin);
  assert.ok((await page.goto(launch.href,{waitUntil:'domcontentloaded'})).fromServiceWorker());
  assert.equal(await page.locator('meta[name="mythwrought-release"]').getAttribute('content'),release);
  await wait(({seed,generator})=>{
    const game=window.__mythwroughtTest,profile=game?.fourBiomeProfile();
    return profile?.seed===seed&&profile.generator===generator&&game.ordinarySettlementStatus()?.saveLease&&
      game.m5ObservedPose()?.creative===false;
  },scope);
  const before=await verifySaved();
  if(cold)assert.deepEqual(before,warm.recovery);
  if(await page.locator('#closeHelp').isVisible())await page.locator('#closeHelp').tap();
  const entrance=target.entrances[0].at;
  await page.evaluate(at=>window.__mythwroughtTest.teleportCave(...at),entrance);
  await wait(([x,y,z])=>{
    const p=window.__mythwroughtTest.m5ObservedPose();
    return p.onGround&&!p.creative&&Math.hypot(p.x-x-.5,p.feet-y+.5,p.z-z-.5)<.06&&p;
  },entrance);
  report.stage='check the exact nine-float draw while grounded at the original forge';
  await saved();
  await aimStockVoxel(page,target.workday.hearth);
  report.draw=await wait(()=>window.__smallForgeDraws.find(item=>item.stockState));
  if(cold)assert.deepEqual(report.draw,warm.draw);
  else{
    const approach=Array.from({length:4},(_,index)=>[entrance[0]+.5,entrance[1]-.5,entrance[2]-.5-index]);
    const face=target.workday.route.findIndex(point=>point.every((value,axis)=>value===approach.at(-1)[axis]));
    assert.ok(face>=0);
    for(const point of [...approach,...target.workday.route.slice(face+1)])
      report.walk.push({point,reached:await walkStockStop(page,point,-.11)});
    await aimStockVoxel(page,target.workday.anvil);
    const shot=await page.screenshot();
    await writeFile(output+'.interior.png',shot,{flag:'wx'});
    report.capture={sha256:sha(shot),viewport,pendingVisualReview:true};
  }
  report.recovery=await verifySaved();
  assert.deepEqual(report.recovery,before);
  if(expectWorker){
    report.stage=cold?'verify the exact original forge worker resumed his saved route':'observe a completed original forge workday at the anvil';
    await saved();
    report.worker=await verifyWorker();
  }
  assert.deepEqual(report.errors,[]);
  report.stage=cold?'original Small forge exact draw and save recovered in a separate offline launch':
    'original Small forge stock draw and circulation verified';
}catch(error){
  report.failure=error.message;
  throw error;
}finally{
  await saved();
  await context.close();
}

