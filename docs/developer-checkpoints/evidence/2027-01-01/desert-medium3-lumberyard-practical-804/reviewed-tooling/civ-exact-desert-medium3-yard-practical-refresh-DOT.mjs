import{stockCamera,predictStockView}from'./helpers/civ-prestige-visual-views.mjs';import{inspectMaterialActorOpticalPose}from'./helpers/civ-material-actor-visibility.mjs';
import{exactYardCustomerWalk}from'./helpers/desert-yard-customer-walk-DOT.mjs';
import{requireLaterYardDelivery}from'./helpers/snow-yard-delivery-refresh-contract.mjs';
import{rankExactYardActorSeats,captureExactYardActor}from'./helpers/civ-exact-yard-actor-visual-DOT.mjs';import{physicalRegionAt}from'../src/world-height.mjs';
import{verifyUnionInput,verifyUnionActualPhase,PRACTICAL_SCHEMA as UNION_SCHEMA,verifyPracticalNamedHealth,safePracticalHealthArtifactName}from'../tools/civilization/installed-render-practical-contract-carpenter-DOT.mjs';import{qualifyVisualViews}from'./helpers/civ-prestige-visual-views.mjs';import{fullSourceEnvelope,projectSourceEnvelopeBounds}from'../tools/civilization/source-composition-screen.mjs';import{recheckMaterialShellFraming}from'../tools/civilization/material-balanced-shell-plan.mjs';import{awaitOwnedCanvasLayout}from'./helpers/civ-shop-owned-canvas-readiness.mjs';import{awaitObservedQualificationHealth}from'./helpers/civ-institution-health-readiness.mjs';import{sourceOwnerKeys}from'./helpers/civ-prestige-visual-views.mjs';import{preflightInstalledOrdinaryPlayerHealth}from'../tools/civilization/prestige-player-health-preflight.mjs';
import{aimPrestigeWorldPoint,captureFreshMaterialPosting,measuredNaturalMaterialPostingBudget}from './helpers/civ-prestige-camera-readiness-DOT.mjs';
import{awaitPlannedStockCameraLayout}from './helpers/civ-prestige-planned-camera-layout-DOT.mjs';
import{bufferDimensions}from '../src/render-budget.mjs';
const __prestigeInstalledDependency=ordinaryTheaterBrowserDependency({requireFromLauncher:exactRunnerRequire(import.meta.url)});
import { createRequire as exactRunnerRequire } from 'node:module';
// Run from a sealed candidate checkout. Never modifies a catalog or grants a production admission.
// CHROMIUM_EXECUTABLE_PATH=/usr/bin/chromium node tests/civ-material-workshop-browser.mjs MANIFEST_SHA256 NATIVE_REPORT PAIR NEW_OUTPUT [--preflight]
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, resolve } from 'node:path';
import { catalog as materials } from '../src/age-of-artifice/rm/catalog.mjs';
import { deliveryStockForPolicy } from '../src/age-of-discovery/commerce-settlement.mjs';
import { inspectVillageWorkplaces } from '../src/civilization/desert-village-workplaces.mjs';
import { resolveOriginalManual14Construction } from '../src/civilization/manual14-expanded-world.mjs';
import { openOrdinaryDesertProduction } from '../src/civilization/ordinary-desert-production.mjs';
import { villageLumberyards as materialWorkshops } from '../src/civilization/original-village-lumberyards.mjs';
import { villageLumberyardStreet as materialWorkshopStreet } from '../src/civilization/ordinary-village-lumberyard.mjs';
import { verifyExactDesertYardNative as verifyMaterialWorkshopNative } from '../tools/civilization/desert-medium3-yard-native-exact-DOT.mjs';
import {replayStockGroundedStops} from '../tools/civilization/native-lighthouse-route-replay.mjs';
import { openVillagePlacementStage } from '../src/civilization/placement-stage.mjs';
import { describeProceduralSettlement } from '../src/civilization/settlement-identity.mjs';
import { originalModuleStaticPlacements } from '../src/civilization/settlement-materializer.mjs';
import { V8_STORAGE_PREFIX } from '../src/manual-biomes/mountain-v8-isolated-storage.mjs';
import { saveFingerprint } from '../src/persistence.mjs';
import { collides } from '../src/voxel.mjs';
import { ordinaryTheaterBrowserDependency } from '../tools/civilization/ordinary-theater-browser-dependency.mjs';
import { inspectSavedVillageStage } from '../tools/civilization/village-plot-replay.mjs';
import { walkStockStopBatch } from './helpers/aetherwilds-stock-walk.mjs';
import { readOrdinaryPlacementReceipts, readOrdinaryServiceLedger } from './helpers/civ-ordinary-service-ledger.mjs';
import { installPrestigeShell } from './helpers/civ-prestige-install.mjs';
import { readDocumentHistory, retireSavedTab } from './helpers/civ-prestige-cold-custody-observed.mjs';
import { rememberMaterialInteriorPreflight,reuseMaterialInteriorPreflight } from './helpers/civ-material-interior-preflight-cache.mjs';
import { verifyMaterialActorLineOfSight } from './helpers/civ-material-actor-visibility.mjs';
import { rankMountedMaterialInteriorSeats } from '../tools/civilization/material-interior-residency-rank.mjs';
import { deriveAuthenticatedMaterialInteriorScope,deriveMaterialInteriorRayProof,captureStrictMaterialInterior } from './helpers/civ-material-strict-interior-visual-yard-source-DOT.mjs';
import { visualFrameHandoff } from './helpers/civ-prestige-visual-handoff.mjs';
import { assertPrestigeQualificationLaunch,recoverScopedSettlementFixture,armPrestigeQualification,verifyPrestigeQualification } from './helpers/civ-reviewed-offline-stage.mjs';

import { shopExteriorArguments, validateShopWarmExteriorSeats } from '../tools/civilization/shop-warm-exterior-plan.mjs';
import { MATERIAL_EXTERIOR_VIEWPORT, MATERIAL_EXTERIOR_CANVAS, materialExteriorIdentity, validateMaterialWarmExteriorPlan, captureMaterialWarmExterior } from '../tools/civilization/material-workshop-warm-exterior-plan-union-private-DOT.mjs';
const [manifestSha256, nativePath, pairPath, directory, ...options] = process.argv.slice(2);
const option=(name)=>{const matches=options.filter(x=>x.startsWith('--'+name+'='));assert.equal(matches.length,1,'Exact mandatory '+name);return matches[0].slice(name.length+3)};const unionProofPath=option('union-proof'),unionProofPin=option('union-proof-sha'),healthPlanPath=option('health-plan'),healthPlanPin=option('health-sha'),ownerPath=option('owner-receipt'),ownerPin=option('owner-sha'),cameraPin=option('camera-sha');const {preflight,exteriorPlanPath}=shopExteriorArguments(options.filter(x=>!['health-plan','health-sha','owner-receipt','owner-sha','camera-sha','union-proof','union-proof-sha'].some(n=>x.startsWith('--'+n+'='))));assert(exteriorPlanPath);
assert.ok(/^[a-f0-9]{64}$/.test(manifestSha256) && directory,
  'Pass MANIFEST_SHA256 NATIVE_REPORT PAIR NEW_OUTPUT [--preflight] [--exterior-plan=PATH]');
const sha = v => createHash('sha256').update(typeof v === 'string' || Buffer.isBuffer(v) ? v : JSON.stringify(v)).digest('hex');
const out = path => resolve(directory, path);
const manifest = await readFile('nonblock-stage-assets.json'), { assets } = JSON.parse(manifest);
assert.equal(sha(manifest), manifestSha256);
const pair = await readFile(pairPath), { placement, paving } = JSON.parse(pair);
const nativeBytes = await readFile(nativePath), native = JSON.parse(nativeBytes);
const { scope, plot, nativeSha256, pairSha256 } = verifyMaterialWorkshopNative(nativeBytes, pair);
const healthBytes=await readFile(healthPlanPath),ownerBytes=await readFile(ownerPath),cameraBytes=await readFile(exteriorPlanPath);assert.deepEqual([sha(healthBytes),sha(ownerBytes),sha(cameraBytes)],[healthPlanPin,ownerPin,cameraPin]);const healthPlan=JSON.parse(healthBytes),owner=JSON.parse(ownerBytes),camera=JSON.parse(cameraBytes),reservation=owner.reservations.find(r=>r.site===scope.site&&r.seed===scope.seed);assert(owner.authority&&owner.officialDelta===0&&owner.unionProposalAuthorized===true&&owner.proposalSchema===UNION_SCHEMA&&owner.reservations.length===2&&owner.distinctSeed&&new Set(owner.reservations.map(x=>x.seed)).size===2&&owner.reservations.every(x=>x.owner===plot.canonicalId&&x.version===plot.sourceVersion)&&reservation&&reservation.owner===plot.canonicalId&&reservation.version===plot.sourceVersion&&reservation.nativeReportSha256===nativeSha256&&reservation.pairSha256===pairSha256&&reservation.cameraPlanSha256===cameraPin);const U='C:/Users/Hunter/Documents/Codex/',W='D:/Mythwrought-Local-Workforce-DOT/',rev=owner.revision,authorityPaths=[U+'Mythwrought-Catalog-Queue.json',U+'Mythwrought-Catalogable-Pool.json',W+'mythwrought-claims-rev'+rev+'.json',W+'owner-pairs-rev'+rev+'.json',W+'agent-team/pool-A-B-q'+rev+'.json',W+'agent-team/pipeline-operational-q'+rev+'.json'];const guard=async()=>{assert.deepEqual(await Promise.all(authorityPaths.map(async f=>sha(await readFile(f)))),owner.nextPins);assert.equal(sha(await readFile(unionProofPath)),unionProofPin);assert.deepEqual([sha(await readFile(healthPlanPath)),sha(await readFile(ownerPath)),sha(await readFile(exteriorPlanPath)),sha(await readFile(nativePath)),sha(await readFile(pairPath)),sha(await readFile('nonblock-stage-assets.json'))],[healthPlanPin,ownerPin,cameraPin,nativeSha256,pairSha256,manifestSha256]);const q=JSON.parse(await readFile(authorityPaths[0]));assert(q.revision===rev&&q.registry.commit===owner.head);const qr=q.rows.find(x=>x.id===plot.canonicalId&&x.version===plot.sourceVersion);assert(qr&&q.activeReservations.rows.some(r=>r.site===scope.site&&r.pairSha256===pairSha256));if(qr.ordinarySitesVerified===0){assert(owner.strictDelta===0&&!qr.verifiedReady)}else{assert(owner.strictDelta===1&&qr.ordinarySitesVerified===1&&qr.verifiedReady&&owner.retainedFirstSite?.seed!==scope.seed&&owner.retainedFirstSite?.verifiedFunctional)};};await guard();const healthStatic=await preflightInstalledOrdinaryPlayerHealth(healthPlan);assert(healthStatic.ready&&healthStatic.actualHealth===false&&healthStatic.authority===false);
const unionBytes=await readFile(unionProofPath);assert.equal(sha(unionBytes),unionProofPin);const unionBinding=JSON.parse(unionBytes);assert.equal(unionBinding.schema,UNION_SCHEMA);assert.equal(unionBinding.planSha256,cameraPin);assert.equal(reservation.unionProofSha256,unionProofPin);assert.equal(owner.unionProofs[scope.site],unionProofPin);const rawStrictBytes=await readFile(unionBinding.rawStrictPath);assert.equal(sha(rawStrictBytes),unionBinding.rawStrictSha256);const rawStrict=JSON.parse(rawStrictBytes);const unionOwnerProofBytes=await readFile(unionBinding.ownerProofPath),unionBankBytes=await readFile(unionBinding.bankPath),unionRoleBytes=await readFile(unionBinding.rolePath);assert.deepEqual([sha(unionOwnerProofBytes),sha(unionBankBytes),sha(unionRoleBytes)],[unionBinding.ownerProofSha256,unionBinding.bankSha256,unionBinding.roleSha256]);const unionOwnerProof=JSON.parse(unionOwnerProofBytes);assert.deepEqual(unionOwnerProof.scope,scope);assert.deepEqual([...unionOwnerProof.fullOwnerColumns].sort(),[...reservation.orderedXzList].sort());assert.equal(rawStrict.source.contract,healthPlan.placementContractSha256);const { stage } = openVillagePlacementStage(paving, scope), expected = [sha(placement), sha(paving)];
const row = materialWorkshops.find(r => r.canonicalId === plot.canonicalId && r.sourceVersion === plot.sourceVersion);
assert.ok(stage.plots.length === 1 && row && plot.turns === 0 && row.publicShift === 0, 'Expected one registered workshop');
assert.deepEqual(JSON.parse(unionRoleBytes).role.contract,row);const { canonicalId, sourceVersion, classification, occupation, stockPolicyRevision } = row;
assert.deepEqual([canonicalId,sourceVersion,row.placementContractSha256,classification,occupation,row.route.length,row.floor],['r3:lumberyard:desert:medium:3','2a26dd73d4887800567ac45dff143cdb74ff7dedadf48d7775808e1704282009','bdfc830823a1e21e762bf60636befd259e32c5e969755945253d2f9cb646ff4f','village','lumber-worker',27,{asset:'pack1:007',variant:'lower'}]);
const { name } = describeProceduralSettlement(native.site), [{ accepted }] = native.results;
const root = new URL('http://localhost/assets/civilization/');
const { catalog } = await openOrdinaryDesertProduction({ assets: root, fetcher: async url =>
  new Response(await readFile('assets/civilization/' + new URL(url).pathname.slice(root.pathname.length))) });
const entry = catalog.get(canonicalId);
assert.ok(entry?.sourceVersion === sourceVersion && entry.settlements.includes(classification));
assert.equal(sha(entry.placement), row.placementContractSha256);
const blueprint = await catalog.loadBlueprint(canonicalId, { settlement: classification, version: sourceVersion });
assert.equal(blueprint.id, row.producerId ?? canonicalId);
assert.equal(sha(blueprint), sourceVersion);
const interiorScope=await deriveAuthenticatedMaterialInteriorScope({blueprint,plot,stage,scope,resolveSource:ref=>resolveOriginalManual14Construction(catalog,ref)});
assert.ok(accepted.interiors.courses.length === blueprint.navigation.edges.length &&
  accepted.interiors.courses.every(c => c.movementTicks.length === 2 && c.movementTicks.every(n => n > 0)));
const supply=deliveryStockForPolicy(stockPolicyRevision),item=materials.find(r=>r.id===supply.itemId);assert.deepEqual(supply,{canonicalId,itemId:'artifice:material:splitwood-slat',capacity:8});assert.equal(item.id,supply.itemId);
const workerId = scope.site + ':' + row.key + ':' + occupation;
const workdayKey = 'mythwrought-civ-' + scope.site + ':' + row.key + '-workday-v1:' + scope.seed;
const at = local => local.map((v, axis) => v + plot.origin[axis]);
const centre = ([x, feet, z]) => [x + .5, feet, z + .5];

// Use the full stock navigation result above. The player starts separately on real ground and walks the final approach.
const exteriorInput={scope,plot,blueprint,manifestSha256,pairSha256,nativeReportSha256:nativeSha256},exteriorIdentity=materialExteriorIdentity(exteriorInput),fullExterior=validateMaterialWarmExteriorPlan(camera,exteriorInput,{fresh:true}),rowsForExterior=fullExterior.rows,physicalOwners=fullExterior.owners;const requireYardRouteBytes=await readFile(resolve(pairPath,'../retained-mounted-route-actor-preflight.json'));assert.equal(sha(requireYardRouteBytes),scope.seed===41928?'4ad8de618b72ad5e939d360f013544223c7781cef9cd1d7933399008082b6fab':'028dd8293bf3c5c77a099fb64fd2566c72271cbf6b80571a0dfd448c623fe22b');const unionPreflight=verifyUnionInput({yardFrontProofBytes:requireYardRouteBytes,yardFrontProofSha256:sha(requireYardRouteBytes),plan:camera,identity:exteriorIdentity,rows:rowsForExterior,ownerColumns:reservation.orderedXzList,rawStrict,rawStrictBytes,rawStrictSha256:unionBinding.rawStrictSha256,bankSha256:unionBinding.bankSha256,roleSha256:unionBinding.roleSha256,ownerProofSha256:unionBinding.ownerProofSha256,expectedOwners:physicalOwners,practicalRetainedPlan:unionOwnerProof.strictPriorPath?unionOwnerProof:null,practicalNativePlan:unionOwnerProof.strictDenseNotRun===true,validateStockPlan:p=>validateMaterialWarmExteriorPlan(p,exteriorInput,{fresh:true})});assert.equal(unionBinding.rawStrictSha256,native.underlyingActualSha256);const plan = await inspectSavedVillageStage(paving, async world => {assert(validateShopWarmExteriorSeats(world,fullExterior));assert(recheckMaterialShellFraming(world,rowsForExterior,camera));
  assert.ok(materialWorkshopStreet(world, scope, plot, stage.road.map(r => r.at.join())), 'Unusable workshop street');
  const refusals = [], [work] = inspectVillageWorkplaces(world, [plot], [row], { onRefusal: reason => refusals.push(reason) });
  assert.ok(work, JSON.stringify(refusals));
  const { route, publicCell } = work, [x, y, z] = publicCell, station = route.at(-1);
  const grounded = (a, b, c) => !collides(world, a, b, c) && collides(world, a, b - .002, c);
  const street=accepted.publicApproachCourse.winner.course.map(({x,feet,z})=>[x+.5,feet,z+.5]);const full=exactYardCustomerWalk(world,{plot,row,street,publicCell,ownerColumns:unionOwnerProof.fullOwnerColumns??unionOwnerProof.ownerColumns});assert.deepEqual(full.at(-1),centre(publicCell));const nativeWalk=replayStockGroundedStops(world,full);assert(nativeWalk.ok&&nativeWalk.inward.ok&&nativeWalk.outward.ok,'Exact actual source/customer route refuses');const walk=full;  const gate = at(row.gate), viewTarget = [gate[0] + 1, gate[1] + 2.5, gate[2] + .5], views = [];
  for (const distance of [13, 11, 9, 15, 17]) for (const offset of [0, -4, 4, -7, 7]) {
    const a = gate[0] + offset, c = gate[2] + distance;
    for (let b = gate[1] + 4; b >= gate[1] - 10; b--) {
      if (!grounded(a + .5, b, c + .5)) continue;
      const eye = [a + .5, b + 1.55, c + .5];
      const clear = [-4, 0, 4].every(side => {
        for (let i = 1; i < distance * 4; i++) {
          const p = viewTarget.map((v, j) => Math.floor(eye[j] + (v + (j === 0 ? side : 0) - eye[j]) * i / (distance * 4)));
          if (p[2] < plot.origin[2] + row.extents.z) break;
          if (world.get(...p) || world.manual14Layer?.get(p) || world.pack5Layer?.cell(p)) return false;
        }
        return true;
      });
      views.push({ point: [a, b, c], clear });
      break;
    }
  }
  const ranked=rankExactYardActorSeats(world,{plot,role:row,publicCell,station,aspect:MATERIAL_EXTERIOR_CANVAS.aspect,ownerColumns:reservation.orderedXzList});assert(ranked.ready.length,'No exact signed freight yard actor seat');const expectedPreflight=JSON.parse(requireYardRouteBytes);assert.deepEqual([walk,ranked.ready[0]],[expectedPreflight.walk,expectedPreflight.warm]);const selectionFile=resolve(pairPath,'../../phase-first-stock-actor-seat-selection-'+(scope.seed===41928?'A-41928':'B-354319')+'-q1922.json'),selectionBytes=await readFile(selectionFile);assert.equal(sha(selectionBytes),scope.seed===41928?'e45325f20862e40dc5e540e7278f19b2088e4e92359f54d81db9cf225ea709ec':'99f3988d5dfa0afef1958b809b6f662e30b9493cbc5d1ef77be91e30c2db51b2');const selected=JSON.parse(selectionBytes);assert.deepEqual(selected.scope,scope);assert.equal(selected.sourceVersion,plot.sourceVersion);assert.equal(selected.pairSha,pairSha256);assert.equal(selected.priorSignedCandidates,sha(requireYardRouteBytes));const wanted=selected.results.find(s=>s.strict);assert(wanted&&wanted.clear&&wanted.prediction.ineligible.length===0);const strictSeat=ranked.ready.find(s=>JSON.stringify(s.seat)===JSON.stringify(wanted.seat));assert(strictSeat&&strictSeat.optical.clear);assert.deepEqual([strictSeat.target,strictSeat.aspect,strictSeat.station,strictSeat.body],[wanted.target,wanted.aspect,wanted.station,wanted.body]);const strictPrediction=predictStockView(world,rowsForExterior,strictSeat);assert.deepEqual(strictPrediction,wanted.prediction);assert.equal(strictPrediction.ineligible.length,0);for(const dx of[-.12,0,.12])for(const dz of[-.12,0,.12])inspectMaterialActorOpticalPose(world,{camera:stockCamera(strictSeat.seat,strictSeat.target,strictSeat.aspect).camera,position:[station[0]+dx,station[1],station[2]+dz],body:strictSeat.body});const streetFront=rawStrict.frontStreetActual.filter(v=>v.actualPavedRoute&&v.doorClear&&v.foreground.clear===20).sort((a,b)=>Math.hypot(...b.eye.map((n,k)=>n-b.target[k]))-Math.hypot(...a.eye.map((n,k)=>n-a.target[k])))[0];assert(streetFront);return {route,station,publicCell,walk,views:[{point:streetFront.seat,clear:true}],viewTarget:streetFront.target,strictWarm:strictSeat,strictCold:strictSeat};}, { allowCompactPack1: true, resolveManual14Source: source => resolveOriginalManual14Construction(catalog, source) });
await guard();
const { station, publicCell } = plan;
const interiorIdentity={manifestSha256,pairSha256,nativeSha256},warmTarget=[station[0],station[1]+1.3,station[2]];
let warmPreflight=plan.strictWarm;
async function materialTiming(label){const sample=await page.evaluate(({job,site})=>{const t=window.__mythwroughtTest,w=t.ordinaryVillageWorkday(job,site),s=t.ordinaryVillageAcceptance(site);return{browserMs:performance.now(),cycle:w?.completedCycles??null,intent:w?.intent??null,tradeAvailable:s?.tradeAvailable??null};},{job:occupation,site:scope.site});(report.materialTiming??=[]).push({label,hostMs:performance.now()-began,...sample});}
async function drawingAspect(){if(!fullExterior){const d=await page.locator('#scene').evaluate(c=>({width:c.width,height:c.height}));assert(Number.isSafeInteger(d.width)&&Number.isSafeInteger(d.height)&&d.width>0&&d.height>0);return d.width/d.height;}const client={width:MATERIAL_EXTERIOR_CANVAS.width,height:MATERIAL_EXTERIOR_CANVAS.height},viewport={...MATERIAL_EXTERIOR_VIEWPORT},renderPreset='economy',d=bufferDimensions(client.width,client.height,renderPreset,1),planned={width:d.width,height:d.height,client,viewport,renderPreset};const stable=await awaitPlannedStockCameraLayout(page,planned,{record:async trace=>{(report.roleLayoutChecks??=[]).push(trace);}});return stable.measured.witness.camera.aspect;}
async function prepareWarmInteriorBeforeServing(){const aspect=await drawingAspect();assert.equal(aspect,plan.strictWarm.aspect,'Actual yard actor aspect differs from exact retained preflight');}
const frontage = originalModuleStaticPlacements(blueprint, sourceVersion)
  .filter(r => r.at[2] >= Math.floor(row.extents.z * 2 / 3)).map(r => ({ at: at(r.at) }));
const fixturePoints = row.fixtures.map(f => ({ ...f, point: at(f.at) }));
const witness = { scope, plot, name, role: occupation, workerId, fixtures: fixturePoints, route: { route: plan.route, publicCell },
  customerWalk: plan.walk, placementContractSha256: row.placementContractSha256 };
assert.equal(process.env.MW_PRESTIGE_QUALIFICATION,'1','Dedicated Prestige launch must arm scoped ambient policy');
if (preflight) {
  console.log(JSON.stringify({ ...witness, supply, browserDependencies:__prestigeInstalledDependency.identity, qualificationRequired:true, exterior:fullExterior?{owners:fullExterior.owners.length,views:fullExterior.plan.views.length,canvas:fullExterior.plan.canvas,aspect:fullExterior.plan.aspect}:null, installed:false }));
  process.exit(0);
}

const { chromium, executablePath, identity } = __prestigeInstalledDependency;
const began = performance.now();
const report = { visualLane:UNION_SCHEMA, nativeVisualProvenanceSha256:unionBinding.rawStrictSha256,priorNativeStrictPassed:rawStrict.privateActualPair===true,priorNativeStrictFailurePreserved:rawStrict.privateActualPair===false,priorNativeStrictNotRun:rawStrict.strictDenseNotRun===true, strictDenseCertified:false, schema: 'mythwrought.village-yard-job.v1', scope, plot, name, expected, role: occupation, workerId,
  displayName: row.displayName, fixtures: fixturePoints, supply, pairSha256, nativeSha256, manifestSha256,
  runnerSha256: sha(await readFile(new URL(import.meta.url))), browser: identity, node: process.version, candidateOnly: true,
  admitted: false, installed: false, verified: false, steps: [], errors: [], trades: [] };
assertPrestigeQualificationLaunch();
  await mkdir(directory);
const write = (file, doc) => writeFile(out(file), JSON.stringify(doc, null, 2) + '\n');report.healthStatic=healthStatic;report.health=[];report.ownerReceiptSha256=ownerPin;report.cameraSha256=cameraPin;
async function health(label,seat=null){const read=()=>page.evaluate(()=>{const t=window.__mythwroughtTest,scene=document.querySelector('#scene');return{mob:t.mobStatus(),writer:scene?.dataset.mobWriter??null,lease:t.ordinarySettlementStatus().saveLease,qualification:t.prestigeQualificationEcologyStatus(),pose:t.m5ObservedPose(),resident:t.flightInfo().resident,faults:t.gpuUploadFaults()}});const r=await awaitObservedQualificationHealth({scope,read,record:x=>write(safePracticalHealthArtifactName(label),x),seat,requireCanonicalHealth:true});report.health.push({label,...r.measurement});return r}
async function captureExactWhole(phase){await guard();assert.deepEqual(await Promise.all([unionBinding.rawStrictPath,unionBinding.ownerProofPath,unionBinding.bankPath,unionBinding.rolePath].map(async f=>sha(await readFile(f)))),[unionBinding.rawStrictSha256,unionBinding.ownerProofSha256,unionBinding.bankSha256,unionBinding.roleSha256]);const oldViewport=page.viewportSize(),select=page.locator('#renderPreset'),oldPreset=await select.inputValue();assert(oldViewport&&oldPreset==='economy');const folder=out(phase+'-union');await mkdir(folder);try{const actual=await captureMaterialWarmExterior(page,fullExterior,exteriorIdentity,{file:n=>resolve(folder,n),writeFile,onUnionHealth:(label,seat)=>health(phase+'-union-'+label,seat)});const imageRead=new Map();for(const c of actual.receipt.visualUnion.captured)imageRead.set(c.imageName,await readFile(resolve(folder,c.imageName)));const verified=verifyUnionActualPhase({plan:camera,identity:exteriorIdentity,rows:rowsForExterior,receipt:actual.receipt,readImage:n=>{assert(/^[\w.-]+$/.test(n));return imageRead.get(n)},qualifyVisualViews,visualFrameHandoff,fullSourceEnvelope,projectSourceEnvelopeBounds});await write(phase+'-installed-render-union-verification.json',verified);await guard();return{sha256:actual.sha256};}finally{await page.setViewportSize(oldViewport);await select.selectOption(oldPreset,{force:true});assert.equal(await select.inputValue(),oldPreset);}}

const note = async message => {
  const seconds = Math.round((performance.now() - began) / 100) / 10;
  console.log(seconds + 's ' + message);
  report.steps.push({ message, seconds });
  await write('report.json', report);
};
await write('witness.json', witness);
const mime = { '.html': 'text/html', '.css': 'text/css', '.mjs': 'text/javascript', '.js': 'text/javascript',
  '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.gz': 'application/gzip', '.svg': 'image/svg+xml', '.png': 'image/png' };
const server = createServer(async (req, res) => {
  try {
    const path = new URL(req.url, 'http://localhost').pathname;
    if (path === '/preboot') return res.writeHead(200, { 'content-type': 'text/html' }).end('<!doctype html><title>Workshop test</title>');
    const key = '.' + path;
    assert.ok(Object.hasOwn(assets, key));
    const body = await readFile(path === '/' ? 'index.html' : key);
    assert.equal(sha(body), assets[key]);
    res.writeHead(200, { 'content-type': path === '/' ? 'text/html' : mime[extname(path)] ?? 'application/octet-stream',
      'cache-control': 'no-store' }).end(body);
  } catch { res.writeHead(404).end(); }
});
await new Promise((ready, fail) => server.once('error', fail).listen(0, '127.0.0.1', ready));
const origin = 'http://127.0.0.1:' + server.address().port;
const stop = () => new Promise(done => { server.close(done); server.closeAllConnections(); });
let context, page, profile, custody,qualificationPhase;
const wait = (fn, arg, timeout = 60000) => page.waitForFunction(fn, arg, { timeout, polling: 100 }).then(h => h.jsonValue());
async function launch(label, fresh) {
  qualificationPhase=label;
  if (label === 'warm') ({ profile, custody } = fresh);
  context = await chromium.launchPersistentContext(profile, { executablePath, headless: true,
    viewport: fullExterior?MATERIAL_EXTERIOR_VIEWPORT:{ width: 720, height: 405 }, isMobile: true, hasTouch: true,
    args: ['--use-gl=angle','--use-angle=d3d11','--disable-software-rasterizer','--disable-crash-reporter'] });
  page = context.pages()[0] ?? await context.newPage();
  assert(await armPrestigeQualification(page,origin,scope,expected));
  page.on('pageerror', e => { report.errors.push(e.message); console.error(e.message); });
  page.on('console', msg => { if (msg.type() === 'warning' && /workplace/i.test(msg.text())) console.warn(msg.text()); });
  page.on('crash', () => report.errors.push('renderer crashed'));
  await custody.begin(page, label);
  if (label === 'cold') await page.addInitScript(key => { globalThis.initialWorkshopWorkday = localStorage.getItem(key); },
    V8_STORAGE_PREFIX + workdayKey);
  return page;
}
async function boot() {
  await context.setOffline(true);
  custody.observeNavigation(origin + '/?alpha-preview');
  const response = await page.goto(origin + '/?alpha-preview', { waitUntil: 'domcontentloaded' });
  assert.ok(response.fromServiceWorker());
  assert.equal(sha(await response.body()), assets['./']);
  await wait(({ seed, generator }) => {
    const game = window.__mythwroughtTest, world = game?.fourBiomeProfile();
    return world?.seed === seed && world.generator === generator && game.ordinarySettlementStatus().saveLease;
  }, scope, 180000);
  const hardware=await page.evaluate(()=>{const gl=document.querySelector('#scene')?.getContext('webgl2'),ext=gl?.getExtension('WEBGL_debug_renderer_info');return{renderer:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):null,vendor:ext?gl.getParameter(ext.UNMASKED_VENDOR_WEBGL):null,contextLost:gl?.isContextLost()??true,webgl2:Boolean(gl)};});assert.deepEqual(hardware,{renderer:'ANGLE (Intel, Intel(R) UHD Graphics (0x00009A60) Direct3D11 vs_5_0 ps_5_0, D3D11)',vendor:'Google Inc. (Intel)',contextLost:false,webgl2:true},'Exact approved D3D11 hardware backend unavailable; no software fallback');(report.hardwareRenderer??=[]).push({phase:qualificationPhase,...hardware});const qualification=await verifyPrestigeQualification(page,scope,expected);assert(qualification);(report.prestigeQualification??=[]).push({phase:qualificationPhase,...qualification});
  if (await page.locator('#closeHelp').isVisible()) await page.locator('#closeHelp').tap();
}
async function close(label) {
  await retireSavedTab(page, origin);
  await context.close();
  context = null;
  await custody.closed(label);
}
const ledger = () => readOrdinaryServiceLedger(page, scope);
const outcomes = (raw, kind) => JSON.parse(raw).receipts.filter(r => r.request.source === 'civ:commerce:' + kind).map(r => JSON.parse(r.outcome));
async function owners() {
  const receipt = await readOrdinaryPlacementReceipts(page, scope);
  assert.deepEqual(receipt, { placementSha256: expected[0], pavedStageSha256: expected[1], plots: stage.plots });
  const live = await page.evaluate(async ({ seed, road, options }) => {
    const [{ readVillagePlacementSave }, { mountainV8Storage }] = await Promise.all([
      import('/src/civilization/placement-save-repair.mjs'), import('/src/manual-biomes/mountain-v8-isolated-storage.mjs')]);
    const game = window.__mythwroughtTest;
    return { banks: readVillagePlacementSave(mountainV8Storage(localStorage), seed, options),
      road: road.map(p => game.block(...p)), faults: game.gpuUploadFaults() };
  }, { seed: scope.seed, road: stage.road.map(r => r.at), options: { includePack3: Object.hasOwn(stage.staged, 'pack3'),
    includeConstructionFence: Object.hasOwn(stage.staged, 'constructionFence') } });
  assert.deepEqual(live.road, stage.road.map(() => 71));
  assert.deepEqual(live.faults, []);
  const hashes = banks => Object.fromEntries(Object.entries(banks).map(([k, v]) => [k, sha(v)]));
  assert.deepEqual(hashes(live.banks), hashes(stage.staged), 'Saved construction banks differ');
  return { receipt, banks: hashes(live.banks), road: live.road };
}
async function stand([x, y, z]) {
  await page.evaluate(at => window.__mythwroughtTest.teleportCave(...at), [x, Math.ceil(y), z]);
  return wait(([x, y, z]) => {
    const game = window.__mythwroughtTest, p = game.m5ObservedPose();
    return game.flightInfo().resident && p.onGround && !p.creative && Math.floor(p.x) === x && Math.floor(p.z) === z &&
      Math.abs(p.feet - y) <= .025 && p;
  }, [x, y, z], 30000);
}
const aim = point => aimPrestigeWorldPoint(page,point);
const picture = async file => sha(await page.screenshot({ path: out(file) }));
async function exterior() {
  await page.evaluate(() => window.__mythwroughtTest.startCivVisualWitness());
  try {
    for (const { point } of plan.views.slice(0, 3)) {
      await stand(point);
      await aim(plan.viewTarget);
      let seen, consecutive = 0, last = -1;
      for (const until = Date.now() + 45000; Date.now() < until; await page.waitForTimeout(100)) {
        const frame = await page.evaluate(() => window.__mythwroughtTest.civVisualWitnessFrame());
        if (!frame || last === frame.frame) continue;
        last = frame.frame;
        seen = visualFrameHandoff(frontage, frame, { target: plan.viewTarget });
        consecutive = seen.ready ? consecutive + 1 : 0;
        if (consecutive >= 4) break;
      }
      report.frontage = { point, target: plan.viewTarget, required:[...new Set(frontage.map(r=>physicalRegionAt(...r.at).key))].sort(),witness:{...seen,n:consecutive,faults:[]}, consecutive, sha256: await picture('front.png') }; 
      if (consecutive >= 4) return;
    }
    assert.fail('Frontage was not fully drawn ' + JSON.stringify(report.frontage));
  } finally { await page.evaluate(() => window.__mythwroughtTest.stopCivVisualWitness()); }
}
async function signedStreetFront(){const before=await owners(),priorLedger=await ledger();const street=rawStrict.frontStreetActual.filter(v=>v.actualPavedRoute&&v.doorClear&&v.foreground.clear===20&&(v.adjacentWalk?.actualPavedOrApproach===true||(v.adjacentWalk?.ok&&v.adjacentWalk.inward?.ok&&v.adjacentWalk.outward?.ok&&v.walkFromRoad?.length>=2&&v.walkFromRoad.every(p=>reservation.orderedXzList.includes(p[0]+','+p[2]))))).toSorted((a,b)=>Math.hypot(...b.eye.map((n,k)=>n-b.target[k]))-Math.hypot(...a.eye.map((n,k)=>n-a.target[k])))[0];assert(street?.actualPavedRoute&&street.grounded&&street.sourceAim&&reservation.orderedXzList.includes(street.seat[0]+','+street.seat[2]));await stand(street.seat);await aim(street.target);await health('signed-street-front',street.seat);await page.evaluate(()=>window.__mythwroughtTest.startCivVisualWitness());try{let actual=null;const until=Date.now()+12000;while(Date.now()<until){actual=await page.evaluate(()=>{const t=window.__mythwroughtTest;return{pose:t.m5ObservedPose(),ray:t.heightTarget(),draw:t.civVisualWitnessFrame(),faults:t.gpuUploadFaults()};});if(actual.pose.seed===scope.seed&&actual.pose.onGround&&!actual.pose.creative&&Math.abs(actual.pose.x-street.seat[0]-.5)<.04&&Math.abs(actual.pose.z-street.seat[2]-.5)<.04&&Math.abs(actual.pose.feet-street.seat[1])<=.025&&!actual.faults.length&&actual.draw?.frame>0&&Array.isArray(actual.draw.pending)&&!actual.draw.pending.length)break;await page.waitForTimeout(250);}assert(actual?.pose.seed===scope.seed&&actual.pose.onGround&&!actual.pose.creative&&Math.abs(actual.pose.x-street.seat[0]-.5)<.04&&Math.abs(actual.pose.z-street.seat[2]-.5)<.04&&Math.abs(actual.pose.feet-street.seat[1])<=.025&&!actual.faults.length&&actual.draw?.frame>0&&Array.isArray(actual.draw.pending)&&!actual.draw.pending.length,'Exact signed street frame failed to settle');const image='entrance-front-0.png';report.entranceFrontCaptures=[{street,eyeLevel:true,actual,image,sha256:await picture(image)}];}finally{await page.evaluate(()=>window.__mythwroughtTest.stopCivVisualWitness());}assert.deepEqual(await owners(),before);assert.equal(await ledger(),priorLedger);}
async function serving(cycles) {
  const observed = await wait(({ site, id, job, intent, station, cell, cycles }) => {
    const game = window.__mythwroughtTest, w = game.ordinaryVillageWorkday(job, site), p = game.m5ObservedPose();
    if (w?.id !== id || !w.actor?.grounded) return false;
    const pos = w.actor.position, available = game.ordinaryVillageAcceptance(site).tradeAvailable;
    const history = globalThis.workshopObservations ??= [];
    if (history.length < 80 && (!history.length || history.at(-1).w.intent !== w.intent || history.at(-1).w.completedCycles !== w.completedCycles))
      history.push({ w, available, ms: performance.now() });
    return w.intent === intent && w.completedCycles >= cycles && Math.hypot(pos[0] - station[0], pos[2] - station[2]) <= .18 &&
      Math.abs(pos[1] - station[1]) <= .025 && p.onGround && !p.creative && Math.floor(p.x) === cell[0] &&
      Math.floor(p.z) === cell[2] && Math.abs(p.feet - cell[1]) <= .025 && available && { p, w, history };
  }, { site: scope.site, job: occupation, id: workerId, intent: row.intents.rest[0], station, cell: publicCell, cycles }, 360000);
  assert.equal(observed.p.seed, scope.seed);
  return observed;
}
async function workerPicture(file){const warm=file==='worker.png',proofPlan=warm?plan.strictWarm:plan.strictCold,aspect=await drawingAspect();assert.equal(aspect,proofPlan.aspect);const seat=proofPlan.seat,exactTarget=proofPlan.target;await stand(seat);await aim(exactTarget);const obs=await wait(({site,job,id,restored})=>{const g=window.__mythwroughtTest,w=g.ordinaryVillageWorkday(job,site);return w?.id===id&&w.actor?.grounded&&w.restored===restored&&w;},{site:scope.site,job:occupation,id:workerId,restored:!warm},10000);assert(obs?.id===workerId&&obs.actor?.grounded&&(warm?!obs.restored:obs.restored));const expected={site:scope.site,occupation,workerId,actorId:obs.actor.id,restored:!warm,registrationRevision:obs.registrationRevision,placementRevision:obs.placementRevision,minCycle:warm?0:report.saved.cycle,station,posting:row.intents.rest[0]};const proof=await captureExactYardActor(page,{scope,rows:rowsForExterior,seat,target:exactTarget,expected,output:out(file),deadlineMs:46305,verifyOptics:samples=>inspectSavedVillageStage(paving,world=>verifyMaterialActorLineOfSight(world,samples),{allowCompactPack1:true,resolveManual14Source:source=>resolveOriginalManual14Construction(catalog,source)})});const witnessFile=file.replace(/\.png$/,'-yard-actor.json'),raw=JSON.stringify(proof,null,2)+'\n';await writeFile(out(witnessFile),raw,{flag:'wx'});report.yardActorFrames??={};report.yardActorFrames[file]={witnessFile,witnessSha256:sha(raw),imageSha256:proof.imageSha256,ready:true,actualDrawProved:true,rootDirectReviewPending:true,phaseFirst:true,observedCycle:proof.frames[0].cycle,observationTelemetrySha256:proof.observationTelemetrySha256};return proof.imageSha256;}// The saved shift is at the counter. When the customer returns, a worker
// can still be serving or already walking back. Observe live motion in
// the latter case, including refusal of trade away from the public station.
async function restoredWork(cycles) {
  const state = await wait(({ site, job, id, cell, cycles, posting, returning, station }) => {
    const t = window.__mythwroughtTest, w = t.ordinaryVillageWorkday(job, site), p = t.m5ObservedPose();
    if (w?.id !== id || !w.actor?.grounded || !w.restored || w.completedCycles < cycles ||
        !p.onGround || p.creative || Math.floor(p.x) !== cell[0] || Math.floor(p.z) !== cell[2] ||
        Math.abs(p.feet - cell[1]) > .025 || Math.abs(w.actor.position[1] - station[1]) > .025) return false;
    const { phase, tradeAvailable } = t.ordinaryVillageAcceptance(site);
    if (phase !== 'reopened') return false;
    const [x, , z] = w.actor.position;
    if (w.intent === posting && tradeAvailable && Math.hypot(x - station[0], z - station[2]) <= .18)
      return { w, p, phase, tradeAvailable };
    if (w.intent !== returning || tradeAvailable !== false || w.completedCycles !== cycles) return false;
    const sample = { w, p, phase, tradeAvailable, ms: performance.now() };
    const from = globalThis.firstReturnObservation ??= sample;
    const a = from.w.actor.position;
    return Math.hypot(x - a[0], z - a[2]) >= .15 && { ...sample, from };
  }, { site: scope.site, job: occupation, id: workerId, cell: publicCell, cycles, station,
    posting: row.intents.rest[0], returning: row.intents.travel[1] }, 90000);
  assert.equal(state.p.seed, scope.seed);
  return state;
}
const dialog = () => page.locator('dialog.stock-commerce-dialog[open]');
async function trade(side, units) {
  const offer = dialog().locator('article').filter({ hasText: side + ' ' + item.name });
  await materialTiming(side+':quote-start');
  await offer.getByRole('button', { name: 'Review offer', exact: true }).tap();
  await dialog().getByText(units + ' coins — confirm to trade.', { exact: true }).waitFor();
  const quote = await dialog().innerText();
  await materialTiming(side+':quote-ready');
  if (side === 'buy') report.quoteSha256 = await picture('quote.png');
  await materialTiming(side+':confirm-start');
  await dialog().getByRole('button', { name: 'Confirm trade', exact: true }).tap();
  await dialog().getByText('Trade confirmed.', { exact: true }).waitFor();
  await materialTiming(side+':confirm-ready');
  const raw = await ledger(), actual = outcomes(raw, 'action').at(-1);
  assert.deepEqual([actual.kind, actual.merchantId, actual.itemId, actual.side, actual.quantity, actual.totalUnits],
    ['adventure-trade', canonicalId, item.id, side, 1, units]);
  const { merchantAccount, inventory } = JSON.parse(JSON.parse(raw).state);
  const worker = await page.evaluate(([job, site]) => window.__mythwroughtTest.ordinaryVillageWorkday(job, site), [occupation, scope.site]);
  assert.ok(worker.id === workerId && worker.actor.grounded && worker.intent === row.intents.rest[0]);
  report.trades.push({ side, units, quote, actual, worker, merchantAccount, stock: inventory.stock });
  await materialTiming(side+':receipt-verified');
}
function checkLedger(raw) {
  const restock = outcomes(raw, 'restock'), paid = outcomes(raw, 'action');
  const { merchantOffer: { terms }, merchantAccount: account, inventory } = JSON.parse(JSON.parse(raw).state);
  assert.deepEqual([terms.merchantId, terms.placementVersion, terms.itemId, terms.stock, terms.stockCapacity, terms.stockPolicyRevision,
    terms.currencyRef], [canonicalId, sourceVersion, item.id, 0, supply.capacity, stockPolicyRevision, 'adventure:coin']);
  assert.ok(restock.length);
  let prior=0,produced=0;for(const lot of restock){const batches=lot.cycle-prior;assert(batches>0&&lot.cycle<=supply.capacity);assert.deepEqual([lot.kind,lot.merchantId,lot.itemId,lot.quantity],['adventure-merchant-restock',canonicalId,item.id,batches]);prior=lot.cycle;produced+=lot.quantity;}
  assert(restock.length>=2&&restock[0].cycle===1);assert.deepEqual(paid,report.trades.map(t=>t.actual));assert.deepEqual([report.trades[0].stock[item.id],inventory.stock[item.id]??0],[1,0]);assert.deepEqual([account.wallet,account.funds,account.stock,account.lastSupplyCycle],[960,1040,produced,prior]);report.firstPaid={receipts:paid};  Object.assign(report, { restock, account, inventory: inventory.stock });
}
try {
  await installPrestigeShell({ origin, server, assets, report, launch });
  assert.deepEqual(await page.evaluate(async () => [localStorage.length, (await indexedDB.databases()).length]), [0, 0]);
  assert.ok(await recoverScopedSettlementFixture(page, { identity: scope, placement, paving, expected, name }));
  // Use the shipped low-cost renderer on CPU-only test hosts.
  await page.evaluate(async () => {
    const { RENDER_PREF } = await import('/src/render-budget.mjs');
    const { mountainV8Storage } = await import('/src/manual-biomes/mountain-v8-isolated-storage.mjs');
    mountainV8Storage(localStorage).setItem(RENDER_PREF, 'economy');
  });
  await boot();
  report.preset = await page.locator('#renderPreset').inputValue();
  assert.equal(report.preset, 'economy');
  await page.evaluate(({site,job,id})=>{globalThis.workshopObservations=[];const sample=()=>{const t=window.__mythwroughtTest,w=t?.ordinaryVillageWorkday(job,site);if(w?.id!==id||!w.actor?.grounded)return;const h=globalThis.workshopObservations;if(h.length<80&&(!h.length||h.at(-1).w.intent!==w.intent||h.at(-1).w.completedCycles!==w.completedCycles))h.push({w,available:t.ordinaryVillageAcceptance(site).tradeAvailable,ms:performance.now()});};sample();globalThis.materialNaturalWarmObserver=setInterval(sample,100);},{site:scope.site,job:occupation,id:workerId});
  report.warmOwners = await owners();
  const before = await ledger();
  assert.deepEqual([outcomes(before, 'restock'), outcomes(before, 'action')], [[], []]);
  report.installed = true;
  await note('Installed exact workshop, road and owner banks with no prior deliveries or trades');
  await exterior();
  if(fullExterior){const beforeVisual=await ledger(),heldBefore=report.warmOwners,visual=await captureExactWhole('warm');assert.deepEqual(await owners(),heldBefore);assert.equal(await ledger(),beforeVisual);report.sourceVisualReportSha256=visual.sha256;await note('Captured genuine stock practical exterior in original warm role session; prior native optics provenance preserved');await signedStreetFront();}
  await aim([plan.station[0], plan.station[1] + 1.3, plan.station[2]]);
  await note('Captured the mounted workshop from natural ground');
  report.workerSha256=await workerPicture('worker.png');await note('Captured genuine natural posted worker before public customer walk');
  await stand(plan.walk[0].map((v, i) => i === 1 ? v : Math.floor(v)));
  const walk = await walkStockStopBatch(page, plan.walk, 0, 45000, true);
  report.customerWalk = { initialization: 'actual signed road through authentic gate to public counter', ...walk };
  assert.ok(!walk.blocked && walk.completed.length === plan.walk.length&&walk.completed.length>=accepted.publicApproachCourse.winner.course.length);
  report.walkedIn = walk.completed.length;
  await note('Customer walked the last steps to the service cell');
  await aim([station[0], station[1] + 1.3, station[2]]);
  await health('warm-counter-before-service');await prepareWarmInteriorBeforeServing();
  await materialTiming('warm-serving-wait-start');
  report.warm = { serving: await serving(1), startedMs: custody.data.launches[0].startedMs };
  const measured=()=>measuredNaturalMaterialPostingBudget(report.warm.serving.history,{workerId,posting:row.intents.rest[0],route:plan.route});try{report.warmMeasuredNaturalCycle=measured();}catch(e){if(!String(e.message).includes('No measured natural full workday'))throw e;report.warm.serving=await serving(report.warm.serving.w.completedCycles+1);report.warmMeasuredNaturalCycle=measured();}await page.evaluate(()=>clearInterval(globalThis.materialNaturalWarmObserver));
  await materialTiming('warm-serving-observed');
  assert(report.yardActorFrames['worker.png'].actualDrawProved&&report.warm.serving.w.completedCycles>=1);assert.equal(report.warm.serving.w.id,workerId);
  await note('The registered worker completed a material workday and staffed the counter');
  await materialTiming('trade-tap-start');
  await page.getByRole('button', { name: 'Trade', exact: true }).tap();
  await materialTiming('trade-tap-end');
  await dialog().waitFor();
  assert.equal(await dialog().getAttribute('aria-label'), 'Trade at ' + row.building);
  await trade('buy', 120);
  await trade('sell', 80);
  report.tradeSha256 = await picture('trade.png');
  await dialog().getByRole('button', { name: 'Close', exact: true }).tap();
  await dialog().waitFor({ state: 'hidden' });
  await health('warm-after-trade');await note('Confirmed the stock purchase and sale');
  const prior=report.warm.serving.w.completedCycles;assert(prior>=1&&prior<8);const away=plan.walk.slice(-3,-1).toReversed();const awayWalk=await walkStockStopBatch(page,away,0,15000,true);assert(!awayWalk.blocked&&awayWalk.completed.length===away.length);const off=await wait(({site,job,id,prior})=>{const t=window.__mythwroughtTest,w=t.ordinaryVillageWorkday(job,site),accept=t.ordinaryVillageAcceptance(site);return w?.id===id&&w.actor?.grounded&&w.completedCycles>prior&&accept.tradeAvailable===false&&{w,available:false,p:t.m5ObservedPose()};},{site:scope.site,job:occupation,id:workerId,prior},360000);report.nextShift={prior,off};const returned=await walkStockStopBatch(page,[away[0],plan.walk.at(-1)],0,15000,true);assert(!returned.blocked&&returned.completed.length===2);const later=await serving(off.w.completedCycles),beforeRefresh=await ledger();await writeFile(out('ledger-before-later-trade-refresh.json'),beforeRefresh,{flag:'wx'});await page.getByRole('button',{name:'Trade',exact:true}).tap();await dialog().waitFor();assert.equal(await dialog().getAttribute('aria-label'),'Trade at '+row.building);const refreshRaw=await ledger();await writeFile(out('ledger-after-later-trade-refresh.json'),refreshRaw,{flag:'wx'});const deliveryProof=requireLaterYardDelivery(beforeRefresh,refreshRaw,{merchantId:canonicalId,itemId:item.id,observedCycle:later.w.completedCycles,capacity:supply.capacity});report.laterDeliveryRefresh={...deliveryProof,realNormalTradeOpened:true,worker:later.w,beforeSha256:sha(beforeRefresh),afterSha256:sha(refreshRaw)};await writeFile(out('later-delivery-refresh-proof.json'),JSON.stringify(report.laterDeliveryRefresh,null,2)+'\n',{flag:'wx'});await dialog().getByRole('button',{name:'Close',exact:true}).tap();await dialog().waitFor({state:'hidden'});await note('Genuine later timber delivery and trade refusal away from public station verified by normal Trade refresh and exact ledger');
  await page.locator('#menu').tap();
  if (await page.locator('#advancedMenu').getAttribute('open') === null) await page.locator('#advancedMenu summary').first().tap();
  await page.locator('#save').tap();
  await page.getByText('World edits verified and saved', { exact: true }).waitFor({ timeout: 60000 });
  report.settingsSave = 'World edits verified and saved';
  report.saveSha256 = await picture('settings-save.png');
  const savedLedger = await ledger(), savedWorkday = await page.evaluate(key => localStorage.getItem(key), V8_STORAGE_PREFIX + workdayKey);
  const envelope = JSON.parse(savedWorkday), day = JSON.parse(envelope.payload);
  await writeFile(out('ledger-before-final-verification.json'),savedLedger,{flag:'wx'});checkLedger(savedLedger);
  assert.deepEqual([envelope.checksum, day.id, day.placement], [saveFingerprint(envelope.payload), workerId, expected[0]]);
  assert.ok(day.movement.completedCycles >= report.account.lastSupplyCycle);
  assert.deepEqual(await owners(), report.warmOwners);
  await writeFile(out('ledger.json'), savedLedger);
  await writeFile(out('workday.json'), savedWorkday);
  report.saved = { ledgerSha256: sha(savedLedger), workdaySha256: sha(savedWorkday), cycle: day.movement.completedCycles, ownership: expected };
  await close('warm');
  report.warm.closedMs = custody.data.launches[0].closedMs;
  await stop();
  report.originClosed = await fetch(origin, { signal: AbortSignal.timeout(4000) }).then(() => 'open', error => error.cause?.code);
  assert.equal(report.originClosed, 'ECONNREFUSED');
  await note('Settings Save verified and origin stopped');
  await launch('cold');
  await boot();
  assert.equal(await page.evaluate(() => globalThis.initialWorkshopWorkday), savedWorkday);
  report.coldOwners = await owners();
  assert.deepEqual(report.coldOwners, report.warmOwners);
  assert.equal(await ledger(), savedLedger);
  await note('Offline browser restored the saved workday, stock, placement and paving');
  report.coldWorkerSha256=await workerPicture('cold-worker.png');
  await stand(publicCell);
  await health('cold-counter-restored');
  const again = await serving(report.saved.cycle);
  assert.equal(again.w.restored, true);
  assert.equal(again.w.registrationRevision, report.warm.serving.w.registrationRevision);
  const [x, y, z] = again.w.actor.position;
  assert(report.yardActorFrames['cold-worker.png'].actualDrawProved&&report.yardActorFrames['cold-worker.png'].observedCycle>=report.saved.cycle);
  assert.equal(await ledger(), savedLedger);
  assert(fullExterior,'Catalog second-site complete cold exterior plan required');
  {const heldBefore=await owners(),beforeVisual=await ledger();assert.deepEqual(heldBefore,report.coldOwners);assert.equal(beforeVisual,savedLedger);const visual=await captureExactWhole('cold');assert.deepEqual(await owners(),heldBefore);assert.equal(await ledger(),beforeVisual);report.coldSourceVisualReportSha256=visual.sha256;await note('Captured genuine stock complete-union exterior during original closed-origin offline recovery; strict dense not certified');}
  const { glError, contextLost } = await page.evaluate(() => window.__mythwroughtTest.mobAcceptanceSnapshot());
  assert.deepEqual([glError, contextLost, report.errors], [0, false, []]);
  report.cold = { restored: again.w, customer: again.p, observation: again, fromServiceWorker: true, exactLedger: true, exactWorkday: true,
    glError, contextLost, startedMs: custody.data.launches[1].startedMs };
  await close('cold');
  await write('cold-audit.json', { sessions: custody.data.launches[1].sessions, launcherSha256: custody.data.launcherSha256,
    documentHistory: await readDocumentHistory(profile, custody.data) });
  assert.deepEqual(report.errors, []);
  await guard();assert(verifyPracticalNamedHealth(camera,report.health));report.verified = report.jobReady = true;
  await note('A fresh offline browser recovered the same worker, workday, stock, paid ledger and owners');
} catch (error) {
  report.failure = error.stack ?? String(error);
  if (page && !page.isClosed()) {
    report.failureState = await page.evaluate(([job, site]) => {
      const t = window.__mythwroughtTest;
      return { pose: t?.m5ObservedPose(), worker: t?.ordinaryVillageWorkday(job, site), observed: globalThis.workshopObservations,
        venue: t?.ordinaryVillageAcceptance(site), status: document.querySelector('#status')?.textContent,
        dialog: document.querySelector('dialog[open]')?.innerText };
    }, [occupation, scope.site]).catch(() => null);
    await page.screenshot({ path: out('failure.png'), timeout: 8000 }).catch(() => {});
  }
  throw error;
} finally {
  await context?.close().catch(() => {});
  if (server.listening) await stop();
  report.wallSeconds = Math.round(performance.now() - began) / 1000;
  await write('report.json', report);
}
console.log(JSON.stringify({ canonicalId, verified: report.verified, reportSha256: sha(await readFile(out('report.json'))),
  nativePairSha256: report.pairSha256, manifestSha256 }));

