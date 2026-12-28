// One registered Village tavern at one real site: street walk, completed shift, paid trade and replenishment, normal Save, cold offline reopen.
// Runs a sealed candidate-only build in an empty profile. It writes evidence only and grants no catalog or site authority.
// node tests/civ-village-publican-browser.mjs NATIVE_REPORT PAIR SEAL_SHA256 OUT [--preflight|--preflight-and-run]
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { extname, resolve } from 'node:path';
import { privateInventoryItems } from '../src/age-of-integration/private-inventory-ports.mjs';
import { inspectVillageWorkplaces } from '../src/civilization/desert-village-workplaces.mjs';
import { openOrdinaryDesertProduction } from '../src/civilization/ordinary-desert-production.mjs';
import { villagePublicanForPlot } from '../src/civilization/original-village-publicans.mjs';
import { saffroncupStockTerms } from '../src/civilization/saffroncup-stock-terms.mjs';
import { villagePublicanStreet, villagePublicanTerms } from '../src/civilization/ordinary-village-publican.mjs';
import { consecutiveVillageRoadStages, openVillagePlacementStage, villagePlacementStageScope } from '../src/civilization/placement-stage.mjs';
import { describeProceduralSettlement } from '../src/civilization/settlement-identity.mjs';
import { readSettlementPlotBearing } from '../src/civilization/site-discovery.mjs';
import { pavedRoadPosition, VILLAGE_ROAD_PAVING_ID } from '../src/civilization/village-road.mjs';
import { traverseRetainedDescent } from '../src/living-underworld/retained-switchback-descent-route.mjs';
import { V8_STORAGE_PREFIX } from '../src/manual-biomes/mountain-v8-isolated-storage.mjs';
import { chunkCoord, chunkWindow, collides } from '../src/voxel.mjs';
import { ordinaryTheaterBrowserDependency } from '../tools/civilization/ordinary-theater-browser-dependency.mjs';
import { fitPinnedOpenLeafCourse } from '../tools/civilization/pinned-door-player-course.mjs';
import { inspectSavedVillageStage } from '../tools/civilization/village-plot-replay.mjs';
import { aimStockVoxel, walkStockStopBatch } from './helpers/aetherwilds-stock-walk.mjs';
import { readOrdinaryPlacementReceipts, readOrdinaryServiceLedger } from './helpers/civ-ordinary-service-ledger.mjs';
import { readDocumentHistory, retireSavedTab, startColdCustody } from './helpers/civ-prestige-cold-custody.mjs';
import { visualFrameHandoff } from './helpers/civ-prestige-visual-handoff.mjs';
import { assertPrestigeQualificationLaunch, armPrestigeQualification, verifyPrestigeQualification, recoverScopedSettlementFixture } from './helpers/civ-reviewed-offline-stage.mjs';

import { bindPublicanBroad,capturePublicanBroad } from './helpers/civ-publican-exact-brick-render.mjs';
import { waitPublicanColdPack5 } from './helpers/civ-publican-cold-pack5.mjs';
import { waitColdAuthoritativeHealth } from '../tools/civilization/cold-authoritative-health.mjs';
const [nativeFile, pairFile, seal, out, mode, ...extra] = process.argv.slice(2);
assert.ok(nativeFile && pairFile && /^[a-f0-9]{64}$/.test(seal ?? '') && out && !extra.length &&
  (mode === undefined || ['--preflight', '--preflight-and-run'].includes(mode)),
  'Pass NATIVE_REPORT PAIR SEAL_SHA256 OUT [--preflight|--preflight-and-run]');
const sha = value => createHash('sha256').update(typeof value === 'string' || Buffer.isBuffer(value) ? value : JSON.stringify(value)).digest('hex');
const nativeBytes = await readFile(nativeFile), pairBytes = await readFile(pairFile), manifestBytes = await readFile('nonblock-stage-assets.json');
assert.equal(sha(manifestBytes), seal, 'This checkout is not the sealed build');
const { assets } = JSON.parse(manifestBytes), native = JSON.parse(nativeBytes), { placement, paving } = JSON.parse(pairBytes);
const scope = villagePlacementStageScope(placement);
assert.ok(consecutiveVillageRoadStages(placement, paving, scope));
const final = openVillagePlacementStage(paving, scope).stage, [plot] = final.plots, row = villagePublicanForPlot(plot);
assert.ok(final.plots.length === 1 && final.road.length && row?.occupation === 'publican' && plot.turns === 0,
  'Expected one registered Village tavern with a paved road');
assert.equal(native.results.length, 1, 'Expected one native result');
const result = native.results.find(result => result.canonicalId === row.canonicalId), placed = result?.accepted;
assert.deepEqual([native.site.classification, native.site.biome, native.seed, native.generator, result?.state,
  result?.sourceVersion, placed?.origin, placed?.turns], [row.settlement, row.biome, scope.seed, scope.generator,
  'native-placement', row.sourceVersion, plot.origin, plot.turns]);
assert.deepEqual([native.saveUnchanged, native.site.id, placed?.stageSha256, placed?.pavedStageSha256, placed?.publicApproachCourse?.placementSha256],
  [true, scope.site, sha(placement), sha(paving), sha(placement)], 'The native report must describe this exact pair');
assert.equal(placed.ownerReview?.state, 'pending-root-reservation', 'The native pair needs an owner review');
const approach = placed.publicApproachCourse;
assert.deepEqual([approach.contractSha256, approach.companionPavingSha256, approach.plot, approach.scope],
  [row.placementSha256, sha(paving), plot, scope]);
const stock = await openOrdinaryDesertProduction({ assets: new URL('http://localhost/'),
  fetcher: async url => new Response(await readFile('assets/civilization/' + new URL(url).pathname.slice(1))) });
const entry = stock.catalog.get(row.canonicalId);
assert.ok(entry?.settlements?.includes(row.settlement) && entry.sourceVersion === row.sourceVersion && entry.category === 'tavern' && entry.biome === row.biome &&
  sha(entry.placement) === row.placementSha256, 'Expected the candidate-only catalog row');
const roads = final.road.map(({ at }) => at.join(',')), at = local => local.map((value, axis) => value + plot.origin[axis]);
const blueprint = await stock.catalog.loadBlueprint(row.canonicalId, { settlement: row.settlement, version: row.sourceVersion });
assert.deepEqual([blueprint.id, sha(blueprint)], [row.canonicalId, row.sourceVersion], 'Installed original differs from Builder');
const workerId = scope.site + ':' + row.key + ':publican', counter = at(row.publicCell);
const broad=await bindPublicanBroad({planPath:process.env.MW_PUBLICAN_BROAD_PLAN,planSha256:process.env.MW_PUBLICAN_BROAD_SHA256,source:blueprint,plot,paving,pairSha256:sha(pairBytes),nativeSha256:sha(nativeBytes),scope});
const visualOnly=process.env.MW_PUBLICAN_VISUAL_ONLY==='1';assert(visualOnly,'Renderer-only runner cannot execute a role');const brickRecords=JSON.parse(final.staged.pack5[0]).entries.filter(x=>x[3]==='pack5:080');assert.equal(brickRecords.length,652);
const centre = ([x, y, z]) => [x + .5, y, z + .5];
const { at: door, facing } = placed.mountedEntrances[0];
assert.deepEqual(placed.mountedEntrances.map(e => [e.at, e.facing]), [[at(row.door), 'north']]);
const nativeWorkday = placed.interiors;
assert.equal(nativeWorkday.occupation, 'publican');
assert.deepEqual(nativeWorkday.fixtures, row.fixtures);
assert.ok(nativeWorkday.outward.ok && nativeWorkday.returning.ok && nativeWorkday.verifiedMovementTicks.length === 2 &&
  nativeWorkday.verifiedMovementTicks.every(ticks => Number.isSafeInteger(ticks) && ticks > 0), 'Missing two-way native worker movement');
const { doors } = stock.buildHearthsDoorSuccessor(blueprint);
const doorCells = doors.flatMap(d => d.cells.map(point => ({ point: at(point), rotation: d.yaw })));
assert.ok(doors.length && doors.every(d => d.initialOpen && d.asset === 'pack2:020' &&
  blueprint.portals.some(p => p.passable && String(p.at) === String(d.portalAt))), 'Missing original open leaves');
const { winner } = approach;
assert.deepEqual([approach.kind, approach.version, approach.classification, approach.walkedStage, approach.mountedImageSha256],
  ['candidate-only-stock-native-entrance-course', 1, row.settlement, 'placement', sha(openVillagePlacementStage(placement, scope).stage.staged)]);
assert.deepEqual(winner.entrance, { index: 0, at: door, facing });
assert.deepEqual(winner.course[0], winner.roadStart);
assert.deepEqual(winner.course.at(-1), { x: door[0], feet: door[1], z: door[2] + 1 });
assert.ok(winner.course.length >= 3 && winner.course.length <= 64 && winner.forward.ok && winner.reverse.ok);
await inspectSavedVillageStage(placement, world => {
  assert.deepEqual(traverseRetainedDescent(world, winner.course), winner.forward);
  assert.deepEqual(traverseRetainedDescent(world, winner.course.toReversed()), winner.reverse);
}, { allowCompactPack1: true });
const [dx, dz] = [0, -1];

// Use the registered north entrance and only authored floor, including a separate kitchen doorway where present.
// The road and both directions of the entire walk are checked on the *paved* mounted game before a browser opens.
function customerPath(world) {
  const [x0, y0, z0] = row.door, inside = [x0, y0, z0 + 1];
  const walkable = new Set(blueprint.walkable.map(String)), seen = new Set([String(inside)]), queue = [[inside]];
  const blocked = new Set([row.route[0], row.route.at(-1)].map(String));
  assert.ok(walkable.has(String(inside)) && !blocked.has(String(inside)));
  let local;
  for (const path of queue) {
    const current = path.at(-1), [x, y, z] = current;
    if (String(current) === String(row.publicCell)) { local = path; break; }
    for (const [ax, az] of [[0, 1], [-1, 0], [1, 0], [0, -1]]) {
      const next = [x + ax, y, z + az], key = String(next);
      if (!walkable.has(key) || seen.has(key) || blocked.has(key) || key === String(row.door)) continue;
      seen.add(key);
      queue.push([...path, next]);
    }
  }
  assert.ok(local?.length >= 2, 'No source-authored public route to the counter');
  const internal = doors.filter(d => d.from !== 'outside').map(d => ({ at: at(d.portalAt),
    plannedClosure: d.asset, facing: ['north', 'east', 'south', 'west'][d.yaw] }));
  const fitted = fitPinnedOpenLeafCourse(local.map(p => centre(at(p))), internal, JSON.parse(final.staged.pack2[0]).cells);
  assert.ok(fitted.ok, JSON.stringify(fitted));
  const road = new Map(final.road.map(({ at: [x, y, z] }) => [[x, z].join(), y]));
  const street = placed.institutionRoad.course;
  assert.deepEqual(street[0], [winner.roadStart.x, winner.roadStart.feet, winner.roadStart.z]);
  // Natural retained cells can occur between the entrance and the actual pavers.
  // Match every exact paved cell to its native measured street position. Walk
  // from the farthest genuine paver through all intervening natural cells.
  const pavedIndices = street.map(([x,y,z],i) => road.get([x,z].join()) === y-1 ? i : -1).filter(i=>i>=0);
  assert.ok(road.size && pavedIndices.length === road.size &&
    new Set(pavedIndices.map(i=>[street[i][0],street[i][2]].join())).size === road.size);
  const pavers = street.slice(1,Math.max(...pavedIndices)+1).toReversed();
  assert.ok(pavers.length && road.has([pavers[0][0],pavers[0][2]].join()));
  const walkIn = [...pavers.map(centre), ...winner.course.map(({ x, feet, z }) => centre([x, feet, z])), ...fitted.points.slice(1)]
    .map(([x, feet, z]) => {
      const bx = Math.floor(x), bz = Math.floor(z), py = road.get([bx, bz].join());
      return [x, py === undefined ? feet : pavedRoadPosition(world, bx, py + 1, bz).feet, z];
    }).filter((p, i, all) => !i || String(p) !== String(all[i - 1]));
  const [x, feet, z] = walkIn[0], start = [Math.floor(x), Math.ceil(feet), Math.floor(z)];
  assert.equal(world.get(start[0], start[1] - 1, start[2]), VILLAGE_ROAD_PAVING_ID, 'Walk must start on a real paver');
  assert.deepEqual(walkIn.at(-1), centre(counter));
  assert.ok(walkIn.some(p => String(p.map(Math.floor)) === String(door)), 'Walk must cross the original door');
  const course = walkIn.map(([x, feet, z]) => ({ x: x - .5, feet, z: z - .5 }));
  const forward = traverseRetainedDescent(world, course), reverse = traverseRetainedDescent(world, course.toReversed());
  assert.ok(forward.ok && reverse.ok, JSON.stringify({ forward, reverse, walkIn }));
  const asideCell = blueprint.walkable.find(p => p[1] === row.publicCell[1] &&
    Math.abs(p[0] - row.publicCell[0]) + Math.abs(p[2] - row.publicCell[2]) === 1 &&
    !row.route.some(r => String(r) === String(p)) && !doors.some(d => String(d.portalAt) === String(p)));
  assert.ok(asideCell, 'No waiting place clear of the publican');
  const aside = centre(at(asideCell)), short = [course.at(-1), { x: aside[0] - .5, feet: aside[1], z: aside[2] - .5 }];
  assert.ok(traverseRetainedDescent(world, short).ok && traverseRetainedDescent(world, short.toReversed()).ok);
  return { walkIn, start, aside, forward, reverse, leaves: fitted.receipts };
}
const sourceChunks = new Set(blueprint.placements.map(p => {
  const [x, , z] = at(p.at);
  return [chunkCoord(x), chunkCoord(z)].join();
}));
function coversSource([x, , z]) {
  const chunks = new Set(chunkWindow(x, z).map(({ cx, cz }) => [cx, cz].join()));
  return [...sourceChunks].every(key => chunks.has(key));
}
const saved = await inspectSavedVillageStage(paving, world => ({
  mounted: villagePublicanStreet(world, scope, plot, roads) ? inspectVillageWorkplaces(world, [plot], [row])[0] : undefined,
  path: customerPath(world),
  views: [18, 20, 16, 22, 14, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2].flatMap(back =>
    (back < 7 ? [6, -6, 3, -3, 0] : [0, 3, -3, 6, -6]).map(side =>
    [door[0] + dx * back - dz * side, door[2] + dz * back + dx * side])).flatMap(([x, z]) => {
    const ground = readSettlementPlotBearing(world, x, z, row.biome), feet = ground && ground.topY + 1;
    return ground && !ground.water && !collides(world, x + .5, feet, z + .5) && collides(world, x + .5, feet - .002, z + .5) ? [[x, feet, z]] : [];
  }).filter(coversSource),
}), { allowCompactPack1: true });
const { mounted, views, path: { walkIn, start, aside } } = saved;
assert.ok(mounted && views.length, 'The saved pair lost its street, publican course or outside view');
const terms = villagePublicanTerms(plot), item = privateInventoryItems.find(i => i.id === terms.itemId);
assert.deepEqual(terms, { ...saffroncupStockTerms, merchantId: row.canonicalId, placementVersion: row.sourceVersion });
assert.deepEqual([item.name, terms.stock, terms.stockCapacity, nativeWorkday.stockPolicyRevision],
  ['Dry Twig', 8, 10, terms.stockPolicyRevision]);
assert.deepEqual(mounted.publicCell, counter);
assert.deepEqual([nativeWorkday.route, nativeWorkday.publicCell], [mounted.route, mounted.publicCell]);
const savedKey = 'mythwrought-civ-' + scope.site + ':' + row.key + '-workday-v1:' + scope.seed;
const front = blueprint.placements.map(p => ({ at: at(p.at) }));
const sign = [door[0], door[1] + 2, door[2]];
const settlement = describeProceduralSettlement(native.site).name;
const preflight = { preflight: true, installed: false, jobReady: false, scope, plot, counter, workerId, path: saved.path,
  terms, pairSha256: sha(pairBytes), manifestSha256: seal, ownerReview: placed.ownerReview,
  completedUtc: new Date().toISOString(), elapsedMs: Math.round(performance.now()) };
if (mode === '--preflight') {
  console.log(JSON.stringify(preflight));
  process.exit(0);
}
// Avoid opening the same mounted world twice. Persist the successful standalone
// checks before the first listen or launch. There is no path around the checks.
if (mode === '--preflight-and-run') {
  await writeFile(out + '.preflight.json', JSON.stringify(preflight) + '\n', { flag: 'wx' });
  console.log(preflight.elapsedMs + 'ms native preflight passed before browser launch');
}

assertPrestigeQualificationLaunch();
const report = { schema: 'mythwrought.village-publican-installed-job.v1', canonicalId: row.canonicalId, sourceVersion: row.sourceVersion,
  placementContractSha256: row.placementSha256, scope, settlement, plot, pairSha256: sha(pairBytes), nativeReportSha256: sha(nativeBytes),
  manifestSha256: seal, runnerSha256: sha(await readFile(new URL(import.meta.url))), candidateOnly: true, admitted: false,
  installed: false, verified: false, jobReady: false, steps: [], errors: [], trades: [], screenshots: {},
  occupation: row.occupation, building: row.building, workerId, route: mounted.route, counter, fixtures: row.fixtures,
  item, policy: terms.stockPolicyRevision, capacity: terms.stockCapacity, ownerReview: placed.ownerReview,
  sourceSha256: sha(blueprint), publicPath: saved.path, startedUtc: new Date().toISOString() };
const started = performance.now(), file = name => resolve(out, name);
await mkdir(out);
const note = async phase => {
  report.steps.push({ phase, elapsedMs: Math.round(performance.now() - started), atUtc: new Date().toISOString() });
  console.log(report.steps.at(-1).elapsedMs + 'ms ' + phase);
  await writeFile(file('report.json'), JSON.stringify(report, null, 2) + '\n');
};
const mime = { '.mjs': 'text/javascript', '.js': 'text/javascript', '.html': 'text/html', '.json': 'application/json', '.png': 'image/png',
  '.css': 'text/css', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.gz': 'application/gzip' };
const server = createServer(async (request, response) => {
  try {
    const path = new URL(request.url, 'http://localhost').pathname;
    // Keep the initial document commit distinctly later than the observed launch in the saved History.
    if (path === '/preboot') await new Promise(done => setTimeout(done, 650));
    if (path === '/preboot') return response.writeHead(200, { 'content-type': 'text/html' }).end('<!doctype html><title>Private tavern check</title>');
    assert.ok(Object.hasOwn(assets, '.' + path), 'unsealed');
    const body = await readFile(path === '/' ? 'index.html' : '.' + path);
    assert.equal(sha(body), assets['.' + path]);
    response.writeHead(200, { 'content-type': path === '/' ? 'text/html' : mime[extname(path)] ?? 'application/octet-stream', 'cache-control': 'no-store' }).end(body);
  } catch { response.writeHead(404).end(); }
});
await new Promise((ready, refused) => server.once('error', refused).listen(0, '127.0.0.1', ready));
const origin = 'http://127.0.0.1:' + server.address().port, profile = file('profile'), custody = await startColdCustody(profile, origin);
const stop = () => new Promise(done => { server.close(done); server.closeAllConnections(); });
const { chromium, executablePath, identity } = ordinaryTheaterBrowserDependency({
  requireFromLauncher: createRequire(import.meta.url),
  env: process.env,
});
report.browser = identity;
let context, page, serving = true;
const travelSize = { width: 320, height: 180 }, pictureSize = { width: 836, height: 470 };
const capture = async name => {
  report.screenshots[name] = sha(await page.screenshot({ path: file(name) }));
};
const wait = (check, arg, timeout = 60000) => page.waitForFunction(check, arg, { timeout, polling: 100 }).then(handle => handle.jsonValue());

async function launch(label) {
  context = await chromium.launchPersistentContext(profile, { executablePath, headless: true, viewport: { width: 640, height: 360 },
    isMobile: true, hasTouch: true, args: [...process.env.PRESTIGE_NATIVE_GPU === '1' ? ['--enable-gpu'] :
      ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'], '--disable-crash-reporter'] });
  page = context.pages()[0] ?? await context.newPage();
  page.setDefaultTimeout(90000);
  report.browserVersion = context.browser()?.version();
  page.on('pageerror', error => report.errors.push(error.message));
  page.on('crash', () => report.errors.push('renderer crashed'));
  await custody.begin(page, label);
  await armPrestigeQualification(page,origin,scope,[sha(placement),sha(paving)]);
  if (label === 'cold') await page.addInitScript(key => { globalThis.initialPublicanWorkday = localStorage.getItem(key); },
    V8_STORAGE_PREFIX + savedKey);
}
async function boot() {
  await context.setOffline(true);
  const cdp = await context.newCDPSession(page);
  await cdp.send('Network.enable');
  const disconnected = { offline: true, latency: 0, downloadThroughput: -1, uploadThroughput: -1 };
  await cdp.send('Network.emulateNetworkConditions', disconnected);
  const response = await custody.navigate(page, origin + '/?alpha-preview', { waitUntil: 'domcontentloaded' });
  assert.ok(response?.fromServiceWorker());
  const htmlSha256 = sha(await response.body());
  assert.equal(htmlSha256, assets['./']);
  await cdp.send('Network.emulateNetworkConditions', disconnected);
  await cdp.send('Network.overrideNetworkState', disconnected);
  assert.equal(await wait(() => !navigator.onLine, null, 135000), true);
  (report.boots ??= []).push({ originStopped: !serving, fromServiceWorker: true, offline: true, htmlSha256 });
  await wait(({ seed, generator }) => {
    const game = window.__mythwroughtTest, world = game?.fourBiomeProfile();
    return world?.seed === seed && world.generator === generator && game.ordinarySettlementStatus().saveLease;
  }, scope, 420000);
  if (await page.locator('#closeHelp').isVisible()) await page.locator('#closeHelp').tap();
  (report.qualification??=[]).push(await verifyPrestigeQualification(page,scope,[sha(placement),sha(paving)]));
  (report.authoritativeHealth??=[]).push(await waitColdAuthoritativeHealth(page,{seed:scope.seed,timeoutMs:15000}));
  await page.evaluate(({ site, id }) => {
    // Read one real pose per second and all observed duty changes. Leave simulation time and movement to the game.
    const trace = globalThis.publicanTrace = [];
    setInterval(() => {
      const worker = window.__mythwroughtTest?.ordinaryVillageWorkday('publican', site);
      if (worker?.id !== id || !worker.actor) return;
      const prior = trace.at(-1), elapsedMs = Math.round(performance.now());
      if (!prior || prior.intent !== worker.intent || prior.completedCycles !== worker.completedCycles || elapsedMs - prior.elapsedMs >= 1000)
        trace.push({ elapsedMs, intent: worker.intent, completedCycles: worker.completedCycles,
          position: worker.actor.position.slice(), grounded: worker.actor.grounded });
    }, 150);
  }, { site: scope.site, id: workerId });
}
/** Exact committed receipts, all saved owner banks, every paver and every named fixture. */
async function held() {
  const receipt = await readOrdinaryPlacementReceipts(page, scope);
  assert.deepEqual(receipt, { placementSha256: sha(placement), pavedStageSha256: sha(paving), plots: final.plots });
  const live = await page.evaluate(async ({ seed, road, fixtures, doors, includePack3, includeConstructionFence }) => {
    const [{ readVillagePlacementSave }, { mountainV8Storage }] = await Promise.all([
      import('/src/civilization/placement-save-repair.mjs'), import('/src/manual-biomes/mountain-v8-isolated-storage.mjs')]);
    const game = window.__mythwroughtTest;
    const banks = readVillagePlacementSave(mountainV8Storage(localStorage), seed, { includePack3, includeConstructionFence });
    const states = new Map(JSON.parse(banks.pack2[0]).cells.map(([x, y, z, , state]) => [[x, y, z].join(), state]));
    return { banks, doors: doors.map(point => ({ point, block: game.block(...point), state: states.get(point.join()) })),
      road: road.map(point => game.block(...point)), fixtures: fixtures.map(({ point, pack5 }) => {
        const cell = pack5 ? game.pack5Block(...point) : game.manual14Block(...point);
        return cell && (pack5 ? { at: point, asset: cell.symbolicId, variant: cell.variant, orientation: cell.rotation, anchor: cell.anchor } :
          { at: point, numericId: cell.numericId, orientation: cell.orientation });
      }) };
  }, { seed: scope.seed, includePack3: Object.hasOwn(final.staged, 'pack3'), includeConstructionFence: Object.hasOwn(final.staged, 'constructionFence'),
    road: final.road.map(paver => paver.at), doors: doorCells.map(d => d.point),
    fixtures: row.fixtures.map(f => ({ point: at(f.at), pack5: f.asset?.startsWith('pack5:') })) });
  assert.deepEqual(live.road, final.road.map(() => VILLAGE_ROAD_PAVING_ID));
  assert.ok(live.doors.length === doorCells.length && live.doors.every(({ point, block, state }, i) =>
    String(point) === String(doorCells[i].point) && state?.open === true && block === state.id && state.id === 67 &&
      state.rotation === doorCells[i].rotation), 'Both halves of every original door must remain open');
  assert.deepEqual(live.fixtures, row.fixtures.map(f => f.asset?.startsWith('pack5:') ?
    { ...f, at: at(f.at), anchor: at(f.at) } : { at: at(f.at), numericId: f.numericId, orientation: f.orientation }));
  const base = raw => { const saved = JSON.parse(raw); return { ...saved, edits: [...saved.edits].sort((a, b) =>
    a[0] - b[0] || a[1] - b[1] || a[2] - b[2] || a[3] - b[3]) }; };
  assert.deepEqual(Object.keys(live.banks).sort(), Object.keys(final.staged).sort(), 'Unexpected saved tavern owners');
  assert.deepEqual(base(live.banks.base[0]), base(final.staged.base[0]));
  const banks = Object.keys(final.staged).filter(owner => owner !== 'base');
  for (const owner of banks) assert.deepEqual(live.banks[owner], final.staged[owner], owner);
  return { receipt, road: live.road, fixtures: live.fixtures, doors: live.doors,
    banks: { base: sha(base(live.banks.base[0])), ...Object.fromEntries(banks.map(owner => [owner, sha(live.banks[owner])])) } };
}
const stand = async (point, tolerance = .05) => {
  await page.evaluate(to => window.__mythwroughtTest.teleportCave(...to), point);
  return wait(({ point: [x, y, z], tolerance }) => {
    const game = window.__mythwroughtTest, now = game.m5ObservedPose();
    return game.flightInfo().resident && now.onGround && Math.floor(now.x) === x && Math.floor(now.z) === z && Math.abs(now.feet - y) < tolerance && now;
  }, { point, tolerance });
};
const facePublican = async () => {
  await page.setViewportSize(pictureSize);
  await aimStockVoxel(page, mounted.route.at(-1).map((value, axis) => axis === 1 ? value : Math.floor(value)), 1.2);
  await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(() => done()))));
};
/** Whole tavern front from natural ground, kept only when the game has drawn every visible section of it. */
async function outside() {
  await page.setViewportSize(pictureSize);
  let witness = { ready: false, reason: 'not-opened' };
  for (const view of views.slice(0, 3)) {
    await stand(view);
    await aimStockVoxel(page, sign, 0);
    await page.evaluate(() => window.__mythwroughtTest.startCivVisualWitness());
    // The draw list needs a few seconds after a teleport, so an early gap is not yet a refusal.
    const opened = performance.now(), waiting = () => performance.now() - opened < (witness.reason === 'camera-selection' ? 8000 : 20000);
    while (!witness.ready && waiting()) {
      const frame = await page.evaluate(() => window.__mythwroughtTest.civVisualWitnessFrame());
      witness = { ...visualFrameHandoff(front, frame, { target: [sign[0] + .5, sign[1], sign[2] + .5] }), from: view };
      if (!witness.ready) await page.waitForTimeout(150);
    }
    await page.evaluate(() => window.__mythwroughtTest.stopCivVisualWitness());
    await capture('front.png');
    if (witness.ready) break;
  }
  return witness;
}
/** What else was near: customer health and every hostile creature the game had put within 24 cells. */
const around = () => page.evaluate(() => {
  const game = window.__mythwroughtTest, now = game.m5ObservedPose();
  return { health: game.mobAcceptanceSnapshot().health, creatures: game.mobRoster().map(({ species, position }) =>
    ({ species, position, distance: Math.round(Math.hypot(position[0] - now.x, position[2] - now.z) * 10) / 10 }))
    .filter(({ species, distance }) => !species.endsWith(':publican') && distance <= 24) };
});
const customer = () => wait(([x, y, z]) => {
  const game = window.__mythwroughtTest, now = game.m5ObservedPose();
  return game.flightInfo().resident && now.onGround && !now.creative && Math.floor(now.x) === x && Math.floor(now.z) === z &&
    Math.abs(now.feet - y) <= .025 && now;
}, counter);
/** The registered publican itself, grounded at its station, after at least this many whole completed shifts. */
const publican = (cycles, timeout) => wait(({ site, id, intent, cycles, station }) => {
  const game = window.__mythwroughtTest, worker = game?.ordinaryVillageWorkday('publican', site), spot = worker?.actor?.position;
  return worker?.id === id && worker.actor?.grounded && worker.intent === intent && worker.completedCycles >= cycles &&
    Math.hypot(spot[0] - station[0], spot[2] - station[2]) <= .18 && Math.abs(spot[1] - station[1]) <= .025 &&
    game.ordinaryVillageAcceptance(site).tradeAvailable && worker;
}, { site: scope.site, id: workerId, intent: row.intents.rest[row.publicShift], cycles, station: mounted.route.at(-1) }, timeout);
const readWorkday = () => page.evaluate(async key => {
  const { mountainV8Storage } = await import('/src/manual-biomes/mountain-v8-isolated-storage.mjs');
  return mountainV8Storage(localStorage).getItem(key);
}, savedKey);
const panel = () => page.locator('dialog.stock-commerce-dialog[open]');
const outcomes = (ledger, kind) => JSON.parse(ledger).receipts.filter(({ request }) => request.source === 'civ:commerce:' + kind)
  .map(({ outcome }) => JSON.parse(outcome));
const balances = ledger => {
  const { merchantOffer, merchantAccount: account, inventory, adventure } = JSON.parse(JSON.parse(ledger).state);
  assert.deepEqual(merchantOffer.terms, terms);
  const live = account ?? { wallet: terms.playerFunds, funds: terms.merchantFunds, stock: terms.stock };
  if (account || adventure) assert.equal(adventure.pendingTrade, null);
  assert.ok(Number.isSafeInteger(live.stock) && live.stock >= 0 && live.stock <= terms.stockCapacity);
  return { wallet: live.wallet, funds: live.funds, stock: live.stock, items: inventory?.stock?.[item.id] ?? 0,
    cycle: live.lastSupplyCycle ?? 0 };
};
async function walk(stops) {
  const completed = [];
  for (let i = 0; i < stops.length; i += 48) {
    const leg = stops.slice(i, i + 48);
    const result = await walkStockStopBatch(page, leg, -1.15, 240000, true);
    assert.ok(!result.blocked && result.completed.length === leg.length, 'Customer blocked at ' + JSON.stringify(result.blocked));
    completed.push(...result.completed);
  }
  return { completed };
}
async function openTrade() {
  await page.getByRole('button', { name: 'Trade', exact: true }).tap();
  await panel().waitFor();
  assert.equal(await panel().getAttribute('aria-label'), 'Trade at ' + row.building);
  await panel().getByRole('heading', { name: 'Buy ' + item.name, exact: true }).waitFor();
}
async function closeTrade() {
  await panel().getByRole('button', { name: 'Close', exact: true }).tap();
  await panel().waitFor({ state: 'detached' });
}
async function trade(side, units) {
  const before = balances(await readOrdinaryServiceLedger(page, scope));
  const offer = panel().locator('article').filter({ hasText: side + ' ' + item.name });
  await offer.waitFor();
  assert.equal(await offer.count(), 1);
  await offer.getByRole('button', { name: 'Review offer', exact: true }).tap();
  await panel().getByText(units + ' coins — confirm to trade.', { exact: true }).waitFor();
  const text = await panel().innerText();
  if (report.trades.length < 2) await capture(side.toLowerCase() + '-quote.png');
  await panel().getByRole('button', { name: 'Confirm trade', exact: true }).tap();
  await panel().getByText('Trade confirmed.', { exact: true }).waitFor();
  const ledger = await readOrdinaryServiceLedger(page, scope), after = balances(ledger);
  const actions = outcomes(ledger, 'action'), actual = actions.at(-1);
  assert.equal(actions.length, report.trades.length + 1);
  assert.deepEqual([actual.kind, actual.merchantId, actual.itemId, actual.side, actual.quantity, actual.totalUnits],
    ['adventure-trade', row.canonicalId, item.id, side.toLowerCase(), 1, units]);
  const sign = side === 'Buy' ? 1 : -1;
  assert.deepEqual(after, { wallet: before.wallet - sign * units, funds: before.funds + sign * units,
    stock: before.stock - sign, items: before.items + sign, cycle: before.cycle });
  report.trades.push({ quote: units + ' coins', text, actual, worker: await publican(1), customer: await customer(),
    before, after, ledgerSha256: sha(ledger) });
}

async function observeRefill() {
  const { after: prior, worker: atPurchase } = report.trades.at(-1), cycle = atPurchase.completedCycles + 1;
  assert.equal(atPurchase.completedCycles, report.firstShift.completedCycles);
  await page.setViewportSize(travelSize);
  report.restockMovement = { out: await walk([aside]) };
  const off = await wait(({ id, site, cycle }) => {
    const game = window.__mythwroughtTest, worker = game.ordinaryVillageWorkday('publican', site);
    return worker?.id === id && worker.actor?.grounded && worker.completedCycles >= cycle &&
      { worker, customer: game.m5ObservedPose(), tradeAvailable: game.ordinaryVillageAcceptance(site).tradeAvailable };
  }, { id: workerId, site: scope.site, cycle }, 900000);
  assert.equal(off.tradeAvailable, false);
  assert.ok(off.customer.onGround && !off.customer.creative && Math.hypot(off.customer.x - aside[0], off.customer.z - aside[2]) < .18);
  assert.equal(sha(await readOrdinaryServiceLedger(page, scope)), report.trades[0].ledgerSha256,
    'The offer changed away from the counter');
  assert.equal(off.worker.completedCycles, cycle);
  report.restockMovement.off = off;
  report.restockMovement.back = await walk([centre(counter)]);
  await customer();
  const worker = await publican(cycle, 900000);
  assert.equal(worker.completedCycles, cycle);
  await facePublican();
  await openTrade();
  const ledger = await readOrdinaryServiceLedger(page, scope), after = balances(ledger);
  const receipt = outcomes(ledger, 'restock').at(-1);
  assert.deepEqual([receipt.kind, receipt.merchantId, receipt.itemId, receipt.cycle, receipt.quantity],
    ['adventure-merchant-restock', row.canonicalId, item.id, cycle, 1]);
  assert.deepEqual(after, { ...prior, cycle, stock: prior.stock + 1 });
  report.refill = { before: prior, after, worker, receipt, ledgerSha256: sha(ledger) };
  await capture('restocked.png');
  await closeTrade();
  await openTrade();
  assert.equal((await publican(cycle)).completedCycles, cycle);
  assert.equal(await readOrdinaryServiceLedger(page, scope), ledger, 'Reopening repeated the replenishment');
  report.refill.sameCycleReopen = { cycle, unchanged: true };
  await closeTrade();
  return ledger;
}

try {
  await launch('warm');
  await custody.navigate(page, origin + '/preboot');
  await page.evaluate(async () => {
    localStorage.setItem('mythwrought-v010-render-preset', 'economy');
    await navigator.serviceWorker.register('/sw-m5.js', { scope: '/', updateViaCache: 'none' });
  });
  await wait(() => navigator.serviceWorker.controller?.state === 'activated', null, 420000);
  assert.ok(await recoverScopedSettlementFixture(page, { identity: scope, placement, paving, expected: [sha(placement), sha(paving)], name: settlement }));
  await note('installed sealed service worker and mounted the native pair');
  await stop();serving=false;await assert.rejects(fetch(origin,{signal:AbortSignal.timeout(4000)}),e=>e.cause?.code==='ECONNREFUSED');await boot();
  report.installed = true;
  report.held = await held();
  await note('exact site, paved road and all owner banks open offline from the installed build');
  const ext=await capturePublicanBroad(page,broad,{file,held,brickRecords,health:()=>waitColdAuthoritativeHealth(page,{seed:scope.seed,timeoutMs:15000})});
  report.broadExteriorSha256=sha(await readFile(file('exterior-report.json')));
  report.front={...ext.captured[0].samples.at(-1).witness,from:ext.captured[0].seat};
  if(!visualOnly)assert(report.front.ready,'Exact first broad full-source frame required');
  const firstImage=await readFile(file(ext.captured[0].imageName));await writeFile(file('front.png'),firstImage);report.screenshots['front.png']=sha(firstImage);
  if(visualOnly){await stand(counter);await facePublican();const material=await waitPublicanColdPack5(page,{paving,stage:final,seat:counter,seed:scope.seed,scope,reportPath:file('counter-brick-readiness.json'),writeFile,health:()=>waitColdAuthoritativeHealth(page,{seed:scope.seed,timeoutMs:15000}),capture:async()=>{await capture('counter-render.png');return report.screenshots['counter-render.png'];}});assert(material&&material.required>0);assert.deepEqual(await held(),report.held);await writeFile(file('visual-only.json'),JSON.stringify({schema:'mythwrought.publican-visual-only-v1',scope,plot,pairSha256:sha(pairBytes),nativeSha256:sha(nativeBytes),manifestSha256:seal,sourceVersion:row.sourceVersion,exteriorReportSha256:report.broadExteriorSha256,banks:report.held,noRoleReplay:true,noSave:true,freshVisualProfile:true,originStopped:true,serviceWorkerOffline:report.boots[0].originStopped&&report.boots[0].fromServiceWorker&&report.boots[0].offline,counterMaterial:material,rendererOnly:true,authority:false},null,2)+'\n',{flag:'wx'});await context.close();if(serving)await stop();process.exit(0);}
  await note(report.front.ready ? 'every visible section of the tavern front drawn from natural ground' : 'tavern front seen from natural ground, not every section drawn: ' + report.front.reason);
  await page.setViewportSize(travelSize);
  // The setup camera starts at integer Y + .01. Use the first grounded
  // simulation stop, after gravity has settled the player on the actual slab.
  const stagingPose = await stand(start, .12);
  assert.ok(!stagingPose.creative);
  assert.equal(await page.getByRole('button', { name: 'Trade', exact: true }).isVisible(), false);
  const walked = await walk(walkIn);
  const onRoad = walked.completed[0].reached;
  assert.ok(onRoad.onGround && !onRoad.creative && Math.abs(onRoad.feet - walkIn[0][1]) <= .025);
  report.customerWalk = { fullWalk: true, onRoad, from: start, stops: walkIn.length, completed: walked.completed.length, blocked: null,
    arrived: walked.completed.at(-1).reached, steps: walked.completed };
  await customer();
  await note('customer walked to the tavern counter on the verified public route');
  report.firstShift = await publican(1, 900000);
  await facePublican();
  await capture('counter.png');
  await note('publican back at the authored counter after shift ' + report.firstShift.completedCycles);
  await openTrade();
  const firstLedger = await readOrdinaryServiceLedger(page, scope);
  const initial = balances(firstLedger);
  assert.deepEqual(initial, { wallet: terms.playerFunds, funds: terms.merchantFunds, stock: terms.stock, items: 0, cycle: 0 });
  assert.deepEqual(outcomes(firstLedger, 'restock'), [], 'Already stocked publican must not issue a delivery');
  report.initial = initial;
  await trade('Buy', 120);
  await capture('trade.png');
  await closeTrade();
  report.surroundings = await around();
  await note('bought one Dry Twig for 120 coins from the publican');
  const paidAndRestocked = await observeRefill();
  report.warmTrace = await page.evaluate(() => globalThis.publicanTrace);
  assert.ok(report.warmTrace.some(p => p.grounded && p.intent === row.intents.rest[1] &&
    Math.hypot(p.position[0] - mounted.route[0][0], p.position[2] - mounted.route[0][2]) < .18 &&
    p.completedCycles === report.firstShift.completedCycles), 'Publican did not complete the return leg');
  await note('next completed workday replenished one Dry Twig exactly once with paid inventory and purse unchanged');
  if (!await page.locator('#save').isVisible()) {
    await page.locator('#menu').tap();
    if (await page.locator('#advancedMenu').getAttribute('open') === null) await page.locator('#advancedMenu summary').first().tap();
  }
  await page.locator('#save').tap();
  assert.ok(await wait(() => document.querySelector('#status')?.textContent === 'World edits verified and saved'));
  report.saved = 'World edits verified and saved';
  await capture('saved.png');
  const workday = await readWorkday(), ledger = await readOrdinaryServiceLedger(page, scope), state = JSON.parse(JSON.parse(ledger).state);
  assert.equal(ledger, paidAndRestocked);
  assert.deepEqual(await held(), report.held);
  const restocks = outcomes(ledger, 'restock'), account = state.merchantAccount, movement = JSON.parse(JSON.parse(workday).payload);
  assert.deepEqual(state.merchantOffer.terms, terms);
  assert.deepEqual(restocks, [report.refill.receipt]);
  assert.deepEqual(outcomes(ledger, 'action'), report.trades.map(t => t.actual));
  assert.deepEqual([account.wallet, account.funds, account.stock, state.inventory.stock], [880, 1120, 8, { [item.id]: 1 }]);
  assert.deepEqual([movement.id, movement.placement], [workerId, sha(placement)]);
  assert.equal(movement.movement.completedCycles, account.lastSupplyCycle);
  Object.assign(report, { restocks, account, inventory: state.inventory.stock });
  await writeFile(file('ledger.json'), ledger);
  await writeFile(file('workday.json'), workday);
  report.warm = { ledgerSha256: sha(ledger), workdaySha256: sha(workday), completedCycles: movement.movement.completedCycles };
  await note('normal Settings Save kept the paid ledger, the bought item and the workday');
  await retireSavedTab(page, origin);
  await context.close(); context = null;
  await custody.closed('warm');
  await stop(); serving = false;
  await assert.rejects(fetch(origin, { signal: AbortSignal.timeout(4000) }), error => error.cause?.code === 'ECONNREFUSED');
  await launch('cold');
  await boot();
  const coldWorkday = await page.evaluate(() => globalThis.initialPublicanWorkday);
  assert.equal(coldWorkday, workday);
  assert.deepEqual(await held(), report.held);
  const coldLedger = await readOrdinaryServiceLedger(page, scope);
  assert.equal(coldLedger, ledger);
  await writeFile(file('cold-ledger.json'), coldLedger);
  await writeFile(file('cold-workday.json'), coldWorkday);
  await page.setViewportSize(travelSize);
  await stand(counter);
  const visitor = await customer(), recovered = await publican(report.warm.completedCycles, 420000);
  assert.equal(await readOrdinaryServiceLedger(page, scope), ledger, 'Reopening must not change a paid ledger');
  await facePublican();
  const coldMaterial=await waitPublicanColdPack5(page,{paving,stage:final,seat:counter,seed:scope.seed,scope,reportPath:file('cold-pack5-readiness.json'),writeFile,health:()=>waitColdAuthoritativeHealth(page,{seed:scope.seed,timeoutMs:15000}),capture:async()=>{await capture('cold-counter.png');return report.screenshots['cold-counter.png'];}});
  if(coldMaterial)report.coldPack5Readiness=coldMaterial;else await capture('cold-counter.png');
  const graphics = await page.evaluate(() => window.__mythwroughtTest.mobAcceptanceSnapshot());
  assert.deepEqual([graphics.glError, graphics.contextLost, report.errors], [0, false, []]);
  report.cold = { origin: 'ECONNREFUSED', fromServiceWorker: true, ledgerSha256: sha(coldLedger), workdaySha256: sha(coldWorkday), exactOwners: true,
    balances: balances(coldLedger), restoredTrace: await page.evaluate(() => globalThis.publicanTrace),
    worker: recovered, customer: visitor, glError: graphics.glError, contextLost: graphics.contextLost };
  await retireSavedTab(page, origin);
  await context.close(); context = null;
  await custody.closed('cold');
  assert.deepEqual(report.errors, []);
  await writeFile(file('cold-audit.json'), JSON.stringify({ sessions: custody.data.launches[1].sessions,
    launcherSha256: custody.data.launcherSha256, documentHistory: await readDocumentHistory(profile, custody.data) }));
  report.verified = report.installedFunctional = true;
  await note('cold offline reopen kept the same publican, stock, ledger, road and building');
} catch (error) {
  report.failure = error.stack ?? String(error);
  report.failureState = await page?.evaluate(site => {
    const game = window.__mythwroughtTest;
    return { pose: game?.m5ObservedPose(), trace: globalThis.publicanTrace, worker: game?.ordinaryVillageWorkday('publican', site), venue: game?.ordinaryVillageAcceptance(site),
      status: document.querySelector('#status')?.textContent, panel: document.querySelector('dialog.stock-commerce-dialog[open]')?.innerText };
  }, scope.site).catch(() => null);
  await page?.screenshot({ path: file('failure.png'), timeout: 8000 }).catch(() => {});
  console.error(report.failure);
  process.exitCode = 1;
} finally {
  if (context) await context.close().catch(() => {});
  if (serving) await stop();
  report.custody = custody.data;
  report.elapsedMs = Math.round(performance.now() - started);
  report.finishedUtc = new Date().toISOString();
  await writeFile(file('report.json'), JSON.stringify(report, null, 2) + '\n');
}

