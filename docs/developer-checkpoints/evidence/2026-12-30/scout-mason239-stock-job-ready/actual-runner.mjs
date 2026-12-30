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
import { stonemasons as materialWorkshops } from '../src/civilization/original-stonemasons.mjs';
import { stonemasonStreet as materialWorkshopStreet } from '../src/civilization/ordinary-stonemason.mjs';
import { verifyStonemasonNative as verifyMaterialWorkshopNative } from '../tools/civilization/stonemason-native-DOT.mjs';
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
import { measuredMaterialPostingBudget,awaitMaterialPostedResident } from './helpers/civ-material-natural-posted-residency.mjs';
import { scheduledColdMaterialCapture } from './helpers/civ-material-cold-capture-schedule.mjs';
import{awaitOwnedCanvasLayout}from'./helpers/civ-shop-owned-canvas-readiness.mjs';
import{bufferDimensions}from'../src/render-budget.mjs';
import { rankMountedMaterialInteriorSeats } from '../tools/civilization/material-interior-residency-rank.mjs';
import { deriveAuthenticatedMaterialInteriorScope,deriveMaterialInteriorRayProof,captureStrictMaterialInterior,verifyMaterialInteriorFrame } from './helpers/civ-material-strict-interior-visual.mjs';
import { visualFrameHandoff } from './helpers/civ-prestige-visual-handoff.mjs';
import { assertPrestigeQualificationLaunch,recoverScopedSettlementFixture,armPrestigeQualification,verifyPrestigeQualification } from './helpers/civ-reviewed-offline-stage.mjs';

import { shopExteriorArguments } from '../tools/civilization/shop-warm-exterior-plan.mjs';
import { validateMasonForegroundSeats as validateShopWarmExteriorSeats } from '../tools/civilization/mountainmason-warm-exterior-DOT.mjs';
import { MATERIAL_EXTERIOR_VIEWPORT, MATERIAL_EXTERIOR_CANVAS, materialExteriorIdentity, validateMaterialWarmExteriorPlan, captureMaterialWarmExterior } from '../tools/civilization/mountainmason-warm-exterior-DOT.mjs';
const [manifestSha256, nativePath, pairPath, directory, ...options] = process.argv.slice(2);
const frontOption=options.find(x=>x.startsWith('--close-front='));assert(frontOption);const [closeFrontFile,closeFrontSha]=frontOption.slice(14).split('#');assert(/^[a-f0-9]{64}$/.test(closeFrontSha));const {preflight,exteriorPlanPath}=shopExteriorArguments(options.filter(x=>x!==frontOption));
assert.ok(/^[a-f0-9]{64}$/.test(manifestSha256) && directory,
  'Pass MANIFEST_SHA256 NATIVE_REPORT PAIR NEW_OUTPUT [--preflight] [--exterior-plan=PATH]');
const sha = v => createHash('sha256').update(typeof v === 'string' || Buffer.isBuffer(v) ? v : JSON.stringify(v)).digest('hex');
const out = path => resolve(directory, path);
const manifest = await readFile('nonblock-stage-assets.json'), { assets } = JSON.parse(manifest);
assert.equal(sha(manifest), manifestSha256);
const pair = await readFile(pairPath), { placement, paving } = JSON.parse(pair);
const nativeBytes = await readFile(nativePath), native = JSON.parse(nativeBytes);
const { scope, plot, nativeSha256, pairSha256 } = verifyMaterialWorkshopNative(nativeBytes, pair);
const { stage } = openVillagePlacementStage(paving, scope), expected = [sha(placement), sha(paving)];
const row = materialWorkshops.find(r => r.canonicalId === plot.canonicalId && r.sourceVersion === plot.sourceVersion);
assert.ok(stage.plots.length === 1 && row && plot.turns === 0 && row.publicShift === 0, 'Expected one registered workshop');
const { canonicalId, sourceVersion, classification, occupation, stockPolicyRevision } = row;
assert.deepEqual([canonicalId,sourceVersion,row.placementContractSha256,classification,occupation,stockPolicyRevision,row.route.length,row.fixtures.length,row.floor],["r3a:stonemason:snow:medium:2","93fd105933a5a94a098c252601ef4b912539a0add8c194f32e2c28ba3d236586","44e11d531d089d1a6b981cb9cfc9231206b5161499620845f5b9f9c548ae1863","town","stonemason","adventure:ad6:snow-stonemason-medium-2-workday-v1",29,6,{"asset":"pack1:007","variant":"lower"}]);assert.equal(scope.site,"civ:surface-v1:2131249359:30:-32");assert.deepEqual(plot.origin,[23421,10,-24144]);assert.deepEqual(row.fixtures.map(f=>[f.at,f.numericId,f.variant]),[[[33,0,36],10,"lower"],[[33,1,36],15,"paired-stone-slab"],[[5,0,34],10,"lower"],[[5,1,34],15,"paired-stone-slab"],[[33,2,36],170,null],[[5,2,34],15,"lower"]]);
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
const supply = deliveryStockForPolicy(stockPolicyRevision), recipe = supply.crafting;
const item = materials.find(r => r.id === supply.itemId);
assert.equal(supply.canonicalId, canonicalId);
assert.equal(recipe.outputs[0].itemId, item.id);
assert.deepEqual([recipe.id,supply.itemId,supply.capacity,supply.foundingLots,recipe.ingredients,recipe.outputs],['artifice:recipe:stone-grit','artifice:material:stone-grit',12,4,[{itemId:'artifice:material:flint-shard',quantity:1}],[{itemId:'artifice:material:stone-grit',quantity:3}]]);
const workerId = scope.site + ':' + row.key + ':' + occupation;
const workdayKey = 'mythwrought-civ-' + scope.site + ':' + row.key + '-workday-v1:' + scope.seed;
const at = local => local.map((v, axis) => v + plot.origin[axis]);
const centre = ([x, feet, z]) => [x + .5, feet, z + .5];

// Use the full stock navigation result above. The player starts separately on real ground and walks the final approach.
const plan = await inspectSavedVillageStage(paving, world => {
  assert.ok(materialWorkshopStreet(world, scope, plot, stage.road.map(r => r.at.join())), 'Unusable workshop street');
  const refusals = [], [work] = inspectVillageWorkplaces(world, [plot], [row], { onRefusal: reason => refusals.push(reason) });
  assert.ok(work, JSON.stringify(refusals));
  const { route, publicCell } = work, [x, y, z] = publicCell, station = route.at(-1);
  const grounded = (a, b, c) => !collides(world, a, b, c) && collides(world, a, b - .002, c);
  const starts = [];
  for (const [dx, dz] of [[0, 1], [1, 0], [-1, 0], [0, -1]]) {
    const path = [centre(publicCell)];
    for (let n = 1; n <= 2; n++) {
      const p = [x + .5 + n * dx, y, z + .5 + n * dz];
      if (!grounded(...p) || collides(world, p[0], Math.ceil(y) + .01, p[2]) ||
          !grounded(p[0] - dx / 2, y, p[2] - dz / 2) || route.some(a => a[0] === p[0] && a[2] === p[2])) break;
      path.unshift(p);
    }
    if (path.length > 1) starts.push(path);
  }
  const walk = starts.sort((a, b) => b.length - a.length)[0];
  assert.ok(walk, 'No separate grounded customer approach');
  const gate = at(row.gate), viewTarget = [gate[0] + 1, gate[1] + 2.5, gate[2] + .5], views = [];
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
  const strictWarm=exteriorPlanPath?rankMountedMaterialInteriorSeats(world,interiorScope,{publicCell,station,route,extents:row.extents,aspect:MATERIAL_EXTERIOR_CANVAS.aspect}):null;
  if(strictWarm)assert(strictWarm.ready.length,'No exact normal interior seat accepted before installed gameplay');
  const strictCold=exteriorPlanPath?rankMountedMaterialInteriorSeats(world,interiorScope,{publicCell,station,route,extents:row.extents,aspect:MATERIAL_EXTERIOR_CANVAS.aspect,requirePostedActorEnvelope:true}):null;
  if(strictCold)assert(strictCold.ready.length,'No exact normal interior + posted actor seat before installed gameplay');
  return { route, station, publicCell, walk, views: views.sort((a, b) => Number(b.clear) - Number(a.clear)), viewTarget,strictWarm:strictWarm?.results.find(x=>x.proof)?.proof??null,strictCold:strictCold?.results.find(x=>x.proof)?.proof??null };
}, { allowCompactPack1: true, resolveManual14Source: source => resolveOriginalManual14Construction(catalog, source) });
const exteriorInput={scope,plot,blueprint,manifestSha256,pairSha256,nativeReportSha256:nativeSha256};
const exteriorIdentity=materialExteriorIdentity(exteriorInput);
const fullExterior=exteriorPlanPath?validateMaterialWarmExteriorPlan(JSON.parse(await readFile(exteriorPlanPath)),exteriorInput,{fresh:true}):null;
if(fullExterior)await inspectSavedVillageStage(paving,world=>validateShopWarmExteriorSeats(world,fullExterior),{allowCompactPack1:true,resolveManual14Source:source=>resolveOriginalManual14Construction(catalog,source)});
const { station, publicCell } = plan;
const interiorIdentity={manifestSha256,pairSha256,nativeSha256},warmTarget=[station[0],station[1]+1.3,station[2]];
let warmPreflight=plan.strictWarm?rememberMaterialInteriorPreflight(interiorScope,interiorIdentity,plan.strictWarm):null;
async function materialTiming(label){const sample=await page.evaluate(({job,site})=>{const t=window.__mythwroughtTest,w=t.ordinaryVillageWorkday(job,site),s=t.ordinaryVillageAcceptance(site);return{browserMs:performance.now(),cycle:w?.completedCycles??null,intent:w?.intent??null,tradeAvailable:s?.tradeAvailable??null};},{job:occupation,site:scope.site});(report.materialTiming??=[]).push({label,hostMs:performance.now()-began,...sample});}
async function drawingAspect(){const m=await page.locator('#scene').evaluate(c=>({width:c.clientWidth,height:c.clientHeight,dpr:devicePixelRatio,preset:document.querySelector('#renderPreset').value}));const d=bufferDimensions(m.width,m.height,m.preset,m.dpr),planned={width:d.width,height:d.height};const stable=await awaitOwnedCanvasLayout(page,planned,{record:async trace=>{(report.roleLayoutChecks??=[]).push(trace);}});assert.deepEqual(stable.measured.drawing,planned);assert.equal(stable.measured.witness.camera.aspect,d.width/d.height);return d.width/d.height;}
async function prepareWarmInteriorBeforeServing(){
 const aspect=await drawingAspect();
 if(reuseMaterialInteriorPreflight(warmPreflight,interiorScope,interiorIdentity,{target:warmTarget,aspect}))return;
 await materialTiming('warm-preflight-before-serving-start');
 const result=await inspectSavedVillageStage(paving,world=>rankMountedMaterialInteriorSeats(world,interiorScope,{publicCell,station,route:plan.route,extents:row.extents,aspect}),{allowCompactPack1:true,resolveManual14Source:source=>resolveOriginalManual14Construction(catalog,source)});
 assert(result.ready.length,'No exact normal interior seat at actual drawing aspect');warmPreflight=rememberMaterialInteriorPreflight(interiorScope,interiorIdentity,result.results.find(x=>x.proof).proof);
 await materialTiming('warm-preflight-before-serving-end');
}
const frontage = originalModuleStaticPlacements(blueprint, sourceVersion)
  .filter(r => r.at[2] >= Math.floor(row.extents.z * 2 / 3)).map(r => ({ at: at(r.at) }));
const frontBytes=await readFile(closeFrontFile),frontDocument=JSON.parse(frontBytes);assert.equal(sha(frontBytes),closeFrontSha);assert.deepEqual([frontDocument.manifest,frontDocument.nativeSha256,frontDocument.pairSha256,frontDocument.plot],[manifestSha256,nativeSha256,pairSha256,plot]);const closeFront=frontDocument.camera.front[0];assert.deepEqual([closeFront.seat,closeFront.target,closeFront.frontageOwners.length],[[23441,8,-24100],[23440,14.5,-24103.5],16]);assert(closeFront.raw.length===88&&closeFront.raw.every(x=>x.eligible));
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
const report = { schema: 'mythwrought.material-workshop-job.v1', scope, plot, name, expected, role: occupation, workerId,
  displayName: row.displayName, fixtures: fixturePoints, supply, pairSha256, nativeSha256, manifestSha256,
  runnerSha256: sha(await readFile(new URL(import.meta.url))), browser: identity, node: process.version, candidateOnly: true,
  admitted: false, installed: false, verified: false, steps: [], errors: [], trades: [] };
assertPrestigeQualificationLaunch();
  await mkdir(directory);
const write = (file, doc) => writeFile(out(file), JSON.stringify(doc, null, 2) + '\n');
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
    args: ['--enable-webgl', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-crash-reporter'] });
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
  const qualification=await verifyPrestigeQualification(page,scope,expected);assert(qualification);(report.prestigeQualification??=[]).push({phase:qualificationPhase,...qualification});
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
const aim = point => page.evaluate(p => window.__mythwroughtTest.aimAtStagedPoint(...p), point);
const picture = async file => sha(await page.screenshot({ path: out(file) }));
async function exterior(label='warm') {
  const point=closeFront.seat,target=closeFront.target,select=page.locator('#renderPreset'),prior=await select.inputValue();
  if(prior!=='balanced') await select.selectOption('balanced',{force:true,timeout:10000});
  try { const aspect=await drawingAspect();assert.equal(aspect,596/459);await stand(point);await aim(target);
    await page.evaluate(()=>window.__mythwroughtTest.startCivVisualWitness());
    try {let seen,consecutive=0,last=-1,frame;const deadline=Date.now()+45000;
      while(Date.now()<deadline){frame=await page.evaluate(()=>window.__mythwroughtTest.civVisualWitnessFrame());if(!frame||frame.frame===last){await page.waitForTimeout(100);continue;}last=frame.frame;assert.equal(frame.camera.aspect,aspect);seen=visualFrameHandoff(frontage,frame,{target});if(seen.reason==='aim'){await aim(target);}consecutive=seen.ready?consecutive+1:0;if(consecutive>=4)break;await page.waitForTimeout(100);}
      const file=label==='warm'?'front.png':'cold-front.png';const witness={point,target,witness:seen,consecutive,frame,aspect,sourcePlanSha256:closeFrontSha,sha256:await picture(file)};await write(label==='warm'?'front-witness.json':'cold-front-witness.json',witness);report[label==='warm'?'frontage':'coldFrontage']=witness;assert(consecutive>=4,'Exact close frontage refused '+JSON.stringify(seen));assert(closeFront.frontageOwners.every(k=>seen.expected.includes(k)),'Expected close front source owner omitted');
    }finally{await page.evaluate(()=>window.__mythwroughtTest.stopCivVisualWitness());}
  }finally{if(prior!=='balanced')await select.selectOption(prior,{force:true,timeout:10000});}
}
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
let preparedColdInterior=null;
async function prepareColdInteriorBeforeRestore(){
 const aspect=await drawingAspect(),target=warmTarget;
 let rayProof=plan.strictCold?.aspect===aspect?plan.strictCold:null;
 if(!rayProof){const ranked=await inspectSavedVillageStage(paving,world=>rankMountedMaterialInteriorSeats(world,interiorScope,{publicCell,station,route:plan.route,extents:row.extents,aspect,requirePostedActorEnvelope:true}),{allowCompactPack1:true,resolveManual14Source:source=>resolveOriginalManual14Construction(catalog,source)});rayProof=ranked.results.find(x=>x.proof)?.proof;}
 assert(rayProof,'Cold actual actor has no strict grounded left/right optical seat');
 preparedColdInterior={aspect,token:rememberMaterialInteriorPreflight(interiorScope,interiorIdentity,rayProof)};
}
async function workerPicture(file,target=warmTarget,restoredActor=null) {
  const warm=file==='worker.png';
  const actualAspect=()=>page.locator('#scene').evaluate(c=>c.width/c.height);
  if(!warm&&(!preparedColdInterior||await actualAspect()!==preparedColdInterior.aspect))await prepareColdInteriorBeforeRestore();
  const aspect=warm?await drawingAspect():preparedColdInterior.aspect;
  await materialTiming(file+':capture-start');
  let rayProof,actorWitness;
  if(warm){rayProof=reuseMaterialInteriorPreflight(warmPreflight,interiorScope,interiorIdentity,{target,aspect});assert(rayProof,'Warm source/seat/aspect preflight changed after serving; do not reopen during service');}
  else {
    // Exact static cold seat/ray/layout prepared before the actual
    // restored role observation; final visual stays a new live bracket.
    target=warmTarget;
    rayProof=reuseMaterialInteriorPreflight(preparedColdInterior?.token,interiorScope,interiorIdentity,{target,aspect});
    assert(rayProof,'Cold actor exact source/seat/aspect preflight changed');
    assert(restoredActor?.id===workerId&&restoredActor.restored&&restoredActor.actor?.grounded,'Exact restored actor required');
    actorWitness={site:scope.site,occupation,workerId,actorId:restoredActor.actor.id,restored:true,registrationRevision:restoredActor.registrationRevision,placementRevision:restoredActor.placementRevision,minCycle:report.saved.cycle,station,posting:row.intents.rest[0]};
  }
  const seat=rayProof.seat;await stand(seat);
  const verifyActorLineOfSight=samples=>inspectSavedVillageStage(paving,world=>({...verifyMaterialActorLineOfSight(world,samples),actualTargets:samples.map(s=>deriveMaterialInteriorRayProof(world,interiorScope,{seat,target:[s.position[0],s.position[1]+1.3,s.position[2]],aspect}))}),{allowCompactPack1:true,resolveManual14Source:source=>resolveOriginalManual14Construction(catalog,source)});
  const capture=(deadlineMs)=>captureStrictMaterialInterior(page,{scope:interiorScope,rayProof,target,seat,output:out(file),deadlineMs,...(actorWitness?{actorWitness,verifyActorLineOfSight}:{})});
  let proof;
  if(actorWitness){
    const budget=measuredMaterialPostingBudget(report.warm.serving.history,{workerId:actorWitness.workerId,posting:actorWitness.posting,route:plan.route});
    const scheduled=await scheduledColdMaterialCapture({witness:actorWitness,budget,readWorker:()=>page.evaluate(({job,site})=>window.__mythwroughtTest.ordinaryVillageWorkday(job,site),{job:occupation,site:scope.site}),capture,
      immediateReady:async()=>{await page.evaluate(t=>window.__mythwroughtTest.aimAtStagedPoint(...t),target);await page.evaluate(()=>window.__mythwroughtTest.startCivVisualWitness());try{const prior=(await page.evaluate(()=>window.__mythwroughtTest.civVisualWitnessFrame()))?.frame??0;const v=await page.evaluate(async()=>{await new Promise(requestAnimationFrame);const t=window.__mythwroughtTest,c=document.querySelector('#scene');return{frame:t.civVisualWitnessFrame(),previewStatus:t.wholeSourcePreviewStatus(),faults:t.gpuUploadFaults(),pack5Pending:Number(c.dataset.pack5PendingPages)};});assert(Array.isArray(v.faults)&&!v.faults.length&&v.previewStatus?.active===false&&!v.previewStatus.failure,'Actual stock cold visual fault');if(!v.frame||v.pack5Pending!==0)return false;try{verifyMaterialInteriorFrame(interiorScope,v.frame,{target,seat,priorFrame:prior,expectedOwners:rayProof.prediction.visible,previewStatus:v.previewStatus,faults:v.faults,pack5Pending:v.pack5Pending});return true;}catch{return false;}}finally{await page.evaluate(()=>window.__mythwroughtTest.stopCivVisualWitness()).catch(()=>{});}},
      waitNatural:async()=>{const natural=await awaitMaterialPostedResident(page,{scope:interiorScope,rayProof,witness:actorWitness,history:report.warm.serving.history,route:plan.route});await materialTiming('cold-natural-posted-resident');return natural;},
      preserveRefusal:async refused=>{await assert.rejects(readFile(out(file)),{code:'ENOENT'});await writeFile(out('cold-worker-early-refusal.json'),JSON.stringify(refused,null,2)+'\n',{flag:'wx'});}
    });
    proof=scheduled.proof;report.coldNaturalPosting=scheduled.posting;report.coldCaptureSchedule=scheduled.timing;if(scheduled.timing.mode==='already-posted-strict-bracket')await materialTiming('cold-immediate-posted-bracket');
  }else proof=await capture(30000);
  const witnessFile=file.replace(/\.png$/,'-strict-interior.json'),raw=JSON.stringify({rayProof,capture:proof},null,2)+'\n';
  await writeFile(out(witnessFile),raw,{flag:'wx'});
  report.strictInterior??={};report.strictInterior[file]={witnessFile,witnessSha256:sha(raw),imageSha256:proof.imageSha256,ready:proof.ready,rootDirectReviewPending:true};
  assert(proof.ready,proof.holdReason??'Strict original counter visual held');
  await materialTiming(file+':capture-end');
  if(warm){await stand(publicCell);await materialTiming('warm-counter-returned');}
  return proof.imageSha256;
}
// The saved shift is at the counter. When the customer returns, a worker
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
  let prior = 0, produced = 0;
  for (const lot of restock) {
    const batches = lot.cycle - prior;
    assert.ok(batches > 0 && lot.cycle <= supply.foundingLots);
    assert.deepEqual([lot.kind, lot.merchantId, lot.recipeId, lot.itemId, lot.quantity, lot.consumed],
      ['adventure-merchant-restock', canonicalId, recipe.id, item.id, batches * recipe.outputs[0].quantity,
        recipe.ingredients.map(({ itemId, quantity }) => ({ itemId, quantity: batches * quantity }))]);
    prior = lot.cycle;
    produced += lot.quantity;
  }
  assert.deepEqual(paid, report.trades.map(t => t.actual));
  assert.deepEqual([report.trades[0].stock[item.id], report.trades[0].merchantAccount.stock, inventory.stock[item.id] ?? 0],
    [1, produced - 1, 0]);
  assert.deepEqual([account.wallet, account.funds, account.stock, account.lastSupplyCycle], [960, 1040, produced, prior]);
  Object.assign(report, { restock, account, inventory: inventory.stock });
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
  if(fullExterior){const beforeVisual=await ledger(),heldBefore=report.warmOwners,visual=await captureMaterialWarmExterior(page,fullExterior,exteriorIdentity,{file:out,writeFile});assert.deepEqual(await owners(),heldBefore);assert.equal(await ledger(),beforeVisual);report.sourceVisualReportSha256=visual.sha256;await note('Captured full exact exterior in the original warm role session');}
  await aim([plan.station[0], plan.station[1] + 1.3, plan.station[2]]);
  await note('Captured the mounted workshop from natural ground');
  await stand(plan.walk[0].map((v, i) => i === 1 ? v : Math.floor(v)));
  const walk = await walkStockStopBatch(page, plan.walk, 0, 45000, true);
  report.customerWalk = { initialization: 'separate grounded start beside public station', ...walk };
  assert.ok(!walk.blocked && walk.completed.length === plan.walk.length);
  report.walkedIn = walk.completed.length;
  await note('Customer walked the last steps to the service cell');
  await aim([station[0], station[1] + 1.3, station[2]]);
  await prepareWarmInteriorBeforeServing();
  await materialTiming('warm-serving-wait-start');
  report.warm = { serving: await serving(1), startedMs: custody.data.launches[0].startedMs };
  const measured=()=>measuredMaterialPostingBudget(report.warm.serving.history,{workerId,posting:row.intents.rest[0],route:plan.route});try{report.warmMeasuredNaturalCycle=measured();}catch(e){if(!String(e.message).includes('No measured natural full workday'))throw e;report.warm.serving=await serving(report.warm.serving.w.completedCycles+1);report.warmMeasuredNaturalCycle=measured();}await page.evaluate(()=>clearInterval(globalThis.materialNaturalWarmObserver));
  await materialTiming('warm-serving-observed');
  report.workerSha256 = await workerPicture('worker.png');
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
  await note('Confirmed the stock purchase and sale');
  await page.locator('#menu').tap();
  if (await page.locator('#advancedMenu').getAttribute('open') === null) await page.locator('#advancedMenu summary').first().tap();
  await page.locator('#save').tap();
  await page.getByText('World edits verified and saved', { exact: true }).waitFor({ timeout: 60000 });
  report.settingsSave = 'World edits verified and saved';
  report.saveSha256 = await picture('settings-save.png');
  const savedLedger = await ledger(), savedWorkday = await page.evaluate(key => localStorage.getItem(key), V8_STORAGE_PREFIX + workdayKey);
  const envelope = JSON.parse(savedWorkday), day = JSON.parse(envelope.payload);
  checkLedger(savedLedger);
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
  await prepareColdInteriorBeforeRestore();
  await stand(publicCell);
  const again = await restoredWork(report.saved.cycle);
  assert.equal(again.w.restored, true);
  assert.equal(again.w.registrationRevision, report.warm.serving.w.registrationRevision);
  const [x, y, z] = again.w.actor.position;
  report.coldWorkerSha256 = await workerPicture('cold-worker.png',[x,y+1.3,z],again.w);
  assert.equal(await ledger(), savedLedger);
  assert(fullExterior,'Catalog second-site complete cold exterior plan required');
  {const heldBefore=await owners(),beforeVisual=await ledger();assert.deepEqual(heldBefore,report.coldOwners);assert.equal(beforeVisual,savedLedger);const visual=await captureMaterialWarmExterior(page,fullExterior,exteriorIdentity,{file:n=>out('cold-'+n),writeFile});assert.deepEqual(await owners(),heldBefore);assert.equal(await ledger(),beforeVisual);report.coldSourceVisualReportSha256=visual.sha256;await note('Captured complete exact exterior during original closed-origin offline recovery');} await exterior('cold');
  const { glError, contextLost } = await page.evaluate(() => window.__mythwroughtTest.mobAcceptanceSnapshot());
  assert.deepEqual([glError, contextLost, report.errors], [0, false, []]);
  report.cold = { restored: again.w, customer: again.p, observation: again, fromServiceWorker: true, exactLedger: true, exactWorkday: true,
    glError, contextLost, startedMs: custody.data.launches[1].startedMs };
  await close('cold');
  await write('cold-audit.json', { sessions: custody.data.launches[1].sessions, launcherSha256: custody.data.launcherSha256,
    documentHistory: await readDocumentHistory(profile, custody.data) });
  assert.deepEqual(report.errors, []);
  report.verified = report.jobReady = true;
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

