import{stockCamera}from'./helpers/civ-prestige-visual-views.mjs';
// Real archived renderer aspect 774/596, independent CSS screenshot bounds.
const __prestigeInstalledDependency=ordinaryTheaterBrowserDependency({requireFromLauncher:exactRunnerRequire(import.meta.url)});
import { createRequire as exactRunnerRequire } from 'node:module';
// Run from a sealed candidate checkout. Never modifies a catalog or grants a production admission.
// CHROMIUM_EXECUTABLE_PATH=/usr/bin/chromium node tests/civ-material-workshop-browser.mjs MANIFEST_SHA256 NATIVE_REPORT PAIR NEW_OUTPUT [--preflight]
import assert from 'node:assert/strict';
import{fullSourceComposition,projectSourceEnvelopeBounds,fullSourceEnvelope}from'../tools/civilization/source-composition-screen.mjs';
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

const [manifestSha256,nativePath,pairPath,directory,...options]=process.argv.slice(2);
const cacheWrite=options.find(x=>x.startsWith('--write-cohort-plan='))?.slice('--write-cohort-plan='.length),cachePath=options.find(x=>x.startsWith('--cohort-plan='))?.slice('--cohort-plan='.length),cachePin=options.find(x=>x.startsWith('--cohort-plan-sha256='))?.slice('--cohort-plan-sha256='.length);const remaining=options.filter(x=>!/^--(?:write-cohort-plan|cohort-plan|cohort-plan-sha256)=/.test(x));const {preflight,exteriorPlanPath}=shopExteriorArguments(remaining);assert(!cacheWrite||preflight&&!cachePath&&!cachePin);assert(Boolean(cachePath)===Boolean(cachePin));assert(!cachePin||/^[a-f0-9]{64}$/.test(cachePin));assert.equal(options.length-remaining.length,Number(Boolean(cacheWrite))+Number(Boolean(cachePath))+Number(Boolean(cachePin)),'Duplicate/empty cache option refused');assert(!exteriorPlanPath,'Cohort plans are sourced from the combined native world, not singleton plans');
assert.equal(process.env.MW_PRESTIGE_QUALIFICATION,'1');assert(/^[a-f0-9]{64}$/.test(manifestSha256)&&directory);
const sha=v=>createHash('sha256').update(typeof v==='string'||Buffer.isBuffer(v)?v:JSON.stringify(v)).digest('hex');
const out=p=>resolve(directory,p),manifest=await readFile('nonblock-stage-assets.json'),{assets}=JSON.parse(manifest);assert.equal(sha(manifest),manifestSha256);
const pair=await readFile(pairPath),{placement,paving}=JSON.parse(pair),nativeBytes=await readFile(nativePath),native=JSON.parse(nativeBytes),scope=native.scope,expected=[sha(placement),sha(paving)];
assert.equal(native.schema,'mythwrought.material-native-cohort-candidate.v1');assert(native.candidateOnly&&!native.admitted);assert.deepEqual([native.placementSha256,native.pavingSha256],expected);
const {stage}=openVillagePlacementStage(paving,scope);assert.equal(stage.plots.length,2);assert.deepEqual(stage.plots,native.plans);
const {consecutiveVillageRoadStages}=await import('../src/civilization/placement-stage.mjs');assert(consecutiveVillageRoadStages(placement,paving,scope));
const root=new URL('http://localhost/assets/civilization/'),{catalog}=await openOrdinaryDesertProduction({assets:root,fetcher:async url=>new Response(await readFile('assets/civilization/'+new URL(url).pathname.slice(root.pathname.length)))});
const sourceRows=stage.plots.map(plot=>materialWorkshops.find(r=>r.canonicalId===plot.canonicalId&&r.sourceVersion===plot.sourceVersion));assert(sourceRows.every(r=>r&&r.classification==='village'));const biome=sourceRows[0].biome;assert(sourceRows.every(r=>r.biome===biome),'Mixed biome cohort refused');const {name}=describeProceduralSettlement({id:scope.site,classification:'village',biome}),roles=[];
for(const [i,plot] of stage.plots.entries()){
 const source=native.inputs[i],nativeOne=await readFile(source.paths.native),pairOne=await readFile(source.paths.pair),verified=verifyMaterialWorkshopNative(nativeOne,pairOne);assert.deepEqual([verified.scope,verified.plot,verified.nativeSha256,verified.pairSha256],[scope,plot,source.nativeSha256,source.pairSha256]);
 const row=materialWorkshops.find(r=>r.canonicalId===plot.canonicalId&&r.sourceVersion===plot.sourceVersion);assert(row&&row.classification==='village'&&plot.turns===0&&row.publicShift===0);const {canonicalId,sourceVersion,occupation,stockPolicyRevision}=row;
 const entry=catalog.get(canonicalId);assert(entry?.sourceVersion===sourceVersion&&entry.settlements.includes('village'));assert.equal(sha(entry.placement),row.placementContractSha256);
 const blueprint=await catalog.loadBlueprint(canonicalId,{settlement:'village',version:sourceVersion});assert.equal(sha(blueprint),sourceVersion);assert.equal(blueprint.id,row.producerId??canonicalId);
 const supply=deliveryStockForPolicy(stockPolicyRevision),recipe=supply.crafting,item=materials.find(r=>r.id===supply.itemId);assert.equal(supply.canonicalId,canonicalId);assert.equal(recipe.outputs[0].itemId,item.id);assert.equal(recipe.id,{carpenter:'artifice:recipe:splitwood-slat','mining-workshop':'artifice:recipe:flint-flake'}[occupation]);
 const workerId=scope.site+':'+row.key+':'+occupation,workdayKey='mythwrought-civ-'+scope.site+':'+row.key+'-workday-v1:'+scope.seed,at=local=>local.map((v,k)=>v+plot.origin[k]);const frontage=originalModuleStaticPlacements(blueprint,sourceVersion).filter(r=>r.at[2]>=Math.floor(row.extents.z*2/3)).map(r=>({at:at(r.at)})),allRows=originalModuleStaticPlacements(blueprint,sourceVersion).map(r=>({...r,at:at(r.at)}));roles.push({canonicalId,sourceVersion,occupation,stockPolicyRevision,row,plot,blueprint,supply,recipe,item,workerId,workdayKey,at,frontage,allRows,receipt:{canonicalId,sourceVersion,occupation,plot,supply,workerId,trades:[],sourcePairSha256:source.pairSha256,sourceNativeSha256:source.nativeSha256}});
}
assert.equal(new Set(roles.map(r=>r.occupation)).size,2);
const {materialBalancedShellPlan,assertFreshMaterialComposition,screenSourceSight,balancedShellSight,recheckMaterialShellFraming}=await import('../tools/civilization/material-balanced-shell-plan.mjs'),{addExactSouthEntranceView}=await import('../tools/civilization/material-entrance-supplement-plan.mjs'),{MATERIAL_EXTERIOR_CANVAS}=await import('../tools/civilization/material-workshop-warm-exterior-plan.mjs');
const cacheIdentity={scope,manifestSha256,nativeSha256:sha(nativeBytes),pairSha256:sha(pair),expected,plots:stage.plots};let cached;if(cachePath){const raw=await readFile(cachePath);assert.equal(sha(raw),cachePin,'Cached plan byte pin mismatch');cached=JSON.parse(raw);assert.equal(cached.schema,'mythwrought.material-cohort-plan-cache.v1');assert.deepEqual(cached.identity,cacheIdentity,'Cached plan exact source/runtime/owner identity changed');assert.equal(cached.plans.length,roles.length);}const beganPreparation=performance.now();
await inspectSavedVillageStage(paving,world=>{
 for(const role of roles){const {row,plot,at,allRows}=role;assert(materialWorkshopStreet(world,scope,plot,stage.road.map(r=>r.at.join())));const [work]=inspectVillageWorkplaces(world,[plot],[row]);assert(work);
 const {route,publicCell}=work,[x,y,z]=publicCell,station=route.at(-1),grounded=(a,b,c)=>!collides(world,a,b,c)&&collides(world,a,b-.002,c),centre=([x,y,z])=>[x+.5,y,z+.5],starts=[];
 for(const [dx,dz]of [[0,1],[1,0],[-1,0],[0,-1]]){const path=[centre(publicCell)];for(let n=1;n<=2;n++){const p=[x+.5+n*dx,y,z+.5+n*dz];if(!grounded(...p)||collides(world,p[0],Math.ceil(y)+.01,p[2])||!grounded(p[0]-dx/2,y,p[2]-dz/2)||route.some(a=>a[0]===p[0]&&a[2]===p[2]))break;path.unshift(p);}if(path.length>1)starts.push(path);}
 const walk=starts.sort((a,b)=>b.length-a.length)[0];assert(walk,'No separate grounded customer approach');
 const aspect=MATERIAL_EXTERIOR_CANVAS.aspect,i=roles.indexOf(role),input={scope,plot,blueprint:role.blueprint,manifestSha256,pairSha256:sha(pair),nativeReportSha256:sha(nativeBytes)},identity=materialExteriorIdentity(input),prior=cached?.plans[i];let visualPlan;if(prior){visualPlan=prior;const sealed={schema:'mythwrought.material-workshop-warm-exterior-plan.v1',...identity,viewport:MATERIAL_EXTERIOR_VIEWPORT,canvas:MATERIAL_EXTERIOR_CANVAS,...prior};assert(validateMaterialWarmExteriorPlan(sealed,input,{fresh:true}));recheckMaterialShellFraming(world,allRows,prior);}else {visualPlan=materialBalancedShellPlan(world,allRows,{plot,aspect});try{if(visualPlan.views.some(v=>v.kind))throw Error('Exact targeted owner coverage already pinned; retain broad/target order');const withFront=addExactSouthEntranceView(world,allRows,{plot,blueprint:role.blueprint,plan:visualPlan}),front=withFront.views.at(-1);front.compositionEnvelope=projectSourceEnvelopeBounds(allRows,stockCamera(front.seat,front.target,aspect).camera);if(balancedShellSight(front.sight)&&fullSourceComposition(front.sight)&&fullSourceEnvelope(front.compositionEnvelope)){const views=[front,...withFront.views.slice(0,-1).filter(v=>v.seat.join()!==front.seat.join())],covered=new Set(views.flatMap(v=>v.countable));assert(withFront.owners.every(k=>covered.has(k)));visualPlan={...withFront,views,complementaryShellFraming:views.map(v=>({label:v.label,sight:v.sight}))};}}catch(error){console.error('Front plan not included (full source union preserved): '+error.message);}}assertFreshMaterialComposition(visualPlan);validateShopWarmExteriorSeats(world,{plan:visualPlan,rows:allRows});role.plan={route,station,publicCell,walk};role.visual={plan:visualPlan,rows:allRows,owners:visualPlan.owners};role.receipt.visualPlan=visualPlan;
 }
},{allowCompactPack1:true,resolveManual14Source:source=>resolveOriginalManual14Construction(catalog,source)});
const preparationMs=performance.now()-beganPreparation;if(cacheWrite){const bytes=JSON.stringify({schema:'mythwrought.material-cohort-plan-cache.v1',identity:cacheIdentity,plans:roles.map(r=>r.visual.plan)});await writeFile(cacheWrite,bytes,{flag:'wx'});console.log(JSON.stringify({cohortPlanSha256:sha(bytes),path:cacheWrite}));}
const {chromium,executablePath,identity}=__prestigeInstalledDependency;if(preflight){console.log(JSON.stringify({scope,plots:stage.plots,roles:roles.map(r=>({id:r.canonicalId,worker:r.workerId,visualOwners:r.visual.owners.length,views:r.visual.plan.views.length})),preparationMs,dependency:identity,installed:false}));process.exit(0);}
const began=performance.now(),report={schema:'mythwrought.material-workshop-cohort-trial.v1',scope,expected,manifestSha256,nativeSha256:sha(nativeBytes),pairSha256:sha(pair),browser:identity,candidateOnly:true,admitted:false,cohortVerified:false,steps:[],errors:[],roles:roles.map(r=>r.receipt),preparationMs,...(cachePin&&{cohortPlanSha256:cachePin})};
assertPrestigeQualificationLaunch();
  await mkdir(directory);for(let i=0;i<roles.length;i++)await mkdir(out('role-'+i));
const write=(f,data)=>writeFile(out(f),JSON.stringify(data,null,2)+'\n');const note=async message=>{const seconds=Math.round((performance.now()-began)/100)/10;console.log(seconds+'s '+message);report.steps.push({message,seconds});await write('report.json',report);};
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
    viewport: MATERIAL_EXTERIOR_VIEWPORT, isMobile: true, hasTouch: true,
    args: ['--enable-webgl', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-crash-reporter'] });
  page = context.pages()[0] ?? await context.newPage();
  assert(await armPrestigeQualification(page,origin,scope,expected));
  page.on('pageerror', e => { report.errors.push(e.message); console.error(e.message); });
  page.on('console', msg => { if (msg.type() === 'warning' && /workplace/i.test(msg.text())) console.warn(msg.text()); });
  page.on('crash', () => report.errors.push('renderer crashed'));
  await custody.begin(page, label);
  if(label==='cold')await page.addInitScript(keys=>{globalThis.initialWorkshopWorkdays=Object.fromEntries(keys.map(k=>[k,localStorage.getItem(k)]));},roles.map(r=>V8_STORAGE_PREFIX+r.workdayKey));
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
const picture=async file=>sha(await page.screenshot({path:out('role-'+activeIndex+'/'+file)}));

let activeIndex=0,row,plot,occupation,workerId,workdayKey,plan,station,publicCell,recipe,item,supply,canonicalId,sourceVersion,rr;
function activate(i){activeIndex=i;const x=roles[i];({row,plot,occupation,workerId,workdayKey,plan,recipe,item,supply,canonicalId,sourceVersion}=x);({station,publicCell}=plan);rr=x.receipt;}
const outcomes=(raw,kind,id=canonicalId)=>JSON.parse(raw).receipts.filter(r=>r.request.source==='civ:commerce:'+kind).map(r=>JSON.parse(r.outcome)).filter(o=>o.merchantId===id);
function merchantState(raw,id){const state=JSON.parse(JSON.parse(raw).state),wallet=state.merchantAccount?.wallet??state.merchantOffer?.terms?.playerFunds; if(state.merchantOffer?.terms?.merchantId===id)return{terms:state.merchantOffer.terms,account:state.merchantAccount,inventory:state.inventory,wallet};const other=state.additionalMerchants?.find(r=>r.binding.terms.merchantId===id);assert(other,'Exact merchant account absent '+id);return{terms:other.binding.terms,account:{...other.account,wallet},inventory:state.inventory,wallet};}
async function serving(cycles) {
  const observed = await wait(({ site, id, job, intent, station, cell, cycles }) => {
    const game = window.__mythwroughtTest, w = game.ordinaryVillageWorkday(job, site), p = game.m5ObservedPose();
    if (w?.id !== id || !w.actor?.grounded) return false;
    const pos = w.actor.position, available = game.ordinaryVillageAcceptance(site).tradeAvailable;
    const history = (globalThis.workshopObservationsById??={})[id]??=[];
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
  await page.waitForTimeout(450);
  return picture(file);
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
    const from = (globalThis.firstReturnObservationById??={})[id]??=sample;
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
  if (side === 'buy') rr.quoteSha256 = await picture('quote.png');
  await dialog().getByRole('button', { name: 'Confirm trade', exact: true }).tap();
  await dialog().getByText('Trade confirmed.', { exact: true }).waitFor();
  const raw = await ledger(), actual = outcomes(raw, 'action').at(-1);
  assert.deepEqual([actual.kind, actual.merchantId, actual.itemId, actual.side, actual.quantity, actual.totalUnits],
    ['adventure-trade', canonicalId, item.id, side, 1, units]);
  const {account:merchantAccount,inventory}=merchantState(raw,canonicalId);
  const worker = await page.evaluate(([job, site]) => window.__mythwroughtTest.ordinaryVillageWorkday(job, site), [occupation, scope.site]);
  assert.ok(worker.id === workerId && worker.actor.grounded && worker.intent === row.intents.rest[0]);
  rr.trades.push({ side, units, quote, actual, worker, merchantAccount, stock: inventory.stock,restockAtTrade:outcomes(raw,'restock') });
}

function checkLedger(raw){const restock=outcomes(raw,'restock'),paid=outcomes(raw,'action'),{terms,account,inventory,wallet}=merchantState(raw,canonicalId);assert.deepEqual([terms.merchantId,terms.placementVersion,terms.itemId,terms.stock,terms.stockCapacity,terms.stockPolicyRevision,terms.currencyRef],[canonicalId,sourceVersion,item.id,0,supply.capacity,row.stockPolicyRevision,'adventure:coin']);assert(restock.length);let prior=0,produced=0;for(const lot of restock){const batches=lot.cycle-prior;assert(batches>0&&lot.cycle<=supply.foundingLots);assert.deepEqual([lot.kind,lot.merchantId,lot.recipeId,lot.itemId,lot.quantity,lot.consumed],['adventure-merchant-restock',canonicalId,recipe.id,item.id,batches*recipe.outputs[0].quantity,recipe.ingredients.map(({itemId,quantity})=>({itemId,quantity:batches*quantity}))]);prior=lot.cycle;produced+=lot.quantity;}assert.deepEqual(paid,rr.trades.map(t=>t.actual));assert.deepEqual([rr.trades[0].stock[item.id],rr.trades[0].merchantAccount.stock,inventory.stock[item.id]??0],[1,rr.trades[0].restockAtTrade.reduce((n,l)=>n+l.quantity,0)-1,0]);assert.deepEqual([account.funds,account.stock,account.lastSupplyCycle],[1040,produced,prior]);Object.assign(rr,{restock,account,wallet,inventory:inventory.stock});}
try{
 await installPrestigeShell({origin,server,assets,report,launch});assert.deepEqual(await page.evaluate(async()=>[localStorage.length,(await indexedDB.databases()).length]),[0,0]);assert(await recoverScopedSettlementFixture(page,{identity:scope,placement,paving,expected,name}));
 await page.evaluate(async()=>{const {RENDER_PREF}=await import('/src/render-budget.mjs'),{mountainV8Storage}=await import('/src/manual-biomes/mountain-v8-isolated-storage.mjs');mountainV8Storage(localStorage).setItem(RENDER_PREF,'economy');});
 await boot();assert.equal(await page.locator('#renderPreset').inputValue(),'economy');report.warmOwners=await owners();const initialLedger=await ledger();for(const x of roles)assert.deepEqual([outcomes(initialLedger,'restock',x.canonicalId),outcomes(initialLedger,'action',x.canonicalId)],[[],[]]);report.installedSeconds=(performance.now()-began)/1000;await note('One genuine shared settlement installed, both exact owners');
 for(let i=0;i<roles.length;i++){activate(i);const x=roles[i];const started=performance.now(),before=await ledger();assert.deepEqual(outcomes(before,'action'),[]);const visualIdentity={scope,plot,sourceVersion,sourcePayloadSha256:sourceVersion,pairSha256:sha(pair),nativeReportSha256:sha(nativeBytes),manifestSha256};
 const v=await captureMaterialWarmExterior(page,x.visual,visualIdentity,{file:p=>out('role-'+i+'/'+p),writeFile});rr.visualSha256=v.sha256;await note(canonicalId+' complete exact real exterior');assert.deepEqual(await owners(),report.warmOwners);
 await stand(plan.walk[0].map((v,k)=>k===1?v:Math.floor(v)));const walked=await walkStockStopBatch(page,plan.walk,0,45000,true);assert(!walked.blocked&&walked.completed.length===plan.walk.length);rr.customerWalk=walked;
 await aim([station[0],station[1]+1.3,station[2]]);rr.warm=await serving(1);rr.workerSha256=await workerPicture('worker.png');await page.getByRole('button',{name:'Trade',exact:true}).tap();await dialog().waitFor();assert.equal(await dialog().getAttribute('aria-label'),'Trade at '+row.building);const walletBefore=merchantState(await ledger(),canonicalId).wallet;
 await trade('buy',120);await trade('sell',80);rr.tradeSha256=await picture('trade.png');await dialog().getByRole('button',{name:'Close',exact:true}).tap();await dialog().waitFor({state:'hidden'});const walletAfter=merchantState(await ledger(),canonicalId).wallet;assert.equal(walletAfter,walletBefore-40);rr.walletBefore=walletBefore;rr.walletAfter=walletAfter;rr.warmSeconds=(performance.now()-started)/1000;rr.warmCompletionSeconds=(performance.now()-began)/1000;rr.warmVerified=true;await note(canonicalId+' real workday paid trades complete');
 }
 const currencyBeforeSave=merchantState(await ledger(),roles[0].canonicalId).wallet;assert.equal(currencyBeforeSave,920);
 await page.locator('#menu').tap();if(await page.locator('#advancedMenu').getAttribute('open')===null)await page.locator('#advancedMenu summary').first().tap();await page.locator('#save').tap();await page.getByText('World edits verified and saved',{exact:true}).waitFor({timeout:60000});report.settingsSave='World edits verified and saved';report.saveSha256=sha(await page.screenshot({path:out('settings-save.png')}));
 const savedLedger=await ledger(),savedWorkdays={};for(let i=0;i<roles.length;i++){activate(i);checkLedger(savedLedger);const key=V8_STORAGE_PREFIX+workdayKey,raw=await page.evaluate(k=>localStorage.getItem(k),key),envelope=JSON.parse(raw),day=JSON.parse(envelope.payload);assert.deepEqual([envelope.checksum,day.id,day.placement],[saveFingerprint(envelope.payload),workerId,expected[0]]);assert(day.movement.completedCycles>=rr.account.lastSupplyCycle);savedWorkdays[key]=raw;rr.saved={sha256:sha(raw),cycle:day.movement.completedCycles};await writeFile(out('role-'+i+'/workday.json'),raw);}
 await writeFile(out('ledger.json'),savedLedger);assert.deepEqual(await owners(),report.warmOwners);report.savedLedgerSha256=sha(savedLedger);await close('warm');
await stop();report.originClosed=await fetch(origin,{signal:AbortSignal.timeout(4000)}).then(()=> 'open',error=>error.cause?.code);assert.equal(report.originClosed,'ECONNREFUSED');await note('ONE Settings Save and origin stopped');await launch('cold');await boot();assert.deepEqual(await page.evaluate(()=>globalThis.initialWorkshopWorkdays),savedWorkdays);assert.deepEqual(await owners(),report.warmOwners);assert.equal(await ledger(),savedLedger);report.coldOwners=await owners();
 for(let i=0;i<roles.length;i++){activate(i);await stand(publicCell);const again=await restoredWork(rr.saved.cycle);assert(again.w.restored);assert.equal(again.w.registrationRevision,rr.warm.w.registrationRevision);const [x,y,z]=again.w.actor.position;await aim([x,y+1.3,z]);await page.waitForTimeout(450);rr.coldWorkerSha256=await picture('cold-worker.png');assert.equal(await ledger(),savedLedger);const {glError,contextLost}=await page.evaluate(()=>window.__mythwroughtTest.mobAcceptanceSnapshot());assert.deepEqual([glError,contextLost,report.errors],[0,false,[]]);rr.cold={restored:again.w,observation:again,fromServiceWorker:true,exactLedger:true,exactWorkday:true,glError,contextLost};rr.coldVerified=true;rr.finalCompletionSeconds=(performance.now()-began)/1000;await note(canonicalId+' cold restored independent required actor and stock');}
 await close('cold');await write('cold-audit.json',{sessions:custody.data.launches[1].sessions,launcherSha256:custody.data.launcherSha256,documentHistory:await readDocumentHistory(profile,custody.data)});assert.deepEqual(report.errors,[]);report.cohortVerified=report.roles.every(r=>r.warmVerified&&r.coldVerified);assert(report.cohortVerified);report.wallSeconds=(performance.now()-began)/1000;await note('ONE shared warm/cold custody, both distinct roles independently confirmed');
}catch(error){report.failure=error.stack??String(error);await write('report.json',report);if(context)await context.close().catch(()=>{});await stop().catch(()=>{});throw error;}
console.log(JSON.stringify({cohortVerified:report.cohortVerified,roles:roles.map(x=>({id:x.canonicalId,seconds:x.receipt.finalCompletionSeconds})),wallSeconds:report.wallSeconds,reportSha256:sha(await readFile(out('report.json')))}));


