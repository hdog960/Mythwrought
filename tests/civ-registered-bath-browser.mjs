const __prestigeInstalledDependency=installedBrowserDependency({requireFromLauncher:createRequire(import.meta.url)});
import { installedBrowserDependency } from '../tools/civilization/ordinary-theater-browser-dependency.mjs';
// One real visit to a registered staffed bathhouse, in a detached build that its owner has already prepared. It approves nothing.
//   CHROMIUM_EXECUTABLE_PATH=... node tests/civ-registered-bath-browser.mjs MANIFEST_SHA256 PAIR NATIVE_REPORT NEW_OUTPUT
// Run it from the root of that build. The pair must already hold the native placement and road. The visitor walks in from the paved road along authored
// floor and uses the bathing court while the grounded attendant is on duty. After the normal Settings Save the server stops, and a separate offline
// browser start must recover the same attendant, visit and world. Any registered bath runs at its own settlement class, biome and turn.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createServer } from 'node:http';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { extname, resolve } from 'node:path';
import { recoverScopedSettlementFixture } from './helpers/civ-reviewed-offline-stage.mjs';
import { startColdCustody, retireSavedTab } from './helpers/civ-prestige-cold-custody.mjs';
import { walkStockStopBatch } from './helpers/aetherwilds-stock-walk.mjs';
import { readOrdinaryPlacementReceipts } from './helpers/civ-ordinary-service-ledger.mjs';
import { visualFrameHandoff } from './helpers/civ-prestige-visual-handoff.mjs';
import { describeProceduralSettlement, settlementLandmarkId } from '../src/civilization/settlement-identity.mjs';
import { openVillagePlacementStage, consecutiveVillageRoadStages } from '../src/civilization/placement-stage.mjs';
import { saveFingerprint } from '../src/persistence.mjs';
import { openOrdinaryDesertProduction } from '../src/civilization/ordinary-desert-production.mjs';
import { inspectVillageWorkplaces } from '../src/civilization/desert-village-workplaces.mjs';
import { tradePlacementTransform } from '../src/civilization/trade-materializer.mjs';
import { inspectSavedVillageStage } from '../tools/civilization/village-plot-replay.mjs';
import { registeredBathFor } from '../tools/civilization/reviewed-registered-bath-job.mjs';
import { collides } from '../src/voxel.mjs';

const [seal, pairPath, nativePath, out] = process.argv.slice(2);
assert.ok(/^[a-f0-9]{64}$/.test(seal ?? '') && pairPath && nativePath && out, 'Pass MANIFEST_SHA256 PAIR NATIVE_REPORT NEW_OUTPUT');
const sha = value => createHash('sha256').update(value).digest('hex'), hash = value => sha(JSON.stringify(value));
const read = path => readFile(new URL(path, new URL('../', import.meta.url)));
const raw = await readFile(pairPath), pair = JSON.parse(raw), summary = JSON.parse(await readFile(nativePath)), [native] = summary.results, a = native.accepted;
const role = registeredBathFor(native), { scope } = a.publicApproachCourse, { placement, paving } = pair;
assert.ok(role && native.state === 'native-placement' && summary.saveUnchanged && !summary.productionQualified, 'Expected one accepted native placement of a registered bath');
const placementSha256 = sha(placement), pavingSha256 = sha(paving), final = openVillagePlacementStage(paving, scope).stage, [plot] = final.plots;
const classification = role.settlement ?? 'village', turns = role.turns ?? 0, place = tradePlacementTransform(role, plot), centre = cell => { const [x, y, z] = place(cell); return [x + .5, y, z + .5]; };
assert.deepEqual([plot.canonicalId, plot.sourceVersion, plot.turns, summary.site.classification], [role.canonicalId, role.sourceVersion, turns, classification]);
assert.ok(consecutiveVillageRoadStages(placement, paving, scope));
assert.equal((await inspectSavedVillageStage(paving, world => inspectVillageWorkplaces(world, [plot], [role]), { allowCompactPack1: true })).length, 1, 'The stock owner refuses this workplace');
const manifest = await read('nonblock-stage-assets.json'), { assets } = JSON.parse(manifest);
assert.equal(sha(manifest), seal);
assert.equal(sha(await read('src/main.mjs')), assets['./src/main.mjs']);
const stock = await openOrdinaryDesertProduction({ assets: new URL('http://localhost/'), fetcher: async path => new Response(await read('assets/civilization/' + new URL(path).pathname.slice(1))) });
const entry = stock.catalog.get(role.canonicalId);
assert.ok(entry.settlements.includes(classification) && entry.sourceVersion === role.sourceVersion && hash(entry.placement) === a.publicApproachCourse.contractSha256);

// The visitor's own way in: authored floor only, from inside the door to the attendant's public cell.
const bp = await stock.catalog.loadBlueprint(role.canonicalId, { settlement: classification, version: role.sourceVersion });
const walkable = new Set(bp.walkable.map(String)), blocked = new Set(bp.placements.map(p => String(p.at))), [{ at: door, facing }] = entry.placement.entrances;
assert.equal(facing, 'north');
const first = [door[0], door[1], door[2] + 1], queue = [[first]], seen = new Set([String(first)]);
let local;
while (queue.length && !local) {
  const path = queue.shift(), [x, y, z] = path.at(-1);
  if (String(path.at(-1)) === String(role.publicCell)) local = path;
  for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const next = [x + dx, y, z + dz], key = String(next);
    if (seen.has(key) || !walkable.has(key) || blocked.has(key) || blocked.has(String([next[0], y + 1, next[2]]))) continue;
    seen.add(key); queue.push([...path, next]);
  }
}
assert.ok(local, 'No source-authored visitor path');
const publicStop = centre(role.publicCell), approach = a.publicApproachCourse.winner.course.map(({ x, feet, z }) => [x + .5, feet, z + .5]), startRoad = approach[0];
const biome = role.canonicalId.split(':')[2], name = describeProceduralSettlement({ id: scope.site, classification, biome }).name;
const workerId = scope.site + ':' + role.key + ':bath-attendant', visitId = settlementLandmarkId(scope.site, role.key);
const savedKey = 'mythwrought-civ-' + scope.site + ':' + role.key + '-workday-v1:' + scope.seed;
const facadeSeat = await inspectSavedVillageStage(paving, world => {
  for (const back of [16, 20, 24, 12]) for (const side of [0, -3, 3, -6, 6]) {
    const [x, , z] = place([door[0] + side, 0, -back]);
    for (let y = plot.origin[1] + 15; y >= plot.origin[1] - 15; y--) if (!collides(world, x + .5, y + .01, z + .5) && collides(world, x + .5, y - .04, z + .5)) return [x, y, z];
  }
  return null;
}, { allowCompactPack1: true });
assert.ok(facadeSeat, 'No standing place in front of the building');

const started = performance.now(), report = { source: role.canonicalId, sourceVersion: role.sourceVersion, scope, plot, manifestSha256: seal, pairSha256: sha(raw),
  candidateOnly: true, admitted: false, errors: [], steps: [], expectedVisitor: publicStop };
await mkdir(out);
const path = file => resolve(out, file), profile = path('profile');
const note = async phase => { report.phase = phase; report.steps.push({ phase, elapsedMs: Math.round(performance.now() - started) }); console.log(phase); await writeFile(path('progress.json'), JSON.stringify(report, null, 2)); };
const mime = { '.mjs': 'text/javascript', '.js': 'text/javascript', '.html': 'text/html', '.json': 'application/json', '.png': 'image/png', '.css': 'text/css', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.gz': 'application/gzip' };
const server = createServer(async (request, response) => {
  try {
    const url = new URL(request.url, 'http://localhost').pathname;
    if (url === '/preboot') return response.writeHead(200, { 'content-type': 'text/html' }).end('<title>Exact local bath custody</title>');
    const key = '.' + url;
    if (!Object.hasOwn(assets, key)) throw Error('unsealed');
    const body = await read(url === '/' ? 'index.html' : key);
    assert.equal(sha(body), assets[key]);
    response.writeHead(200, { 'content-type': mime[extname(url)] ?? (url === '/' ? 'text/html' : 'application/octet-stream'), 'cache-control': 'no-store' }).end(body);
  } catch { response.writeHead(404).end(); }
});
await new Promise((ready, failed) => server.once('error', failed).listen(0, '127.0.0.1', ready));
const origin = 'http://127.0.0.1:' + server.address().port, stop = () => new Promise(done => { server.close(done); server.closeAllConnections(); });
const { chromium } = __prestigeInstalledDependency, custody = await startColdCustody(profile, origin);
report.custody = custody.data;
let context, page;
async function launch(label) {
  context = await chromium.launchPersistentContext(profile, { executablePath: process.env.CHROMIUM_EXECUTABLE_PATH, args: process.env.CHROMIUM_ARGS?.split(' ') ?? ['--enable-gpu', '--disable-crash-reporter'],
    headless: true, viewport: { width: 932, height: 520 }, isMobile: true, hasTouch: true });
  page = context.pages()[0] ?? await context.newPage();
  page.setDefaultTimeout(120000);
  page.on('pageerror', error => report.errors.push(error.message));
  await custody.begin(page, label);
}
const close = async label => { await retireSavedTab(page, origin); await context.close(); context = null; await custody.closed(label); };
const wait = (test, arg, timeout = 240000) => page.waitForFunction(test, arg, { timeout, polling: 90 }).then(handle => handle.jsonValue());
async function boot() {
  await context.setOffline(true);
  const response = await page.goto(origin + '/?alpha-preview', { waitUntil: 'domcontentloaded' });
  assert.ok(response?.fromServiceWorker());
  assert.equal(sha(await response.body()), assets['./']);
  await wait(({ seed, generator }) => { const t = window.__mythwroughtTest, p = t?.fourBiomeProfile(); return p?.seed === seed && p.generator === generator && t.ordinarySettlementStatus().saveLease; }, scope);
  if (await page.locator('#closeHelp').isVisible()) await page.locator('#closeHelp').tap();
}
async function owners() {
  const receipt = await readOrdinaryPlacementReceipts(page, scope);
  assert.deepEqual(receipt, { placementSha256, pavedStageSha256: pavingSha256, plots: final.plots });
  const now = await page.evaluate(async ({ seed, road }) => {
    const { readVillagePlacementSave } = await import('/src/civilization/placement-save-repair.mjs'), { mountainV8Storage } = await import('/src/manual-biomes/mountain-v8-isolated-storage.mjs');
    return { banks: readVillagePlacementSave(mountainV8Storage(localStorage), seed, { includePack3: true }), road: road.map(at => window.__mythwroughtTest.block(...at)) };
  }, { seed: scope.seed, road: final.road.map(cell => cell.at) });
  assert.deepEqual(now.road, final.road.map(() => 71));
  for (const bank of Object.keys(final.staged)) assert.deepEqual(now.banks[bank], final.staged[bank]);
  return { receipt, road: now.road, banks: Object.fromEntries(Object.entries(now.banks).map(([bank, value]) => [bank, hash(value)])) };
}
const persisted = () => page.evaluate(async ({ savedKey, seed, visitId }) => {
  const [{ mountainV8Storage }, { NAVIGATION_LANDMARK_STORAGE_PREFIX }] = await Promise.all([import('/src/manual-biomes/mountain-v8-isolated-storage.mjs'), import('/src/navigation00/navigation-observation-catalog.mjs')]);
  const storage = mountainV8Storage(localStorage);
  return { workday: storage.getItem(savedKey), landmark: JSON.parse(storage.getItem(NAVIGATION_LANDMARK_STORAGE_PREFIX + seed) ?? 'null')?.marks?.find(mark => mark.id === visitId) ?? null };
}, { savedKey, seed: scope.seed, visitId });
const health = () => page.evaluate(() => window.__mythwroughtTest.mobAcceptanceSnapshot().health);
const shot = async file => sha(await page.locator('#scene').screenshot({ path: path(file) }));

try {
  await launch('warm');
  await page.goto(origin + '/preboot');
  await page.evaluate(async () => { await navigator.serviceWorker.register('/sw-m5.js', { scope: '/', updateViaCache: 'none' }); });
  await wait(() => navigator.serviceWorker.controller?.state === 'activated');
  assert.ok(await recoverScopedSettlementFixture(page, { identity: scope, placement, paving, expected: [placementSha256, pavingSha256], name }));
  await boot();
  report.warmOwners = await owners();
  await note('exact site banks and road loaded');

  const face = place([door[0], door[1] + 4, door[2] + 1]), target = face.map(value => value + .5);
  await page.evaluate(({ seat, face }) => { const t = window.__mythwroughtTest; t.teleportCave(...seat); t.aimAt(...face); t.startCivVisualWitness(); }, { seat: facadeSeat, face });
  const expectedRows = bp.placements.map(p => ({ at: place(p.at) })), end = Date.now() + 90000;
  let witness;
  while (Date.now() < end) {
    const frame = await page.evaluate(() => window.__mythwroughtTest.civVisualWitnessFrame());
    if (frame) { witness = visualFrameHandoff(expectedRows, frame, { target, priorFrame: 0 }); if (witness.expected?.length && witness.healthy && !witness.missing.length && !witness.pending.length && !witness.notDrawn.length) break; }
    await new Promise(done => setTimeout(done, 150));
  }
  report.facadeWitness = witness;
  await page.evaluate(() => window.__mythwroughtTest.stopCivVisualWitness());
  report.facade = await shot('facade.png');
  report.facadeSeat = facadeSeat;
  await note('original facade captured with actual renderer owner witness');

  const seat = [Math.floor(startRoad[0]), Math.ceil(startRoad[1]), Math.floor(startRoad[2])];
  await page.evaluate(at => window.__mythwroughtTest.teleportCave(...at), seat);
  await wait(([x, y, z]) => { const t = window.__mythwroughtTest, p = t.m5ObservedPose(); return t.flightInfo().resident && p.onGround && !p.creative && Math.abs(p.feet - y) < .025 && Math.hypot(p.x - x, p.z - z) < .14 && p; }, startRoad);
  const bath = page.getByRole('button', { name: 'Use the bathing court', exact: true });
  assert.ok(!await bath.isVisible(), 'The service may not open on the road');
  report.health = { road: await health() };
  // Every change in the attendant's own day, as the game reports it, until the visit is saved.
  await page.evaluate(site => { const rows = window.__bathDuty = []; let last; window.__bathDutyTimer = setInterval(() => { const w = window.__mythwroughtTest.ordinaryVillageWorkday('bath-attendant', site);
    if (w?.actor && w.intent !== last) { last = w.intent; rows.push({ intent: w.intent, state: w.actor.state, grounded: w.actor.grounded, position: w.actor.position }); } }, 200); }, scope.site);
  await page.evaluate(at => window.__mythwroughtTest.aimAt(...at), place([Math.min(door[0] + 8, role.extents.x - 2), 4, door[2]]));
  const frame = await page.locator('#scene').getAttribute('data-rendered-frames');
  await wait(old => Number(document.querySelector('#scene')?.dataset.renderedFrames) > Number(old) + 7, frame);
  report.exterior = await shot('exterior.png');
  await note('real exterior and outside service negative');

  const full = [...approach, ...local.map(centre)].filter((point, i, all) => i === 0 || String(point) !== String(all[i - 1])).filter(point => String(point) !== String(startRoad));
  // The stock walk helper takes at most 64 stops at a time; a long hall is one walk in several legs.
  report.visitorWalk = { completed: [], legs: 0 };
  for (let i = 0; i < full.length; i += 48) {
    const leg = full.slice(i, i + 48), walked = await walkStockStopBatch(page, leg, 0, 240000, true);
    assert.equal(walked.completed.length, leg.length, JSON.stringify(walked.blocked));
    report.visitorWalk = { ...walked, completed: [...report.visitorWalk.completed, ...walked.completed], legs: report.visitorWalk.legs + 1 };
  }
  await note('actual entry and authored visitor route reached');

  await bath.waitFor({ state: 'visible', timeout: 300000 });
  report.worker = await wait(({ site, id, intent }) => { const w = window.__mythwroughtTest?.ordinaryVillageWorkday('bath-attendant', site); return w?.id === id && w.actor?.grounded && ['idle', 'active'].includes(w.actor.state) && intent === w.intent && w; },
    { site: scope.site, id: workerId, intent: role.intents.rest[role.publicShift] });
  await bath.tap();
  await wait(text => document.querySelector('#status').textContent === text, 'You use the staffed bathing court at ' + role.building + '.');
  report.action = 'Use the bathing court';
  await note('actual grounded bath attendant served visitor');

  const live = await persisted();
  assert.equal(live.landmark?.id, visitId);
  report.liveLandmark = live.landmark;
  // Look at the attendant for the picture; it changes nothing that is checked.
  await page.evaluate(([x, y, z]) => window.__mythwroughtTest.aimAt(x, y + 1, z), report.worker.actor.position);
  const drawn = await page.locator('#scene').getAttribute('data-rendered-frames');
  await wait(old => Number(document.querySelector('#scene')?.dataset.renderedFrames) > Number(old) + 7, drawn);
  report.interior = await shot('interior.png');
  report.duty = await page.evaluate(() => { clearInterval(window.__bathDutyTimer); return window.__bathDuty; });
  report.health.save = await health();
  await page.locator('#menu').tap();
  if (await page.locator('#advancedMenu').getAttribute('open') === null) await page.locator('#advancedMenu summary').first().tap();
  await page.locator('#save').tap();
  await page.getByText('World edits verified and saved', { exact: true }).waitFor();
  report.saved = await persisted();
  const envelope = JSON.parse(report.saved.workday), durable = JSON.parse(envelope.payload);
  assert.equal(saveFingerprint(envelope.payload), envelope.checksum);
  assert.deepEqual([durable.id, durable.placement, report.saved.landmark.id], [workerId, placementSha256, visitId]);
  await note('normal Settings Save verified worker and landmark');

  await close('warm');
  await stop();
  await assert.rejects(fetch(origin, { signal: AbortSignal.timeout(4000) }), error => error.cause?.code === 'ECONNREFUSED');
  report.originClosed = 'ECONNREFUSED';
  await launch('cold');
  await boot();
  report.coldOwners = await owners();
  report.cold = await persisted();
  assert.deepEqual(report.cold, report.saved);
  report.coldActors = await wait(site => { const now = window.__mythwroughtTest?.ordinaryVillageAcceptance(site); return now?.citizens?.length ? now : null; }, scope.site);
  assert.ok(report.coldActors.citizens.includes(workerId));
  await close('cold');
  await note('stopped-origin cold recovered exact worker, visit and six banks');
  report.ok = true;
} catch (error) {
  report.ok = false; report.error = error.message; process.exitCode = 1;
  if (context) await page.screenshot({ path: path('stopped.png') }).catch(() => {});
} finally {
  if (context) await context.close();
  if (server.listening) await stop();
  report.elapsedMs = Math.round(performance.now() - started);
  await writeFile(path('report.json'), JSON.stringify(report, null, 2));
  console.log(JSON.stringify({ ok: report.ok, phase: report.phase, error: report.error, elapsedMs: report.elapsedMs }));
}
