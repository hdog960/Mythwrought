import {awaitObservedQualificationHealth} from './helpers/civ-institution-health-readiness.mjs';
import {physicalRegionAt} from '../src/world-height.mjs';
const PNG=createRequire(import.meta.url)('pngjs').PNG;
import {awaitOwnedCanvasLayout} from './helpers/civ-shop-owned-canvas-readiness.mjs';
import {prestigeSealedAsset} from './helpers/civ-prestige-sealed-http-asset.mjs';
import {assertForegroundActualBroadFrame} from '../tools/civilization/prepare-foreground-clear-original.mjs';
import {createRequire} from 'node:module';
const browser = ordinaryTheaterBrowserDependency({requireFromLauncher:createRequire(import.meta.url)});
import {checkPalaceIntake,verifyPalaceNative} from '../tools/civilization/prepare-palace-access.mjs';
import {readOwners,checkOwners,guardDonor} from '../tools/civilization/lane15-institution-owners.mjs';
import {planRoomTour} from '../tools/civilization/lane15-room-tour.mjs';
import {projectSourceEnvelopeBounds as liveEnvelope} from '../tools/civilization/source-composition-screen.mjs';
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
import { assertPrestigeQualificationLaunch, armPrestigeQualification, verifyPrestigeQualification, recoverScopedSettlementFixture } from './helpers/civ-reviewed-offline-stage.mjs';
import { startColdCustody, retireSavedTab, readSessions, readDocumentHistory } from './helpers/civ-prestige-cold-custody-observed.mjs';
import { walkStockStopBatch, aimStockVoxel } from './helpers/aetherwilds-stock-walk.mjs';
import { sourceVisualOccupancy } from './helpers/civ-prestige-visual-handoff.mjs';

const [builder, input, manifestPin, out, ...ownerArgs] = process.argv.slice(2);
const ownerBytes=await readFile(resolve(input,'current-authority.json')); const ownerReview=JSON.parse(ownerBytes); const owners={async checkCurrent(){assert.deepEqual(await readFile(resolve(input,'current-authority.json')),ownerBytes);assert(((process.env.MW_INSTITUTION_PREFLIGHT==="1"&&ownerReview.preflightOnly===true&&ownerReview.authorized===false)||(process.env.MW_INSTITUTION_PREFLIGHT!=="1"&&ownerReview.authorized===true))&&ownerReview.verified===true&&ownerReview.foreignHits.length===0);assert.equal(ownerReview.manifestPin,manifestPin);if(process.env.MW_INSTITUTION_PREFLIGHT!=="1"){const goRaw=await readFile(ownerReview.rootGoPath);assert.equal(sha(goRaw),ownerReview.rootGoSha256);const go=JSON.parse(goRaw);assert(go.authorized===true&&go.site===ownerReview.binding.site&&go.pairSha256===ownerReview.binding.pair&&go.queueSha256===ownerReview.queueSha256);}assert.equal(sha(await readFile(ownerReview.queuePath)),ownerReview.queueSha256);assert.equal(sha(await readFile(ownerReview.claimPath)),ownerReview.claimSha256);assert.equal(sha(await readFile(ownerReview.ownerPath)),ownerReview.ownerSha256);assert.equal(sha(await readFile(ownerReview.admittedPairPath)),ownerReview.binding.pair);const rows=JSON.parse(await readFile(ownerReview.ownerPath)).rows.filter(r=>r.owner===ownerReview.geometry.candidate&&r.site===ownerReview.geometry.site&&r.kind==='admitted');assert.equal(rows.length,1);assert.equal(hash(rows[0]),ownerReview.admittedRowSha256);assert.equal(sha(await readFile(ownerReview.priorAPath)),ownerReview.priorASha256);}};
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
// Historical proof and current intake are bound separately. These two private reservations were supplied by Root.
const bound=ownerReview.binding;
assert(bound);
assert.deepEqual([sha(pairBytes),version,sha(nativeBytes),offset,scope.site,plot.turns],
 [bound.pair,bound.source,bound.native,bound.plot,bound.site,bound.turns]);
for(const [k,label] of [['intake','intake'],['subject','subject'],['walk','paved-walk']])
  assert.equal(sha(await readFile(resolve(input,label+'.json'))),bound[k]);
const circuitBytes=await readFile(resolve(input,'public-circuit.json'));
assert.equal(sha(circuitBytes),bound.circuit);
const circuit=JSON.parse(circuitBytes), lead=circuit.lead;
assert.deepEqual([circuit.id,circuit.pairSha256,circuit.scope,circuit.plot,circuit.obs.ok],[id,bound.pair,scope,plot,true]);
const seats=JSON.parse(await readFile(resolve(input,'cameras.json')));
assert.deepEqual(seats.pavingSha256,sha(paving));assert.equal(sha(await readFile(resolve(input,'cameras.json'))),bound.camera);
assert.deepEqual(new Set(lead.map(([x,,z])=>[Math.floor(x),Math.floor(z)].join())),new Set(bound.access.map(v=>v.join())));
const currentIntake=ownerReview.currentIntake;
assert.deepEqual([intake.id,intake.version,intake.check.alphaScopeSha256],[id,version,currentIntake.alphaScopeSha256]);assert.equal(currentIntake.approvedCount,ownerReview.approvedCount);
assert.deepEqual(source.features.map(f=>[f.kind,f.dependency,f.active]),
  [['visitor-bench','pack4:058',false],['work-table','pack4:059',false]]);
assert(source.navigation.length>0&&source.navigation.every(p=>p.mode==='walk'));
assert(source.cells.every(c=>!c.staff&&!c.worker));
assert.equal(source.openings.filter(r=>r.kind==='entrance').length,1);
assert.equal(source.openings.find(r=>r.kind==='entrance').facing,'north');
assert(allowsNewAlphaBuilding(plot) && plot.turns === 0);
assert.equal(sha(sourceBytes), version);
const production = JSON.parse(gunzipSync(await readFile('assets/civilization/ordinary-desert-production/production-approvals.json.gz')));
const official=production.admissions.filter(r=>r.canonicalId===id);assert.equal(official.length,1);assert.equal(official[0].sourceVersion,version);assert(official[0].settlements.includes('village'));assert.equal(production.admissions.length,ownerReview.approvedCount);assert.equal(hash(official[0].placement),intake.placementContractSha256);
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
await owners.checkCurrent();const ownerCheck=ownerReview;assert.deepEqual(ownerCheck.geometry.origin,plot.origin);assert.equal(ownerCheck.geometry.placementSha256,sha(placement));assert.equal(ownerCheck.geometry.pavingSha256,sha(paving));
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
assert(R.road.every(({at:[x,,z]})=>route.some(([a,,b])=>Math.floor(a)===x&&Math.floor(b)===z)));assert.deepEqual(route,replay.walk.inward.completed.map(v=>v.point));for(let i=1;i<route.length;i++)assert(Math.hypot(route[i][0]-route[i-1][0],route[i][2]-route[i-1][2])<=1.02&&Math.abs(route[i][1]-route[i-1][1])<=1.001);
const far=accepted.institutionRoad.course.at(-1);assert.equal(route[0][0],far[0]+.5);assert.equal(route[0][2],far[2]+.5);assert(route.every(([x,,z])=>ownerReview.geometry.road.some(([a,,b])=>a===Math.floor(x)&&b===Math.floor(z))));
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


const {hearthsDoorCrossing}=await import(pathToFileURL(resolve(builder,'src/building-pool/builder-b-hearths/session08-door-successors.mjs')));
const visit=planRoomTour(source,plot,institution.overlay.doors,hearthsDoorCrossing,route.at(-1));
assert.deepEqual(lead.slice(-route.length),route);
assert.deepEqual([...lead,...visit.route.slice(1),...lead.toReversed().slice(1)],circuit.route);
assert.equal(hash(circuit.route),circuit.obs.routeSha256);
const {chromium, executablePath, identity: browserDependency} = browser;
assertPrestigeQualificationLaunch();
if(process.env.MW_INSTITUTION_PREFLIGHT==='1'){console.log(JSON.stringify({preflight:true,id,scope,rooms:source.spaces.length,completeCircuit:visit.route.length,manifestPin,browserDependency,sourceVersion:version}));process.exit(0);}
await mkdir(out);
const profile = resolve(out, 'profile'), tourEpoch = performance.now();
const report = {
  schema: 'lane15.small-institution-access.v3', ownerCheck, rootBinding:bound, publicCircuitSha256:sha(circuitBytes), lead, seats, currentIntake, nativeIntake:intake.check, scope, plot, record, builderHead, builderTree,
  site: native.site, role: {kind:'passive-public-access', worker:false, priceCoins:null, rooms:roomIds,
    fixtures: source.cells.filter(c => c.role === 'fixture'), gate: [gx,gy,gz]},
  pairSha256: sha(pairBytes), nativeReportSha256: sha(nativeBytes), manifestSha256: manifestPin,
  runnerSha256: sha(await readFile(new URL(import.meta.url))), contractSha256: hash(contract),
  expected, beforeSha256: hash(P.before), expectedBanks: Object.fromEntries(Object.entries(R.staged).map(([k,v])=>[k,hash(v)])),
  authoredFeatures:source.features, route, panels:replay.panels, pavedReplaySha256:hash(replay), browserDependency, errors:[], elapsed:{}, admitted:false, verified:false
};
function progress(phase) {
  report.elapsed[phase] = Math.round(performance.now() - tourEpoch);
  console.log(id, phase, report.elapsed[phase]);
}
const mime = {'.html':'text/html','.mjs':'text/javascript','.js':'text/javascript','.json':'application/json',
  '.css':'text/css','.webmanifest':'application/manifest+json','.gz':'application/gzip','.svg':'image/svg+xml','.png':'image/png'};
const release = (await readFile('sw-m5.js','utf8')).match(/const ASSET_RELEASE='([^']+)'/)[1];
const swBytes=await readFile('sw-m5.js');assert.equal(sha(swBytes),ownerReview.swSha256);const server = createServer(async(req,res) => {
  try {
    const path = new URL(req.url,'http://localhost').pathname;
    if(path==='/sw-m5.js')return res.writeHead(200,{'content-type':'text/javascript','cache-control':'no-store'}).end(swBytes);if(path==='/nonblock-stage-assets.json')return res.writeHead(200,{'content-type':'application/json','cache-control':'no-store'}).end(manifest);
    if (path === '/preboot') return res.writeHead(200,{'content-type':'text/html'}).end('<!doctype html><title>Local install</title>');
    const {key,filename,contentType}=prestigeSealedAsset(req.url,assets);const body=await readFile(filename);assert.equal(sha(body),assets[key]);res.writeHead(200,{'content-type':contentType,'cache-control':'no-store'}).end(body);
  } catch { res.writeHead(404).end(); }
});
await new Promise((ok,no)=>server.once('error',no).listen(0,'127.0.0.1',ok));
const origin = 'http://127.0.0.1:' + server.address().port;
const stop = () => new Promise(ok=>{server.close(ok);server.closeAllConnections();});
let context, page, custody;
async function launch(label) {
  context = await chromium.launchPersistentContext(profile, {executablePath, headless:true, viewport:seats.requestedViewport,deviceScaleFactor:1,isMobile:false,hasTouch:true,args:(process.env.CHROMIUM_ARGS??'--enable-gpu --use-gl=angle --use-angle=d3d11 --disable-software-rasterizer --disable-crash-reporter').split(/\s+/)});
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
const retainedRaw=await readFile(resolve(input,'prior-report.json')),retained=JSON.parse(retainedRaw),rayRaw=await readFile(resolve(input,'prior-rays.json')),ray=JSON.parse(rayRaw);
assert.equal(sha(retainedRaw),'3277cec359f1f4d9bcae865ac776bbbb4ef4e3aef58faa46e1355b6af9bb37d3');assert.equal(sha(rayRaw),'c96d1154163d62766b2b101605cd1594981ec45df68a71a5dad361f48d1ff653');assert(retained.verified&&!retained.admitted&&retained.settingsSave==='World edits verified and saved'&&retained.originClosed==='ECONNREFUSED');assert.deepEqual(retained.before,retained.saved);assert.deepEqual(retained.saved,retained.cold);assert.deepEqual(retained.sourceCells,retained.coldCells);assert.deepEqual([retained.scope,retained.plot,retained.pairSha256],[scope,plot,sha(pairBytes)]);
const retainedImagePins={warm:ray.pngSha256,cold:ray.coldPngSha256};
const sourceOwnersBySide=JSON.parse(await readFile(resolve(input,'normal-expected-owners.json')));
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
      const judged=samples.map(f=>judgeFrame(rows,spec,f,priorFrame,plan.aspect));
      last=judged.at(-1).w;
      if(!judged.every(j=>j.ok&&j.w.expected.join('|')===last.expected.join('|')))continue;
      if(spec.sight&&!spec.kind)for(const f of samples)assert(assertForegroundActualBroadFrame({views:plan.exterior,viewport:seats.viewport,aspect:plan.aspect},rows,spec,f,report.canvas));
      const shot={label:spec.label,seat:spec.seat,target:spec.target,...(spec.sight&&{sight:spec.sight,foreground:spec.foreground,compositionEnvelope:spec.compositionEnvelope,actualFraming:samples.map(f=>liveEnvelope(rows,f.camera))}),priorFrame,samples,imageName:name+'.png'};
      const witness=checkBurst(rows,spec,shot,plan.aspect);if(spec.kind==='targeted'){assert(spec.sightTargeted.hits===14&&spec.sightTargeted.blocked===0);assert(spec.countable.every(k=>witness.expected.includes(k)&&samples.every(f=>f.drawn.includes(k))),'Targeted actual owner not drawn');}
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
 const layout=await awaitOwnedCanvasLayout(page,seats.viewport,{record:async v=>report.canvasGate=v});
 report.canvas=layout.measured.drawing;const aspect=report.canvas.width/report.canvas.height;assert.equal(aspect,seats.aspect);
 plan={aspect,owners:seats.owners,exterior:seats.views,interior:seats.interior,cold:seats.cold};
 const covered=new Set();for(const [i,spec]of seats.views.entries()){const shot=await largeView(spec,i?'exterior-'+(i+1):'exterior',true);if(!i)report.exterior=shot;shot.witness.expected.forEach(k=>covered.add(k));}
 assert(seats.owners.every(k=>covered.has(k)),'Actual exterior owner union incomplete');
}


async function walk(targets) {
  const result = await walkStockStopBatch(page,targets,0,120000,true);
  assert.equal(result.completed.length,targets.length,JSON.stringify(result.blocked));
  return result.completed;
}
async function correctedInterior(side,spec,preloaded){
  await awaitOwnedCanvasLayout(page,seats.viewport,{record:async v=>report[side+'CanvasGate']=v});
  const old=ray.cameras[side],target=old.eye.map((n,i)=>n+100*old.forward[i]);
  const pose=await stand(spec.seat);await aimStockVoxel(page,target.map(n=>n-.5));
  const readHealth=()=>page.evaluate(()=>{const t=window.__mythwroughtTest,scene=document.querySelector('#scene');return{mob:t.mobStatus(),writer:scene?.dataset.mobWriter??null,lease:t.ordinarySettlementStatus().saveLease,qualification:t.prestigeQualificationEcologyStatus(),pose:t.m5ObservedPose(),resident:t.flightInfo().resident,faults:t.gpuUploadFaults(),mobHudHealth:scene?.dataset.mobHealth??null,writerStatusText:document.querySelector('#mobInfo')?.textContent??null};});const healthBefore=await awaitObservedQualificationHealth({scope,seat:spec.seat,read:readHealth,record:doc=>json(side+'-health-before.json',doc)});
  const original=await readFile(resolve(input,side==='warm'?'prior-interior.png':'prior-cold-hall.png'));assert.equal(sha(original),retainedImagePins[side]);
  const samples=ray.pixels.filter(p=>p.side===side&&[3,4].includes(p.block)),required=[...new Set(samples.map(p=>physicalRegionAt(...p.hit).key))];assert(samples.length>=16);
  assert.equal((await page.evaluate(()=>window.__mythwroughtTest.wholeSourcePreviewStatus())).active,false,'Do not use preview');const expectedOwners=sourceOwnersBySide.results.find(x=>x.side===side).visibleSource;assert(required.every(k=>expectedOwners.includes(k)));
  const held=[],observed=[];let last=0;try{await page.evaluate(()=>window.__mythwroughtTest.startCivVisualWitness());const start=await page.evaluate(()=>Number(document.querySelector('#scene').dataset.renderedFrames));const deadline=Date.now()+30000;
  const frameOk=({f,b})=>{const o=f.admittedInstitutionOverlay??{},drawn=new Set([...f.drawn,...(o.opaqueDrawn??[])]);return b.active===false&&f.wanted.length<=25&&f.resident.length<=25&&o.applied===true&&o.capacityWitness?.groups?.length>0&&o.drawFaults?.length===0&&o.owners.every(k=>!f.wanted.includes(k)&&!f.resident.includes(k))&&expectedOwners.every(k=>drawn.has(k))&&required.every(k=>drawn.has(k))&&f.graphics.lost===false&&f.graphics.shaderReady&&f.graphics.faults.length===0&&Math.hypot(...f.camera.eye.map((n,i)=>n-old.eye[i]))<=.15&&Math.hypot(...f.camera.forward.map((n,i)=>n-old.forward[i]))<=.004&&f.camera.aspect===old.aspect&&f.pose.seed===scope.seed&&f.pose.onGround&&!f.pose.creative;};
  while(Date.now()<deadline&&held.length<4){const batch=await page.evaluate(async()=>{const a=[];for(let i=0;i<8;i++){await new Promise(requestAnimationFrame);const t=window.__mythwroughtTest,f=t.civVisualWitnessFrame(),b=t.wholeSourcePreviewStatus();if(f)a.push({f,b});}return a;});for(const x of batch){const {f,b}=x;if(f.frame<=start+8||f.frame===last)continue;if(observed.length<32||f.admittedInstitutionOverlay?.reason)observed.push(x);const ok=frameOk(x);if(!ok||last&&f.frame!==last+1)held.length=0;if(ok)held.push(x);last=f.frame;if(held.length>=4)break;}const recent=batch.at(-1)?.f?.admittedInstitutionOverlay;if(recent?.reason==='stock-host-byte-budget'&&recent.capacityWitness){await json(side+'-capacity-refusal.json',{recent,observed});throw Error('Actual stock host capacity refused; no allocation');}}
  await json(side+'-normal-observed.json',{expectedOwners,required,held,observed});assert.equal(held.length,4,'Normal admitted source draw incomplete or unsafe');const before=await page.evaluate(()=>({f:window.__mythwroughtTest.civVisualWitnessFrame(),b:window.__mythwroughtTest.wholeSourcePreviewStatus()}));const image=await page.screenshot({path:resolve(out,side+'-normal-corrected.png'),timeout:10000});const after=await page.evaluate(()=>({f:window.__mythwroughtTest.civVisualWitnessFrame(),b:window.__mythwroughtTest.wholeSourcePreviewStatus()}));for(const x of [before,after]){assert(frameOk(x)&&x.f.frame>=held.at(-1).f.frame);assert.deepEqual(x.f.camera,held.at(-1).f.camera);assert.deepEqual(x.f.pose,held.at(-1).f.pose);}  const a=PNG.sync.read(original),b=PNG.sync.read(image);assert.deepEqual([a.width,a.height,b.width,b.height],[1600,656,1600,656]);const rgb=(im,p)=>[...im.data.subarray((p.py*im.width+p.px)*4,(p.py*im.width+p.px)*4+3)];const compared=samples.map(p=>{const prior=rgb(a,p),now=rgb(b,p);return {...p,prior,now,delta:Math.hypot(...prior.map((v,i)=>v-now[i]))};});assert(compared.every(x=>x.delta>=20),'Some old bright horizon raster samples remain unchanged');
  const healthAfter=await awaitObservedQualificationHealth({scope,seat:spec.seat,read:readHealth,record:doc=>json(side+'-health-after.json',doc)});const result={healthBefore,healthAfter,side,scope,plot,sourceVersion:version,pairSha256:sha(pairBytes),manifestSha256:manifestPin,priorRoleReport:sha(retainedRaw),priorImageSha256:retainedImagePins[side],newImageSha256:sha(image),required,held,before,after,compared,previewOnly:false,normalAdmittedSource:true,directImageReviewPending:true};await json(side+'-corrected.json',result);return result;
  }finally{await page.evaluate(()=>{const t=window.__mythwroughtTest;t.stopCivVisualWitness();});}
}
try {
  report.schema='mythwrought.ashsong-B-normal-render-diagnostic.v1';report.admitted=true;report.visualOnly=true;report.priorRoleReplayed=false;report.priorSaveReplayed=false;report.saveInvoked=false;report.originalRoleReportSha256=sha(retainedRaw);report.normalRendererFixed=false;
  custody=await startColdCustody(profile,origin);report.browserCustody=custody.data;await launch('warm');custody.observeNavigation(origin+'/preboot');await page.goto(origin+'/preboot');await page.evaluate(async()=>{await navigator.serviceWorker.register('/sw-m5.js',{scope:'/',updateViaCache:'none'});});await page.waitForFunction(()=>navigator.serviceWorker.controller?.state==='activated');assert(await recoverScopedSettlementFixture(page,{identity:scope,placement,paving,expected,name:identity.name}));await page.evaluate(async key=>{const{mountainV8Storage}=await import('/src/manual-biomes/mountain-v8-isolated-storage.mjs');mountainV8Storage(localStorage).setItem(key,'balanced');},RENDER_PREF);
  report.preload={normalStockServiceWorker:true,privatePreview:false};await boot('warm');report.before=await inspect();assert.deepEqual(report.before,retained.before);report.sourceCells=await verifyCells();assert.deepEqual(report.sourceCells,retained.sourceCells);
  report.warm=await correctedInterior('warm',seats.interior,report.preload);report.afterWarm=await inspect();assert.deepEqual(report.afterWarm,report.before);await retireSavedTab(page,origin);await context.close();context=null;await custody.closed('warm');await stop();await assert.rejects(fetch(origin,{signal:AbortSignal.timeout(4000)}),e=>e.cause?.code==='ECONNREFUSED');report.originClosed='ECONNREFUSED';
  await launch('cold');await boot('cold');report.cold=await inspect();assert.deepEqual(report.cold,retained.cold);report.coldCells=await verifyCells();assert.deepEqual(report.coldCells,retained.coldCells);report.coldVisual=await correctedInterior('cold',seats.cold,report.preload);report.afterCold=await inspect();assert.deepEqual(report.afterCold,report.cold);assert.deepEqual(await page.evaluate(()=>window.__mythwroughtTest.gpuUploadFaults()),[]);
  await context.close();context=null;await custody.closed('cold');const audit={launcherSha256:custody.data.launcherSha256,sessions:await readSessions(profile),documentHistory:await readDocumentHistory(profile,custody.data)};await json('cold-audit.json',audit);assert.deepEqual(report.errors,[]);await owners.checkCurrent();report.verified=true;report.normalRendererFixed=true;report.imageReviewPending=true;
}catch(e){report.error=String(e.stack).slice(0,2000);if(page&&!page.isClosed())await page.screenshot({path:resolve(out,'failure.png'),timeout:6000}).catch(()=>{});throw e;}finally{await context?.close();if(server.listening)await stop();await json('actual-visual-report.json',report);}
