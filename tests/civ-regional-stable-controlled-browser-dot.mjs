const __prestigeInstalledDependency=ordinaryTheaterBrowserDependency({requireFromLauncher:exactRunnerRequire(import.meta.url)});
import { createRequire as exactRunnerRequire } from 'node:module';
// Detached installed proof for an exact registered regional stable (Hoarcurve Mule Yard first) on a real initial-roster
// ordinary Village pair. Normal installed game: sealed isolated origin, service worker, stock scoped pair installer on a
// fresh profile, offline boot, a NATURAL animal observed by its stock home chunk and origin, stock Tame, Follow by stock
// walking into an authored pen, stock Stay, Status shelter HUD, Settings Save, origin stopped (ECONNREFUSED), independent
// cold relaunch of the same profile, same receipts, banks, roster and shelter. No acceptance fixture animal, no mock.
// node tests/civ-regional-stable-installed-browser.mjs PAIR PAIR_SHA256 ANIMAL_PLAN ANIMAL_SHA256 MANIFEST_SHA256 OUT_DIR
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, resolve } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { buildStageCacheManifest } from '../scripts/ci/build-stage-cache-manifest.mjs';
import { speciesEligibility } from '../src/age-of-discovery/owner-observations.mjs';
import { originalRegionalStableShelters } from '../src/civilization/original-stable-shelters.mjs';
import { consecutiveVillageRoadStages, openVillagePlacementStage, villagePlacementStageScope } from '../src/civilization/placement-stage.mjs';
import { describeProceduralSettlement, settlementClassForSite } from '../src/civilization/settlement-identity.mjs';
import { V8_STORAGE_PREFIX } from '../src/manual-biomes/mountain-v8-isolated-storage.mjs';
import { mobSaveKey } from '../src/mobs/live-game.mjs';
import { getSpecies } from '../src/mobs/species.mjs';
import { ordinaryTheaterBrowserDependency } from '../tools/civilization/ordinary-theater-browser-dependency.mjs';
import { retireSavedTab, startColdCustody } from './helpers/civ-prestige-cold-custody.mjs';
import { assertPrestigeQualificationLaunch, armPrestigeQualification, verifyPrestigeQualification, recoverScopedSettlementFixture } from './helpers/civ-reviewed-offline-stage.mjs';

const [pairFile, pairPin, animalFile, animalPin, manifestPin, out,nativeFile,nativePin,sourceFile,compatFile,compatPin,priorVisualFile] = process.argv.slice(2);
assert.ok(out, 'usage: PAIR PAIR_SHA256 ANIMAL_PLAN ANIMAL_SHA256 MANIFEST_SHA256 OUT_DIR');
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const started = performance.now();
const [pairBytes, animalBytes, manifest] = await Promise.all([readFile(pairFile), readFile(animalFile), readFile('nonblock-stage-assets.json')]);
assert.deepEqual([sha(pairBytes), sha(animalBytes), sha(manifest)], [pairPin, animalPin, manifestPin], 'unpinned input');
const { assets } = JSON.parse(manifest);
assert.deepEqual(await buildStageCacheManifest(process.cwd()), JSON.parse(manifest), 'stale sealed manifest');
const release = (await readFile('sw-m5.js', 'utf8')).match(/const ASSET_RELEASE='([^']+)'/)[1];

// ---- pair: a plain initial-roster ordinary Village pair carrying the exact registered stable ----
const pair = JSON.parse(pairFile.endsWith('.gz') ? gunzipSync(pairBytes) : pairBytes);
const { scope: explicitScope, placement, paving, ...extra } = pair; const scope=explicitScope??villagePlacementStageScope(placement);
assert.ok((explicitScope&&extra.planBytes&&extra.proposal)||(!explicitScope&&Object.keys(extra).length===0), 'expected full Prestige or exact native plain pair');
assert.equal(scope.generator, 'mythwrought-world-ascension-v120');
const classification=settlementClassForSite(scope.site);assert(['village','town'].includes(classification));
assert.ok(consecutiveVillageRoadStages(placement, paving, scope), 'foreign or nonconsecutive stages');
const P = openVillagePlacementStage(placement, scope).stage, R = openVillagePlacementStage(paving, scope).stage;
assert.deepEqual(R.plots, P.plots, 'paving changed the initial roster');
const stable = P.plots.find(plot => originalRegionalStableShelters.some(p => p.canonicalId === plot.canonicalId &&
  p.sourceVersion === plot.sourceVersion && p.turns === plot.turns));
assert.ok(stable, 'no exact registered stable in the initial roster');
const policy = originalRegionalStableShelters.find(p => p.canonicalId === stable.canonicalId);assert.equal(classification,policy.settlement??'village');
const expected = [sha(placement), sha(paving)];
let nativeVisual;
if(nativeFile){
 const [nb,sb]=await Promise.all([readFile(nativeFile),readFile(sourceFile)]),native=JSON.parse(nb),original=JSON.parse(sb);
 assert.equal(sha(nb),nativePin);assert.equal(sha(JSON.stringify(original)),stable.sourceVersion);
 const mossbridge=stable.canonicalId==='r1:stable:enchanted-forest:small:001'&&stable.sourceVersion==='39bd556eab26ff32da3e1a3c405db1ed0544d914a6b79f8b9cedcf4682eefe7b';
 assert(mossbridge||stable.canonicalId==='r1:stable:desert:small:004');
 let compatibility,priorVisual;
 if(compatFile){
   const bytes=await readFile(compatFile);assert.equal(sha(bytes),compatPin);assert.equal(compatPin,'18e8da696321834c553a043b4d32736a45165eae2a59ecda55d802cdfd93d502');
   compatibility=JSON.parse(bytes);assert.deepEqual([compatibility.oldSeal,compatibility.newSeal,compatibility.sourceVersion,compatibility.authority],[native.manifestPin,manifestPin,stable.sourceVersion,false]);assert(compatibility.originalNativePlayerRoutes.includes(nativePin));
   const oldBytes=Buffer.from(compatibility.oldManifestBase64,'base64');assert.equal(sha(oldBytes),native.manifestPin);const old=JSON.parse(oldBytes);assert.deepEqual(Object.keys(old.assets).sort(),Object.keys(assets).sort());
   assert.deepEqual(Object.keys(assets).filter(k=>old.assets[k]!==assets[k]).sort(),compatibility.changed);
   if(priorVisualFile){const vb=await readFile(priorVisualFile);assert.equal(sha(vb),compatibility.priorVisualReceiptSha256);priorVisual=JSON.parse(vb);assert.deepEqual([priorVisual.scope,priorVisual.plot,priorVisual.pairSha256,priorVisual.manifestSha256,priorVisual.nativePlayerRouteSha256],[scope,stable,pairPin,native.manifestPin,nativePin]);assert(priorVisual.warmVisual.ok&&priorVisual.errors.length===0);assert.deepEqual(priorVisual.afterVisual,priorVisual.installedPair);}
 }
 assert.deepEqual([native.schema,native.readOnly,native.installed,native.ok,native.pairPin,native.manifestPin,native.scope,native.plot,native.expected],[mossbridge?'mythwrought.mossbridge-native-player-route.v1':'mythwrought.duneshade-four-bay-native-player-route.v1',true,false,true,pairPin,compatibility?compatibility.oldSeal:manifestPin,scope,stable,expected]);
 assert.equal(native.nativeRoute.routeSha256,sha(JSON.stringify(native.route)));
 for(const [trip,points] of [[native.nativeRoute.inward,native.route],[native.nativeRoute.outward,native.route.toReversed()]])assert(trip.ok&&!trip.blocked&&trip.completed.length===points.length&&trip.completed.every((r,i)=>sha(JSON.stringify(r.point))===sha(JSON.stringify(points[i]))));
 nativeVisual={native,original,compatibility,priorVisual,mossbridge};
}
const [ox, floorY, oz] = stable.origin;
const penColumns = new Set(policy.columns.map(([x, z]) => (ox + x) + ',' + (oz + z)));

// ---- animal plan (typed, observed in the real game; see README) ----
const plan = JSON.parse(animalBytes);
assert.equal(plan.schema, 'mythwrought.regional-stable-controlled-animal-plan.v1');
assert.deepEqual([plan.scope, plan.plot], [scope, stable], 'plan for another pair or plot');
const species = getSpecies(plan.species);
assert.ok(species && speciesEligibility(species.id)?.breeding, 'species is not shelter-eligible');
assert.ok(Array.isArray(plan.stance) && plan.stance.length===3 && plan.stance.every(Number.isFinite));
assert.ok(Array.isArray(plan.fixturePosition) && plan.fixturePosition.length===3 && plan.fixturePosition.every(Number.isFinite));
assert.equal(plan.species,'cow');
assert.ok(penColumns.has(Math.floor(plan.fixturePosition[0])+','+Math.floor(plan.fixturePosition[2])) && plan.fixturePosition[1]===floorY+1);
assert.ok(Math.hypot(...plan.stance.map((v,i)=>v-plan.fixturePosition[i]))<1.95);
const label = species.displayName + ' sheltered at ' + policy.label;
const settlementName = describeProceduralSettlement({ id: scope.site, biome: stable.canonicalId.split(':')[2], classification })?.name;
assert.ok(settlementName, 'no stock settlement name for this site');

const { chromium, executablePath, identity: browserDependency } = __prestigeInstalledDependency;
const report = { schema: 'mythwrought.installed-regional-stable-controlled-receipt.v1', animalOrigin:'stock-controlled-acceptance-fixture-not-natural', scope, plot: stable, pairSha256: pairPin,
  animalPlanSha256: animalPin, manifestSha256: manifestPin, release, expected, browserDependency, errors: [], elapsed: {}, installed: false };
assertPrestigeQualificationLaunch();
  await mkdir(out);
const profile = resolve(out, 'profile');
const progress = async phase => { report.elapsed[phase] = Math.round(performance.now() - started);
  await writeFile(resolve(out, 'progress.json'), JSON.stringify(report, null, 2) + '\n'); };
const mime = { '.html': 'text/html', '.mjs': 'text/javascript', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css',
  '.webmanifest': 'application/manifest+json', '.gz': 'application/gzip', '.svg': 'image/svg+xml', '.png': 'image/png' };
const server = createServer(async (req, res) => {
  try {
    const path = new URL(req.url, 'http://localhost').pathname;
    if (path === '/preboot') return res.writeHead(200, { 'content-type': 'text/html' }).end('<!doctype html><title>Isolated stock fixture</title>');
    const key = '.' + path;
    if (!Object.hasOwn(assets, key)) throw Error('unsealed path');
    const body = await readFile(path === '/' ? 'index.html' : key);
    if (sha(body) !== assets[key]) throw Error('stale asset');
    res.writeHead(200, { 'content-type': mime[extname(key)] ?? (path === '/' ? 'text/html' : 'application/octet-stream'), 'cache-control': 'no-store' }).end(body);
  } catch { res.writeHead(404).end(); }
});
await new Promise((ok, no) => server.once('error', no).listen(0, '127.0.0.1', ok));
const origin = 'http://127.0.0.1:' + server.address().port;
const stop = () => new Promise(ok => { server.close(ok); server.closeAllConnections(); });
const rosterKey = V8_STORAGE_PREFIX + mobSaveKey(scope.seed);
let context, page, custody;

async function launch(phase) {
  context = await chromium.launchPersistentContext(profile, { executablePath, headless: true, viewport: { width: 932, height: 430 },
    isMobile: true, hasTouch: true, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-crash-reporter'] });
  page = context.pages()[0] ?? await context.newPage();
  page.on('pageerror', e => report.errors.push(e.message));
  page.on('crash', () => report.errors.push('renderer crashed'));
  page.on('dialog', d => d.accept());
  page.setDefaultTimeout(180000);
  await custody.begin(page, phase);
  await armPrestigeQualification(page,origin,scope,expected);
}
async function boot(phase) {
  await context.setOffline(true);
  const response = await page.goto(origin + '/?alpha-preview', { waitUntil: 'domcontentloaded' });
  assert.ok(response.fromServiceWorker() && sha(await response.body())===assets['./']);
  await page.waitForFunction(s => { const t = window.__mythwroughtTest, p = t?.fourBiomeProfile();
    return p?.seed === s.seed && p.generator === s.generator && t.ordinarySettlementStatus().saveLease &&
      document.querySelector('#scene').dataset.mobWriter === 'active'; }, scope);
  const active=await verifyPrestigeQualification(page,scope,expected);
  if (active) (report.prestigeQualification??=[]).push({phase,...active});
  if (await page.locator('#closeHelp').isVisible()) await page.locator('#closeHelp').tap();
}
const inspect = () => page.evaluate(async scope => {
  const [{ inspectCombinedVillagePlacement }, { mountainV8Storage }, { readVillagePlacementSave }, { settlementStageDigest: digest },
    { readOrdinarySettlementIndex, verifyOrdinarySettlementLocation }] = await Promise.all([
    import('/src/civilization/service-placement.mjs'), import('/src/manual-biomes/mountain-v8-isolated-storage.mjs'),
    import('/src/civilization/placement-save-repair.mjs'), import('/src/civilization/combined-settlement-region.mjs'),
    import('/src/civilization/ordinary-settlement-index.mjs')]);
  const t = window.__mythwroughtTest, storage = mountainV8Storage(localStorage);
  const isCurrent = s => { const p = t.fourBiomeProfile(); return p?.seed === scope.seed && p.generator === scope.generator && (!s || s.seed === p.seed); };
  const journal = await inspectCombinedVillagePlacement({ indexedDB, identity: scope, isCurrent, includePaving: true });
  const row = readOrdinarySettlementIndex(storage, scope.seed, scope.generator)?.sites.find(r => r.scope.site === scope.site);
  const verified = Boolean(row) && await verifyOrdinarySettlementLocation(indexedDB, row, isCurrent);
  const image = readVillagePlacementSave(storage, scope.seed, { includePack3: true });
  return { verified, revisions: [journal.receipt?.revision, journal.paving?.revision, journal.revision],
    pair: [journal.placementSha256, journal.pavedStageSha256], faults: t.gpuUploadFaults(),
    banks: Object.fromEntries(await Promise.all(Object.entries(image).map(async ([k, v]) => [k, await digest(JSON.stringify(v))]))) };
}, scope);
const roster = () => page.evaluate(key => JSON.parse(JSON.parse(localStorage.getItem(key)).payload), rosterKey);
const openMenu = async () => {
  if (!await page.locator('#closeHelp').isVisible()) await page.locator('#menu').tap();
  if (await page.locator('#advancedMenu').getAttribute('open') === null) await page.locator('#advancedMenu summary').first().tap();
};
const status = async () => { await openMenu(); await page.locator('#mobStatus').tap(); return page.locator('#mobInfo').textContent(); };
async function walk([x, feet, z]) { // stock walking, steered toward the cell centre
  await page.evaluate(() => document.activeElement?.blur());
  await page.keyboard.down('w');
  try {
    const result = await page.evaluate(([x, feet, z]) => new Promise(done => {
      const t = window.__mythwroughtTest, end = performance.now() + 24000;
      (function sample() {
        const p = t.m5ObservedPose(), dx = x + .5 - p.x, dz = z + .5 - p.z;
        if ((!p.creative && p.onGround && Math.abs(p.feet - feet) < .05 && Math.hypot(dx, dz) < .12) || performance.now() >= end) {
          document.dispatchEvent(new KeyboardEvent('keyup', { key: 'w', code: 'KeyW', bubbles: true })); return done(p); }
        if (Math.hypot(dx, dz) > .085) t.setOrientation(Math.atan2(dx, dz), 0);
        requestAnimationFrame(sample);
      })();
    }), [x, feet, z]);
    assert.ok(result.onGround && !result.creative && Math.abs(result.feet - feet) < .05 && Math.hypot(result.x - x - .5, result.z - z - .5) < .12,
      'stock walk did not reach ' + [x, feet, z]);
    return result;
  } finally { await page.keyboard.up('w'); }
}
const natural = (aim = false) => page.waitForFunction(({ natural, species, aim }) => {
  const t = window.__mythwroughtTest, p = t.m5ObservedPose();
  for (const row of t.mobRoster()) {
    if (row.species !== species) continue;
    const a = t.mobAcceptanceSnapshot(row.id).tracked;
    if (!a?.grounded || a.juvenile || a.homeChunk !== natural.homeChunk || !a.origin?.every((v, i) => v === natural.origin[i])) continue;
    const [x, feet, z] = a.position;
    if (Math.hypot(x - p.x, feet - p.feet, z - p.z) > 1.95) continue;
    if (aim) t.aimAtStagedPoint(x, feet + a.species.body.height * .55, z);
    return { id: a.id, origin: a.origin, homeChunk: a.homeChunk, position: a.position };
  }
  return null;
}, { natural: plan.natural, species: species.id, aim }, { timeout: 35000, polling: 90 }).then(h => h.jsonValue());
const inPen = position => { const r = species.body.radius, cells = [];
  for (let x = Math.floor(position[0] - r); x <= Math.floor(position[0] + r); x++)
    for (let z = Math.floor(position[2] - r); z <= Math.floor(position[2] + r); z++) cells.push(x + ',' + z);
  return cells.every(c => penColumns.has(c)) && Math.abs(position[1] - floorY - 1) <= .025; };

try {
  custody = await startColdCustody(profile, origin);
  report.browserCustody = custody.data;
  await launch('warm');
  await page.goto(origin + '/preboot');
  await page.evaluate(async () => { await navigator.serviceWorker.register('/sw-m5.js', { scope: '/', updateViaCache: 'none' }); });
  await page.waitForFunction(() => navigator.serviceWorker.controller?.state === 'activated');
  assert.deepEqual(await page.evaluate(async () => [localStorage.length, (await indexedDB.databases()).length]), [0, 0], 'fresh profile required');
  assert.ok(await recoverScopedSettlementFixture(page, { identity: scope, placement, paving, expected, name: settlementName }));
  await boot('warm');
  report.installedPair = await inspect();
  assert.deepEqual([report.installedPair.verified, report.installedPair.pair], [true, expected]);
  await progress('installed');
  if(nativeVisual){
    const {observeStableWarmVisual}=await import('./helpers/stock-stable-warm-visual.mjs');
    report.nativePlayerRouteSha256=nativePin;
    if(nativeVisual.compatibility)report.nativeCompatibilitySha256=compatPin;
    if(nativeVisual.priorVisual){
      assert.deepEqual(report.installedPair,nativeVisual.priorVisual.installedPair);
      report.priorVisualReceiptSha256=nativeVisual.compatibility.priorVisualReceiptSha256;
      report.visualReuse={originalSeal:nativeVisual.compatibility.oldSeal,currentSeal:manifestPin,compatibilitySha256:compatPin,originalReport:report.priorVisualReceiptSha256};
      await progress('verifiedPriorVisual');
    }else{
      report.warmVisual=await observeStableWarmVisual({page,...nativeVisual,out,frontDoor:nativeVisual.mossbridge?[6,1,1]:[9,1,1],insidePoint:nativeVisual.mossbridge?[6.5,1,4.5]:[9.5,1,5.5],insideTarget:nativeVisual.mossbridge?[6,1,9]:[9,1,12]});
      report.afterVisual=await inspect();assert.deepEqual(report.afterVisual,report.installedPair);
      await progress('warmVisual');
    }
  }
  // For plain native pairs capture real mounted road-facing geometry, not a synthetic preview.
  if(!explicitScope){
    const [x,y,z]=R.road[0].at;
    await page.evaluate(({x,y,z,ox,oz})=>{const t=window.__mythwroughtTest;t.teleportCave(x,y+1,z,{offsetX:.5,offsetZ:.5});t.setOrientation(Math.atan2(ox+19-x,oz+2-z),0);},{x,y,z,ox:stable.canonicalId==='r1:stable:snow:large:001'?ox+12:stable.canonicalId==='r1:stable:snow:small:005'?ox+13:ox,oz:stable.canonicalId==='r1:stable:snow:small:005'?oz+3:oz});
    await page.waitForFunction(()=>{const t=window.__mythwroughtTest,p=t.m5ObservedPose();return p.onGround&&!p.creative&&t.flightInfo().resident;});
    await page.screenshot({path:resolve(out,'mounted-front.png')});
  }

  // Controlled real actor, actual normal Tame/Stay controls; not a natural spawn or pre-tamed fixture.
  await page.evaluate(({stance:[x,y,z],target:[u,v,w]})=>{const t=window.__mythwroughtTest;t.teleportCave(Math.floor(x),y,Math.floor(z),{offsetX:x-Math.floor(x),offsetZ:z-Math.floor(z)});t.setOrientation(Math.atan2(u-x,w-z),0);},{stance:plan.stance,target:plan.fixturePosition});
  await page.waitForFunction(()=>{const t=window.__mythwroughtTest,p=t.m5ObservedPose();return p.onGround&&!p.creative&&t.flightInfo().resident;});
  if(!explicitScope)await page.screenshot({path:resolve(out,'mounted-pen.png')});
  await openMenu();
  const fixture=await page.evaluate(position=>window.__mythwroughtTest.mobAcceptanceFixture('cow',{freeze:false,preserveCitizens:true,position}),plan.fixturePosition);
  assert.deepEqual(fixture.position,plan.fixturePosition);
  const animal=report.animal={id:fixture.entityId,position:fixture.position};
  assert.ok(animal.id && inPen(animal.position));
  assert.ok(!(await status()).includes(label),'untamed animal counted as sheltered');
  await page.locator('#mobInteract').tap();
  assert.match(await page.locator('#mobInfo').textContent(),/Cow tamed/);
  await page.locator('#mobStay').tap();
  assert.match(await page.locator('#mobInfo').textContent(),/Cow ordered to stay/);
  report.animalInPen={position:animal.position,insideAuthoredPen:inPen(animal.position)};
  report.warmStatus = await status();
  assert.ok(report.warmStatus.includes(label), report.warmStatus);
  report.warmRoster = await roster();
  assert.ok(report.warmRoster.stayingTames.includes(animal.id) && report.warmRoster.tamed.some(([id, owner])=>id===animal.id&&owner==='player'));
  await page.screenshot({path:resolve(out,'sheltered.png')}); await progress('sheltered');

  await openMenu();
  await page.locator('#save').tap();
  await page.getByText('World edits verified and saved', { exact: true }).waitFor();
  report.settingsSave = 'World edits verified and saved';
  report.saved = await inspect();
  await retireSavedTab(page, origin);
  await context.close(); context = null;
  await custody.closed('warm');
  await stop();
  await assert.rejects(fetch(origin, { signal: AbortSignal.timeout(4000) }), e => e.cause?.code === 'ECONNREFUSED');
  report.originClosed = 'ECONNREFUSED';
  await progress('saved');

  await launch('cold');
  await boot('cold');
  report.cold = await inspect();
  assert.deepEqual(report.cold, report.saved);
  const coldRoster = await roster();
  assert.deepEqual([coldRoster.stayingTames, coldRoster.tamed], [report.warmRoster.stayingTames, report.warmRoster.tamed]);
  await page.evaluate(([x,y,z])=>window.__mythwroughtTest.teleportCave(Math.floor(x),y,Math.floor(z),{offsetX:x-Math.floor(x),offsetZ:z-Math.floor(z)}),plan.stance);
  await page.waitForFunction(() => { const t = window.__mythwroughtTest, p = t.m5ObservedPose(); return p.onGround && !p.creative && t.flightInfo().resident; });
  const restored = await page.waitForFunction(id => window.__mythwroughtTest.mobAcceptanceSnapshot(id).tracked, animal.id).then(h => h.jsonValue()); assert.deepEqual(restored.position,animal.position,'same owned animal in exact pen after cold');
  report.coldAnimal = { position: restored.position, insideAuthoredPen: inPen(restored.position) };
  assert.ok(report.coldAnimal.insideAuthoredPen);
  await page.evaluate(([x, feet, z]) => window.__mythwroughtTest.aimAtStagedPoint(x, feet + .65, z), restored.position);
  report.coldStatus = await status();
  assert.ok(report.coldStatus.includes(label), report.coldStatus);
  // The browser context may lose the offline DOM flag after a CDP/network transition.
  // Keep the origin physically stopped and explicitly reassert the same network state on this page.
  // This never bypasses the cold service-worker, save, ownership or actual offline assertion.
  if(await page.evaluate(() => navigator.onLine)){
    const network=await context.newCDPSession(page);
    await network.send('Network.enable');
    await network.send('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0});
    await page.waitForFunction(()=>navigator.onLine===false,null,{timeout:5000});
    report.offlinePageReasserted=true;
  }
  assert.equal(await page.evaluate(() => navigator.onLine), false);
  await page.screenshot({path:resolve(out,'cold-sheltered.png')}); await context.close(); context = null;
  await custody.closed('cold');
  assert.deepEqual(report.errors, []);
  report.installed = true;
  await progress('cold');
} catch (error) {
  report.failure = String(error);
  if (page && !page.isClosed()) await page.screenshot({ path: resolve(out, 'failure.png'), timeout: 6000 }).catch(() => {});
  throw error;
} finally {
  await context?.close();
  if (server.listening) await stop();
  await writeFile(resolve(out, 'report.json'), JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
}
