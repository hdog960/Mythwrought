const __prestigeInstalledDependency=ordinaryTheaterBrowserDependency({requireFromLauncher:exactRunnerRequire(import.meta.url)});
import { createRequire as exactRunnerRequire } from 'node:module';
// Run from a sealed candidate checkout. Never modifies a catalog or grants a production admission.
// CHROMIUM_EXECUTABLE_PATH=/usr/bin/chromium node tests/civ-material-workshop-browser.mjs MANIFEST_SHA256 NATIVE_REPORT PAIR NEW_OUTPUT [--preflight]
import {trackShopPlayer} from '../tools/civilization/shop-survival.mjs';

import {projectSourceEnvelopeBounds,fullSourceEnvelope} from '../tools/civilization/source-composition-screen.mjs';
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
import { materialWorkshops } from '../src/civilization/original-material-workshops.mjs';
import { materialWorkshopStreet } from '../src/civilization/ordinary-material-workshop.mjs';
import { verifyMaterialWorkshopNative } from '../tools/civilization/material-workshop-native.mjs';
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
import { visualFrameHandoff } from './helpers/civ-prestige-visual-handoff.mjs';
import { assertPrestigeQualificationLaunch,recoverScopedSettlementFixture,armPrestigeQualification,verifyPrestigeQualification } from './helpers/civ-reviewed-offline-stage.mjs';

import { shopExteriorArguments, validateShopWarmExteriorSeats } from '../tools/civilization/shop-warm-exterior-plan.mjs';
import { MATERIAL_EXTERIOR_VIEWPORT, materialExteriorIdentity, validateMaterialWarmExteriorPlan, captureMaterialWarmExterior } from '../tools/civilization/material-workshop-warm-exterior-plan.mjs';
const [manifestSha256, nativePath, pairPath, directory, ...options] = process.argv.slice(2);
const {preflight,exteriorPlanPath}=shopExteriorArguments(options);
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
assert.ok(accepted.interiors.courses.length === blueprint.navigation.edges.length &&
  accepted.interiors.courses.every(c => c.movementTicks.length === 2 && c.movementTicks.every(n => n > 0)));
const supply = deliveryStockForPolicy(stockPolicyRevision), recipe = supply.crafting;
const item = materials.find(r => r.id === supply.itemId);
assert.equal(supply.canonicalId, canonicalId);
assert.equal(recipe.outputs[0].itemId, item.id);
assert.equal(recipe.id, { carpenter: 'artifice:recipe:splitwood-slat', 'mining-workshop': 'artifice:recipe:flint-flake' }[occupation]);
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
  return { route, station, publicCell, walk, views: views.sort((a, b) => Number(b.clear) - Number(a.clear)), viewTarget };
}, { allowCompactPack1: true, resolveManual14Source: source => resolveOriginalManual14Construction(catalog, source) });
const exteriorInput={scope,plot,blueprint,manifestSha256,pairSha256,nativeReportSha256:nativeSha256};
const exteriorIdentity=materialExteriorIdentity(exteriorInput);
const fullExterior=exteriorPlanPath?validateMaterialWarmExteriorPlan(JSON.parse(await readFile(exteriorPlanPath)),exteriorInput,{fresh:true}):null;
if(fullExterior)await inspectSavedVillageStage(paving,world=>validateShopWarmExteriorSeats(world,fullExterior),{allowCompactPack1:true,resolveManual14Source:source=>resolveOriginalManual14Construction(catalog,source)});
const { station, publicCell } = plan;
const frontage = originalModuleStaticPlacements(blueprint, sourceVersion)
  .filter(r => r.at[2] >= Math.floor(row.extents.z * 2 / 3)).map(r => ({ at: at(r.at) }));
const fixturePoints = row.fixtures.map(f => ({ ...f, point: at(f.at) }));
const auth=JSON.parse(await readFile('grants.json')), grant=auth.grants.find(g=>g.id===canonicalId);
const workerBytes=await readFile(resolve(pairPath,'../worker.json')), worker=JSON.parse(workerBytes);
const reservation=await readFile(resolve(pairPath,'../reservation.json'));
const privateStage=JSON.parse(await readFile('stage.json'));
assert.equal(privateStage.manifestSha256,manifestSha256);
assert.deepEqual(privateStage.ids,[canonicalId]);assert.equal(privateStage.admitted,false);
assert.deepEqual([grant.site,grant.origin,grant.version,grant.contractSha256,grant.pairSha256,grant.nativeSha256,grant.workerSha256,grant.reservationSha256,grant.placementSha256,grant.pavingSha256],
  [scope.site,plot.origin,sourceVersion,row.placementContractSha256,pairSha256,nativeSha256,sha(workerBytes),sha(reservation),...expected]);
assert.deepEqual([plan.walk,plan.route,plan.publicCell,plan.views.slice(0,3),workerId,fixturePoints,stage.road.map(r=>r.at),accepted.institutionRoad.course],
 [worker.customer.stockVisits.walk,worker.worker.route,worker.worker.publicCell,worker.customer.stockVisits.exterior,worker.worker.id,worker.worker.fixtures,grant.pavers,worker.street.orderedCourse]);
assert(worker.customer.fullStreetWalk.forward.ok && worker.customer.fullStreetWalk.reverse.ok && worker.worker.outbound.ok && worker.worker.returning.ok);
assert.deepEqual(worker.worker.supply,supply);assert.equal(supply.capacity,8);
assert.equal(supply.foundingLots*recipe.outputs[0].quantity,8);
const witness = { grant, street:worker.street,scope, plot, name, role: occupation, workerId, fixtures: fixturePoints, route: { route: plan.route, publicCell },
  customerWalk: plan.walk, placementContractSha256: row.placementContractSha256 };
assert.equal(process.env.MW_PRESTIGE_QUALIFICATION,'1','Dedicated Prestige launch must arm scoped ambient policy');
if (preflight) {
  console.log(JSON.stringify({ ...witness, supply, browserDependencies:__prestigeInstalledDependency.identity, qualificationRequired:true, exterior:fullExterior?{owners:fullExterior.owners.length,views:fullExterior.plan.views.length,canvas:fullExterior.plan.canvas,aspect:fullExterior.plan.aspect}:null, installed:false }));
  process.exit(0);
}

const { chromium, executablePath, identity } = __prestigeInstalledDependency;
const began = performance.now();
const report = { grant,qualificationRequired:true,health:[],privatelyStaged:true, additionalCredit:false,schema: 'mythwrought.material-workshop-job.v1', scope, plot, name, expected, role: occupation, workerId,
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
let context, page, profile, custody,qualificationPhase,player;
function monitorWorkshopHealth(seed){
 const t=window.__mythwroughtTest;
 const state={samples:0,min:Infinity,max:-Infinity,authorities:[],fault:null};
 const read=()=>{
  const v=t.mobStatus(),p=t.m5ObservedPose(),lease=t.ordinarySettlementStatus().saveLease;
  if(!v&&!state.samples)return;
  const hp=v?.health,authority=v?.healthAuthority??null;
  if(!state.samples)state.first=hp;
  if(!state.authorities.includes(authority))state.authorities.push(authority);
  if(!v?.enabled||hp!==100||!Number.isFinite(v.elapsed)||v.elapsed<0||p.creative!==false||p.seed!==seed||lease!==true)
    state.fault??={sample:state.samples,hp,authority,pose:p,lease};
  state.samples++;state.min=Math.min(hp,state.min);state.max=Math.max(hp,state.max);state.last=hp;
  state.elapsed=v?.elapsed;state.lease=lease;state.pose=p;
 };
 function tick(){read();requestAnimationFrame(tick);}
 tick();return ()=>{read();return state;};
}
let monitor;
async function guard(check){
 const [m,p]=await Promise.all([monitor.evaluate(sample=>sample()),player.evaluate(p=>p.read())]);
 assert(m.samples>0&&!m.fault&&!p.incident&&m.lease&&m.first===100&&m.min===100&&m.max===100&&m.last===100&&p.health===100,JSON.stringify({m,p}));
 report.health.push({phase:qualificationPhase,check,...m});
}
const wait = (fn, arg, timeout = 60000) => page.waitForFunction(fn, arg, { timeout, polling: 100 }).then(h => h.jsonValue());
async function launch(label, fresh) {
  qualificationPhase=label;
  if (label === 'warm') ({ profile, custody } = fresh);
  context = await chromium.launchPersistentContext(profile, { executablePath, headless: true,
    viewport: MATERIAL_EXTERIOR_VIEWPORT, isMobile: true, hasTouch: true,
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
  monitor=await page.evaluateHandle(monitorWorkshopHealth,scope.seed);
  player=await page.evaluateHandle(trackShopPlayer);
  await wait(()=>window.__mythwroughtTest.mobStatus()!=null,null,90000);await guard('boot');
  if (await page.locator('#closeHelp').isVisible()) await page.locator('#closeHelp').tap();
}
async function close(label) {
  await guard('before-close');await retireSavedTab(page, origin);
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
async function exterior(cold=false){
 const selected=worker.camera.views[2], point=selected.at,target=selected.target,regions=worker.camera.sourceFrontRegionKeys;
 await guard('before-exterior');await stand(point);await aim(target);
 await page.evaluate(()=>window.__mythwroughtTest.startCivVisualWitness());
 try{
   let seen,consecutive=0,last=-1,live,actualFrame;
   for(const until=Date.now()+180000;Date.now()<until&&consecutive<4;await page.waitForTimeout(100)){
     const {frame,state}=await page.evaluate(regions=>{
      const t=window.__mythwroughtTest,frame=t.civVisualWitnessFrame(),{chunks,pending}=t.snapshot();
      return {frame,state:{pose:t.m5ObservedPose(),missing:regions.filter(k=>!chunks.includes(k)),pending:regions.filter(k=>pending.includes(k)),faults:t.gpuUploadFaults()}};
     },regions);
     if(!frame||frame.frame===last)continue;
     actualFrame=frame;last=frame.frame;seen=visualFrameHandoff(frontage,frame,{target});live=state;
     consecutive=seen.ready&&!state.missing.length&&!state.pending.length&&!state.faults.length?consecutive+1:0;
     if(last%35===0)console.log('exterior frame',last,seen.reason,state.missing.length,state.pending.length);
   }
   const allRows=originalModuleStaticPlacements(blueprint,sourceVersion).map(t=>({at:at(t.at)}));
   const envelope=projectSourceEnvelopeBounds(allRows,actualFrame.camera);
   const complete=visualFrameHandoff(allRows,actualFrame,{target});
   const name=cold?'cold-front':'front';
   report[cold?'coldFrontage':'frontage']={point,target,regions,actualFrame,envelope,fullEnvelope:fullSourceEnvelope(envelope),allSourceWitness:complete,visibleSamples:selected.visibleSourceCells,live,witness:seen,consecutive,sha256:await picture(name+'.png')};
   assert.ok(consecutive>=4,'Unfinished source image '+JSON.stringify({seen,live}));
   await guard('exterior');
 }finally{await page.evaluate(()=>window.__mythwroughtTest.stopCivVisualWitness());}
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
async function workerPicture(file) {
  await aim([station[0], station[1] + 1.3, station[2]]);
  await page.waitForTimeout(1700);
  const snap=()=>page.evaluate(([job,site])=>{const t=window.__mythwroughtTest;return {w:t.ordinaryVillageWorkday(job,site),p:t.m5ObservedPose(),available:t.ordinaryVillageAcceptance(site).tradeAvailable};},[occupation,scope.site]);
  const before=await snap(),pin=await picture(file),after=await snap();
  for(const sample of [before,after]){
   const a=sample.w.actor;assert(sample.w.id===workerId&&sample.w.intent===row.intents.rest[0]&&a.grounded&&sample.available);
   assert(Math.hypot(...a.position.map((v,i)=>v-station[i]))<=.19);
  }
  (report.clerkImages??=[]).push({file,before,after,sha256:pin});await guard(file);return pin;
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
  await offer.getByRole('button', { name: 'Review offer', exact: true }).tap();
  await dialog().getByText(units + ' coins — confirm to trade.', { exact: true }).waitFor();
  const quote = await dialog().innerText();
  await guard('quote-'+report.trades.length);
  if(!report.trades.length)report.quoteSha256=await picture('quote.png');
  else if(side==='sell')report.sellQuoteSha256=await picture('sell-quote.png');
  else report.lastQuoteSha256=await picture('last-quote.png');
  await dialog().getByRole('button', { name: 'Confirm trade', exact: true }).tap();
  await dialog().getByText('Trade confirmed.', { exact: true }).waitFor();
  const raw = await ledger(), actual = outcomes(raw, 'action').at(-1);
  assert.deepEqual([actual.kind, actual.merchantId, actual.itemId, actual.side, actual.quantity, actual.totalUnits],
    ['adventure-trade', canonicalId, item.id, side, 1, units]);
  const { merchantAccount, inventory } = JSON.parse(JSON.parse(raw).state);
  const worker = await page.evaluate(([job, site]) => window.__mythwroughtTest.ordinaryVillageWorkday(job, site), [occupation, scope.site]);
  assert.ok(worker.id === workerId && worker.actor.grounded && worker.intent === row.intents.rest[0]);
  report.trades.push({ side, units, quote, actual, worker, merchantAccount, stock: inventory.stock });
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
  assert.equal(produced,8);assert.equal(prior,supply.foundingLots);assert(restock.length>=2);
  assert.deepEqual(paid.map(t=>[t.side,t.totalUnits]),[['buy',120],['sell',80],['buy',120]]);
  assert.deepEqual(report.trades.map(t=>[t.merchantAccount.wallet,t.merchantAccount.funds,t.merchantAccount.stock,t.stock[item.id]??0]),
   [[880,1120,restock[0].quantity-1,1],[960,1040,restock[0].quantity,0],[840,1160,7,1]]);
  assert.deepEqual([account.wallet, account.funds, account.stock, account.lastSupplyCycle,inventory.stock[item.id]], [840,1160,7,prior,1]);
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
  const walk = await walkStockStopBatch(page, plan.walk, 0, 65000, true,player);
  report.customerWalk = { initialization: 'separate grounded start beside public station', ...walk };
  assert.ok(!walk.blocked && walk.completed.length === plan.walk.length);
  report.walkedIn = walk.completed.length;
  await note('Customer walked the last steps to the service cell');
  await aim([station[0], station[1] + 1.3, station[2]]);
  report.warm = { serving: await serving(1), startedMs: custody.data.launches[0].startedMs };
  await guard('first shift');report.workerSha256 = await workerPicture('worker.png');
  await note('The registered worker completed a material workday and staffed the counter');
  await page.getByRole('button', { name: 'Trade', exact: true }).tap();
  await dialog().waitFor();
  assert.equal(await dialog().getAttribute('aria-label'), 'Trade at ' + row.building);
  await trade('buy', 120);
  await trade('sell', 80);
  report.tradeSha256 = await picture('trade.png');
  await dialog().getByRole('button', { name: 'Close', exact: true }).tap();
  await dialog().waitFor({ state: 'hidden' });
  await note('Confirmed the stock purchase and sale');
  await guard('after sale');
  const initial=await ledger(), prior=report.trades[1].merchantAccount.lastSupplyCycle;
  await writeFile(out('post-sale-ledger.json'),initial);
  assert(prior>=1&&prior<supply.foundingLots);
  const aside=plan.walk.slice(0,-1).reverse();assert.equal(aside.length,2);
  report.away=await walkStockStopBatch(page,aside,0,60000,true,player);
  assert(!report.away.blocked&&report.away.completed.length===2);
  await aim([station[0],station[1]+1.3,station[2]]);report.shifts=[];
  for(let target=prior+1;target<=supply.foundingLots;target++){
    const off=await wait(({site,job,target,id})=>{const t=window.__mythwroughtTest,w=t.ordinaryVillageWorkday(job,site);
      return w?.completedCycles>=target&&w.id===id&&w.actor?.grounded&&{p:t.m5ObservedPose(),w,available:t.ordinaryVillageAcceptance(site).tradeAvailable};
    },{site:scope.site,job:occupation,target,id:workerId},360000);
    assert.equal(off.available,false);report.shifts.push(off);await guard('off-counter-'+target);
    await note('Observed grounded worker cycle '+off.w.completedCycles+' away from service');
  }
  report.returnWalk=await walkStockStopBatch(page,plan.walk.slice(1),0,60000,true,player);
  assert(!report.returnWalk.blocked&&report.returnWalk.completed.length===2);
  report.refill={serving:await serving(supply.foundingLots)};
  await guard('last lot');
  await page.getByRole('button',{name:'Trade',exact:true}).tap();await dialog().waitFor();
  assert.equal(await dialog().getAttribute('aria-label'),'Trade at '+row.building);
  const stocked=await ledger(),state=JSON.parse(JSON.parse(stocked).state),a=state.merchantAccount;
  assert.deepEqual([a.wallet,a.funds,a.stock,a.lastSupplyCycle,state.inventory.stock[item.id]??0],[960,1040,8,supply.foundingLots,0]);
  assert.equal(outcomes(stocked,'restock').reduce((n,t)=>n+t.quantity,0),8);
  await writeFile(out('refill-ledger.json'),stocked);
  Object.assign(report.refill,{account:a,ledgerSha256:sha(stocked),screen:await dialog().innerText(),sha256:await picture('refill.png')});
  await trade('buy',120);report.finalTradeSha256=await picture('last-trade.png');
  await dialog().getByRole('button',{name:'Close',exact:true}).tap();await dialog().waitFor({state:'hidden'});
  checkLedger(await ledger());await note('Verified eight units before purchase and seven plus one afterward');
  await guard('before Save');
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
  await writeFile(out('cold-ledger.json'),await ledger());
  await writeFile(out('cold-workday.json'),await page.evaluate(()=>globalThis.initialWorkshopWorkday));
  report.coldAccount=JSON.parse(JSON.parse(await ledger()).state).merchantAccount;
  report.coldInventory=JSON.parse(JSON.parse(await ledger()).state).inventory.stock[item.id];
  assert.deepEqual(report.coldAccount,report.account);assert.equal(report.coldInventory,1);
  await note('Offline browser restored the saved workday, stock, placement and paving');
  await stand(publicCell);
  const again = await restoredWork(report.saved.cycle);
  assert.equal(again.w.restored, true);
  assert.equal(again.w.registrationRevision, report.warm.serving.w.registrationRevision);
  await aim([station[0],station[1]+1.3,station[2]]);
  report.coldSourceReady=await wait(keys=>{
   const t=window.__mythwroughtTest,ss=t.snapshot();
   return keys.every(k=>ss.chunks.includes(k)&&!ss.pending.includes(k))&&
    !t.gpuUploadFaults().length&&{ready:keys,pose:t.m5ObservedPose()};
  },worker.camera.sourceFrontRegionKeys,260000);
  await guard('cold source ready');
  report.coldServing=await serving(report.saved.cycle);
  assert(report.coldServing.w.restored);
  report.coldWorkerSha256=await workerPicture('cold-worker.png');
  assert.equal(await ledger(),savedLedger); await note('Restored the same grounded worker at the counter');
  await exterior(true);assert.deepEqual(await owners(),report.warmOwners);assert.equal(await ledger(),savedLedger);
  await guard('cold-verified');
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
  if(error.coldHealthRefusal)report.healthRefusal=error.coldHealthRefusal;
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

