import {judgeFrame,checkBurst,finishWarm} from '../tools/civilization/large-palace-views.mjs';
import {sourceOwnerKeys} from './helpers/civ-prestige-visual-views.mjs';
// One-site installed public access only. Never write an approval or register a worker.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createServer } from 'node:http';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { resolve, extname } from 'node:path';
import { pathToFileURL } from 'node:url';
import { gunzipSync } from 'node:zlib';
import { alphaBuildingScope } from '../assets/civilization/alpha-1515-scope.mjs';
import { allowsNewAlphaBuilding } from '../src/civilization/alpha-building-scope.mjs';
import { archiveViews,checkNativeVisit,checkPublicIntake } from '../tools/civilization/archive-consultation-609.mjs';
import { villagePlacementStageScope, openVillagePlacementStage, consecutiveVillageRoadStages } from '../src/civilization/placement-stage.mjs';
import { describeProceduralSettlement } from '../src/civilization/settlement-identity.mjs';
import { resolveManualFivePackAsset } from '../src/builder-assets/manual-five-pack.mjs';
import { biome130Block } from '../src/biome130-registry.mjs';
import { RENDER_PREF } from '../src/render-budget.mjs';
import { BLOCK } from '../src/voxel.mjs';
import { ordinaryTheaterBrowserDependency } from '../tools/civilization/ordinary-theater-browser-dependency.mjs';
import { openPinnedBuilderSources } from '../tools/civilization/pinned-builder-sources.mjs';
import { buildStageCacheManifest } from '../scripts/ci/build-stage-cache-manifest.mjs';
import { recoverScopedSettlementFixture } from './helpers/civ-reviewed-offline-stage.mjs';
import { startColdCustody, retireSavedTab, readSessions, readDocumentHistory } from './helpers/civ-prestige-cold-custody-observed.mjs';
import { walkStockStopBatch, aimStockVoxel } from './helpers/aetherwilds-stock-walk.mjs';
import { sourceVisualOccupancy } from './helpers/civ-prestige-visual-handoff.mjs';

const [builder, input, manifestPin, out] = process.argv.slice(2);
assert(out, 'Pass BUILDER NATIVE_DIRECTORY MANIFEST_SHA256 FRESH_OUTPUT_DIRECTORY');
const sha = b => createHash('sha256').update(b).digest('hex');
const hash = x => sha(JSON.stringify(x));
const json = (file, data) => writeFile(resolve(out, file), JSON.stringify(data, null, 2) + '\n', { flag: 'wx' });
const [manifest, sourceBytes, nativeBytes, pairBytes] = await Promise.all([
  'nonblock-stage-assets.json', ...['source', 'native', 'pair'].map(name => resolve(input, name + '.json'))
].map(path => readFile(path)));
assert.equal(sha(manifest), manifestPin);
assert.equal(sha(pairBytes),'d1230998db0560d5649807d7524c36a29394cec81c7ac06257ff681acdc9dd42');
assert.equal(sha(nativeBytes),'e46632a2b459f1fc1be7f6c5409f06c5398e3a7dadaf43a6a77f691de023a6d6');
assert.equal(sha(await readFile('src/builder-assets/pack3-runtime.mjs')),'81ba11be5b3e02149f7d0abff7fcdc9d74e2a1256623bc28aa5393f8da5fd530');
assert.deepEqual(await buildStageCacheManifest(process.cwd()), JSON.parse(manifest));
const { assets } = JSON.parse(manifest);
const source = JSON.parse(sourceBytes), native = JSON.parse(nativeBytes), { placement, paving } = JSON.parse(pairBytes);
const scope = villagePlacementStageScope(placement);
assert(consecutiveVillageRoadStages(placement, paving, scope));
const P = openVillagePlacementStage(placement, scope).stage, R = openVillagePlacementStage(paving, scope).stage;
assert.equal(P.plots.length, 1);
const [plot] = P.plots, { canonicalId: id, sourceVersion: version, origin: offset } = plot;
const intake=checkPublicIntake(id,version);
assert(allowsNewAlphaBuilding(plot) && plot.turns === 0);
assert.equal(sha(sourceBytes), version);
const production = JSON.parse(gunzipSync(await readFile('assets/civilization/ordinary-desert-production/production-approvals.json.gz')));
assert(!production.admissions.some(r => r.canonicalId === id || r.sourceVersion === version));
const { builderHead, builderTree, sources, git } = await openPinnedBuilderSources(builder);
const record = sources.get(id);
assert.deepEqual([builderHead, builderTree], [alphaBuildingScope.builderHead, alphaBuildingScope.builderTree]);
assert.deepEqual([native.builderHead, native.builderTree], [builderHead, builderTree]);
assert.equal(record.version, version);
assert.equal(git('rev-parse','HEAD:' + record.sourcePath),record.sourceBlob);
const { createPlacementContract } = await import(pathToFileURL(resolve(builder, 'src/building-pool/unified/placement.mjs')));
const {visit,contract,route,accepted}=checkNativeVisit(source,native,{placement,paving},record,createPlacementContract);
const replayBytes=await readFile(resolve(input,'replay.json'));
const replay=JSON.parse(replayBytes);
assert.deepEqual([replay.visit,replay.pairSha256,replay.nativeReportSha256,replay.path.slice(1),replay.interiors],
  [visit,sha(pairBytes),sha(nativeBytes),route,accepted.interiors]);
assert(replay.saveUnchanged && replay.walk.ok && replay.walk.inward.ok && replay.walk.outward.ok);
const expected=[sha(placement),sha(paving)], identity=describeProceduralSettlement(native.site);
const at=point=>point.map((n,i)=>n+offset[i]);
const [gx,gy,gz]=visit.gate, [rx,ry,rz]=R.road[0].at;
const base = {'base:wood': BLOCK.WOOD, 'base:stone': BLOCK.STONE, 'base:deepstone': BLOCK.DEEPSTONE};
const numericIds = new Map();
function physicalId(asset) {
  if (!numericIds.has(asset)) numericIds.set(asset, base[asset] ?? (asset.startsWith('biome130:') ?
    biome130Block(asset).blockId : resolveManualFivePackAsset(asset).numericId));
  return numericIds.get(asset);
}
const rows = source.cells.map(({at: p, asset, role}) => ({
  at: at(p), role, manual: /^pack[14]:/.test(asset),
  id: physicalId(asset)
}));
const {chromium, executablePath, identity: browserDependency} = ordinaryTheaterBrowserDependency();
await mkdir(out);
const profile = resolve(out, 'profile'), start = performance.now();
const report = {
  schema: 'mythwrought.original-institution-visit.v1', scope, plot, record, builderHead, builderTree,
  site:native.site, role:visit, intake,replaySha256:sha(replayBytes),
  pairSha256: sha(pairBytes), nativeReportSha256: sha(nativeBytes), manifestSha256: manifestPin,
  runnerSha256: sha(await readFile(new URL(import.meta.url))), contractSha256: hash(contract),
  expected, beforeSha256: hash(P.before), expectedBanks: Object.fromEntries(Object.entries(R.staged).map(([k,v])=>[k,hash(v)])),
  browserDependency, errors:[], elapsed:{}, admitted:false, verified:false
};
function progress(phase) {
  report.elapsed[phase] = Math.round(performance.now() - start);
  console.log(id, phase, report.elapsed[phase]);
}
const mime = {'.html':'text/html','.mjs':'text/javascript','.js':'text/javascript','.json':'application/json',
  '.css':'text/css','.webmanifest':'application/manifest+json','.gz':'application/gzip','.svg':'image/svg+xml','.png':'image/png'};
const release = (await readFile('sw-m5.js','utf8')).match(/const ASSET_RELEASE='([^']+)'/)[1];
const server = createServer(async(req,res) => {
  try {
    const path = new URL(req.url,'http://localhost').pathname;
    if (path === '/preboot') return res.writeHead(200,{'content-type':'text/html'}).end('<!doctype html><title>Local install</title>');
    const key = '.' + path;
    if (!Object.hasOwn(assets, key)) throw Error('Unsealed URL');
    const body = await readFile(path === '/' ? 'index.html' : key);
    assert.equal(sha(body),assets[key]);
    res.writeHead(200,{'content-type':mime[extname(key)] ?? (path==='/'?'text/html':'application/octet-stream'),'cache-control':'no-store'}).end(body);
  } catch { res.writeHead(404).end(); }
});
await new Promise((ok,no)=>server.once('error',no).listen(0,'127.0.0.1',ok));
const origin = 'http://127.0.0.1:' + server.address().port;
const stop = () => new Promise(ok=>{server.close(ok);server.closeAllConnections();});
let context, page, custody;
async function launch(label) {
  context = await chromium.launchPersistentContext(profile, {executablePath, headless:true, viewport:{width:640,height:330},
    isMobile:true, hasTouch:true, env:{...process.env, EGL_PLATFORM:'surfaceless', LIBGL_ALWAYS_SOFTWARE:'1', LP_NUM_THREADS:'2'},
    args:['--enable-gpu','--ignore-gpu-blocklist','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=gl-egl','--ozone-platform=headless','--disable-crash-reporter']});
  page = context.pages()[0] ?? await context.newPage();
  page.on('pageerror',e=>{console.warn(e.message);report.errors.push(e.message);});
  page.on('crash',()=>report.errors.push('renderer crashed'));
  page.setDefaultTimeout(260000);
  await custody.begin(page,label);
}
async function boot(label) {
  await context.setOffline(true);
  const url = origin + '/?alpha-preview';
  custody.observeNavigation(url);
  const response = await page.goto(url,{waitUntil:'domcontentloaded'});
  assert(response.fromServiceWorker());
  const documentSha256 = sha(await response.body());
  assert.equal(documentSha256,assets['./']);
  report[label+'Boot'] = {offline:true, fromServiceWorker:true, documentSha256};
  await page.waitForFunction(s=>{
    const t=window.__mythwroughtTest,p=t?.fourBiomeProfile();
    return p?.seed===s.seed && p.generator===s.generator && t.ordinarySettlementStatus().saveLease;
  },scope);
  report[label+'Boot'].renderer = await page.evaluate(()=>{
    const gl=document.querySelector('#scene').getContext('webgl2');
    return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL);
  });
  if (await page.locator('#closeHelp').isVisible()) await page.locator('#closeHelp').tap();
}
const features = rows.filter(r => r.role === "fixture");
async function inspect(){
  const result=await page.evaluate(async ({scope,road,features,fence})=>{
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
    const image=readVillagePlacementSave(storage,scope.seed,{includePack3:true,includeConstructionFence:fence});
    const row=readOrdinarySettlementIndex(storage,scope.seed,scope.generator)?.sites.find(r=>r.scope.site===scope.site);
    if(!row||!await verifyOrdinarySettlementLocation(indexedDB,row,isCurrent,async()=>{const {openOrdinaryDesertProduction}=await import('/src/civilization/ordinary-desert-production.mjs');return (await openOrdinaryDesertProduction()).catalog}))throw Error('ordinary owner did not reopen: '+JSON.stringify({row,placement:journal.receipt,paving:journal.paving}));
    return {revisions:[journal.receipt?.revision,journal.paving?.revision,journal.revision],
      expected:[journal.placementSha256,journal.pavedStageSha256],name:row.name,roads:row.roads,
      blocks:road.map(({at})=>t.block(...at)),faults:t.gpuUploadFaults(),
      features:features.map(f=>({...f,id:t.block(...f.at)})),
      banks:Object.fromEntries(await Promise.all(Object.entries(image).map(async([k,v])=>[k,await sha(JSON.stringify(v))])))};
  },{scope,road:R.road,features,fence:Object.hasOwn(R.staged,"constructionFence")});
  assert.deepEqual(result,{revisions:[1,2,2],expected,name:identity.name,roads:R.road.map(c=>c.at.join(',')),
    blocks:R.road.map(()=>71),features,faults:[],banks:report.expectedBanks});
  return result;
}
async function stand([x,y,z],support=y) {
  await page.evaluate(p => window.__mythwroughtTest.teleportCave(...p), [x,y,z]);
  const handle = await page.waitForFunction(([x,y,z,support]) => {
    const t = window.__mythwroughtTest, p = t.m5ObservedPose();
    return t.flightInfo().resident && p.onGround && !p.creative && Math.hypot(p.x-x-.5,p.z-z-.5)<.06 &&
      Math.abs(p.feet-support)<.025 && p;
  }, [x,y,z,support]);
  const pose = await handle.jsonValue();
  return [pose.x,pose.feet,pose.z];
}
async function verifyCells() {
  const ids = await page.evaluate(rows=>{
    const t = window.__mythwroughtTest;
    return rows.map(r => r.manual ? t.manual14Block(...r.at)?.numericId : t.block(...r.at));
  }, rows);
  const occupancy = sourceVisualOccupancy(rows,ids);
  assert(occupancy.ok,JSON.stringify(occupancy.failures.slice(0,5)));
  return {...occupancy, idsSha256:hash(ids)};
}
const captured=[];
async function capture(spec,position=false){
  const name=spec.label;
  const deadline=Date.now()+(name==='cold-room'?180000:90000);
  let timer,active=false,last;
  const bounded=async task=>{
    try{return await Promise.race([task,new Promise((_,reject)=>{
      timer=setTimeout(()=>reject(Error('Large view deadline '+name)),Math.max(0,deadline-Date.now()));
    })]);}finally{clearTimeout(timer);}
  };
  try{
    if(position)await bounded(stand(spec.seat));
    const priorFrame=await bounded(page.evaluate(()=>Number(document.querySelector('#scene').dataset.renderedFrames)));
    assert(Number.isSafeInteger(priorFrame)&&priorFrame>0);
    await bounded(aimStockVoxel(page,spec.target.map(n=>n-.5)));
    await bounded(page.evaluate(()=>window.__mythwroughtTest.startCivVisualWitness()));
    active=true;
    while(Date.now()<deadline){
      const samples=await bounded(page.evaluate(prior=>new Promise(resolve=>{
        const rows=[];
        function tick(){
          const f=window.__mythwroughtTest.civVisualWitnessFrame();
          if(f&&f.frame>prior+8&&f.frame!==rows.at(-1)?.frame){
            if(rows.length&&f.frame!==rows.at(-1).frame+1)rows.length=0;
            rows.push(f);
          }
          if(rows.length===3)resolve(rows);else requestAnimationFrame(tick);
        }
        requestAnimationFrame(tick);
      }),priorFrame));
      const judged=samples.map(f=>judgeFrame(rows,spec,f,priorFrame,report.aspect));
      last=judged.at(-1).w;
      if(!judged.every(j=>j.ok&&j.w.expected.join('|')===last.expected.join('|')))continue;
      const shot={label:spec.label,seat:spec.seat,target:spec.target,priorFrame,samples,imageName:name+'.png'};
      const witness=checkBurst(rows,spec,shot,report.aspect);
      const bytes=await bounded(page.screenshot({path:resolve(out,shot.imageName),timeout:10000}));
      const sha256=sha(bytes);
      captured.push({...shot,witness,imageSha256:sha256});
      console.log(name,'drawn',witness.expected,'outside selection',witness.ineligible);
      return {sha256,witness};
    }
    throw Error('Large view deadline '+name);
  }catch(e){
    report.viewRefusal={name,spec,last,reason:String(e),captured};
    throw e;
  }finally{
    if(active)await page.evaluate(()=>window.__mythwroughtTest.stopCivVisualWitness());
  }
}

async function walk(targets) {
  const result = await walkStockStopBatch(page,targets,0,165000,true);
  assert.equal(result.completed.length,targets.length,JSON.stringify(result.blocked));
  return result.completed;
}
try {
  custody = await startColdCustody(profile,origin);
  report.browserCustody = custody.data;
  await launch('warm');
  custody.observeNavigation(origin+'/preboot');
  await page.goto(origin+'/preboot');
  await page.evaluate(async()=>{ await navigator.serviceWorker.register('/sw-m5.js',{scope:'/',updateViaCache:'none'}); });
  await page.waitForFunction(()=>navigator.serviceWorker.controller?.state==='activated');
  report.worker = await page.evaluate(async release=>{
    const cache=await caches.open('mythwrought-m5-shell-'+release);
    const port=new MessageChannel(), answer=new Promise(ok=>{port.port1.onmessage=e=>ok(e.data);});
    navigator.serviceWorker.controller.postMessage('mythwrought-worker-release',[port.port2]);
    return {release:await answer,count:(await cache.keys()).length};
  },release);
  assert.deepEqual(report.worker,{release,count:Object.keys(assets).length-2});
  assert(await recoverScopedSettlementFixture(page,{identity:scope,placement,paving,expected,name:identity.name}));
  await page.evaluate(async key=>{
    const {mountainV8Storage} = await import('/src/manual-biomes/mountain-v8-isolated-storage.mjs');
    mountainV8Storage(localStorage).setItem(key,'economy');
  },RENDER_PREF);
  report.renderPreset = 'economy';
  progress('installed');
  await boot('warm');
  report.before = await inspect();
  progress('warm');
  // Survey seats are separate from the continuous installed walk.
  const startRoad = await stand([rx,ry+1,rz],replay.path[0][1]);
  report.road = startRoad;
  assert.equal(await page.locator('#scene').getAttribute('data-render-preset'),'economy');
  progress('road');
  report.sourceCells = await verifyCells();
  progress('occupancy');
  report.aspect=await page.evaluate(()=>{const c=document.querySelector('#scene');return c.width/c.height;});
  const views=archiveViews(source,plot,visit);
  const [gate,interior,coldRoom]=views.slice(-3);
  for(const view of views.slice(0,-3)){
    report[view.label]=await capture(view,true);
    progress(view.label);
  }
  const split=replay.path.findIndex(p=>p.join()===visit.controls[0].join());
  assert(split>0);
  const destinations=replay.path.slice(split+1);
  report.walkStart=await stand([rx,ry+1,rz],replay.path[0][1]);
  assert(report.walkStart.every((n,i)=>Math.abs(n-replay.path[0][i])<.025));
  report.approach=await walk(replay.path.slice(1,split+1));
  const grounded=report.approach.at(-1).reached;
  const gateStart=[grounded.x,grounded.feet,grounded.z];
  report.gateStart=gateStart;
  report.gateView=await capture(gate);
  progress('gate');
  report.forward=await walk(destinations);
  report.interior=await capture(interior);
  report.visualUnion={...finishWarm(sourceOwnerKeys(rows),captured),captured};
  progress('interior');
  report.reverse=await walk(replay.path.slice(split,-1).reverse());
  report.departure=await walk(replay.path.slice(0,split).reverse());
  progress('returned');
  await page.locator('#menu').tap();
  if (await page.locator('#advancedMenu').getAttribute('open')===null) await page.locator('#advancedMenu summary').first().tap();
  await page.locator('#save').tap();
  const confirmation = page.getByText('World edits verified and saved',{exact:true});
  await confirmation.waitFor();
  report.settingsSave = await confirmation.innerText();
  report.settingsOpenImage = sha(await page.screenshot({path:resolve(out,'settings-open.png')}));
  await page.locator('#closeHelp').tap();
  report.statusAfterClosingMenu = await page.locator('#status').innerText();
  report.saveImage = sha(await page.screenshot({path:resolve(out,'settings-save.png')}));
  report.saved = await inspect();
  assert.deepEqual(report.saved,report.before);
  await retireSavedTab(page,origin);
  await context.close();
  context = null;
  await custody.closed('warm');
  await stop();
  await assert.rejects(fetch(origin,{signal:AbortSignal.timeout(4000)}), e=>e.cause?.code==='ECONNREFUSED');
  report.originClosed = 'ECONNREFUSED';
  progress('saved');
  await launch('cold');
  await boot('cold');
  report.cold = await inspect();
  assert.deepEqual(report.cold,report.saved);
  // Cold observation is independent of the two installed walks.
  report.coldRoom=await stand(visit.point);
  report.coldCells=await verifyCells();
  assert.deepEqual(report.coldCells,report.sourceCells);
  report.reopened=await capture(coldRoom);
  assert.deepEqual(await page.evaluate(()=>window.__mythwroughtTest.gpuUploadFaults()),[]);
  await context.close();
  context = null;
  await custody.closed('cold');
  const audit = {launcherSha256:custody.data.launcherSha256,sessions:await readSessions(profile),
    documentHistory:await readDocumentHistory(profile,custody.data)};
  await json('cold-audit.json',audit);
  assert.deepEqual(report.errors,[]);
  report.verified = true;
  progress('cold');
} catch(e) {
  report.error = String(e).slice(0,2000);
  if (page && !page.isClosed()) {
    report.diagnostic = await page.evaluate(()=>window.__mythwroughtTest?.m5ObservedPose()).catch(()=>null);
    await page.screenshot({path:resolve(out,'failure.png'),timeout:6000}).catch(()=>{});
  }
  throw e;
} finally {
  await context?.close();
  if (server.listening) await stop();
  await json('report.json',report);
}
