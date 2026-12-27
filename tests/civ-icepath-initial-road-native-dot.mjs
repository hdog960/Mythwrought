const __prestigeInstalledDependency=installedBrowserDependency({requireFromLauncher:createRequire(import.meta.url)});
import { installedBrowserDependency } from '../tools/civilization/ordinary-theater-browser-dependency.mjs';
// One typed, fresh original at its proven turn. Empty profile only. No catalog, settlement or role grant.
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
import {physicalRegionAt} from '../src/world-height.mjs';
import {inspectSavedVillageStage} from '../tools/civilization/village-plot-replay.mjs';
import {recoverScopedSettlementFixture} from './helpers/civ-reviewed-offline-stage.mjs';
import {startColdCustody,retireSavedTab} from './helpers/civ-prestige-cold-custody.mjs';
import {walkStockStopBatch,aimStockVoxel} from './helpers/aetherwilds-stock-walk.mjs';
import {visualFrameHandoff} from './helpers/civ-prestige-visual-handoff.mjs';
import {checkTurnedStage,orientPrestigeOriginal,orientTwoDoorOriginal,viewLighthouseSignal} from '../tools/civilization/prestige-pose.mjs';
import {checkTwoDoorGround,circuitCovers,openPendingTwoDoor,readTwoDoorPlan,twoDoorCircuit,twoDoorPlanKind,walkTwoDoors} from '../tools/civilization/two-door-plan.mjs';

const args=process.argv.slice(2);
const fastArgs=args.at(-3)==='--fast-native-route'?args.splice(-3):[];
let compatibility;
if(args.at(-4)==='--site-compatibility') {
  const [,builder,specPath,specSha256]=args.splice(-4);
  compatibility={builder,specPath,specSha256};
}
const [file,pairPin,sourceFile,manifestPin,out,extraStops='[]',mode,builder,intrinsic,intrinsicPin,...unknown]=args;
const beaconMode=mode==='--lighthouse', functionalMode=mode==='--functional-lighthouse', turnedHouseMode=mode==='--pending-turned-house',
  twoDoorMode=mode==='--pending-two-doors';
assert(mode===undefined || ((beaconMode||functionalMode||turnedHouseMode||twoDoorMode) && builder && intrinsic && /^[a-f0-9]{64}$/.test(intrinsicPin)),
  'A source-bound launcher mode requires BUILDER REPORT REPORT_SHA256 after ground stops. Use output - for read-only preflight.');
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
assert.equal(plan.kind,twoDoorMode ? twoDoorPlanKind : 'mythwrought.settlement-prestige.v1');
assert.deepEqual(scope,plan.scope);
assert.ok(consecutiveVillageRoadStages(placement,paving,scope));
const P=openVillagePlacementStage(placement,scope).stage,R=openVillagePlacementStage(paving,scope).stage;
assert.equal(hash(P.before),plan.beforeSha256);
assert.deepEqual(P.staged,R.before);
assert.deepEqual(P.plots,[{...plan.original,...plan.pose}]);
assert.deepEqual(R.plots,P.plots);
assert.deepEqual(R.road,plan.road.cells);
assert.ok(R.road.length && !P.extension && !R.extension);
if(compatibility){
  const {runPreBrowserCompatibility}=await import('../tools/civilization/pre-browser-site-compatibility.mjs');
  const checked=await runPreBrowserCompatibility({...compatibility,expected:{pairSha256:pairPin,canonicalId:plan.original.canonicalId,sourceVersion:plan.original.sourceVersion,scope}});
  console.log(JSON.stringify({prestigeCompatibility:checked}));
  assert.notEqual(checked.action,'stop-before-browser','Exact authenticated historical site collision: relocate instead of replaying browser.');
}
assert.deepEqual(Object.keys(P.before).sort(),['base','manual14','pack2','pack3','pack5','profile']);
assert.deepEqual(JSON.parse(P.before.base[0]).edits,[]);
for(const k of ['manual14','pack2','pack3','pack5'])assert.ok(P.before[k].every(v=>v===null));
const raw=await readFile(sourceFile);
const original=JSON.parse(sourceFile.endsWith('.gz')?gunzipSync(raw):raw);
assert.equal(hash(original),plan.original.sourceVersion);
assert.equal(original.id,plan.original.canonicalId);
assert.ok(beaconMode||functionalMode ? original.category==='lighthouse' : (['house','greenhouse','theater','bathhouse'].includes(original.category) || original.category==='farm-barn' && original.id==='r1:farm-barn:snow:small:003' || original.category==='stable' && ((original.id==='r1:stable:enchanted-forest:medium:005'&&plan.original.sourceVersion==='a4856d0aa4c958f408acb35e7649c102dfcf94566c63a69699aa98caad3a2044')||(original.id==='r1:stable:desert:small:004'&&plan.original.sourceVersion==='0cbaafe910ea32b4c6bda36abae6166f21fdfb1cf45a2d1d7a61cdaecdb1f1e1')||(original.id==='r1:stable:enchanted-forest:small:001'&&plan.original.sourceVersion==='39bd556eab26ff32da3e1a3c405db1ed0544d914a6b79f8b9cedcf4682eefe7b')||(original.id==='r1:stable:snow:medium:002'&&plan.original.sourceVersion==='1a3a22744498f95c4abab5274138f97fd6f2c450d4542a7668248d5408376a0a')) && plan.pose.turns===0));
const identity=describeProceduralSettlement({id:scope.site,biome:original.biome,classification:'village'});
assert.ok(identity);
// Pending light towers and quarter-turned houses bring their own pinned native evidence.
// Stock originals still require their exact catalog contract, and a functional signal still requires its existing role approval.
const production=beaconMode||functionalMode||twoDoorMode||plan.pose.turns!==0 ? await (async()=>{
  const {openOrdinaryDesertProduction}=await import('../src/civilization/ordinary-desert-production.mjs');
  return openOrdinaryDesertProduction({assets:new URL('http://localhost/'),
    fetcher:async path=>new Response(await readFile(new URL('../assets/civilization/'+new URL(path).pathname.slice(1),import.meta.url)))});
})() : undefined;
const lighthouse=beaconMode ? await (await import('../tools/civilization/pending-lighthouse.mjs')).openPendingLighthouse({
  stock:production,builder,site:{biome:identity.biome,classification:identity.classification},source:plan.original,intrinsic,intrinsicPin}) : undefined;
if(beaconMode){
  assert.equal(lighthouse.turns,plan.pose.turns,'The native run proved a different turn');
  assert.deepEqual(original,lighthouse.mounted.original);
}
let pendingHouse;
if(turnedHouseMode){
  assert(original.category==='house'&&original.id.startsWith('r1:house:')&&[1,2,3].includes(plan.pose.turns));
  const base=production.catalog.get(original.id);
  assert(base?.category==='house'&&base.biome===original.biome&&!base.sourceVersion&&base.settlements.length===0,'not a pending original house');
  const [{openPinnedBuilderSources,readPinnedBlueprint},{assessIntrinsicReuse,builderIdentity},{selectNativeTurnProof},
    {prepareResidentialReceiving},{buildReviewedHearthOverlay},{buildHearthsDoorSuccessor}]=await Promise.all([
      import('../tools/civilization/pinned-builder-sources.mjs'),import('../tools/civilization/prefab-intrinsic-reuse.mjs'),
      import('../tools/civilization/prestige-pose.mjs'),import('../tools/civilization/residential-receiving-input.mjs'),
      import('../src/civilization/reviewed-hearth-overlay.mjs'),import('../assets/civilization/seed42/catalog-runtime.mjs')]);
  const pinned=await openPinnedBuilderSources(builder), version=plan.original.sourceVersion, candidate=pinned.sources.get(original.id);
  assert.equal(candidate?.version,version);const {blueprint}=await readPinnedBlueprint(pinned.inherited,candidate);
  assert.deepEqual(blueprint,original);
  const payload=gunzipSync(await readFile(resolve(intrinsic+'.geometry',version+'.json.gz')));
  assert.equal(sha(payload),version);assert.deepEqual(JSON.parse(payload),original);
  const record=await readFile(intrinsic);assert.equal(sha(record),intrinsicPin);
  const report=JSON.parse(record[0]===31?gunzipSync(record):record), turns=plan.pose.turns;
  const [primary]=report.results??[], [variant,duplicate]=primary?.residentialTurns?.filter(row=>row?.turns===turns)??[];
  assert(variant&&!duplicate&&selectNativeTurnProof(report,{canonicalId:original.id,sourceVersion:version,contract:variant.placement,turns}));
  const proof=await assessIntrinsicReuse({root:process.cwd(),builder:await builderIdentity(builder),
    approvedBuilderHead:pinned.builderHead,reportBytes:record,reportSha256:intrinsicPin,
    request:{canonicalId:original.id,sourceVersion:version,placementContractSha256:hash(variant.placement),turns,mode:'--selected-houses'}});
  assert.equal(proof.decision,'reuse',JSON.stringify(proof.reasons));assert(proof.baseRow);
  const canonical=proof.baseRow;
  await prepareResidentialReceiving({blueprint,result:canonical,fixtureSha256:hash(canonical.fixtureOverrides),contractSha256:hash(canonical.placement)});
  pendingHouse={contract:variant.placement,mounted:buildReviewedHearthOverlay(blueprint,version,
    {fixtureOverlays:{[original.id]:{sourceVersion:version,overrides:variant.fixtureOverrides}}},buildHearthsDoorSuccessor)};
}
// Two authored doors keep both. The pinned source and native report name them, and the typed plan must reach each one.
const twoDoor=twoDoorMode ? await openPendingTwoDoor({root:process.cwd(),production,builder,original,source:plan.original,intrinsic,intrinsicPin}) : undefined;
if(twoDoor){readTwoDoorPlan(plan,twoDoor.contract);checkTwoDoorGround(plan,P.staged);}
const contract=pendingHouse?.contract??twoDoor?.contract??(lighthouse?.catalog??production?.catalog)?.get(original.id)?.placement;
const {globalAt,pointAt,threshold,lip,facesDoor,orientation}=(twoDoor?orientTwoDoorOriginal:orientPrestigeOriginal)(original,P.plots[0],contract);
if(production){
  const mounted=pendingHouse?.mounted??twoDoor?.mounted??lighthouse?.mounted??production.buildHearthsDoorSuccessor(original);
  for(const image of [P.staged,R.staged])checkTurnedStage(image,mounted,globalAt,plan.pose.turns);
}
const features=original.placements.filter(p=>p.purpose && (p.operational===false ||
  (p.role==='furnishing' && p.workingMechanics===false && p.operational===undefined)) &&
  ['live:dirt','live:wood'].includes(p.asset)).map(p=>({at:globalAt(p.at),purpose:p.purpose,
    id:p.asset==='live:dirt'?BLOCK.DIRT:BLOCK.WOOD}));
let beacon;
if(beaconMode){
  const {resolvePack2BuilderAsset}=await import('../src/builder-assets/pack2.mjs');
  // A stock paired door turns with its building. An authored opening has no door and must stay empty.
  const {door,cells:doorway}=lighthouse.doorway, cells=doorway.map(globalAt);
  const {state,blockId}=door ? resolvePack2BuilderAsset(door.asset,(door.yaw+plan.pose.turns)%4,{open:door.initialOpen}) :
    {state:null,blockId:BLOCK.AIR};
  for(const image of [P.staged,R.staged])assert.equal(JSON.parse(image.pack2[0]).seed,scope.seed);
  const lights=original.placements.filter(p=>p.role==='lighting');
  assert(lights.length===1 && lights[0].asset==='live:crystal');
  const crystal=globalAt(lights[0].at);
  features.push(...cells.map(at=>({at,purpose:'authored-entrance',id:blockId})),{at:crystal,purpose:'beacon',id:BLOCK.CRYSTAL});
  beacon={intrinsicPin,contractPin:lighthouse.contractPin,doorPin:lighthouse.doorPin,cells,state,crystal,
    check(world){
      for(const at of cells)door ? assert.deepEqual(world.getPack2State(...at),state) : assert.equal(world.get(...at),BLOCK.AIR);
      return lighthouse.checkBeacon(world,{at:globalAt,playerAt:pointAt});
    }};
}
let signal;
if(functionalMode) {
  const {route:flight,stand,lens}=original.architecturalIdentity.alphaFunctionalProposal;
  assert.deepEqual(flight.at(-1).to,stand);
  assert.ok(original.walkable.some(at=>at.join()===flight[0].from.join()));
  for(const {stair} of flight)if(stair)assert.ok(original.placements.some(p=>p.asset==='pack2:017'&&p.at.join()===stair.join()));
  features.push({at:globalAt(lens),purpose:'functional-navigation-beacon-lens',id:BLOCK.CRYSTAL});
  // This sealed build must itself name the exact source, approve its role and place its signal at this turn.
  const binding=await import('../src/civilization/lighthouse-signal-binding.mjs'), {createLighthouseSignal}=await import('../src/civilization/lighthouse-signal.mjs');
  const role=production.lighthouseSignalRole(P.plots[0]), specs=[binding.proposal,binding.authoredForest003].filter(Boolean);
  const mounts=specs.map(spec=>binding.bindApprovedLighthousePlot(scope,P.plots[0],role,spec)).filter(Boolean);
  assert.equal(mounts.length,1,'This build has no approved signal for this exact lighthouse and turn');
  assert.deepEqual([mounts[0].stand,mounts[0].lens],[globalAt(stand),globalAt(lens)]);
  signal={check:world=>viewLighthouseSignal(world,createLighthouseSignal({world,verifiedMount:mounts[0],isCurrent:()=>true}),mounts[0],identity.name,identity.biome)};
}
const display=features.find(f=>f.purpose==='winter-root-display-no-harvest');
if(original.id==='r1:greenhouse:snow:small:001')
  assert.deepEqual(features.map(f=>f.purpose),['cold-storage-bench','dry-tools-bin','empty-frost-tray','winter-root-display-no-harvest']);
const lane=plan.approaches[0];
if(!twoDoor){
  assert.equal(plan.approaches.length,1);
  assert.deepEqual(lane.at(-1),plan.road.route[0]);
  assert.deepEqual([lane[0][0],lane[0][2]],lip);
  assert(plan.pose.turns===0 || facesDoor(lane.at(-1)),'The road does not leave from the authored door');
}
const brambleclaspNativeOnly=out==='-'&&original.id==='r1:stable:enchanted-forest:medium:005'&&plan.original.sourceVersion==='a4856d0aa4c958f408acb35e7649c102dfcf94566c63a69699aa98caad3a2044';
const duneshadeNativeOnly=out==='-'&&original.id==='r1:stable:desert:small:004'&&plan.original.sourceVersion==='0cbaafe910ea32b4c6bda36abae6166f21fdfb1cf45a2d1d7a61cdaecdb1f1e1';
const mossbridgeNativeOnly=out==='-'&&original.id==='r1:stable:enchanted-forest:small:001'&&plan.original.sourceVersion==='39bd556eab26ff32da3e1a3c405db1ed0544d914a6b79f8b9cedcf4682eefe7b';
const icepathNativeOnly=out==='-'&&original.id==='r1:stable:snow:medium:002'&&plan.original.sourceVersion==='1a3a22744498f95c4abab5274138f97fd6f2c450d4542a7668248d5408376a0a';
const stableNativeOnly=brambleclaspNativeOnly||duneshadeNativeOnly||mossbridgeNativeOnly||icepathNativeOnly;
const stableGroundStops=stableNativeOnly?JSON.parse(extraStops):null;
const stableReplay=stableNativeOnly?(await import('../tools/civilization/native-lighthouse-route-replay.mjs')).replayStockGroundedStops:null;
if(stableGroundStops){assert((icepathNativeOnly?stableGroundStops.length===11:mossbridgeNativeOnly?stableGroundStops.length===8:brambleclaspNativeOnly?stableGroundStops.length===25:hash(stableGroundStops)==='713ec1e4445d0b783d51f6f090282a2f95158899376ea756705258ac6d15a494')&&stableGroundStops.every(p=>original.walkable.some(at=>at.every((n,i)=>n===Math.floor(p[i])))));}
const mounted=await inspectSavedVillageStage(paving,world=>{
  if(twoDoor){
    const {walks,through}=walkTwoDoors(world,plan,original,twoDoor.contract);
    return {walk:walks[0],doors:walks,through,circuit:twoDoorCircuit(world,plan,{walks,through})};
  }
  assert.ok(verifyPavedVillageConnections(world,[plan.road.route]).ok);
  const walk=inspectWalkableSettlementEntrance(world,{plan:{entrances:[threshold]},approaches:[lane]},threshold);
  assert.ok(walk?.forward.ok&&walk.reverse.ok);
  const road=plan.road.route.toReversed().slice(0,-1).map(([x,y,z])=>{
    const feet=world.get(x,y-1,z)===71?pavedRoadPosition(world,x,y,z).feet:y;
    return [x+.5,feet,z+.5];
  });
  const stableRoute=stableGroundStops?road.concat(walk.course.map(({x,feet,z})=>[x+.5,feet,z+.5]),stableGroundStops.map(pointAt)):null;
  const stableNative=stableRoute?stableReplay(world,stableRoute,320):null;
  return {walk,road,...(beacon && {beacon:beacon.check(world)}),...(signal && {signal:signal.check(world)}),...(stableNative&&{stableNative})};
},{allowCompactPack1:true});
const entrance=mounted.walk.course.map(({x,feet,z})=>[x+.5,feet,z+.5]);
const route=twoDoor ? mounted.circuit.route : mounted.road.concat(entrance);
const interior=JSON.parse(extraStops);
// A real authored residence may need more stops to observe every occupied owner. Each stop and actual traversal remain validated.
assert.ok(Array.isArray(interior)&&interior.length<=(original.category==='house'?Math.max(32,original.walkable.length):32));
if(twoDoor){
  assert(!interior.length,'Two authored doors use the authored way between them. Pass [] for interior stops.');
  assert([...plan.road.routes.flat(),...plan.approaches.flat(),...mounted.through.cells].every(at=>circuitCovers(route,at)),'The planned walk skips a door, lane or road');
}
for(const point of interior){
  assert.ok(point.length===3&&point.every(Number.isFinite));
  assert.ok(original.walkable.some(at=>at.every((n,i)=>n===Math.floor(point[i]))));
  route.push(pointAt(point));
}
if(beacon){
  // Ground stops remain on the declared walkable floor. Only the authenticated
  // stair landings and deck may depart from it. The reverse walk uses every stop.
  const {approach,stairs,upperWalk}=original.architecturalIdentity.upperRoute;
  const center=([x,y,z])=>[x+.5,y,z+.5];
  assert.deepEqual(interior.at(-1),center(approach));
  assert.deepEqual(stairs.at(-1).landing,upperWalk[0]);
  const upper=stairs.map(step=>step.landing).concat(upperWalk.slice(1));
  assert(interior.length+upper.length<=32 && route.length+upper.length<=64);
  route.push(...upper.map(at=>pointAt(center(at))));
  const {check,...facts}=beacon;
  beacon={...facts,deck:route.at(-1)};
}
if(functionalMode){
  const {route:flight}=original.architecturalIdentity.alphaFunctionalProposal;
  for(let i=1;i<flight.length;i++)assert.deepEqual(flight[i-1].to,flight[i].from);
  route.push(...flight.map(({to:[x,y,z]})=>pointAt([x+.5,y,z+.5])));
}
let fastPlan, fastPlanSha256;
if(fastArgs.length){
  assert(beaconMode&&lighthouse.doorway.door,'Fast route pilot requires the exact stock paired-door passive lighthouse');
  const {bindLighthouseRouteSource}=await import('../tools/civilization/native-lighthouse-route-replay.mjs');
  const {compileLighthouseFastInstalledPlan,lighthouseFastPlanSha256}=await import('../tools/civilization/lighthouse-fast-route-proof.mjs');
  const {pins}=await import('../assets/civilization/ordinary-desert-production/catalog-pins.mjs');
  const {execFileSync}=await import('node:child_process');
  const binding=bindLighthouseRouteSource({original,contract,door:lighthouse.doorway.door,pairBytes:bytes,pairSha256:pairPin,
    groundStops:interior,intrinsicBytes:await readFile(intrinsic),intrinsicSha256:intrinsicPin,placementContractSha256:lighthouse.contractPin});
  fastPlan=compileLighthouseFastInstalledPlan({binding,nativeBytes:await readFile(fastArgs[1]),nativeSha256:fastArgs[2],
    currentBuild:{commit:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),seal:manifestPin,approvals:pins.expectedApprovalSha256}});
  fastPlanSha256=lighthouseFastPlanSha256(fastPlan);
  assert.equal(fastPlan.routeSha256,hash(route));
}
const expected=[sha(placement),sha(paving)];
const banks=image=>Object.fromEntries(Object.entries(image).map(([k,v])=>[k,hash(v)]));
// The road's far end is where the front view is taken. A bent road may end beside the building, so that is only recorded.
const report={scope,identity,plot:P.plots[0],orientation:{...orientation,roadEndFacesDoor:facesDoor(route[0])},expected,pairPin,manifestPin,release,planSha256:sha(planBytes),
  beforeSha256:plan.beforeSha256,expectedBanks:banks(R.staged),mounted,route,errors:[],elapsed:{},
  settlementApproval:false,catalogApproval:false};
if(beacon)report.beacon=beacon;
if(fastPlan)Object.assign(report,{schema:'mythwrought.lighthouse-fast-representative-browser.v1',planSha256:fastPlanSha256,nativeSha256:fastPlan.nativeSha256,routeSha256:fastPlan.routeSha256,build:fastPlan.build,pairSha256:pairPin,sourceVersion:fastPlan.sourceVersion,turns:fastPlan.turns,admitted:false,placementAuthority:false,segments:[]});
if(stableNativeOnly){
  assert.equal(mounted.stableNative.routeSha256,hash(route));
  report.schema=icepathNativeOnly?'mythwrought.icepath-native-player-route.v1':mossbridgeNativeOnly?'mythwrought.mossbridge-native-player-route.v1':duneshadeNativeOnly?'mythwrought.duneshade-four-bay-native-player-route.v1':'mythwrought.brambleclasp-native-player-route.v1';
  report.nativeRoute=mounted.stableNative;
  report.ok=mounted.stableNative.ok;
}
if(out==='-'){
  // Flush preflight evidence before exiting, ahead of profile or journal creation.
  const data=JSON.stringify({...report,readOnly:true,installed:false,setupMs:performance.now()-started},null,2);
  await new Promise((ok,no)=>process.stdout.write(data+'\n',err=>err?no(err):ok()));
  process.exit(0);
}
await mkdir(out);
const profile=resolve(out,'profile');
const progress=async phase=>{
  report.elapsed[phase]=performance.now()-started;
  await writeFile(resolve(out,'progress.json'),JSON.stringify(report,null,2)+'\n');
  console.log(phase,Math.round(report.elapsed[phase]));
};
const {chromium}=__prestigeInstalledDependency;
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
let context,page,custody;
// Opt-in for local machines with a real GPU. The same sealed application,
// viewport, inputs and movement deadlines run in both independent launches.
const nativeGpu = process.env.PRESTIGE_NATIVE_GPU==='1';
async function launch(label){
  context=await chromium.launchPersistentContext(profile,{executablePath:process.env.CHROMIUM_EXECUTABLE_PATH,
    headless:true,viewport:{width:932,height:430},isMobile:true,hasTouch:true,
    args:nativeGpu ? ['--enable-gpu','--disable-crash-reporter'] : ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-crash-reporter']});
  page=context.pages()[0]??await context.newPage();
  page.on('pageerror',e=>report.errors.push(e.message));
  page.on('crash',()=>report.errors.push('renderer crashed'));
  page.on('dialog',d=>d.accept());
  page.setDefaultTimeout(120000);
  await custody.begin(page,label);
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
  if(nativeGpu) {
    const gpu=await page.evaluate(()=>{
      const gl=document.querySelector('#scene').getContext('webgl2');
      const info=gl?.getExtension('WEBGL_debug_renderer_info');
      return info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : 'unknown';
    });
    (report.renderers??=[]).push(gpu);
  }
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
    if(!row||!await verifyOrdinarySettlementLocation(indexedDB,row,isCurrent,async()=>{const {openOrdinaryDesertProduction}=await import('/src/civilization/ordinary-desert-production.mjs');return (await openOrdinaryDesertProduction()).catalog}))throw Error('ordinary owner did not reopen: '+JSON.stringify({row,placement:journal.receipt,paving:journal.paving}));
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
  custody=await startColdCustody(profile,origin);
  report.browserCustody=custody.data;
  await launch('warm');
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
  // Flight readiness covers the player, not every authored section in the
  // road view. Wait for the actual in-window owners, including the lower
  // walls beneath the roof. An incomplete exterior must fail with evidence.
  const ownersNear=([x,,z])=>{
    const owners=new Set();
    for(const row of original.placements){
      const cell=physicalRegionAt(...globalAt(row.at));
      assert(cell);
      if(Math.abs(cell.cx-Math.floor(x/16))<=2&&Math.abs(cell.cz-Math.floor(z/16))<=2)owners.add(cell.key);
    }
    assert(owners.size>0);
    return owners;
  };
  const exterior=async({keys,road,frames})=>{
    const t=window.__mythwroughtTest, d=document.querySelector('#scene').dataset;
    const start=performance.now();
    let consecutive=0,previous=-1,last,first;
    for(let i=0;i<480;i++){
      await new Promise(requestAnimationFrame);
      const s=t.snapshot(), pose=t.m5ObservedPose(), frame=Number(d.renderedFrames);
      const missing=keys.filter(k=>!s.chunks.includes(k)), pending=keys.filter(k=>s.pending.includes(k));
      const faults=t.gpuUploadFaults();
      const ready=!missing.length&&!pending.length&&!faults.length&&!s.graphics.lost&&s.graphics.shaderReady&&
        pose.onGround&&!pose.creative&&Math.hypot(pose.x-road[0],pose.z-road[2])<=.18&&Math.abs(pose.feet-road[1])<=.025;
      last={frame,missing,pending,faults,ready,ms:performance.now()-start};
      first??=last;
      if(!ready)consecutive=0;
      else if(frame>previous)consecutive++;
      previous=frame;
      if(consecutive>=frames||last.ms>=16000||faults.length||s.graphics.lost||frames===1)break;
    }
    return {first,last,consecutive,ok:consecutive>=frames};
  };
  // Stock frustum and actual draw witness, not a rectangular guessed 5x5 owner
  // window. Every visible authored owner must really be drawn; offscreen owners
  // are proven separately by the full-route owner coverage below.
  const visualRows=original.placements.map(row=>({at:globalAt(row.at)}));
  async function takeExterior(name,file,at=route[0]){
    const entrance=name==='second'&&twoDoor?mounted.doors[1].entrance.at:threshold.at;
    const target=[entrance[0]+.5,entrance[1]+1.8,entrance[2]+.5];
    await aimStockVoxel(page,entrance,1.8);
    const capture=report[name+'Residency']={method:'stock-frustum-draw-witness-v1',target};
    await page.evaluate(()=>window.__mythwroughtTest.startCivVisualWitness());
    async function observe(frames){
      const started=Date.now();let previous=-1,consecutive=0,last,first,lastKeys,deadline=started+16000,least=Infinity;
      // A large source may still be progressively uploading. Bound the wait but renew only on actual missing-owner progress.
      while(Date.now()<deadline){
        const frame=await page.evaluate(()=>window.__mythwroughtTest.civVisualWitnessFrame());
        if(!frame||frame.frame===previous){await new Promise(r=>setTimeout(r,70));continue;}
        const evidence=visualFrameHandoff(visualRows,frame,{target,priorFrame:0}),p=frame.pose;
        const grounded=p.onGround&&!p.creative&&Math.hypot(p.x-at[0],p.z-at[2])<=.18&&Math.abs(p.feet-at[1])<=.025;
        const selectedReady=evidence.legal&&evidence.aimed&&evidence.fresh&&evidence.healthy&&evidence.expected?.length>0&&!evidence.missing.length&&!evidence.pending.length&&!evidence.notDrawn.length;
        // Some distant, occluded owners share the frustum but are not in the
        // renderer's actual selected window. They are not claimed drawn here:
        // the report keeps them and the full grounded route must cover each.
        const ready=selectedReady&&grounded,keys=JSON.stringify([evidence.expected??[],evidence.ineligible??[]]);
        last={...evidence,ready,frame:frame.frame,faults:frame.graphics?.faults??[],camera:frame.camera,pose:p,wanted:frame.wanted,resident:frame.resident,drawn:frame.drawn};
        first??=last;
        const outstanding=new Set([...(evidence.missing??[]),...(evidence.pending??[]),...(evidence.notDrawn??[])]).size;
        if(outstanding<least){if(Number.isFinite(least))deadline=Math.min(started+45000,Math.max(deadline,Date.now()+12000));least=outstanding;}
        consecutive=ready?(keys===lastKeys?consecutive+1:1):0;lastKeys=keys;previous=frame.frame;
        if(consecutive>=frames)return {first,last,consecutive,ok:true};
        if(!evidence.healthy&&evidence.reason==='graphics')break;
        await new Promise(r=>setTimeout(r,70));
      }
      return {first,last,consecutive,ok:false};
    }
    try{
      capture.before=await observe(4);
      assert(capture.before.ok,JSON.stringify(capture.before.last));
      capture.keys=capture.before.last.expected;capture.deferred=capture.before.last.ineligible;
      const bytes=await page.screenshot({path:resolve(out,file)});
      capture.after=await observe(1);
      assert(capture.after.ok,JSON.stringify(capture.after.last));
      assert.deepEqual(capture.after.last.expected,capture.keys);assert.deepEqual(capture.after.last.ineligible,capture.deferred);
      return sha(bytes);
    }finally{await page.evaluate(()=>window.__mythwroughtTest.stopCivVisualWitness());}
  }
  report.front=await takeExterior('front','front.png');
  // A large original can span more owners than the renderer keeps at once.
  // Observe only the existing grounded walk. Never move the player for this.
  const allKeys=[...new Set(original.placements.map(row=>physicalRegionAt(...globalAt(row.at)).key))].sort();
  const coverage=!fastPlan&&page.evaluate(async ({keys,limit})=>{
    const t=window.__mythwroughtTest, canvas=document.querySelector('#scene');
    const streak=new Map(), hits=new Map();
    const start=performance.now();
    let previous=-1;
    while(performance.now()-start<limit && hits.size<keys.length){
      await new Promise(requestAnimationFrame);
      const frame=Number(canvas.dataset.renderedFrames);
      if(frame===previous)continue;
      previous=frame;
      const s=t.snapshot(), pose=t.m5ObservedPose();
      if(s.graphics.lost||t.gpuUploadFaults().length)throw Error('Invalid rendering during approach');
      for(const k of keys){
        if(hits.has(k))continue;
        const ready=s.graphics.shaderReady&&s.chunks.includes(k)&&!s.pending.includes(k);
        const count=ready?(streak.get(k)??0)+1:0;
        streak.set(k,count);
        if(count>=4&&pose.onGround&&!pose.creative)hits.set(k,{key:k,frame,count,x:pose.x,feet:pose.feet,z:pose.z});
      }
    }
    return {keys,hits:[...hits.values()],elapsedMs:performance.now()-start};
  },{keys:allKeys,limit:twoDoor?410000:205000}).catch(e=>({error:String(e)}));
  // A two-door circuit is walked in the same held batches. It pauses for the inside and for the view of the second door.
  async function walkCircuit(points,views){
    const completed=[];
    for(const {to,view} of [...views,{to:points.length}]){
      while(completed.length<to){
        const part=await walkStockStopBatch(page,points.slice(completed.length,Math.min(to,completed.length+64)),0,210000);
        completed.push(...part.completed);
        if(part.blocked)return {completed,blocked:part.blocked};
      }
      await view?.();
    }
    return {completed};
  }
  const views=twoDoor ? [{to:mounted.circuit.inside+1,view:async()=>{
      await aimStockVoxel(page,globalAt([Math.floor(original.footprint.width/2),1,Math.floor(original.footprint.depth/2)]));
      await page.waitForTimeout(500);
      report.inside=sha(await page.screenshot({path:resolve(out,'inside.png')}));
    }},{to:mounted.circuit.second+1,view:async()=>{
      await aimStockVoxel(page,mounted.doors[1].entrance.at,1.8);
      report.secondView=await takeExterior('second','second.png',route[mounted.circuit.second]);
    }}] : [];

  if(fastPlan){
    const groundAt=async at=>{
      await page.evaluate(([x,y,z])=>window.__mythwroughtTest.teleportCave(Math.floor(x),Math.ceil(y),Math.floor(z)),at);
      await page.waitForFunction(([x,y,z])=>{const t=window.__mythwroughtTest,p=t.m5ObservedPose();return t.flightInfo().resident&&p.onGround&&!p.creative&&Math.hypot(p.x-x,p.z-z)<=.18&&Math.abs(p.feet-y)<=.025;},at,{timeout:20000});
    };
    const hits=new Map();
    async function observe(at){
      const keys=allKeys.filter(k=>!hits.has(k)&&ownersNear(at).has(k));
      if(!keys.length)return;
      const row=await page.evaluate(async ({keys,at})=>{
        const t=window.__mythwroughtTest,d=document.querySelector('#scene').dataset;
        const start=performance.now(),streak=new Map(),hits=new Map();let last=-1;
        while(performance.now()-start<16000&&hits.size<keys.length){
          await new Promise(requestAnimationFrame);const frame=Number(d.renderedFrames);if(frame===last)continue;last=frame;
          const s=t.snapshot(),p=t.m5ObservedPose();if(s.graphics.lost||t.gpuUploadFaults().length)throw Error('Invalid rendering during target coverage');
          for(const k of keys){if(hits.has(k))continue;const ready=s.graphics.shaderReady&&s.chunks.includes(k)&&!s.pending.includes(k)&&p.onGround&&!p.creative&&Math.hypot(p.x-at[0],p.z-at[2])<=.18&&Math.abs(p.feet-at[1])<=.025;
          const count=ready?(streak.get(k)??0)+1:0;streak.set(k,count);if(count>=4)hits.set(k,{key:k,frame,count,x:p.x,feet:p.feet,z:p.z});}
        }return [...hits.values()];
      },{keys,at});
      for(const h of row)hits.set(h.key,h);
    }
    await observe(route[0]);
    for(const segment of fastPlan.segments){
      await groundAt(segment.start);await observe(segment.start);
      const inward=await walkStockStopBatch(page,segment.points,0,90000);
      assert.equal(inward.completed.length,segment.points.length,JSON.stringify(inward.blocked));
      await observe(segment.points.at(-1));
      const outward=await walkStockStopBatch(page,segment.points.toReversed(),0,90000);
      assert.equal(outward.completed.length,segment.points.length,JSON.stringify(outward.blocked));
      report.segments.push({kind:segment.kind,start:segment.start,initialization:'test-only-separate-grounded-start',inward,outward});
    }
    await groundAt(fastPlan.beaconView);
    const beaconTrip=await walkStockStopBatch(page,[fastPlan.beaconView],0,12000);assert.equal(beaconTrip.completed.length,1);
    report.beaconView=beaconTrip.completed[0];await aimStockVoxel(page,beacon.crystal);
    await observe(fastPlan.beaconView);
    report.inside=sha(await page.screenshot({path:resolve(out,'inside.png')}));
    // Only missing real authored owners justify an extra covered route viewpoint.
    report.targetedCoverage=[];
    const unused=[...route];
    while(hits.size<allKeys.length){
      const score=at=>[...ownersNear(at)].filter(k=>allKeys.includes(k)&&!hits.has(k)).length;
      unused.sort((a,b)=>score(b)-score(a));const at=unused.shift();
      assert(at&&score(at)>0,'Missing actual authored owner coverage');
      await groundAt(at);await observe(at);report.targetedCoverage.push(at);
    }
    await groundAt(route[0]);
    report.ownerCoverage={keys:allKeys,hits:[...hits.values()]};
    await progress('representative');
  }else for(const [key,points] of [['inward',route],['outward',route.toReversed()]]){
    report[key]=twoDoor ? await walkCircuit(points,key==='inward'?views:[]) : await walkStockStopBatch(page,points,0,210000);
    await progress(key);
    assert.equal(report[key].completed.length,points.length,JSON.stringify(report[key].blocked));
    if(key==='inward'&&!twoDoor){
      if(functionalMode) await page.waitForFunction(name=>document.querySelector('#lighthouseNavigationSignal')?.dataset.activated===name,identity.name,{timeout:12000});
      const bed=original.placements.find(p=>p.asset==='pack5:082');
      if(bed){
        const at=globalAt(bed.at);
        report.bed=await page.evaluate(at=>window.__mythwroughtTest.pack5Block(...at),at);
        assert.equal(report.bed?.symbolicId,bed.asset);
        await aimStockVoxel(page,at);
      }else if(beacon) await aimStockVoxel(page,beacon.crystal);
      else if(display) await aimStockVoxel(page,display.at);
      else await aimStockVoxel(page,globalAt([Math.floor(original.footprint.width/2),1,Math.floor(original.footprint.depth/2)]));
      await page.waitForTimeout(500);
      report.inside=sha(await page.screenshot({path:resolve(out,'inside.png')}));
    }
  }
  await aimStockVoxel(page,threshold.at,2);
  report.returnView=await takeExterior('return','returned.png');
  if(!fastPlan)report.ownerCoverage=await coverage;
  if(fastPlan)report.visuals={front:report.front,inside:report.inside,returned:report.returnView};
  assert(!report.ownerCoverage.error,report.ownerCoverage.error);
  assert.deepEqual(report.ownerCoverage.hits.map(r=>r.key).sort(),allKeys);
  if(functionalMode){
    // Stand where the saved village already showed this build's own signal, and require that exact reading.
    const {feet,text}=mounted.signal;
    await page.evaluate(([x,y,z])=>window.__mythwroughtTest.teleportCave(x,y,z),feet);
    await page.waitForFunction(([text,x,z])=>{
      const node=document.querySelector('#lighthouseNavigationSignal'), p=window.__mythwroughtTest.m5ObservedPose();
      return p.onGround&&!p.creative&&Math.hypot(p.x-x-.5,p.z-z-.5)<.12&&node&&!node.hidden&&node.textContent===text;
    },[text,feet[0],feet[2]],{timeout:12000});
    report.functionalSignal={hud:await page.locator('#lighthouseNavigationSignal').textContent(),
      visibleReadback:sha(await page.screenshot({path:resolve(out,'beacon-signal.png')})),sessionOnly:true};
  }
  await page.locator('#menu').tap();
  if(await page.locator('#advancedMenu').getAttribute('open')===null)await page.locator('#advancedMenu summary').first().tap();
  await page.locator('#save').tap();
  await page.getByText('World edits verified and saved',{exact:true}).waitFor();
  report.settingsSave='World edits verified and saved';
  report.saved=await inspect();
  await retireSavedTab(page,origin);
  await context.close();context=null;
  await custody.closed('warm');
  await stop();
  await progress('saved');
  await assert.rejects(fetch(origin,{signal:AbortSignal.timeout(4000)}),e=>e.cause?.code==='ECONNREFUSED');
  report.originClosed='ECONNREFUSED';
  await launch('cold');
  await boot();
  report.cold=await inspect();
  assert.deepEqual(report.cold,report.saved);
  await context.close();context=null;
  await custody.closed('cold');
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
