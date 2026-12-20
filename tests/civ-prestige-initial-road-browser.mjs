// One typed, fresh, turn-zero original. Empty profile only. No catalog, settlement or role grant.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createServer} from 'node:http';
import {createRequire} from 'node:module';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {extname,resolve} from 'node:path';
import {gunzipSync} from 'node:zlib';
import {buildStageCacheManifest} from '../scripts/ci/build-stage-cache-manifest.mjs';
import {openVillagePlacementStage,consecutiveVillageRoadStages} from '../src/civilization/placement-stage.mjs';
import {describeProceduralSettlement} from '../src/civilization/settlement-identity.mjs';
import {inspectWalkableSettlementEntrance,verifyPavedVillageConnections} from '../src/civilization/village-connection.mjs';
import {pavedRoadPosition} from '../src/civilization/village-road.mjs';
import {BLOCK} from '../src/voxel.mjs';
import {inspectSavedVillageStage} from '../tools/civilization/village-plot-replay.mjs';
import {recoverScopedSettlementFixture} from './helpers/civ-reviewed-offline-stage.mjs';
import {walkStockStopBatch,aimStockVoxel} from './helpers/aetherwilds-stock-walk.mjs';

const [file,pairPin,sourceFile,manifestPin,out,extraStops='[]',...unknown]=process.argv.slice(2);
assert.ok(out && !unknown.length,'PAIR PAIR_SHA256 ORIGINAL_JSON_OR_GZ MANIFEST_SHA256 FRESH_OUTPUT [INTERIOR_STOPS]');
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const hash=x=>sha(JSON.stringify(x));
const started=performance.now();
const bytes=await readFile(file), manifest=await readFile('nonblock-stage-assets.json');
assert.deepEqual([sha(bytes),sha(manifest)],[pairPin,manifestPin]);
const {scope,placement,paving,planBytes}=JSON.parse(bytes);
const {assets}=JSON.parse(manifest), plan=JSON.parse(planBytes);
assert.deepEqual(await buildStageCacheManifest(process.cwd()),JSON.parse(manifest));
const release=(await readFile('sw-m5.js','utf8')).match(/const ASSET_RELEASE='([^']+)'/)[1];
assert.equal(plan.kind,'mythwrought.settlement-prestige.v1');
assert.deepEqual(scope,plan.scope);
assert.ok(consecutiveVillageRoadStages(placement,paving,scope));
const P=openVillagePlacementStage(placement,scope).stage,R=openVillagePlacementStage(paving,scope).stage;
assert.equal(hash(P.before),plan.beforeSha256);
assert.deepEqual(P.staged,R.before);
assert.deepEqual(P.plots,[{...plan.original,...plan.pose}]);
assert.deepEqual(R.plots,P.plots);
assert.deepEqual(R.road,plan.road.cells);
assert.ok(R.road.length && !P.extension && !R.extension);
assert.deepEqual(Object.keys(P.before).sort(),['base','manual14','pack2','pack3','pack5','profile']);
assert.deepEqual(JSON.parse(P.before.base[0]).edits,[]);
for(const k of ['manual14','pack2','pack3','pack5'])assert.ok(P.before[k].every(v=>v===null));
const raw=await readFile(sourceFile);
const original=JSON.parse(sourceFile.endsWith('.gz')?gunzipSync(raw):raw);
assert.equal(hash(original),plan.original.sourceVersion);
assert.equal(original.id,plan.original.canonicalId);
assert.equal(plan.pose.turns,0);
assert.ok(['house','greenhouse','theater'].includes(original.category));
const identity=describeProceduralSettlement({id:scope.site,biome:original.biome,classification:'village'});
assert.ok(identity);
const portals=original.portals.filter(p=>p.from==='outside'&&p.passable===true);
assert.equal(portals.length,1);
const globalAt=local=>local.map((n,i)=>n+plan.pose.origin[i]);
const features=original.placements.filter(p=>p.purpose && (p.operational===false ||
  (p.role==='furnishing' && p.workingMechanics===false && p.operational===undefined)) &&
  ['live:dirt','live:wood'].includes(p.asset)).map(p=>({at:globalAt(p.at),purpose:p.purpose,
    id:p.asset==='live:dirt'?BLOCK.DIRT:BLOCK.WOOD}));
const display=features.find(f=>f.purpose==='winter-root-display-no-harvest');
if(original.id==='r1:greenhouse:snow:small:001')
  assert.deepEqual(features.map(f=>f.purpose),['cold-storage-bench','dry-tools-bin','empty-frost-tray','winter-root-display-no-harvest']);
const threshold={at:globalAt(portals[0].at),facing:'north'};
assert.equal(plan.approaches.length,1);
const lane=plan.approaches[0];
assert.deepEqual(lane.at(-1),plan.road.route[0]);
assert.deepEqual([lane[0][0],lane[0][2]],[threshold.at[0],threshold.at[2]-1]);
const mounted=await inspectSavedVillageStage(paving,world=>{
  assert.ok(verifyPavedVillageConnections(world,[plan.road.route]).ok);
  const walk=inspectWalkableSettlementEntrance(world,{plan:{entrances:[threshold]},approaches:[lane]},threshold);
  assert.ok(walk?.forward.ok&&walk.reverse.ok);
  const road=plan.road.route.toReversed().slice(0,-1).map(([x,y,z])=>{
    const feet=world.get(x,y-1,z)===71?pavedRoadPosition(world,x,y,z).feet:y;
    return [x+.5,feet,z+.5];
  });
  return {walk,road};
},{allowCompactPack1:true});
const entrance=mounted.walk.course.map(({x,feet,z})=>[x+.5,feet,z+.5]);
const route=mounted.road.concat(entrance);
const interior=JSON.parse(extraStops);
assert.ok(Array.isArray(interior)&&interior.length<=32);
for(const point of interior){
  assert.ok(point.length===3&&point.every(Number.isFinite));
  assert.ok(original.walkable.some(at=>at.every((n,i)=>n===Math.floor(point[i]))));
  route.push(globalAt(point));
}
const expected=[sha(placement),sha(paving)];
const banks=image=>Object.fromEntries(Object.entries(image).map(([k,v])=>[k,hash(v)]));
const report={scope,identity,plot:P.plots[0],expected,pairPin,manifestPin,release,planSha256:sha(planBytes),
  beforeSha256:plan.beforeSha256,expectedBanks:banks(R.staged),mounted,route,errors:[],elapsed:{},
  settlementApproval:false,catalogApproval:false};
await mkdir(out);
const profile=resolve(out,'profile');
const progress=async phase=>{
  report.elapsed[phase]=performance.now()-started;
  await writeFile(resolve(out,'progress.json'),JSON.stringify(report,null,2)+'\n');
  console.log(phase,Math.round(report.elapsed[phase]));
};
const {chromium}=createRequire(import.meta.url)('playwright');
const mime={'.html':'text/html','.mjs':'text/javascript','.js':'text/javascript','.json':'application/json',
  '.css':'text/css','.webmanifest':'application/manifest+json','.gz':'application/gzip','.svg':'image/svg+xml','.png':'image/png'};
const server=createServer(async(req,res)=>{
  try {
    const path=new URL(req.url,'http://localhost').pathname;
    if(path==='/preboot')return res.writeHead(200,{'content-type':'text/html'}).end('<!doctype html><title>Isolated stock fixture</title>');
    const key='.'+path;
    if(!Object.hasOwn(assets,key))throw Error('unsealed path');
    const body=await readFile(path==='/'?'index.html':key);
    if(sha(body)!==assets[key])throw Error('stale asset');
    res.writeHead(200,{'content-type':mime[extname(key)]??(path==='/'?'text/html':'application/octet-stream'),
      'cache-control':'no-store'}).end(body);
  } catch {res.writeHead(404).end();}
});
await new Promise((ok,no)=>server.once('error',no).listen(0,'127.0.0.1',ok));
const origin='http://127.0.0.1:'+server.address().port;
const stop=()=>new Promise(ok=>{server.close(ok);server.closeAllConnections();});
let context,page;
async function launch(){
  context=await chromium.launchPersistentContext(profile,{executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,
    headless:true,viewport:{width:932,height:430},isMobile:true,hasTouch:true,
    args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-crash-reporter']});
  page=context.pages()[0]??await context.newPage();
  page.on('pageerror',e=>report.errors.push(e.message));
  page.on('crash',()=>report.errors.push('renderer crashed'));
  page.on('dialog',d=>d.accept());
  page.setDefaultTimeout(120000);
}
async function boot(){
  await context.setOffline(true);
  const response=await page.goto(origin+'/?alpha-preview',{waitUntil:'domcontentloaded'});
  assert.ok(response.fromServiceWorker());
  assert.equal(sha(await response.body()),assets['./']);
  await page.waitForFunction(s=>{
    const t=window.__mythwroughtTest,p=t?.fourBiomeProfile();
    return p?.seed===s.seed&&p.generator===s.generator&&t.ordinarySettlementStatus().saveLease;
  },scope);
  if(await page.locator('#closeHelp').isVisible())await page.locator('#closeHelp').tap();
}
async function inspect(){
  const result=await page.evaluate(async ({scope,road,features})=>{
    const [{inspectCombinedVillagePlacement},{mountainV8Storage},{readVillagePlacementSave},
      {settlementStageDigest:sha},{readOrdinarySettlementIndex,verifyOrdinarySettlementLocation}]=await Promise.all([
      import('/src/civilization/service-placement.mjs'),import('/src/manual-biomes/mountain-v8-isolated-storage.mjs'),
      import('/src/civilization/placement-save-repair.mjs'),import('/src/civilization/combined-settlement-region.mjs'),
      import('/src/civilization/ordinary-settlement-index.mjs')]);
    const t=window.__mythwroughtTest, storage=mountainV8Storage(localStorage);
    const isCurrent=s=>{
      const p=t.fourBiomeProfile();
      return p?.seed===scope.seed&&p.generator===scope.generator&&(!s||s.seed===p.seed&&s.generator===p.generator&&(!s.site||s.site===scope.site));
    };
    const journal=await inspectCombinedVillagePlacement({indexedDB,identity:scope,isCurrent,includePaving:true});
    const image=readVillagePlacementSave(storage,scope.seed,{includePack3:true});
    const row=readOrdinarySettlementIndex(storage,scope.seed,scope.generator)?.sites.find(r=>r.scope.site===scope.site);
    if(!row||!await verifyOrdinarySettlementLocation(indexedDB,row,isCurrent))throw Error('ordinary owner did not reopen');
    return {revisions:[journal.receipt?.revision,journal.paving?.revision,journal.revision],
      expected:[journal.placementSha256,journal.pavedStageSha256],name:row.name,roads:row.roads,
      blocks:road.map(({at})=>t.block(...at)),faults:t.gpuUploadFaults(),
      features:features.map(f=>({...f,id:t.block(...f.at)})),
      banks:Object.fromEntries(await Promise.all(Object.entries(image).map(async([k,v])=>[k,await sha(JSON.stringify(v))])))};
  },{scope,road:R.road,features});
  assert.deepEqual(result,{revisions:[1,2,2],expected,name:identity.name,roads:R.road.map(c=>c.at.join(',')),
    blocks:R.road.map(()=>71),features,faults:[],banks:report.expectedBanks});
  return result;
}
try{
  await launch();
  await page.goto(origin+'/preboot');
  await page.evaluate(async()=>{await navigator.serviceWorker.register('/sw-m5.js',{scope:'/',updateViaCache:'none'});});
  await page.waitForFunction(()=>navigator.serviceWorker.controller?.state==='activated');
  report.worker=await page.evaluate(async release=>{
    const cache=await caches.open('mythwrought-m5-shell-'+release);
    const port=new MessageChannel();
    const answer=new Promise(ok=>{port.port1.onmessage=e=>ok(e.data);});
    navigator.serviceWorker.controller.postMessage('mythwrought-worker-release',[port.port2]);
    return {release:await answer,count:(await cache.keys()).length};
  },release);
  assert.equal(report.worker.release,release);
  assert.equal(report.worker.count,Object.keys(assets).length-2);
  assert.ok(await recoverScopedSettlementFixture(page,{identity:scope,placement,paving,expected,name:identity.name}));
  await progress('mounted');
  await boot();
  report.before=await inspect();
  await progress('warm');
  const [x,y,z]=route[0];
  await page.evaluate(([x,y,z])=>window.__mythwroughtTest.teleportCave(Math.floor(x),Math.ceil(y),Math.floor(z)),[x,y,z]);
  await page.waitForFunction(([x,y,z])=>{
    const t=window.__mythwroughtTest,p=t.m5ObservedPose();
    return t.flightInfo().resident&&p.onGround&&!p.creative&&Math.hypot(p.x-x,p.z-z)<.06&&Math.abs(p.feet-y)<.025;
  },[x,y,z]);
  await aimStockVoxel(page,threshold.at,1.8);
  await page.evaluate(()=>new Promise(done=>{
    let frames=0;
    const ready=()=>++frames>=12?done():requestAnimationFrame(ready);
    requestAnimationFrame(ready);
  }));
  report.front=sha(await page.screenshot({path:resolve(out,'front.png')}));
  for(const [key,points] of [['inward',route],['outward',route.toReversed()]]){
    report[key]=await walkStockStopBatch(page,points,0,210000);
    await progress(key);
    assert.equal(report[key].completed.length,points.length,JSON.stringify(report[key].blocked));
    if(key==='inward'){
      const bed=original.placements.find(p=>p.asset==='pack5:082');
      if(bed){
        const at=globalAt(bed.at);
        report.bed=await page.evaluate(at=>window.__mythwroughtTest.pack5Block(...at),at);
        assert.equal(report.bed?.symbolicId,bed.asset);
        await aimStockVoxel(page,at);
      }else if(display) await aimStockVoxel(page,display.at);
      else await aimStockVoxel(page,globalAt([Math.floor(original.footprint.width/2),1,Math.floor(original.footprint.depth/2)]));
      await page.waitForTimeout(500);
      report.inside=sha(await page.screenshot({path:resolve(out,'inside.png')}));
    }
  }
  await aimStockVoxel(page,threshold.at,2);
  await page.waitForTimeout(800);
  report.returnView=sha(await page.screenshot({path:resolve(out,'returned.png')}));
  await page.locator('#menu').tap();
  if(await page.locator('#advancedMenu').getAttribute('open')===null)await page.locator('#advancedMenu summary').first().tap();
  await page.locator('#save').tap();
  await page.getByText('World edits verified and saved',{exact:true}).waitFor();
  report.settingsSave='World edits verified and saved';
  report.saved=await inspect();
  await context.close();context=null;
  await stop();
  await progress('saved');
  await assert.rejects(fetch(origin,{signal:AbortSignal.timeout(4000)}),e=>e.cause?.code==='ECONNREFUSED');
  report.originClosed='ECONNREFUSED';
  await launch();
  await boot();
  report.cold=await inspect();
  assert.deepEqual(report.cold,report.saved);
  assert.deepEqual(report.errors,[]);
  report.ok=true;
  await progress('cold');
}catch(e){
  report.error=String(e);report.ok=false;
  if(page&&!page.isClosed())await page.screenshot({path:resolve(out,'failure.png'),timeout:6000}).catch(()=>{});
  throw e;
}finally{
  await context?.close();
  if(server.listening)await stop();
  await writeFile(resolve(out,'report.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx'});
}
