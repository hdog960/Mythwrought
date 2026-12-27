import {assertForegroundActualBroadFrame} from '../tools/civilization/prepare-foreground-clear-original.mjs';
import {projectSourceEnvelopeBounds,fullSourceEnvelope} from '../tools/civilization/source-composition-screen.mjs';
const __prestigeInstalledDependency=ordinaryTheaterBrowserDependency({requireFromLauncher:exactRunnerRequire(import.meta.url)});
import { createRequire as exactRunnerRequire } from 'node:module';
import {largeSchema,planLargePalace,nextExterior,judgeFrame,checkBurst,finishWarm} from '../tools/civilization/large-palace-views.mjs';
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
import { assertPrestigeQualificationLaunch,armPrestigeQualification,verifyPrestigeQualification,recoverScopedSettlementFixture } from './helpers/civ-reviewed-offline-stage.mjs';
import { startColdCustody, retireSavedTab, readSessions, readDocumentHistory } from './helpers/civ-prestige-cold-custody-observed.mjs';
import { walkStockStopBatch, aimStockVoxel } from './helpers/aetherwilds-stock-walk.mjs';
import { sourceVisualOccupancy, visualFrameHandoff } from './helpers/civ-prestige-visual-handoff.mjs';

const [builder,input,manifestPin,out,bindingPath,bindingPin,...options]=process.argv.slice(2);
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
assert.match(id, /^r4:castle-palace:[a-z-]+:(small|medium|large):01$/);
assert(allowsNewAlphaBuilding(plot) && plot.turns === 0);
assert.equal(sha(sourceBytes), version);
const production = JSON.parse(gunzipSync(await readFile('assets/civilization/ordinary-desert-production/production-approvals.json.gz')));
assert(!production.admissions.some(r => r.canonicalId === id || r.sourceVersion === version));
const { builderHead, builderTree, sources, git } = await openPinnedBuilderSources(builder);
const record = sources.get(id);
assert.deepEqual([builderHead, builderTree], [alphaBuildingScope.builderHead, alphaBuildingScope.builderTree]);
assert.deepEqual([native.builderHead, native.builderTree], [builderHead, builderTree]);
assert.equal(record.version, version);
assert.equal(record.sourceExport, 'buildM1');
assert.equal(git('rev-parse', 'HEAD:' + record.sourcePath), record.sourceBlob);
assert.deepEqual([source.id, source.type, source.variant, source.biome, source.architecturalNotes.entrance],
  [id, 'castle-palace', 1, native.site.biome, 'unobstructed-gate']);
const roomIds = ['receiving-hall', 'great-chamber', 'east-wing'];
if (source.size === 'large') roomIds.push('upper-ambassadorial-gallery-1');
assert.deepEqual(source.spaces.map(s => s.id), roomIds);
assert(!source.openings.some(o => o.plannedClosure));
const { createPlacementContract } = await import(pathToFileURL(resolve(builder, 'src/building-pool/unified/placement.mjs')));
const institution = originalInstitutionPlacement(source, version);
const contract = createPlacementContract({ ...institution.placement, orientations: [0] });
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
// Exact full signed native saved-stage walk, including independently verified natural connector, governs this trial.
// The native course ends on the apron. Continue through the actual open gate, up to the stair.
const inbound = winner.course.map(({x, feet, z}) => [x + .5, feet, z + .5]);
assert.equal(inbound.at(-1)[0], gx + .5);
assert(inbound.at(-1)[2] < gz);
for (let z = inbound.at(-1)[2] + 1; z <= gz + 2.5; z++) inbound.push([gx + .5, gy, z]);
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
const large=source.size==='large';assert(large);
const bindingBytes=await readFile(bindingPath);assert.equal(sha(bindingBytes),bindingPin);const binding=JSON.parse(bindingBytes);
assert.equal(binding.sourceVersion,version);assert.equal(binding.canonicalId,id);assert.equal(binding.manifestSha256,manifestPin);assert.equal(binding.contractSha256,hash(contract));
assert.deepEqual(binding.scope,scope);assert.deepEqual(binding.plot,plot);assert.equal(binding.pairSha256,sha(pairBytes));assert.equal(binding.nativeSha256,sha(nativeBytes));
const ownerBytes=await readFile(resolve(input,binding.ownerFile)),cameraBytes=await readFile(resolve(input,'palace-camera-preflight-632.json')),walkBytes=await readFile(resolve(input,binding.walkFile));
assert.deepEqual([sha(ownerBytes),sha(cameraBytes),sha(walkBytes)],[binding.ownerSha256,binding.cameraSha256,binding.walkSha256]);
const owner=JSON.parse(ownerBytes),cameraPlan=JSON.parse(cameraBytes),nativeWalk=JSON.parse(walkBytes),foreground=cameraPlan.foreground;
assert(owner.verified&&owner.queueRevision===binding.queueRevision&&owner.pairSha256===sha(pairBytes)&&owner.nativeSha256===sha(nativeBytes)&&owner.oldHistoricalAExcluded);
assert.deepEqual(owner.geometry.origin,plot.origin);assert.deepEqual(owner.geometry.road,binding.fullRoad);assert.equal(owner.rootReservationSha256,binding.rootReservationSha256);
assert(owner.review.conflicts.length===2&&owner.review.conflicts.every(x=>x.owner===id&&x.version===version)&&!owner.review.unresolved.length);
assert(owner.foreign.state==='pending-root-reservation'&&!owner.foreign.conflicts.length&&!owner.foreign.unresolved.length&&!owner.foreign.existing.length);
assert(foreground.ready&&foreground.views.length===2&&!foreground.uncovered.length&&foreground.views.every(v=>!v.kind));
assert.deepEqual([foreground.plot,foreground.manifestSha256,foreground.pairSha256,foreground.nativeSha256,foreground.rowsSha256],[plot,manifestPin,sha(pairBytes),sha(nativeBytes),hash(rows.map(({at,role})=>({at,role})))]);
assert(nativeWalk.walk.ok&&nativeWalk.walk.inward.ok&&nativeWalk.walk.outward.ok);assert.equal(nativeWalk.connectorAmendmentSha256,binding.connectorAmendmentSha256);assert.match(binding.connectorAmendmentSha256,/^[a-f0-9]{64}$/);assert.deepEqual([nativeWalk.plot,nativeWalk.pairSha256,nativeWalk.nativeReportSha256],[plot,sha(pairBytes),sha(nativeBytes)]);
const fullRoute=[...nativeWalk.route,...inbound.slice(winner.course.length)];assert(fullRoute.every(p=>p.length===3&&p.every(Number.isFinite)));
assert.deepEqual(new Set(nativeWalk.route.map(p=>[Math.floor(p[0]),Math.floor(p[2])].join())),new Set(binding.fullRoad.map(p=>[p[0],p[2]].join())));
if(options.includes('--preflight')){console.log(JSON.stringify({ready:true,role:'passive-public-access',scope,plot,owners:foreground.owners.length,views:foreground.views.length,route:fullRoute.length,bindingPin}));process.exit(0);}assertPrestigeQualificationLaunch();assert.equal(process.env.CHROMIUM_ARGS,'--enable-gpu --use-gl=angle --use-angle=d3d11 --disable-software-rasterizer --disable-crash-reporter');
assert(!process.argv.includes('--plan-large'),'Use tools/civilization/plan-large-palace-views.mjs');
const {chromium, executablePath, identity: browserDependency} = __prestigeInstalledDependency;
await mkdir(out);
const profile = resolve(out, 'profile'), start = performance.now();
const report = {
  schema: large?largeSchema:'mythwrought.palace-public-access.v1', scope, plot, record, builderHead, builderTree,
  site: native.site, role: {kind:'passive-public-access', worker:false, priceCoins:null, rooms:roomIds,
    fixtures: source.cells.filter(c => c.role === 'fixture'), gate: [gx,gy,gz]},
  pairSha256: sha(pairBytes), nativeReportSha256: sha(nativeBytes), manifestSha256: manifestPin,
  runnerSha256: sha(await readFile(new URL(import.meta.url))), contractSha256: hash(contract),
  expected, beforeSha256: hash(P.before), expectedBanks: Object.fromEntries(Object.entries(R.staged).map(([k,v])=>[k,hash(v)])),
  browserDependency,bindingPin,ownerCheck:owner,cameraPlan:foreground,fullRoute,errors:[], elapsed:{}, admitted:false, verified:false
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
    isMobile:true, hasTouch:true, args:process.env.CHROMIUM_ARGS.split(' ')});
  page = context.pages()[0] ?? await context.newPage();
  await armPrestigeQualification(page,origin,scope,expected);
  page.on('pageerror',e=>{console.warn(e.message);report.errors.push(e.message);});
  page.on('crash',()=>report.errors.push('renderer crashed'));
  page.setDefaultTimeout(160000);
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
  report[label+'Boot'] = {offline:true, fromServiceWorker:true,documentSha256};
  await page.waitForFunction(s=>{
    const t=window.__mythwroughtTest,p=t?.fourBiomeProfile();
    return p?.seed===s.seed && p.generator===s.generator && t.ordinarySettlementStatus().saveLease;
  },scope);


  report[label+'Boot'].renderer = await page.evaluate(()=>{
    const gl=document.querySelector('#scene').getContext('webgl2');
    return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL);
  });
  report[label+'Qualification']=await verifyPrestigeQualification(page,scope,expected);assert(report[label+'Qualification']);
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
async function view(name, target) {
  await aimStockVoxel(page,target);
  await page.evaluate(()=>window.__mythwroughtTest.startCivVisualWitness());
  let last, consecutive = 0, previous = -1;
  try {
    const deadline = Date.now()+130000;
    while (Date.now()<deadline) {
      const frame = await page.evaluate(()=>window.__mythwroughtTest.civVisualWitnessFrame());
      if (frame && frame.frame !== previous) {
        previous = frame.frame;
        const evidence = visualFrameHandoff(rows,frame,{target:target.map(n=>n+.5)});
        last = {...evidence, pose:frame.pose, camera:frame.camera, drawn:frame.drawn};
        consecutive = evidence.ready ? consecutive+1 : 0;
        if (consecutive >= 3) break;
      }
      await page.waitForTimeout(80);
    }
    assert(consecutive >= 3,JSON.stringify(last));
    const bytes = await page.screenshot({path:resolve(out,name+'.png')});
    return {sha256:sha(bytes), witness:last};
  } finally {
    await page.evaluate(()=>window.__mythwroughtTest.stopCivVisualWitness());
  }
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
      const judged=samples.map(f=>judgeFrame(rows,spec,f,priorFrame,plan.aspect));
      last=judged.at(-1).w;
      if(!judged.every(j=>j.ok&&j.w.expected.join('|')===last.expected.join('|')))continue;
      const shot={label:spec.label,seat:spec.seat,target:spec.target,priorFrame,samples,imageName:name+'.png'};
      const witness=checkBurst(rows,spec,shot,plan.aspect);
      const bytes=await bounded(page.screenshot({path:resolve(out,shot.imageName),timeout:10000}));
      const sha256=sha(bytes);
      const extra=spec.foreground?{foreground:spec.foreground,sight:spec.sight,compositionEnvelope:spec.compositionEnvelope,actualCompositionEnvelopes:samples.map(f=>projectSourceEnvelopeBounds(rows,f.camera))}:{};if(spec.foreground){for(const f of samples)assert(assertForegroundActualBroadFrame(foreground,rows,spec,f,foreground.viewport));assert(extra.actualCompositionEnvelopes.every(fullSourceEnvelope));}captured.push({...shot,...extra,witness,imageSha256:sha256});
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
 const viewport=await page.evaluate(()=>{const c=document.querySelector('#scene');return {width:c.width,height:c.height};});assert.deepEqual(viewport,foreground.viewport);
 plan={aspect:foreground.aspect,owners:foreground.owners,interior:cameraPlan.interior,cold:cameraPlan.cold};
 for(const [i,spec] of foreground.views.entries()){const shot=await largeView(spec,i?'exterior-'+(i+1):'exterior',true);if(!i)report.exterior=shot;}
 report.exteriorUnion=finishWarm(plan.owners,captured);assert.deepEqual(report.exteriorUnion.uncovered,[]);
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
  report.sourceCells=await verifyCells();progress('occupancy');
  await largeExteriors();progress('exterior');
  const first=fullRoute[0];await stand([Math.floor(first[0]),Math.ceil(first[1]),Math.floor(first[2])]);const grounded=await page.waitForFunction(first=>{const t=window.__mythwroughtTest,p=t.m5ObservedPose();return t.flightInfo().resident&&p.onGround&&!p.creative&&Math.hypot(p.x-first[0],p.z-first[2])<.06&&Math.abs(p.feet-first[1])<.025&&p;},first,{timeout:15000});const p=await grounded.jsonValue(),startPose=[p.x,p.feet,p.z];assert(Math.hypot(startPose[0]-first[0],startPose[2]-first[2])<.06&&Math.abs(startPose[1]-first[1])<.025);
  report.road=startPose;report.forward=await walk(fullRoute);report.interior=await largeView(plan.interior,'interior');progress('interior');
  report.reverse=await walk(fullRoute.toReversed());
  progress('returned');
  if(large)report.visualUnion={aspect:plan.aspect,...finishWarm(plan.owners,captured),captured};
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
  report.coldCells = await verifyCells();
  assert.deepEqual(report.coldCells,report.sourceCells);
  report.reopened = large?await largeView(plan.cold,'cold-hall'):await view('cold-hall',[gx,gy+1,gz+3]);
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
