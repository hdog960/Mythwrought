import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';
const [native,out]=process.argv.slice(2);
assert.ok(native&&out,'Pass the native report and a browser evidence output directory');
const url=path=>new URL(path,process.env.VEILREACH_ORIGIN??'http://127.0.0.1:4331').href;
await mkdir(out,{recursive:true});
const bytes=await readFile(native);
const source=JSON.parse(native.endsWith('.gz')?gunzipSync(bytes):bytes);
assert.equal(source.nativePlacementPassed,true);
const {scope,origin,saved,route}=source.found;
const {seed,generator}=scope;
const {chromium}=createRequire(import.meta.url)('playwright');
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,args:[
  '--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const context=await browser.newContext({viewport:{width:956,height:440},isMobile:true,hasTouch:true});
const page=await context.newPage();
const report={scope,origin,sourceVersion:source.version,errors:[],consoleErrors:[],stage:'verified installed startup'};
const wait=(fn,arg,timeout=90000)=>page.waitForFunction(fn,arg,{timeout,polling:90});
const active=()=>wait(({seed,generator})=>{
  const g=window.__mythwroughtTest?.fourBiomeProfile();
  return g?.seed===seed&&g.generator===generator&&document.querySelector('#notice').hidden&&
    document.querySelector('#scene').dataset.mobWriter==='active';
},scope,150000);
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
page.on('pageerror',error=>report.errors.push(error.message));
page.on('console',message=>{if(message.type()==='error')report.consoleErrors.push(message.text());});
page.on('dialog',dialog=>dialog.accept());
try{
  await page.route('**/native-stage-start',route=>route.fulfill({status:200,contentType:'text/html',body:'<!doctype html>'}));
  await page.goto(url('/native-stage-start'));
  await page.evaluate(async ({seed,generator})=>{
    const {SELECTED_SEED_KEY,worldSlotKey}=await import('/src/seeds.mjs');
    localStorage.setItem(SELECTED_SEED_KEY,'179');
    localStorage.setItem(worldSlotKey(179),JSON.stringify({schema:1,seed:179,edits:[[42,64,-42,3]]}));
  },scope);
  await page.goto(url('/?alpha-preview'));
  await wait(()=>Boolean(window.__mythwroughtTest));
  assert.equal(await page.evaluate(async()=> (await (await import('/src/manual-biomes/m5-offline-registration.mjs')).ensureM5OfflineCache()).supported),true);
  await wait(()=>Boolean(navigator.serviceWorker.controller));
  report.release=await page.locator('meta[data-mw-release]').getAttribute('content');
  report.stage='authenticate native construction in disposable profile';
  const prepared=await page.evaluate(async ({seed,generator,saved})=>{
    const [{createMountainV8IsolatedWorld},{mountainV8Storage},{inspectM2WorldExport,saveM2World},
      {createManual14SavedBridge},{fourRegionProfile}]=await Promise.all([
      import('/src/manual-biomes/mountain-v8-new-world-admission.mjs'),
      import('/src/manual-biomes/mountain-v8-isolated-storage.mjs'),
      import('/src/manual-biomes/m2-runtime-bridge.mjs'),
      import('/src/builder-assets/manual14-layer.mjs'),
      import('/src/manual-biomes/profile-world.mjs'),
    ]);
    await createMountainV8IsolatedWorld(String(seed),{confirmed:true,generator});
    const storage=mountainV8Storage(localStorage);
    const {world}=inspectM2WorldExport(JSON.stringify({kind:'mythwrought-four-biomes-export',version:1,
      profile:fourRegionProfile(seed,generator),world:saved.base,pack2:saved.pack2}));
    const adopted=saveM2World(storage,world,{select:false});
    if(!adopted.ok)throw Error(adopted.reason);
    const bridge=createManual14SavedBridge(world,storage,{allowCompactPack1:true});
    const result=bridge.placeMany(saved.manual14.entries);
    if(!result.ok)throw Error(result.reason);
    const raw=storage.getItem('mythwrought.manual14.seed.'+seed);
    return {raw,count:bridge.layer.size(),profile:world.base.generationProfile};
  },{seed,generator,saved});
  assert.equal(prepared.count,760);
  assert.equal(prepared.raw,JSON.stringify(saved.manual14));
  await context.setOffline(true);
  await page.locator('#menu').tap();
  await page.locator('#seedInput').fill(String(seed));
  await page.locator('#switchWorld').tap();
  await active();
  report.stage='walk original grade and south doorway';
  const start=route[0],stop=route.at(-1);
  await page.evaluate(({start,origin})=>{
    const game=window.__mythwroughtTest;
    game.teleportCave(...start);
    game.aimAt(origin[0]+12,origin[1]+3,origin[2]+21);
  },{start,origin});
  await wait(([x,y,z])=>{
    const g=window.__mythwroughtTest,p=g.m5ObservedPose();
    return p.onGround&&g.flightInfo().resident&&Math.hypot(p.x-x-.5,p.feet-y,p.z-z-.5)<.10&&
      Number(document.querySelector('#scene').dataset.manual14VisibleInstances)>500;
  }, start);
  await page.screenshot({path:out+'/original-lumberyard-approach.png'});
  await page.evaluate(()=>{document.activeElement?.blur();window.__mythwroughtTest.setOrientation(Math.PI,0);});
  await page.keyboard.down('w');
  try{
    await wait(([x,y,z])=>{
      const g=window.__mythwroughtTest,p=g.m5ObservedPose();
      return p.onGround&&!p.creative&&Math.floor(p.x)===x&&Math.floor(p.z)===z&&Math.abs(p.feet-y)<.05;
    },stop,25000);
  }finally{await page.keyboard.up('w');}
  const pose=await page.evaluate(()=>window.__mythwroughtTest.m5ObservedPose());
  const check=()=>page.evaluate(async seed=>{
    const {mountainV8Storage}=await import('/src/manual-biomes/mountain-v8-isolated-storage.mjs');
    const {worldSlotKey}=await import('/src/seeds.mjs');
    const store=mountainV8Storage(localStorage),d=document.querySelector('#scene').dataset;
    return {terrain:store.getItem(worldSlotKey(seed)),manual:store.getItem('mythwrought.manual14.seed.'+seed),
      count:window.__mythwroughtTest.snapshot().manual14PhysicalBlocks,resident:Number(d.manual14VisibleInstances),
      meshVertices:Number(d.manual14MeshVertices),gpuRetries:window.__mythwroughtTest.snapshot().gpuRetry.failures};
  },seed);
  const before=await check();
  assert.equal(before.count,760);
  assert.equal(before.manual,prepared.raw);
  assert.equal(before.gpuRetries,0);
  assert.ok(before.meshVertices>15000&&before.meshVertices<50000);
  await page.screenshot({path:out+'/original-lumberyard-inside.png'});
  report.stage='exact installed cold recovery';
  await page.reload();
  await active();
  const reopened=await check();
  assert.equal(reopened.count,760);
  assert.equal(reopened.manual,prepared.raw);
  assert.equal(reopened.terrain,before.terrain);
  assert.equal(await page.evaluate(()=>navigator.onLine),false);
  assert.deepEqual(report.errors,[]);
  assert.deepEqual(report.consoleErrors,[]);
  Object.assign(report,{pose,installedOwners:source.found.meshes,groundedApproachPositions:route.length,
    actualSourceCells:source.found.exactCells,manualCount:before.count,primarySha256:sha(before.terrain),sidecarSha256:sha(before.manual),
    resident:before.resident,meshVertices:before.meshVertices,gpuRetries:before.gpuRetries,exactColdRecovery:true,stage:'complete'});
}catch(error){report.error=String(error);throw error;}
finally{
  await writeFile(out+'/report.json',JSON.stringify(report,null,2)+'\n');
  console.log(JSON.stringify(report));
  await browser.close();
}
