import {createRequire} from 'node:module';
const browser = ordinaryTheaterBrowserDependency({requireFromLauncher:createRequire(import.meta.url)});
import {checkPalaceIntake,verifyPalaceNative} from '../tools/civilization/prepare-palace-access.mjs';
import {readOwners,checkFreshOwners} from '../tools/civilization/pixel-fresh-academy-owner-1166.mjs';
import {planInstitute} from '../tools/civilization/lane15-institution-views.mjs';
import {stockCamera} from './helpers/civ-prestige-visual-views.mjs';
import {fullSourceComposition,projectSourceEnvelopeBounds,requireFullSourceEnvelope,fullSourceEnvelope} from '../tools/civilization/source-composition-screen.mjs';
import {nextExterior,judgeFrame,checkBurst,finishWarm} from '../tools/civilization/large-palace-views.mjs';
import {palaceRoadPrefix} from '../tools/civilization/palace-road-prefix-DOT.mjs';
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
import { originalInstitutionPlacement } from '../src/civilization/original-institution.mjs';
import { villagePlacementStageScope, openVillagePlacementStage, consecutiveVillageRoadStages } from '../src/civilization/placement-stage.mjs';
import { describeProceduralSettlement } from '../src/civilization/settlement-identity.mjs';
import { resolveManualFivePackAsset } from '../src/builder-assets/manual-five-pack.mjs';
import { biome130Block } from '../src/biome130-registry.mjs';
import { RENDER_PREF } from '../src/render-budget.mjs';
import { BLOCK } from '../src/voxel.mjs';
import { ordinaryTheaterBrowserDependency } from '../tools/civilization/ordinary-theater-browser-dependency.mjs';
import { validateSchoolPublicApproach } from '../tools/civilization/school-public-approach-course.mjs';
import { openPinnedBuilderSources } from '../tools/civilization/pinned-builder-sources.mjs';
import { buildStageCacheManifest } from '../scripts/ci/build-stage-cache-manifest.mjs';
import { armPrestigeQualification, verifyPrestigeQualification, recoverScopedSettlementFixture } from './helpers/civ-reviewed-offline-stage.mjs';
import { startColdCustody, retireSavedTab, readSessions, readDocumentHistory } from './helpers/civ-prestige-cold-custody-observed.mjs';
import { walkStockStopBatch, aimStockVoxel } from './helpers/aetherwilds-stock-walk.mjs';
import { sourceVisualOccupancy } from './helpers/civ-prestige-visual-handoff.mjs';

const [builder, input, manifestPin, out, ...ownerArgs] = process.argv.slice(2);
const owners=readOwners(ownerArgs);
assert(out, 'Pass BUILDER NATIVE_DIRECTORY MANIFEST_SHA256 FRESH_OUTPUT_DIRECTORY');
const sha = b => createHash('sha256').update(b).digest('hex');
const hash = x => sha(JSON.stringify(x));
const json = (file, data) => writeFile(resolve(out, file), JSON.stringify(data, null, 2) + '\n', { flag: 'wx' });
const [manifest, sourceBytes, nativeBytes, pairBytes] = await Promise.all([
  'nonblock-stage-assets.json', ...['source', 'native', 'pair'].map(name => resolve(input, name + '.json'))
].map(path => readFile(path)));
assert.equal(sha(manifest), manifestPin);
assert.deepEqual(await buildStageCacheManifest(process.cwd()), JSON.parse(manifest));
const { assets } = JSON.parse(manifest);
const source = JSON.parse(sourceBytes), native = JSON.parse(nativeBytes), { placement, paving } = JSON.parse(pairBytes);
const scope = villagePlacementStageScope(placement);
assert(consecutiveVillageRoadStages(placement, paving, scope));
const P = openVillagePlacementStage(placement, scope).stage, R = openVillagePlacementStage(paving, scope).stage;
assert.equal(P.plots.length, 1);
const [plot] = P.plots, { canonicalId: id, sourceVersion: version, origin: offset } = plot;
const intake=JSON.parse(await readFile(resolve(input,'intake.json')));
const academy=source.type==='arcane-academy';
assert.equal(source.size,'small');
assert.equal(source.schema,'mythwrought.building-pool.roadmap-4b.v1');
assert.deepEqual([intake.id,intake.version],[id,version]);const intakeApprovalBytes=gunzipSync(await readFile('assets/civilization/ordinary-desert-production/production-approvals.json.gz'));assert.equal(sha(intakeApprovalBytes),intake.check.approvalsSha256);assert.equal(JSON.parse(intakeApprovalBytes).admissions.length,intake.check.approvedCount);assert.equal(sha(await readFile('assets/civilization/alpha-1515-scope.mjs')),intake.check.alphaScopeSha256);assert(intake.check.trackedReceiptsChecked>0);
assert.deepEqual(source.features.map(f=>[f.kind,f.dependency,f.active]),
  [['visitor-bench','pack4:058',false],['work-table','pack4:059',false]]);
assert(source.navigation.length>0&&source.navigation.every(p=>p.mode==='walk'));
assert(source.cells.every(c=>!c.staff&&!c.worker));
assert.equal(source.openings.filter(r=>r.kind==='entrance').length,1);
assert.equal(source.openings.find(r=>r.kind==='entrance').facing,'north');
assert(allowsNewAlphaBuilding(plot) && plot.turns === 0);
assert.equal(sha(sourceBytes), version);
const production = JSON.parse(gunzipSync(await readFile('assets/civilization/ordinary-desert-production/production-approvals.json.gz')));
assert(!production.admissions.some(r => r.canonicalId === id || r.sourceVersion === version));
const { builderHead, builderTree, sources, git } = await openPinnedBuilderSources(builder);
const record = sources.get(id);
assert.deepEqual([builderHead, builderTree], [alphaBuildingScope.builderHead, alphaBuildingScope.builderTree]);
assert.deepEqual([native.builderHead, native.builderTree], [builderHead, builderTree]);
assert.equal(record.version, version);
assert.deepEqual(record, intake.source);
assert.equal(git('rev-parse', 'HEAD:' + record.sourcePath), record.sourceBlob);
assert.deepEqual([source.id,source.type,source.biome,native.site.classification],
  [id,academy?'arcane-academy':'magical-research-institute',native.site.biome,'village']);
assert(source.features.length===2&&source.features.every(f=>f.active===false&&source.cells.some(c=>c.asset===f.dependency&&c.at.join()===f.at.join())));
assert(source.cells.every(c=>!c.operational&&!c.workingMechanics&&!c.job));
const roomIds=source.spaces.map(s=>s.kind);
assert(academy?roomIds.includes('lecture-hall')&&roomIds.includes('study-chamber'):roomIds.includes('research-hall')&&roomIds.includes('secure-repository'));
const replay=JSON.parse(await readFile(resolve(input,'paved-walk.json')));
assert.deepEqual([replay.plot,replay.scope,replay.pairSha256,replay.nativeSha256,replay.pavedImageSha256],
 [plot,scope,sha(pairBytes),sha(nativeBytes),hash(R.staged)]);
assert(replay.walk.ok&&replay.walk.routeSha256===hash(replay.route)&&replay.walk.inward.ok&&replay.walk.outward.ok);
const { createPlacementContract } = await import(pathToFileURL(resolve(builder, 'src/building-pool/unified/placement.mjs')));
const institution = originalInstitutionPlacement(source, version);
const contract = createPlacementContract({ ...institution.placement, orientations: [0] });
assert.deepEqual(intake.contract,contract);
assert.equal(intake.placementContractSha256,hash(contract));
assert.deepEqual(verifyPalaceNative(native,{placement,paving},source,contract,scope),plot);
const subject=JSON.parse(await readFile(resolve(input,'subject.json')));
assert.deepEqual([subject.id,subject.version,subject.contractSha256,subject.site],[id,version,hash(contract),scope.site]);
const ownerCheck=checkFreshOwners(owners,native,{placement,paving},contract,subject);
const expected = [sha(placement), sha(paving)], identity = describeProceduralSettlement(native.site);
assert.deepEqual(scope, { site: identity.id, seed: native.seed, generator: native.generator });
assert(native.saveUnchanged && native.results.length === 1);
const [result] = native.results, { accepted } = result;
assert.deepEqual([result.canonicalId, result.sourceVersion, result.state], [id, version, 'native-placement']);
assert.deepEqual([accepted.stageSha256, accepted.pavedStageSha256], expected);
assert.deepEqual(accepted.interiors.rooms.map(r => r.kind), source.spaces.map(s => s.kind));
assert(accepted.interiors.rooms.every(r => r.forward > 0 && r.reverse > 0));
const winner = validateSchoolPublicApproach(accepted.publicApproachCourse, {scope, plot, contract,
  placement, paving, placed: P, paved: R, entrance: accepted.mountedEntrances[0], classification: native.site.classification});
const at = point => point.map((n, i) => n + offset[i]);
const [gx, gy, gz] = at(institution.entries[0].at);
const [rx, ry, rz] = R.road[0].at;
const connector=palaceRoadPrefix(accepted,R.road);
const inbound=winner.course.map(({x,feet,z})=>[x+.5,feet,z+.5]);
const route=replay.route;
assert.deepEqual(route.slice(-inbound.length),inbound);
assert.deepEqual(route.at(-1),[gx+.5,gy,gz+1.5]);
if(connector.length)assert.deepEqual(route.slice(0,connector.length),connector);
assert.equal(route[0][0],rx+.5);assert.equal(route[0][2],rz+.5);
assert.equal(hash(contract),replay.contractSha256);
assert.deepEqual(replay.rooms,accepted.interiors);
assert.deepEqual(replay.panels,institution.overlay.doors.flatMap(d=>d.cells.map(p=>({at:at(p),state:{id:67,rotation:d.yaw,variant:'standard',open:true}}))));
const base={'live:stone':BLOCK.STONE,'live:wood':BLOCK.WOOD,'live:deepstone':BLOCK.DEEPSTONE,'live:crystal':BLOCK.CRYSTAL};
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


const cameraPlan=JSON.parse(await readFile(resolve(input,'camera-plan.json')));assert.equal(cameraPlan.aspect,(486/356));assert(cameraPlan.broad?cameraPlan.broad.length===2&&cameraPlan.uncovered.length===0:cameraPlan.forecast.length>=2);
assert.equal(cameraPlan.compositionPolicy,'whole-shell-margin-v1');assert(cameraPlan.broad?.length>=2&&cameraPlan.broad[0].label.startsWith('north@'));for(const v of cameraPlan.broad){assert(fullSourceComposition(v.sight));assert.deepEqual(v.compositionEnvelope,projectSourceEnvelopeBounds(rows,stockCamera(v.seat,v.target,cameraPlan.aspect).camera));requireFullSourceEnvelope(v);}
const {chromium, executablePath, identity: browserDependency} = browser;
if(out.endsWith('--preflight')){console.log(JSON.stringify({ready:true,scope,plot,ownerCheck,contractSha256:hash(contract),route:route.length,rooms:roomIds.length,panels:replay.panels.length,cameraPlan:cameraPlan.forecast,manifest:manifestPin,installed:false}));process.exit(0);}
await mkdir(out);
const profile = resolve(out, 'profile'), start = performance.now();
const report = {
  schema: 'lane15.small-institution-access.v3', ownerCheck, scope, plot, record, builderHead, builderTree,
  site: native.site, role: {kind:'passive-public-access', worker:false, priceCoins:null, rooms:roomIds,
    fixtures: source.cells.filter(c => c.role === 'fixture'), gate: [gx,gy,gz]},
  pairSha256: sha(pairBytes), nativeReportSha256: sha(nativeBytes), manifestSha256: manifestPin,
  runnerSha256: sha(await readFile(new URL(import.meta.url))), contractSha256: hash(contract),
  expected, beforeSha256: hash(P.before), expectedBanks: Object.fromEntries(Object.entries(R.staged).map(([k,v])=>[k,hash(v)])),
  authoredFeatures:source.features, route, panels:replay.panels, pavedReplaySha256:hash(replay), browserDependency, errors:[], elapsed:{}, admitted:false, verified:false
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
  page.setDefaultTimeout(160000);
  await custody.begin(page,label);
  assert(await armPrestigeQualification(page,origin,scope,expected),'Use the private stock installed dispatch');
}
async function boot(label) {
  await context.setOffline(true);
  // Same browser network control as civ-icepath-controlled-browser-dot. No page overrides.
  const network=await context.newCDPSession(page);
  await network.send('Network.enable');
  const disconnect=async()=>{
    await network.send('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0});
    await page.waitForFunction(()=>navigator.onLine===false,null,{timeout:5000});
  };
  await disconnect();
  report[label+'OfflineBeforeNavigation']=await page.evaluate(()=>!navigator.onLine);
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
  report[label+'Qualification']=await verifyPrestigeQualification(page,scope,expected);
  assert(report[label+'Qualification']?.active);
  if(await page.evaluate(()=>navigator.onLine)){
    await disconnect();report[label+'Boot'].reasserted=true;
  }
  report[label+'Boot'].navigatorOnline=await page.evaluate(()=>navigator.onLine);
  assert.equal(report[label+'Boot'].navigatorOnline,false);
  report[label+'Boot'].renderer = await page.evaluate(()=>{
    const gl=document.querySelector('#scene').getContext('webgl2');
    if(navigator.onLine)throw Error("online document");
    return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL);
  });
  if (await page.locator('#closeHelp').isVisible()) await page.locator('#closeHelp').tap();
}
const features = rows.filter(r => r.role === "fixture");
async function inspect(){
  const result=await page.evaluate(async ({scope,road,features,fence,pack3,panels})=>{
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
    if(!pack3) {
      if(JSON.stringify(image.pack3)!=='[null,null]')throw Error('unexpected stored Pack 3 owner');
      delete image.pack3;
    }
    const cells=JSON.parse(image.pack2[0]).cells;
    for(const {at,state} of panels){
      const cell=cells.find(c=>c[0]===at[0]&&c[1]===at[1]&&c[2]===at[2]);
      if(!cell||cell[3]!==67||t.block(...at)!==67||JSON.stringify(cell[4])!==JSON.stringify(state))throw Error('different door at '+at);
    }
    const row=readOrdinarySettlementIndex(storage,scope.seed,scope.generator)?.sites.find(r=>r.scope.site===scope.site);
    if(!row||!await verifyOrdinarySettlementLocation(indexedDB,row,isCurrent,async()=>{const {openOrdinaryDesertProduction}=await import('/src/civilization/ordinary-desert-production.mjs');return (await openOrdinaryDesertProduction()).catalog}))throw Error('ordinary owner did not reopen: '+JSON.stringify({row,placement:journal.receipt,paving:journal.paving}));
    return {pack3:pack3?'staged':'absent-verified-empty',panels,revisions:[journal.receipt?.revision,journal.paving?.revision,journal.revision],
      expected:[journal.placementSha256,journal.pavedStageSha256],name:row.name,roads:row.roads,
      blocks:road.map(({at})=>t.block(...at)),faults:t.gpuUploadFaults(),
      features:features.map(f=>({...f,id:t.block(...f.at)})),
      banks:Object.fromEntries(await Promise.all(Object.entries(image).map(async([k,v])=>[k,await sha(JSON.stringify(v))])))};
  },{scope,road:R.road,features,panels:replay.panels,pack3:Object.hasOwn(R.staged,"pack3"),fence:Object.hasOwn(R.staged,"constructionFence")});
  assert.deepEqual(result,{pack3:Object.hasOwn(R.staged,'pack3')?'staged':'absent-verified-empty',panels:replay.panels,revisions:[1,2,2],expected,name:identity.name,roads:R.road.map(c=>c.at.join(',')),
    blocks:R.road.map(()=>71),features,faults:[],banks:report.expectedBanks});
  return result;
}
async function stand([x,y,z]) {
  await page.evaluate(p => window.__mythwroughtTest.teleportCave(...p), [x,y,z]);
  const handle = await page.waitForFunction(([x,y,z]) => {
    const t = window.__mythwroughtTest, p = t.m5ObservedPose();
    return t.flightInfo().resident && p.onGround && !p.creative && Math.hypot(p.x-x-.5,p.z-z-.5)<.06 &&
      p.feet <= y+.025 && p.feet > y-.4 && p;
  }, [x,y,z]);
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
// Continuous optical targets, converted once for the stock voxel-center aim.
let plan;
const captured=[];
async function largeView(spec,name,position=false){
  const deadline=Date.now()+30000;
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
      const envelopes=spec.compositionEnvelope?samples.map(f=>projectSourceEnvelopeBounds(rows,f.camera)):[];if(envelopes.some(e=>!fullSourceEnvelope(e)))continue;const judged=samples.map(f=>judgeFrame(rows,spec,f,priorFrame,plan.aspect));
      last=judged.at(-1).w;
      if(!judged.every(j=>j.ok&&j.w.expected.join('|')===last.expected.join('|')))continue;
      const shot={label:spec.label,seat:spec.seat,target:spec.target,...(spec.sight&&{sight:spec.sight}),priorFrame,samples,...(envelopes.length&&{actualCompositionEnvelopes:envelopes}),imageName:name+'.png'};
      const witness=checkBurst(rows,spec,shot,plan.aspect);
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

async function largeExteriors(){
  const canvas=await page.evaluate(()=>{const c=document.querySelector('#scene');return {width:c.width,height:c.height};});assert.equal(canvas.width*356,canvas.height*486,'Exact native canvas aspect rational differs');const aspect=canvas.width/canvas.height;report.actualCanvas=canvas;
  assert.equal(aspect,cameraPlan.aspect,'Actual canvas aspect differs from immutable native plan');plan=cameraPlan;
  const labels=[],covered=new Set();
  const specs=plan.broad?[...plan.broad,...plan.strictSupplement]:plan.forecast.map(label=>plan.exterior.find(v=>v.label===label));
  for(const spec of specs){assert(spec);const shot=await largeView(spec,labels.length?'exterior-'+(labels.length+1):'exterior',true);if(!labels.length)report.exterior=shot;if(spec.strictSupplement)assert.deepEqual(shot.witness.ineligible,[],'Targeted owner supplement must be strict');labels.push(spec.label);shot.witness.expected.forEach(k=>covered.add(k));}
  assert(labels.length>=2,'No complementary facade');
}

async function walk(targets) {
  const result = await walkStockStopBatch(page,targets,0,120000,true);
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
  await largeExteriors();
  progress('exterior');
  assert.equal(await page.locator('#scene').getAttribute('data-render-preset'),'economy');
  report.road=await stand([rx,ry+1,rz]);
  report.sourceCells=await verifyCells();
  progress('occupancy');
  report.forward=await walk(route);
  report.interior=await largeView(plan.interior,'interior');
  report.warmPassive=await page.evaluate(site=>window.__mythwroughtTest.ordinaryVillageAcceptance(site),scope.site);assert.equal(report.warmPassive.site.site,scope.site);assert.deepEqual(report.warmPassive.citizens,[]);assert.equal(report.warmPassive.tradeAvailable,false);
  progress('interior');
  report.reverse=await walk(route.toReversed());
  progress('returned');
  report.visualUnion={aspect:plan.aspect,...finishWarm(plan.owners,captured),captured};
  await page.locator('#menu').tap();
  if (await page.locator('#advancedMenu').getAttribute('open')===null) await page.locator('#advancedMenu summary').first().tap();
  await page.locator('#save').tap();
  const confirmation = page.getByText('World edits verified and saved',{exact:true});
  await confirmation.waitFor();
  report.settingsSave = await confirmation.innerText();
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
  // Independently inspect the original receiving hall at its exact authored access cell.
  const hall = at(source.spaces[0].access);
  report.coldHall = await stand(hall);
  // Additional stock post-stance condition (civ-original-brookrail-grain-browser,
  // civ-reviewed-brassfan-browser). This is not a witness or a replacement for
  // the actual 30 s, three-draw assessment below.
  const start = await page.evaluate(()=>Number(document.querySelector('#scene').dataset.renderedFrames));
  const ready = await page.waitForFunction(({start,hall})=>{
    const {renderedFrames,pendingChunks,renderedMeshVertices}=document.querySelector('#scene').dataset;
    const pose=window.__mythwroughtTest.m5ObservedPose();
    const [x,y,z]=hall;
    return Number(renderedFrames)>start+4 && pendingChunks==='0' && Number(renderedMeshVertices)>0 &&
      pose.onGround && !pose.creative && Math.hypot(pose.x-x-.5,pose.feet-y,pose.z-z-.5)<.05 &&
      {start,frame:Number(renderedFrames),pendingChunks,vertices:Number(renderedMeshVertices),pose};
  },{start,hall},{timeout:240000,polling:90});
  report.postStance=await ready.jsonValue();
  progress('groundedColdHall');
  report.coldCells = await verifyCells();
  assert.deepEqual(report.coldCells,report.sourceCells);
  report.reopened = await largeView(plan.cold,'cold-hall');
  report.coldPassive=await page.evaluate(site=>window.__mythwroughtTest.ordinaryVillageAcceptance(site),scope.site);assert.equal(report.coldPassive.site.site,scope.site);assert.deepEqual(report.coldPassive.citizens,[]);assert.equal(report.coldPassive.tradeAvailable,false);
  assert.deepEqual(await page.evaluate(()=>window.__mythwroughtTest.gpuUploadFaults()),[]);
  await context.close();
  context = null;
  await custody.closed('cold');
  const audit = {launcherSha256:custody.data.launcherSha256,sessions:await readSessions(profile),
    documentHistory:await readDocumentHistory(profile,custody.data)};
  await json('cold-audit.json',audit);
  assert.deepEqual(report.errors,[]);
  owners.checkCurrent();
  report.verified = true;
  progress('cold');
} catch(e) {
  report.error = String(e.stack).slice(0,2000);report.capturedBeforeRefusal=captured;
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




