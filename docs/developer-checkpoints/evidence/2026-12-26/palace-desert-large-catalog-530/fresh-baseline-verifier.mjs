import {largeSchema,verifyLargeViews} from './large-palace-views.mjs';
import {palaceRoadPrefix} from './palace-road-prefix-DOT.mjs';
// Reconcile proof bytes at the one-site boundary. No registration, catalog or world writes.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { originalInstitutionPlacement } from '../../src/civilization/original-institution.mjs';
import { openVillagePlacementStage, villagePlacementStageScope } from '../../src/civilization/placement-stage.mjs';
import { allowsNewAlphaBuilding } from '../../src/civilization/alpha-building-scope.mjs';
import { describeProceduralSettlement } from '../../src/civilization/settlement-identity.mjs';
import { resolveManualFivePackAsset } from '../../src/builder-assets/manual-five-pack.mjs';
import { biome130Block } from '../../src/biome130-registry.mjs';
import { BLOCK } from '../../src/voxel.mjs';
import { buildStageCacheManifest } from '../../scripts/ci/build-stage-cache-manifest.mjs';
import { checkColdCustody } from '../../tests/helpers/civ-prestige-cold-custody-observed.mjs';
import { checkPalaceIntake, verifyPalaceNative, originalSiteFolder } from './prepare-palace-access.mjs';
import { openPinnedBuilderSources } from './pinned-builder-sources.mjs';
import { verifyCompanionPins } from './read-tracked-pool-receipt.mjs';

const sha = data => createHash('sha256').update(data).digest('hex');
const hash = data => sha(JSON.stringify(data));
const digest = image => Object.fromEntries(Object.entries(image).map(([k,v]) => [k,hash(v)]));
const sameXZ = (a,b) => Math.hypot(a.x-b[0],a.z-b[2]) < .15 && Math.abs(a.feet-b[1]) < .045;
const base = {'base:wood':BLOCK.WOOD, 'base:stone':BLOCK.STONE, 'base:deepstone':BLOCK.DEEPSTONE};
function physicalId(asset) {
  return base[asset] ?? (asset.startsWith('biome130:') ? biome130Block(asset).blockId :
    resolveManualFivePackAsset(asset).numericId);
}
function checkStops(stops) {
  assert(stops.length > 1);
  for (const {point, reached} of stops) {
    assert(reached.onGround && !reached.creative && sameXZ(reached,point), 'Missing stock grounded stop');
  }
}

// New Large reports require a separate reviewed image packet. Legacy callers
// cannot pass a boolean to promote a camera-selection refusal.
const checkedUnion=Symbol('reviewed Large palace views');
export async function checkReviewedPalaceVisit(report,inputs,read){
  assert(inputs.source.size==='large'&&report.schema===largeSchema&&report.visualUnion);
  const pair=read('pair.json'),native=read('native.json'),source=read('source.json');
  assert.deepEqual([sha(pair),sha(native),sha(source)],[report.pairSha256,report.nativeReportSha256,report.plot.sourceVersion]);
  assert.deepEqual([JSON.parse(pair),JSON.parse(native),JSON.parse(source)],[inputs.pair,inputs.native,inputs.source]);
  const images=await verifyLargeViews({report,source:inputs.source,pair:inputs.pair,read});
  return {...checkPalaceVisit(report,inputs,checkedUnion),images};
}

export function checkPalaceVisit(report, {pair, source, native, contract, audit, manifest, donorFolder=originalSiteFolder(source.biome,source.size), freshGenerated=false}, review) {
  const {placement,paving} = pair;
  const scope = villagePlacementStageScope(placement);
  const plot = verifyPalaceNative(native, pair, source, contract, scope);
  const identity = describeProceduralSettlement(native.site);
  assert.deepEqual(scope,{site:identity.id,seed:native.seed,generator:native.generator});
  assert.equal(native.site.biome,source.biome);
  assert.equal(native.site.classification,source.size==='large'?'town':'village');
  assert.deepEqual([report.builderHead, report.builderTree],[native.builderHead,native.builderTree]);
  assert.match(plot.canonicalId, /^r4:castle-palace:[a-z-]+:(small|medium|large):01$/);
  assert(allowsNewAlphaBuilding(plot));
  const P = openVillagePlacementStage(placement,scope).stage;
  const R = openVillagePlacementStage(paving,scope).stage;
  // Prove the seed and geology were reused without carrying over any other building.
  if(freshGenerated){
    assert.equal(native.sourcePlacementStage,undefined);
    const proof=native.results[0].accepted.ownerReview;assert(proof?.state==="pending-root-reservation"&&!proof.conflicts.length&&!proof.unresolved.length&&!proof.grantsPlacementAuthority);
    const base=JSON.parse(P.before.base[0]),profile=JSON.parse(JSON.parse(P.before.profile[0]).raw);assert.deepEqual([base.schema,base.seed,profile.kind,profile.version,profile.generator,profile.seed],[1,scope.seed,"mythwrought-generation-profile",1,scope.generator,scope.seed]);
  }else{
  const prior = readFileSync(join(donorFolder,'pair.json'));
  assert.deepEqual(native.sourcePlacementStage,{scope,archiveSha256:sha(prior),slot:'before'});
  const donorBefore=openVillagePlacementStage(JSON.parse(prior).placement,scope).stage.before;
  // A newer donor may contain an additional schema-only empty bank. Never discard an actual stored value.
  const sharedBefore={...donorBefore};
  for(const key of Object.keys(sharedBefore))if(!Object.hasOwn(P.before,key)){
    assert.equal(key,'constructionFence','Unexpected donor-only bank');
    assert.deepEqual(sharedBefore[key],[null],'Nonempty donor construction fence');
    delete sharedBefore[key];
  }
  assert.deepEqual(P.before,sharedBefore);
  }
  assert.deepEqual(JSON.parse(P.before.base[0]).edits,[]);
  assert(Object.entries(P.before).every(([name,bank])=>['base','profile'].includes(name)||bank.every(v=>v===null)));
  const [entry] = source.openings.filter(o=>o.kind==='entrance');
  const globalAt = p => p.map((v,i)=>v+plot.origin[i]);
  const ids = new Map([...new Set(source.cells.map(c=>c.asset))].map(asset=>[asset,physicalId(asset)]));
  const fixtures = source.cells.filter(c=>c.role==='fixture').map(c=>({
    at:globalAt(c.at),role:c.role,manual:/^pack[14]:/.test(c.asset),id:ids.get(c.asset)
  }));
  const [x,y,z] = globalAt(entry.at);
  assert.equal(source.architecturalNotes.entrance,'unobstructed-gate');
  assert(!source.openings.some(o=>o.plannedClosure));
  assert.deepEqual(report.role,{kind:'passive-public-access', worker:false, priceCoins:null,
    rooms:source.spaces.map(r=>r.id), fixtures:source.cells.filter(c=>c.role==='fixture'), gate:[x,y,z]});
  assert.deepEqual([report.scope,report.site,report.plot,report.beforeSha256,report.contractSha256],
    [scope,native.site,plot,hash(P.before),hash(contract)]);
  assert.deepEqual([report.admitted,report.verified,report.errors,report.originClosed,report.settingsSave],
    [false,true,[],'ECONNREFUSED','World edits verified and saved']);
  assert.equal(report.worker.count,Object.keys(manifest.assets).length-2);
  assert.equal(report.worker.release,readFileSync('sw-m5.js','utf8').match(/const ASSET_RELEASE='([^']+)'/)[1]);
  for (const boot of [report.warmBoot,report.coldBoot]) {
    assert(boot.offline && boot.fromServiceWorker && boot.documentSha256===manifest.assets['./']);
  }
  const expected = [sha(placement),sha(paving)];
  assert.deepEqual(report.expected,expected);
  assert.deepEqual(report.expectedBanks,digest(R.staged));
  for (const state of [report.before,report.saved,report.cold]) {
    assert.deepEqual(state,report.before);
    assert.equal(state.name,identity.name);
    assert.deepEqual(state.features,fixtures);
    assert.deepEqual(state.revisions,[1,2,2]);
    assert.deepEqual(state.expected,expected);
    assert.deepEqual(state.banks,report.expectedBanks);
    assert.deepEqual(state.roads,R.road.map(c=>c.at.join(',')));
    assert.deepEqual(state.blocks,R.road.map(()=>71));
    assert.deepEqual(state.faults,[]);
  }
  assert.deepEqual(report.coldCells,report.sourceCells);
  assert.equal(report.sourceCells.idsSha256,hash(source.cells.map(c=>ids.get(c.asset))));
  assert.equal(report.sourceCells.roof,source.cells.filter(c=>c.role==='roof').length);
  assert(report.sourceCells.ok && !report.sourceCells.failures.length && report.sourceCells.count===source.cells.length);
  const union=report.schema===largeSchema||report.visualUnion!==undefined;
  if(source.size==='large'&&freshGenerated)assert(union,'Fresh Large visits require complete visual evidence');
  if(union){
    assert(source.size==='large'&&review===checkedUnion,'Use checkReviewedPalaceVisit with original reviewed PNGs');
    assert.deepEqual(report.reverse.map(s=>s.point),[[x+.5,y,z+1.5],[x+.5,y,z+.5],report.gateStart]);
  }else for (const view of [report.exterior,report.interior,report.reopened]) {
    const w = view.witness;
    assert(w.ready && w.healthy && w.legal && w.fresh && w.aimed && w.expected.length);
    assert(w.pose.onGround && !w.pose.creative && w.expected.every(k=>w.drawn.includes(k)));
    for (const key of ['ineligible','pending','missing','notDrawn']) assert.deepEqual(w[key],[]);
  }
  checkStops(report.forward);
  checkStops(report.reverse);
  const gate = [x+.5,y,z+.5];
  for (const stops of [report.forward,report.reverse]) assert(stops.some(s=>sameXZ(s.reached,gate)));
  assert(sameXZ(report.forward.at(-1).reached,[x+.5,y,z+2.5]));
  assert(sameXZ(report.interior.witness.pose,[x+.5,y,z+2.5]));
  const [hx,hy,hz] = globalAt(source.spaces[0].access);
  assert(sameXZ(report.reopened.witness.pose,[hx+.5,hy,hz+.5]));
  const [rx,ry,rz] = R.road[0].at;
  assert.deepEqual([report.road[0],report.road[2]],[rx+.5,rz+.5]);
  assert(report.road[1]>ry && report.road[1]<=ry+1.01);
  const connector=palaceRoadPrefix(native.results[0].accepted,R.road);if(connector.length){assert.deepEqual(report.roadConnector.map(s=>s.point),connector.slice(1));for(const s of report.roadConnector)assert(s.reached.onGround&&!s.reached.creative&&sameXZ(s.reached,s.point));}else if(report.roadConnector)assert.deepEqual(report.roadConnector,[]);
  if (report.gateStart) {
    assert.equal(report.statusAfterClosingMenu,report.settingsSave);
    assert(sameXZ({x:report.gateStart[0],feet:report.gateStart[1],z:report.gateStart[2]},[x+.5,y,z-.5]));
    assert(sameXZ(report.reverse.at(-1).reached,[x+.5,y,z-.5]));
    assert.deepEqual(report.forward.map(p=>p.point),[0,1,2].map(d=>[x+.5,y,z+d+.5]));
  } else assert(sameXZ(report.reverse.at(-1).reached,report.road));
  checkColdCustody(report.browserCustody,audit);
  return {scope,plot,expected};
}

export async function checkPacket(folder, builder, frozen, manifestBytes) {
  const read = file => readFileSync(join(folder,file));
  const [raw,src,receiptBytes,nativeBytes,pairBytes] =
    ['report.json','source.json','job-ready-receipt.json','native.json','pair.json'].map(read);
  const [report,source,receipt,native,pair] = [raw,src,receiptBytes,nativeBytes,pairBytes].map(v=>JSON.parse(v));
  const { id,version } = receipt;
  const original = frozen.sources.get(id);
  assert(verifyCompanionPins(receipt,read),'Missing or invalid stock receipt companion');
  const {alphaScopeSha256} = checkPalaceIntake(id,version,folder);
  assert.equal(receipt.alphaScopeSha256,alphaScopeSha256);
  assert.equal(receipt.auditSha256,sha(read('cold-audit.json')));
  assert.deepEqual(report.record,original);
  assert.equal(frozen.git('rev-parse','HEAD:'+original.sourcePath),original.sourceBlob);
  assert.deepEqual([source.id,sha(src),original.version,original.sourceExport],[id,version,version,'buildM1']);
  assert.deepEqual([native.builderHead,native.builderTree],[frozen.builderHead,frozen.builderTree]);
  const { createPlacementContract } = await import(pathToFileURL(resolve(builder,'src/building-pool/unified/placement.mjs')));
  const institution = originalInstitutionPlacement(source,version);
  const contract = createPlacementContract({...institution.placement,orientations:[0]});
  const inputs={pair,source,native,contract,audit:JSON.parse(read('cold-audit.json')),manifest:JSON.parse(manifestBytes)};
  const union=report.schema===largeSchema||report.visualUnion!==undefined;
  if(union)assert.equal(receipt.visualUnionProofSha256,sha(read('visual-union-proof.json')));
  else assert.equal(receipt.visualUnionProofSha256,undefined);
  const {scope,plot,expected,images=[]}=union?await checkReviewedPalaceVisit(report,inputs,read):checkPalaceVisit(report,inputs);
  for(const [file,pin] of images)assert.equal(receipt.screenshots[file],pin);
  assert.deepEqual([report.pairSha256,report.nativeReportSha256,report.manifestSha256],[sha(pairBytes),sha(nativeBytes),sha(manifestBytes)]);
  assert.deepEqual([receipt.reportSha256,receipt.nativePairSha256,receipt.manifestSha256,receipt.nativeReportSha256],
    [sha(raw),sha(pairBytes),sha(manifestBytes),sha(nativeBytes)]);
  assert.deepEqual([receipt.workerFree,receipt.verifiedFunctional,receipt.ordinarySitesVerified,receipt.admitted],[true,true,1,false]);
  assert.deepEqual(receipt.scope,{...scope,biome:native.site.biome,classification:native.site.classification,
    origin:plot.origin,turns:0,placementAuthority:'ordinary',servicePath:'ordinary',placementSha256:expected[0],
    pavingSha256:expected[1],baselineSha256:report.beforeSha256,runtimeDependenciesSha256:sha(manifestBytes)});
  assert.deepEqual([receipt.role,receipt.gateFixtures,receipt.settlementName,receipt.physicalCells],
    [report.role,report.before.features,report.before.name,report.sourceCells.count]);
  assert.deepEqual([receipt.installed.stockSave,receipt.installed.cold,receipt.secondSiteRequired],
    [report.settingsSave,report.originClosed,true]);
  const replay = JSON.parse(read('paved-walk.json'));
  assert.equal(receipt.pavedWalkSha256,sha(read('paved-walk.json')));
  assert.deepEqual([replay.scope,replay.plot,replay.nativeReportSha256,replay.pairSha256,replay.sourceSha256],
    [scope,plot,sha(nativeBytes),sha(pairBytes),version]);
  assert.deepEqual([replay.placementSha256,replay.pavingSha256],expected);
  assert.equal(replay.runnerSha256,sha(readFileSync(new URL('./replay-palace-access.mjs',import.meta.url))));
  assert.equal(replay.contractSha256,hash(contract));
  assert.deepEqual(replay.interiors,native.results[0].accepted.interiors);
  assert.deepEqual(replay.gate,report.role.gate);
  const course=native.results[0].accepted.publicApproachCourse;
  assert.equal(replay.courseSha256,hash(course));
  const paved = openVillagePlacementStage(pair.paving,scope).stage;
  assert.equal(replay.pavedImageSha256,hash(paved.staged));
  const forecourt=institution.publicApproach.map(p=>p.map((v,i)=>v+plot.origin[i]));
  assert.deepEqual(replay.forecourt,forecourt);
  const center=([x,y,z])=>[x+.5,y,z+.5];
  assert.deepEqual(replay.route.slice(1,-2),[
    ...course.winner.course.map(({x,feet,z})=>center([x,feet,z])), ...forecourt.slice(2).map(center)
  ]);
  assert(replay.walk.ok && replay.saveUnchanged && replay.walk.inward.ok && replay.walk.outward.ok);
  assert.equal(replay.walk.routeSha256,hash(replay.route));
  const legs=[...replay.walk.inward.completed,...replay.walk.outward.completed];
  assert(legs.every(({point,reached:[x,y,z]})=>Math.hypot(x-point[0],z-point[2])<=.12 && Math.abs(y-point[1])<=.025));
  assert.equal(replay.walk.frames,legs.reduce((total,leg)=>total+leg.frames,0));
  assert.equal(receipt.pavedWalkFrames,replay.walk.frames);
  assert.deepEqual(replay.walk.inward.completed.map(p=>p.point),replay.route);
  assert.deepEqual(replay.walk.outward.completed.map(p=>p.point),replay.route.toReversed());
  const [x,y,z] = report.role.gate;
  assert.deepEqual(replay.route.slice(-3),[0,1,2].map(d=>[x+.5,y,z+.5+d]));
  assert(replay.route[0].every((v,i)=>Math.abs(v-report.road[i])<.025));
  assert.equal(report.runnerSha256,sha(read('actual-runner.mjs')));
  assert.equal(receipt.runnerSha256,report.runnerSha256);
  for (const [file,pin] of [['exterior',report.exterior.sha256],['interior',report.interior.sha256],
    ['settings-save',report.saveImage],['cold-hall',report.reopened.sha256]]) {
    assert.equal(sha(read(file+'.png')),pin);
    assert.equal(receipt.screenshots[file+'.png'],pin);
  }
  return id;
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url) {
  const [builder,root,...names] = process.argv.slice(2);
  const frozen = await openPinnedBuilderSources(builder);
  const manifest = readFileSync(join(root,'nonblock-stage-assets.json'));
  assert.equal(sha(manifest),sha(readFileSync('nonblock-stage-assets.json')));
  assert.deepEqual(await buildStageCacheManifest(process.cwd()),JSON.parse(manifest));
  assert.equal(sha(readFileSync(join(root,'alpha-1515-scope.mjs'))),
    sha(readFileSync('assets/civilization/alpha-1515-scope.mjs')));
  const checked = new Set();
  const rows = JSON.parse(readFileSync(join(root,'index.json')));
  const byFolder = new Map(rows.map(r=>[r.folder,r]));
  assert.equal(byFolder.size,rows.length);
  for (const name of names.length ? names : byFolder.keys()) {
    assert(/^(temperate|mountain|enchanted-forest|desert|snow)-(small|medium|large)$/.test(name));
    const {folder,receiptSha256,...entry} = byFolder.get(name);
    const receipt = readFileSync(join(root,folder,'job-ready-receipt.json'));
    assert.equal(sha(receipt),receiptSha256);
    assert.deepEqual(JSON.parse(receipt),entry);
    const id = await checkPacket(join(root,name),builder,frozen,manifest);
    assert.equal(name,id.split(':').slice(2,4).join('-'));
    assert(!checked.has(id),'Repeated source');
    checked.add(id);
    console.log('Verified',id);
  }
  assert(checked.size>0);
}
