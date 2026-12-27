// Run in the private candidate tree with KEY PAIR.json MANIFEST_SHA256 NEW_OUTPUT [--preflight].
// Visit each principal room using the game player. The checked full course is independent of the short walk.
import { lighthouseExterior } from './helpers/lane07-exterior.mjs';
import { markers } from '../tools/civilization/lane07-originals.mjs';
import { inspectUnstaffedSource } from '../tools/civilization/lane07-unstaffed-source.mjs';
import { resolveHearthCell } from '../src/civilization/hearth-materializer.mjs';
import { BLOCK } from '../src/voxel.mjs';
import { tradePlacementTransform } from '../src/civilization/trade-materializer.mjs';
import assert from 'node:assert/strict';
import { RENDER_PREF } from '../src/render-budget.mjs';
import { createHash } from 'node:crypto';
import { createServer } from 'node:http';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, extname, resolve } from 'node:path';
import { buildStageCacheManifest } from '../scripts/ci/build-stage-cache-manifest.mjs';
import { physicalRegionAt } from '../src/world-height.mjs';
import { saveFingerprint } from '../src/persistence.mjs';
import { VILLAGE_ROAD_PAVING_ID } from '../src/civilization/village-road.mjs';
import { openOrdinaryDesertProduction } from '../src/civilization/ordinary-desert-production.mjs';
import { villagePlacementStageScope, openVillagePlacementStage, consecutiveVillageRoadStages } from '../src/civilization/placement-stage.mjs';
import { describeProceduralSettlement } from '../src/civilization/settlement-identity.mjs';
import { ordinaryTheaterBrowserDependency } from '../tools/civilization/ordinary-theater-browser-dependency.mjs';
import { recoverScopedSettlementFixture } from './helpers/civ-reviewed-offline-stage.mjs';
import { startColdCustody, retireSavedTab, readDocumentHistory } from './helpers/civ-prestige-cold-custody-observed.mjs';
import { readOrdinaryPlacementReceipts } from './helpers/civ-ordinary-service-ledger.mjs';
import { visualFrameHandoff } from './helpers/civ-prestige-visual-handoff.mjs';
import { aimStockVoxel, walkStockStopBatch } from './helpers/aetherwilds-stock-walk.mjs';

const [key, pairPath, manifestSha256, out, mode, ...extra] = process.argv.slice(2);
assert(out && !extra.length && (!mode || mode === '--preflight'), 'Pass KEY PAIR.json MANIFEST_SHA256 NEW_OUTPUT [--preflight]');
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const hash = object => sha(JSON.stringify(object));
const raw = await readFile(pairPath), { placement, paving } = JSON.parse(raw);
const scope = villagePlacementStageScope(placement), pairSha256 = sha(raw);
assert(scope && consecutiveVillageRoadStages(placement, paving, scope));
const final = openVillagePlacementStage(paving, scope).stage;
assert.equal(final.plots.length, 1);
const [plot] = final.plots, expected = [sha(placement), sha(paving)];
const spec = markers.find(row => row.key === key);
assert(spec);
assert.deepEqual([plot.canonicalId, plot.sourceVersion, plot.turns], [spec.canonicalId, spec.sourceVersion, spec.turns]);
const nativeBytes = await readFile(resolve(dirname(pairPath), 'native-report.json'));
const native = JSON.parse(nativeBytes);
assert(native.ok && native.saveUnchanged && native.admitted === false);
assert.equal(native.pairSha256, pairSha256);
assert.equal(native.source.placementContractSha256, spec.placementContractSha256);
assert.deepEqual([native.scope, native.plot, native.road], [scope, plot, final.road]);
assert.deepEqual([native.placementSha256, native.pavingSha256], expected);
const identity = describeProceduralSettlement(native.site);
assert(identity?.id === scope.site && identity.classification === (spec.settlement ?? 'village') && identity.biome === spec.biome);
const manifest = await readFile('nonblock-stage-assets.json');
assert.equal(sha(manifest), manifestSha256);
assert.deepEqual(await buildStageCacheManifest(process.cwd()), JSON.parse(manifest));
const { assets } = JSON.parse(manifest);
const { catalog, buildHearthsDoorSuccessor } = await openOrdinaryDesertProduction({ assets: new URL('http://localhost/'),
  fetcher: async url => new Response(await readFile('assets/civilization/' + new URL(url).pathname.slice(1))) });
const entry = catalog.get(plot.canonicalId);
assert(entry?.category === 'lighthouse' && entry.sourceVersion === plot.sourceVersion && entry.settlements.includes(identity.classification));
assert.equal(hash(entry.placement), spec.placementContractSha256);
const source = await catalog.loadBlueprint(plot.canonicalId, { settlement: identity.classification, version: plot.sourceVersion });
assert.equal(hash(source), plot.sourceVersion);
const at = tradePlacementTransform(spec, plot);
const center = cell => cell.map((value, i) => i === 1 ? value : value + .5);
const access = inspectUnstaffedSource(spec,source);
const overlay = buildHearthsDoorSuccessor(source);
const sourceReport = JSON.parse(await readFile(resolve(dirname(pairPath),'source.json')));
assert.equal(hash(overlay),sourceReport.overlaySha256);
assert(!overlay.doors.length && overlay.staticPlacements.length===source.placements.length);
const bytes=await readFile(resolve(dirname(pairPath),'course.json'));
const route=JSON.parse(bytes);
assert.equal(route.pairSha256,pairSha256);
assert.equal(route.nativeReportSha256,sha(nativeBytes));
assert(route.forward.ok && route.reverse.ok && route.forward.reached===route.course.length && route.reverse.reached===route.course.length);
assert.deepEqual(route.stops.map(s=>s.room),access.rooms);
assert.deepEqual(route.plot,plot);
const rows=overlay.staticPlacements.map(cell=>{
  const {asset,role}=cell, point=at(cell.at);
  if(asset.startsWith('live:')){
    const id=BLOCK[asset.slice(5).toUpperCase()];
    assert(Number.isInteger(id)&&id>0);
    return {at:point,role,kind:0,value:id};
  }
  const shape=resolveHearthCell(cell), a=shape.orientation;
  const value=shape.sourcePack===3?[asset,a]:shape.sourcePack===5?[asset,a,shape.variant,point]:
    shape.sourcePack===2?shape.numericId:[asset,shape.numericId,a];
  return {at:point,role,kind:shape.sourcePack,value};
});
const candidate=await lighthouseExterior(paving,plot,key,source);
const physicalKeys=[...new Set(rows.map(r=>physicalRegionAt(...r.at).key))].sort();
const viewport = { width: 800, height: 420 };
const report = { schema: 'mythwrought.lane07-public-access.v1', canonicalId: plot.canonicalId, sourceVersion: plot.sourceVersion,
  scope, identity, plot, source: spec, nativeReportSha256: sha(nativeBytes), pairSha256, manifestSha256, expected, access,
  physicalKeys, courseSha256:sha(bytes), overlaySha256:hash(overlay), sourceCells:rows.length, viewport, node: process.version,
  runnerSha256: sha(await readFile(new URL(import.meta.url))), exteriorHelperSha256:sha(await readFile(new URL('./helpers/lane07-exterior.mjs',import.meta.url))),
  playerTravel: 'Stock movement through the entry. Grounded test positions in each room. Independent stock physics in both directions.',
  elapsed: {}, images: {}, errors: [], candidateOnly: true, verified: false, admitted: false };
if (mode) { console.log(key,'checked',report.sourceCells,physicalKeys.length); process.exit(0); }

const { chromium, executablePath, identity: dependency } = ordinaryTheaterBrowserDependency({
  env: { CHROMIUM_EXECUTABLE_PATH: process.env.CHROMIUM_EXECUTABLE_PATH || '/usr/bin/chromium' },
});
report.browserDependency = dependency;
await mkdir(out);
const path = name => resolve(out, name), profile = path('profile'), start = performance.now();
const progress = async phase => {
  report.elapsed[phase] = Math.round(performance.now() - start);
  await writeFile(path('progress.json'), JSON.stringify(report, null, 2) + '\n');
  console.log(key, phase, report.elapsed[phase]);
};
const mime = { '.html': 'text/html', '.mjs': 'text/javascript', '.js': 'text/javascript', '.json': 'application/json',
  '.css': 'text/css', '.webmanifest': 'application/manifest+json', '.gz': 'application/gzip', '.svg': 'image/svg+xml', '.png': 'image/png' };
const server = createServer(async (req, res) => {
  try {
    const pathname = new URL(req.url, 'http://localhost').pathname;
    if (pathname === '/preboot') return res.writeHead(200, { 'content-type': 'text/html' }).end('<title>Lighthouse access check</title>');
    const asset = '.' + pathname;
    if (!Object.hasOwn(assets, asset)) throw Error('Unsealed asset');
    const body = await readFile(pathname === '/' ? 'index.html' : asset);
    assert.equal(sha(body), assets[asset]);
    res.writeHead(200, { 'content-type': mime[extname(asset)] ?? (pathname === '/' ? 'text/html' : 'application/octet-stream'),
      'cache-control': 'no-store' }).end(body);
  } catch { res.writeHead(404).end(); }
});
await new Promise((ok, no) => server.once('error', no).listen(0, '127.0.0.1', ok));
const origin = 'http://127.0.0.1:' + server.address().port;
const stop = () => new Promise(ok => { server.close(ok); server.closeAllConnections(); });
let context, page, custody;
const wait = (fn, arg, timeout = 180000) => page.waitForFunction(fn, arg, { timeout, polling: 100 }).then(h => h.jsonValue());
async function launch(label) {
  context = await chromium.launchPersistentContext(profile, { executablePath, headless: true, viewport, deviceScaleFactor: .5, isMobile: true, hasTouch: true,
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-crash-reporter'] });
  report.chromium = context.browser()?.version();
  page = context.pages()[0] ?? await context.newPage();
  page.on('pageerror', error => report.errors.push(error.message));
  page.on('crash', () => report.errors.push('Renderer crashed'));
  page.setDefaultTimeout(240000);
  await custody.begin(page, label);
}
async function boot() {
  await context.setOffline(true);
  custody.observeNavigation(origin + '/?alpha-preview');
  const response = await page.goto(origin + '/?alpha-preview', { waitUntil: 'domcontentloaded' });
  assert(response.fromServiceWorker());
  assert.equal(sha(await response.body()), assets['./']);
  await wait(s => {
    const t = window.__mythwroughtTest, p = t?.fourBiomeProfile();
    return p?.seed === s.seed && p.generator === s.generator && t.ordinarySettlementStatus().saveLease;
  }, scope);
  if (await page.locator('#closeHelp').isVisible()) await page.locator('#closeHelp').tap();
}
async function stand(cell) {
  await page.evaluate(point => window.__mythwroughtTest.teleportCave(...point), cell);
  return wait(([x, y, z]) => {
    const t = window.__mythwroughtTest, p = t.m5ObservedPose();
    return t.flightInfo().resident && p.onGround && !p.creative && Math.hypot(p.x - x, p.z - z) < .1 && Math.abs(p.feet - y) < .025 && p;
  }, center(cell), 90000);
}
async function readOwners() {
  const receipt = await readOrdinaryPlacementReceipts(page, scope);
  assert.deepEqual(receipt, { placementSha256: expected[0], pavedStageSha256: expected[1], plots: [plot] });
  const image = await page.evaluate(async ({ scope, roads, rows, options }) => {
    const { mountainV8Storage } = await import('/src/manual-biomes/mountain-v8-isolated-storage.mjs');
    const { readVillagePlacementSave } = await import('/src/civilization/placement-save-repair.mjs');
    const t = window.__mythwroughtTest;
    return { banks: readVillagePlacementSave(mountainV8Storage(localStorage), scope.seed, options),
      roads: roads.map(at => t.block(...at)), cells: rows.map(({at,kind})=>{
        if(kind===3){const c=t.pack3Block(...at);return c && [c.asset,c.yaw];}
        if(kind===5){const c=t.pack5Block(...at);return c && [c.symbolicId,c.rotation,c.variant,c.anchor];}
        if(!kind || kind===2)return t.block(...at);
        const c=t.manual14Block(...at);
        return c && [c.asset,c.numericId,c.orientation];
      }), faults: t.gpuUploadFaults() };
  }, { scope, roads: final.road.map(r => r.at), rows, options: {
    includePack3: Object.hasOwn(final.staged, 'pack3'), includeConstructionFence: Object.hasOwn(final.staged, 'constructionFence'),
  } });
  assert.deepEqual(image.roads, final.road.map(() => VILLAGE_ROAD_PAVING_ID));
  for(const [i,row] of rows.entries()) assert.deepEqual(image.cells[i],row.value,'Source changed at '+row.at);
  assert.deepEqual(image.faults, []);
  // Reopening can reorder the base world's edit list. Compare active terrain and every sidecar. Settings Save rotates the previous-good terrain backup.
  const canonical = banks => {
    const [primary, integrity] = banks.base, base = JSON.parse(primary);
    assert.deepEqual(JSON.parse(integrity), { version: 1, seed: scope.seed, checksum: saveFingerprint(primary), raw: primary });
    base.edits.sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2] || a[3] - b[3]);
    return { ...banks, base: [base] };
  };
  const banks = canonical(image.banks);
  assert.deepEqual(banks, canonical(final.staged));
  return { receipt, banks: Object.fromEntries(Object.entries(banks).map(([k, v]) => [k, hash(v)])),
    roads: image.roads, cells:image.cells.length, occupancySha256:hash(image.cells) };
}
async function picture(name) {
  const bytes = await page.screenshot({ scale: 'css', path: path(name + '.png') });
  report.images[name] = sha(bytes);
}

async function frontView() {
  const pose = await stand(candidate.point), target = candidate.target;
  await aimStockVoxel(page, target);
  await page.evaluate(() => window.__mythwroughtTest.startCivVisualWitness());
  try {
    let witness,priorFrame=await page.evaluate(()=>Number(document.querySelector('#scene').dataset.renderedFrames));
    assert(Number.isSafeInteger(priorFrame)&&priorFrame>=0);
    let consecutive=0,previous=-1;
    for (const until = Date.now() + 135000; Date.now() < until; await page.waitForTimeout(150)) {
      const frame = await page.evaluate(() => window.__mythwroughtTest.civVisualWitnessFrame());
      if(!frame || frame.frame===previous)continue;
      previous=frame.frame;
      witness = visualFrameHandoff(rows, frame, { target: target.map(v => v + .5),priorFrame });
      consecutive=witness.ready?consecutive+1:0;
      if (consecutive>=3) break;
    }
    report.front = { candidate, pose, target, witness, consecutive, priorFrame };
    assert(consecutive>=3, JSON.stringify(witness));
    await picture('front');
  } finally { await page.evaluate(() => window.__mythwroughtTest.stopCivVisualWitness()); }
}
async function enter() {
  const end=route.insideIndex, target=route.entrance.at;
  assert.deepEqual(target,at(spec.entrance));
  const steps=route.course.slice(end-2,end+1).map(({x,feet,z})=>[x+.5,feet,z+.5]);
  assert.equal(steps.length,3);
  const [gx,gy,gz]=target;
  assert(steps[0][2]<gz && steps.at(-1)[2]>gz+1 && Math.abs(steps[0][0]-gx-.5)<.2);
  const a=steps[0],start=await stand([Math.floor(a[0]),a[1],Math.floor(a[2])]);
  const walk=await walkStockStopBatch(page,steps.slice(1),0,50000,true);
  assert.equal(walk.completed.length,2,JSON.stringify(walk));
  return {start,steps,completed:walk.completed};
}
async function visit(stop,name) {
  const room=source.rooms.find(r=>r.id===stop.room);
  assert.deepEqual(at(stop.local),stop.at);
  assert(stop.local.every((n,i)=>n>=room.min[i]&&n<room.max[i]));
  const pose=await stand(stop.at);
  const target=rows.filter(c=>c.role==='furnishing').sort((a,b)=>{
    const score=c=>Math.hypot(c.at[0]-stop.at[0],c.at[2]-stop.at[2]);
    return score(a)-score(b);
  })[0].at;
  await aimStockVoxel(page,target);
  await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
  await picture(name);
  return {room:stop.room,at:stop.at,pose,target,image:name};
}

try {
  custody = await startColdCustody(profile, origin);
  report.browserCustody = custody.data;
  await launch('warm');
  custody.observeNavigation(origin + '/preboot');
  await page.goto(origin + '/preboot');
  await page.evaluate(key => localStorage.setItem(key, 'economy'), RENDER_PREF);
  report.renderPreset = 'economy';
  report.deviceScaleFactor = .5;
  await page.evaluate(async () => { await navigator.serviceWorker.register('/sw-m5.js', { scope: '/', updateViaCache: 'none' }); });
  await page.waitForFunction(() => navigator.serviceWorker.controller?.state === 'activated');
  assert(await recoverScopedSettlementFixture(page, { identity: scope, placement, paving, expected, name: identity.name }));
  await progress('mounted');
  await boot();
  report.before = await readOwners();
  await progress('warm');
  await frontView();
  await progress('front');

  report.entry=await enter();
  await progress('entered');
  report.rooms=[];
  for(const [i,stop] of route.stops.entries()) report.rooms.push(await visit(stop,'room-'+(i+1)));
  await progress('rooms');
  await page.locator('#menu').tap();
  if (await page.locator('#advancedMenu').getAttribute('open') === null) await page.locator('#advancedMenu summary').first().tap();
  await page.locator('#save').tap();
  report.settingsSave = 'World edits verified and saved';
  await page.getByText(report.settingsSave, { exact: true }).waitFor({ timeout: 45000 });
  await picture('settings-save');
  report.saved = await readOwners();
  assert.deepEqual(report.saved, report.before);
  await retireSavedTab(page, origin);
  await context.close();
  context = null;
  await custody.closed('warm');
  await stop();
  await assert.rejects(fetch(origin, { signal: AbortSignal.timeout(4000) }), e => e.cause?.code === 'ECONNREFUSED');
  report.originClosed = 'ECONNREFUSED';
  await progress('saved');

  await launch('cold');
  await boot();
  report.cold = await readOwners();
  assert.deepEqual(report.cold,report.saved);
  report.coldRoom=await visit(route.stops.at(-1),'cold-interior');
  report.coldEntry=await enter();
  await aimStockVoxel(page,at([spec.entrance[0],2,spec.entrance[2]+5]));
  await picture('cold-entry');
  report.graphics = await page.evaluate(() => {
    const t = window.__mythwroughtTest, { glError, contextLost } = t.mobAcceptanceSnapshot();
    return { glError, contextLost, faults: t.gpuUploadFaults() };
  });
  assert.deepEqual(report.graphics, { glError: 0, contextLost: false, faults: [] });
  await context.close();
  context = null;
  await custody.closed('cold');
  const documentHistory = await readDocumentHistory(profile, custody.data);
  await writeFile(path('cold-audit.json'), JSON.stringify({ documentHistory, sessions: custody.data.launches[1].sessions,
    launcherSha256: custody.data.launcherSha256 }, null, 2) + '\n', { flag: 'wx' });
  assert.deepEqual(report.errors, []);
  report.verified = true;
  await progress('cold');
} catch (error) {
  report.error = error.stack ?? String(error);
  if (page && !page.isClosed()) {
    report.diagnostic = await page.evaluate(({site, key}) => {
      const t = window.__mythwroughtTest;
      return { pose: t?.m5ObservedPose(), settlement: t?.ordinarySettlementStatus(),
        flight: t?.flightInfo(), status: document.querySelector('#status')?.textContent,
        actions: Array.from(document.querySelectorAll('button')).filter(b => b.offsetWidth).map(b => b.textContent) };
    }, {site:scope.site, key}).catch(() => null);
    await page.screenshot({ path: path('failure.png'), timeout: 6000 }).catch(() => {});
  }
  throw error;
} finally {
  await context?.close();
  if (server.listening) await stop();
  await writeFile(path('report.json'), JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
}
