// One registered Village bakery at one real site: street walk, completed shift, paid trades, normal Save, cold offline reopen.
// Runs a sealed candidate-only build in an empty profile. It writes evidence only and grants no catalog or site authority.
// node tests/civ-village-bakery-browser.mjs NATIVE_REPORT PAIR SEAL_SHA256 OUT [--preflight]
import assert from 'node:assert/strict';
import {bakeryExteriorArguments,validateBakeryWarmExteriorPlan,validateBakeryWarmExteriorSeats,captureBakeryWarmExterior} from '../tools/civilization/bakery-warm-exterior-plan.mjs';
import { bakeryRouteWindow } from '../tools/civilization/bakery-route-window.mjs';
import { waitPublicanColdPack5 } from './helpers/civ-publican-cold-pack5.mjs';
import { trackShopPlayer } from '../tools/civilization/shop-survival.mjs';
import { checkCustomer, confirmDuty, refuseDuty, requireRefillTrace, waitForDuty } from '../tools/civilization/bakery-duty-watch.mjs';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { extname, resolve } from 'node:path';
import { deliveryStockForPolicy } from '../src/age-of-discovery/commerce-settlement.mjs';
import { inspectVillageWorkplaces } from '../src/civilization/desert-village-workplaces.mjs';
import { openOrdinaryDesertProduction } from '../src/civilization/ordinary-desert-production.mjs';
import { villageBakeryForPlot } from '../src/civilization/original-village-bakeries.mjs';
import { villageBakeryWares } from '../src/civilization/original-shop-wares.mjs';
import { villageBakeryStreet } from '../src/civilization/ordinary-village-bakery.mjs';
import { consecutiveVillageRoadStages, openVillagePlacementStage, villagePlacementStageScope } from '../src/civilization/placement-stage.mjs';
import { describeProceduralSettlement } from '../src/civilization/settlement-identity.mjs';
import { readSettlementPlotBearing } from '../src/civilization/site-discovery.mjs';
import { verifyPavedVillageConnections } from '../src/civilization/village-connection.mjs';
import { traverseRetainedDescent } from '../src/living-underworld/retained-switchback-descent-route.mjs';
import { V8_STORAGE_PREFIX } from '../src/manual-biomes/mountain-v8-isolated-storage.mjs';
import { collides } from '../src/voxel.mjs';
import { ordinaryTheaterBrowserDependency } from '../tools/civilization/ordinary-theater-browser-dependency.mjs';
import { readBakeryManual14, bakeryFixtureExpectedAt } from '../tools/civilization/village-bakery-construction.mjs';
import { inspectSavedVillageStage } from '../tools/civilization/village-plot-replay.mjs';
import { aimStockVoxel, walkStockStopBatch } from './helpers/aetherwilds-stock-walk.mjs';
import { readOrdinaryPlacementReceipts, readOrdinaryServiceLedger } from './helpers/civ-ordinary-service-ledger.mjs';
import { retireSavedTab, startColdCustody, readDocumentHistory, checkColdCustody } from './helpers/civ-prestige-cold-custody.mjs';
import { visualFrameHandoff } from './helpers/civ-prestige-visual-handoff.mjs';
import { assertPrestigeQualificationLaunch,armPrestigeQualification,verifyPrestigeQualification,recoverScopedSettlementFixture } from './helpers/civ-reviewed-offline-stage.mjs';

const [nativeFile, pairFile, seal, out, ...extra] = process.argv.slice(2);
assert.ok(nativeFile && pairFile && /^[a-f0-9]{64}$/.test(seal ?? '') && out, 'Pass NATIVE_REPORT PAIR SEAL_SHA256 OUT [--preflight] [--exterior-plan=FILE]');
const {preflight,exteriorPlanPath}=bakeryExteriorArguments(extra);
const sha = value => createHash('sha256').update(typeof value === 'string' || Buffer.isBuffer(value) ? value : JSON.stringify(value)).digest('hex');
const nativeBytes = await readFile(nativeFile), pairBytes = await readFile(pairFile), manifestBytes = await readFile('nonblock-stage-assets.json');
assert.equal(sha(manifestBytes), seal, 'This checkout is not the sealed build');
const { assets } = JSON.parse(manifestBytes), native = JSON.parse(nativeBytes), { placement, paving } = JSON.parse(pairBytes);
const scope = villagePlacementStageScope(placement);
assert.ok(consecutiveVillageRoadStages(placement, paving, scope));
const final = openVillagePlacementStage(paving, scope).stage, [plot] = final.plots, row = villageBakeryForPlot(plot);
assert.ok(final.plots.length === 1 && final.road.length && row?.occupation === 'baker' && plot.turns === 0,
  'Expected one registered Village bakery with a paved road');
readBakeryManual14(plot, final.staged, scope);
const result = native.results.find(result => result.canonicalId === row.canonicalId), placed = result?.accepted;
assert.deepEqual([native.site.classification, native.site.biome, native.seed, native.generator, result?.state,
  result?.sourceVersion, placed?.origin, placed?.turns], ['village', row.biome, scope.seed, scope.generator,
  'native-placement', row.sourceVersion, plot.origin, plot.turns]);
assert.deepEqual([native.saveUnchanged, native.site.id, placed?.stageSha256, placed?.pavedStageSha256, placed?.publicApproachCourse?.placementSha256],
  [true, scope.site, sha(placement), sha(paving), sha(placement)], 'The native report must describe this exact pair');
const approach = placed.publicApproachCourse;
assert.deepEqual([approach.contractSha256, approach.companionPavingSha256, approach.plot, approach.scope],
  [row.placementContractSha256, sha(paving), plot, scope]);
const stock = await openOrdinaryDesertProduction({ assets: new URL('http://localhost/'),
  fetcher: async url => new Response(await readFile('assets/civilization/' + new URL(url).pathname.slice(1))) });
const entry = stock.catalog.get(row.canonicalId);
assert.ok(entry?.settlements?.includes('village') && entry.sourceVersion === row.sourceVersion && entry.category === 'bakery' &&
  sha(entry.placement) === row.placementContractSha256, 'Expected the candidate-only catalog row');
const roads = final.road.map(({ at }) => at.join(',')), at = local => local.map((value, axis) => value + plot.origin[axis]);
const blueprint = await stock.catalog.loadBlueprint(row.canonicalId, { settlement: 'village', version: row.sourceVersion });
const exteriorIdentity={scope,plot,canonicalId:row.canonicalId,sourceVersion:row.sourceVersion,manifestSha256:seal,pairSha256:sha(pairBytes),nativeReportSha256:sha(nativeBytes)};
const warmExterior=exteriorPlanPath?validateBakeryWarmExteriorPlan(JSON.parse(await readFile(exteriorPlanPath)),{...exteriorIdentity,blueprint}):null;
const ovenCells = blueprint.voxels.filter(v => row.hearth ? v.role === 'oven' && v.material === 'pack4:064' :
  (['oven', 'unlit-oven'].includes(v.role)||(row.canonicalId==='r2:bakery:mountain:medium:01'&&row.sourceVersion==='b32d15c3e72f1932425e92e156cedef93dc4030a89facc59f1344dd3d943b381'&&v.role==='cold-oven'&&v.x===17&&v.y===2&&v.z===6)) && v.material === 'pack5:090');
assert.ok(ovenCells.length && ovenCells.every(({ x, y, z }) =>
  row.fixtures.some(f => (row.hearth ? f.numericId === 177 && f.at.join() === row.hearth.join() : f.asset === 'pack5:090') &&
    f.at.join() === [x, y, z].join())), 'Missing authored oven');
const counter = at(row.publicCell), workerId = scope.site + ':' + row.key + ':baker';
const centre = ([x, y, z]) => [x + .5, y, z + .5];
const { at: door, facing } = placed.mountedEntrances[0];
assert.deepEqual(placed.mountedEntrances.map(e => [e.at, e.facing]), row.paired.entrances.map(e => [at(e.at), e.facing]));
assert.deepEqual(row.publicCourse, row.paired.publicCourses[0].route);
const { nativeWorkday, pairedPublicCourses } = placed.interiors;
assert.equal(placed.interiors.role, 'baker');
assert.deepEqual(nativeWorkday.fixtures, row.fixtures);
assert.equal(pairedPublicCourses.length, 2);
assert.deepEqual(placed.interiors.publicCourse, pairedPublicCourses[0]);
const fullWalk = process.env.BAKERY_FULL_WALK === '1';
const [dx, dz] = { north: [0, -1], south: [0, 1], east: [1, 0], west: [-1, 0] }[facing];

// As in the reviewed shop check, use the shortest physically verified link from a real paver to the exterior tread.
function customerPath(world) {
  const stands = ([x, y, z]) => !collides(world, x + .5, y, z + .5) && collides(world, x + .5, y - .002, z + .5);
  for (const [i, checked] of pairedPublicCourses.entries()) {
    const { course, forward, reverse } = checked;
    assert.ok(forward.ok && reverse.ok);
    assert.deepEqual(course.map(({ x, feet, z }) => [x + .5, feet, z + .5].map(Math.floor)), row.paired.publicCourses[i].route.map(at));
    assert.ok(traverseRetainedDescent(world, course).ok && traverseRetainedDescent(world, course.toReversed()).ok,
      'Paved stage broke the walk to the counter');
  }
  const course = pairedPublicCourses[0].course.map(({ x, feet, z }) => [x + .5, feet, z + .5]);
  assert.deepEqual(course[0].map(Math.floor), door);
  assert.deepEqual(course.at(-1).map(Math.floor), counter);
  const aside = course.at(-2).map(Math.floor);
  assert.ok(stands(aside) && !row.route.some(point => at(point).join() === aside.join()),
    'No space to leave the counter for the next workday');
  if (!fullWalk) return { walkIn: course.slice(-2), start: course.at(-3).map(Math.floor), aside };
  const queue = final.road.map(({ at: [x, y, z] }) => [[x, y + 1, z]]), seen = new Set(queue.map(([cell]) => cell.join()));
  let steps;
  for (const path of queue) {
    const [x, y, z] = path.at(-1);
    if (x === door[0] + dx && z === door[2] + dz && Math.abs(y - door[1]) <= 1) { steps = path; break; }
    if (path.length > 32) continue;
    for (const [ax, az] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (const feet of [y, y + 1, y - 1]) {
      const next = [x + ax, feet, z + az];
      if (seen.has(next.join()) || !stands(next) || !verifyPavedVillageConnections(world, [[[x, y, z], next]]).ok) continue;
      seen.add(next.join());
      queue.push([...path, next]);
    }
  }
  assert.ok(steps, 'No walkable road to the bakery');
  const outside = steps.map(centre).map(([x, feet, z]) => {
    for (let y = feet + .02; y > feet - .6; y -= .005)
      if (!collides(world, x, y, z) && collides(world, x, y - .006, z)) return [x, y, z];
    assert.fail('No ground under customer at ' + [x, feet, z]);
  });
  const lateral = dx ? 2 : 0, shifted = (point, offset) => point.map((value, i) => i === lateral ? value + offset : value);
  outside[outside.length - 1] = shifted(outside.at(-1), course[0][lateral] - door[lateral] - .5);
  return { walkIn: [...outside, ...course], start: steps[0], aside };
}
const saved = await inspectSavedVillageStage(paving, world => ({
  exteriorSeats: warmExterior?validateBakeryWarmExteriorSeats(world,warmExterior):null,
  mounted: villageBakeryStreet(world, scope, plot, roads) ? inspectVillageWorkplaces(world, [plot], [row])[0] : undefined,
  path: customerPath(world),
  views: [18, 20, 16, 22, 14, 12].flatMap(back => [0, 3, -3, 6, -6].map(side =>
    [door[0] + dx * back - dz * side, door[2] + dz * back + dx * side])).flatMap(([x, z]) => {
    const ground = readSettlementPlotBearing(world, x, z, row.biome), feet = ground && ground.topY + 1;
    return ground && !ground.water && !collides(world, x + .5, feet, z + .5) && collides(world, x + .5, feet - .002, z + .5) ? [[x, feet, z]] : [];
  }),
}), { allowCompactPack1: true });
const { mounted, views, path: { walkIn, start, aside } } = saved;
assert.ok(mounted && views.length, 'The saved pair lost its street, baker course or outside view');
const { item } = villageBakeryWares.find(ware => ware.canonicalId === row.canonicalId), supply = deliveryStockForPolicy(row.stockPolicyRevision);
assert.deepEqual([item.id, item.name, supply?.itemId, supply?.canonicalId, supply?.capacity, supply?.recurringLot],
  ['artifice:material:bread', 'Bread', item.id, row.canonicalId, 8, true]);
assert.deepEqual(mounted.publicCell, counter);
assert.deepEqual([nativeWorkday.route, nativeWorkday.publicCell], [mounted.route, mounted.publicCell]);
const routeWindow = bakeryRouteWindow(plot, mounted);
if (routeWindow.decision === 'fresh-candidate-required') {
  console.error(JSON.stringify({ phase:'native-preflight', reason:'route-outside-surface-window',
    scope, workerId, origin:plot.origin, pairSha256:sha(pairBytes), reusable:false, ...routeWindow }));
  process.exit(2);
}
const savedKey = 'mythwrought-civ-' + scope.site + ':' + row.key + '-workday-v1:' + scope.seed;
const front = blueprint.voxels.map(({ x, y, z }) => ({ at: at([x, y, z]) }));
const sign = [door[0], door[1] + 2, door[2]];
const settlement = describeProceduralSettlement(native.site).name;
if (preflight) {
  console.log(JSON.stringify({ ready: true, installed: false, scope, plot, counter, workerId, walkIn, aside, pairSha256: sha(pairBytes) }));
  process.exit(0);
}

const report = { schema: 'mythwrought.village-bakery-installed-job.v1', canonicalId: row.canonicalId, sourceVersion: row.sourceVersion,
  placementContractSha256: row.placementContractSha256, scope, settlement, plot, pairSha256: sha(pairBytes), nativeReportSha256: sha(nativeBytes),
  manifestSha256: seal, runnerSha256: sha(await readFile(new URL(import.meta.url))), candidateOnly: true, admitted: false,
  installed: false, verified: false, jobReady: false, steps: [], errors: [], trades: [], screenshots: {},
  occupation: row.occupation, building: row.building, workerId, route: mounted.route, counter, fixtures: row.fixtures,
  item, policy: row.stockPolicyRevision, capacity: supply.capacity };
const started = performance.now(), file = name => resolve(out, name);
assertPrestigeQualificationLaunch();
await mkdir(out);
const note = async phase => {
  report.steps.push({ phase, seconds: Math.round((performance.now() - started) / 100) / 10 });
  console.log(report.steps.at(-1).seconds + 's ' + phase);
  await writeFile(file('report.json'), JSON.stringify(report, null, 2) + '\n');
};
const mime = { '.mjs': 'text/javascript', '.js': 'text/javascript', '.html': 'text/html', '.json': 'application/json', '.png': 'image/png',
  '.css': 'text/css', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.gz': 'application/gzip' };
const server = createServer(async (request, response) => {
  try {
    const path = new URL(request.url, 'http://localhost').pathname;
    // Keep the initial document commit distinctly later than the observed launch in the saved History.
    if (path === '/preboot') await new Promise(done => setTimeout(done, 650));
    if (path === '/preboot') return response.writeHead(200, { 'content-type': 'text/html' }).end('<!doctype html><title>Private bakery check</title>');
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
  env: { CHROMIUM_EXECUTABLE_PATH: process.env.CHROMIUM_EXECUTABLE_PATH || '/usr/bin/chromium' },
});
report.browser = identity;
let context, page, player, serving = true;
const travelSize = { width: 320, height: 180 }, pictureSize = { width: 836, height: 470 };
const capture = async name => {
  report.screenshots[name] = sha(await page.screenshot({ path: file(name) }));
};
const wait = (check, arg, timeout = 60000) => page.waitForFunction(check, arg, { timeout, polling: 100 }).then(handle => handle.jsonValue());

async function launch(label) {
  const args=process.env.CHROMIUM_ARGS?.trim().split(/\s+/).filter(Boolean) ?? [...process.env.PRESTIGE_NATIVE_GPU === '1' ? ['--enable-gpu'] : ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'], '--disable-crash-reporter'];
  (report.browserLaunches??=[]).push({phase:label,args:[...args]});
  context = await chromium.launchPersistentContext(profile, { executablePath, headless: true, viewport: { width: 640, height: 360 }, isMobile: true, hasTouch: true, args });
  page = context.pages()[0] ?? await context.newPage();
  page.setDefaultTimeout(90000);
  report.browserVersion = context.browser()?.version();
  page.on('pageerror', error => report.errors.push(error.message));
  page.on('crash', () => report.errors.push('renderer crashed'));
  await custody.begin(page, label);
  await armPrestigeQualification(page,origin,scope,[sha(placement),sha(paving)]);
  if (label === 'cold') await page.addInitScript(key => { globalThis.initialBakerWorkday = localStorage.getItem(key); },
    V8_STORAGE_PREFIX + savedKey);
}
async function boot() {
  await context.setOffline(true);
  const cdp = await context.newCDPSession(page);
  await cdp.send('Network.enable');
  const disconnected = { offline: true, latency: 0, downloadThroughput: -1, uploadThroughput: -1 };
  await cdp.send('Network.emulateNetworkConditions', disconnected);
  const response = await page.goto(origin + '/?alpha-preview', { waitUntil: 'domcontentloaded' });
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
  (report.prestigeQualification ??= []).push({phase:report.boots.length===1?'warm':'cold',...await verifyPrestigeQualification(page,scope,[sha(placement),sha(paving)])});
  player = await page.evaluateHandle(trackShopPlayer);
  if (await page.locator('#closeHelp').isVisible()) await page.locator('#closeHelp').tap();
  await page.evaluate(({ site, id }) => {
    // Read one real pose per second and all observed duty changes. Leave simulation time and movement to the game.
    const trace = globalThis.bakerTrace = [];
    setInterval(() => {
      const worker = window.__mythwroughtTest?.ordinaryVillageWorkday('baker', site);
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
  const live = await page.evaluate(async ({ seed, road, fixtures, doors, includeConstructionFence }) => {
    const [{ readVillagePlacementSave }, { mountainV8Storage }] = await Promise.all([
      import('/src/civilization/placement-save-repair.mjs'), import('/src/manual-biomes/mountain-v8-isolated-storage.mjs')]);
    const game = window.__mythwroughtTest;
    const banks = readVillagePlacementSave(mountainV8Storage(localStorage), seed, { includePack3: true, includeConstructionFence });
    const states = new Map(JSON.parse(banks.pack2[0]).cells.map(([x, y, z, , state]) => [[x, y, z].join(), state]));
    return { banks, doors: doors.map(point => ({ point, block: game.block(...point), state: states.get(point.join()) })),
      road: road.map(point => game.block(...point)), fixtures: fixtures.map(({ point, pack5, symbolicManual }) => {
        const cell = pack5 ? game.pack5Block(...point) : game.manual14Block(...point);
        return cell && (pack5 ? { at: point, asset: cell.symbolicId, variant: cell.variant, orientation: cell.rotation, anchor: cell.anchor } :
          { at: point, numericId: cell.numericId, orientation: cell.orientation, ...(symbolicManual ? { asset: cell.asset } : {}) });
      }) };
  }, { seed: scope.seed, includeConstructionFence: Boolean(row.manual14Rows),
    road: final.road.map(paver => paver.at), doors: row.paired.doors.map(d => at(d.at)),
    fixtures: row.fixtures.map(f => ({ point: at(f.at), pack5: f.asset?.startsWith('pack5:'), symbolicManual: Boolean(f.asset && !f.asset.startsWith('pack5:')) })) });
  assert.deepEqual(live.road, final.road.map(() => 71));
  assert.ok(live.doors.length === row.paired.doors.length && live.doors.every(({point,block,state}, i) => {
    const door = row.paired.doors[i];
    return point.join() === at(door.at).join() && state?.open === true && block === state.id &&
      state.rotation === ['north', 'east', 'south', 'west'].indexOf(door.facing);
  }), 'All authored exterior and interior leaves must still open');
  assert.deepEqual(live.fixtures, row.fixtures.map(f => bakeryFixtureExpectedAt(f, at(f.at))));
  const base = raw => { const saved = JSON.parse(raw); return { ...saved, edits: [...saved.edits].sort((a, b) =>
    a[0] - b[0] || a[1] - b[1] || a[2] - b[2] || a[3] - b[3]) }; };
  assert.deepEqual(Object.keys(live.banks).sort(), Object.keys(final.staged).sort(), 'Unexpected saved bakery owners');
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
const faceBaker = async () => {
  await page.setViewportSize(pictureSize);
  await aimStockVoxel(page, mounted.route.at(-1).map((value, axis) => axis === 1 ? value : Math.floor(value)), 1.2);
  await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(() => done()))));
};
/** Whole shop front from natural ground, kept only when the game has drawn every visible section of it. */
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
    .filter(({ species, distance }) => !species.endsWith(':baker') && distance <= 24) };
});
const customer = () => wait(([x, y, z]) => {
  const game = window.__mythwroughtTest, now = game.m5ObservedPose();
  return game.flightInfo().resident && now.onGround && !now.creative && Math.floor(now.x) === x && Math.floor(now.z) === z &&
    Math.abs(now.feet - y) <= .025 && now;
}, counter);
/** The registered baker itself, grounded at its station, after at least this many whole completed shifts. */
const guard = (phase, tile, stops) => checkCustomer(player, scope.seed, phase, tile, stops);
const dutyOptions = (phase, cycle, off = false) => ({
  phase, scope, id:workerId, route:mounted.route, intents:row.intents, publicShift:row.publicShift,
  cycle, off, tile:off ? aside : counter,
  actorId:serving ? report.firstShift?.actor.id : undefined,
});
const duty = (phase, cycle, timeout, off) => waitForDuty(player, dutyOptions(phase, cycle, off), timeout);
const baker = (cycle, timeout) => duty(!serving ? 'cold' : !report.firstShift ? 'first-shift' :
  cycle === report.firstShift.completedCycles ? 'paid-counter' : 'refill-counter', cycle, timeout);
const readWorkday = () => page.evaluate(async key => {
  const { mountainV8Storage } = await import('/src/manual-biomes/mountain-v8-isolated-storage.mjs');
  return mountainV8Storage(localStorage).getItem(key);
}, savedKey);
const panel = () => page.locator('dialog.stock-commerce-dialog[open]');
const outcomes = (ledger, kind) => JSON.parse(ledger).receipts.filter(({ request }) => request.source === 'civ:commerce:' + kind)
  .map(({ outcome }) => JSON.parse(outcome));
const balances = ledger => {
  const { merchantAccount: account, inventory, adventure } = JSON.parse(JSON.parse(ledger).state);
  assert.equal(adventure.pendingTrade, null);
  assert.ok(Number.isSafeInteger(account.stock) && account.stock >= 0 && account.stock <= supply.capacity);
  return { wallet: account.wallet, funds: account.funds, stock: account.stock, bread: inventory?.stock?.[item.id] ?? 0,
    cycle: account.lastSupplyCycle };
};
async function walk(stops) {
  await guard('before-walk', undefined, stops);
  const result = await walkStockStopBatch(page, stops, -1.15, 240000, false, player);
  if (result.blocked?.incident) refuseDuty(result.blocked.incident.reason, {phase:'walk',blocked:result.blocked});
  assert.ok(!result.blocked && result.completed.length === stops.length, 'Customer blocked at ' + JSON.stringify(result.blocked));
  return result;
}
// The counter is staffed until the customer leaves. Keep real trusted taps,
// but avoid a separate Playwright stability/scroll cycle for each stationary
// commerce button. Use normal locator actionability if the center isn't live.
async function touchOffer(button) {
  const point = await button.evaluate(el => {
    if (!(el instanceof HTMLButtonElement) || !el.closest('dialog.stock-commerce-dialog[open]') ||
        el.matches(':disabled,[aria-disabled=true]') || !el.checkVisibility({checkOpacity:true,checkVisibilityCSS:true})) return null;
    const box = el.getBoundingClientRect(), x = box.x + box.width / 2, y = box.y + box.height / 2;
    if (box.width < 2 || box.height < 2 || !el.contains(document.elementFromPoint(x, y))) return null;
    return {x, y};
  });
  if (!point) return button.tap();
  await page.touchscreen.tap(point.x, point.y);
}
const serviceMark = phase => (report.serviceTiming ??= []).push({
  phase, ms: Math.round(performance.now() - started),
});
async function openTrade() {
  await page.getByRole('button', { name: 'Trade', exact: true }).tap();
  const [label] = await Promise.all([panel().getAttribute('aria-label'),
    panel().getByRole('heading', { name: 'Buy Bread', exact: true }).waitFor()]);
  assert.equal(label, 'Trade at ' + row.building);
}
async function closeTrade() {
  await touchOffer(panel().getByRole('button', { name: 'Close', exact: true }));
  await panel().waitFor({ state: 'detached' });
}
async function trade(side, units, previous) {
  const offer = panel().locator('article').filter({ hasText: side + ' ' + item.name });
  // Keep the fresh ledger read and refuse a change between adjacent purchases.
  const [raw] = await Promise.all([readOrdinaryServiceLedger(page, scope), offer.waitFor()]);
  assert.equal(sha(raw), previous, 'Unexpected ledger change before quote');
  const before = balances(raw);
  assert.equal(await offer.count(), 1);
  await touchOffer(offer.getByRole('button', { name: 'Review offer', exact: true }));
  await panel().getByText(units + ' coins — confirm to trade.', { exact: true }).waitFor();
  const [text] = await Promise.all([panel().innerText(),
    report.trades.length < 2 && capture(side.toLowerCase() + '-quote.png')]);
  serviceMark(side + '-quoted');
  await confirmDuty(player, dutyOptions('paid-confirmation', before.cycle), routeWindow.keys);
  await touchOffer(panel().getByRole('button', { name: 'Confirm trade', exact: true }));
  await panel().getByText('Trade confirmed.', { exact: true }).waitFor();
  const [ledger, worker, visitor] = await Promise.all([readOrdinaryServiceLedger(page, scope),
    baker(before.cycle), customer()]);
  assert.equal(worker.completedCycles, before.cycle);
  const after = balances(ledger);
  const actions = outcomes(ledger, 'action'), actual = actions.at(-1);
  assert.equal(actions.length, report.trades.length + 1);
  assert.deepEqual([actual.kind, actual.merchantId, actual.itemId, actual.side, actual.quantity, actual.totalUnits],
    ['adventure-trade', row.canonicalId, item.id, side.toLowerCase(), 1, units]);
  const sign = side === 'Buy' ? 1 : -1;
  assert.deepEqual(after, { wallet: before.wallet - sign * units, funds: before.funds + sign * units,
    stock: before.stock - sign, bread: before.bread + sign, cycle: before.cycle });
  report.trades.push({ quote: units + ' coins', text, actual, worker, customer: visitor,
    before, after, ledgerSha256: sha(ledger) });
  serviceMark(side + '-paid');
}

async function observeRefill() {
  const prior = report.trades.at(-1).after, cycle = prior.cycle + 1;
  assert.ok(cycle <= supply.capacity);
  await page.setViewportSize(travelSize);
  await guard('leaving-counter', counter, [centre(counter), centre(aside)]);
  report.restockMovement = { out: await walk([centre(aside)]) };
  serviceMark('stepped-aside');
  const off = await duty('refill-away', cycle, 900000, true);
  assert.equal(off.tradeAvailable, false);
  assert.equal(off.worker.completedCycles, cycle);
  report.restockMovement.off = off;
  serviceMark('next-cycle-off-counter');
  report.restockMovement.back = await walk([centre(counter)]);
  const [, worker] = await Promise.all([customer(), baker(cycle, 900000)]);
  assert.equal(worker.completedCycles, cycle);
  serviceMark('refill-staffed');
  await faceBaker();
  await openTrade();
  const ledger = await readOrdinaryServiceLedger(page, scope), after = balances(ledger);
  const receipt = outcomes(ledger, 'restock').at(-1);
  assert.deepEqual([receipt.kind, receipt.merchantId, receipt.itemId, receipt.cycle, receipt.quantity],
    ['adventure-merchant-restock', row.canonicalId, item.id, cycle, 1]);
  assert.deepEqual(after, { ...prior, cycle, stock: prior.stock + 1 });
  report.refill = { before: prior, after, worker, receipt, ledgerSha256: sha(ledger) };
  await capture('restocked.png');
  await closeTrade();
  return ledger;
}

try {
  await launch('warm');
  await page.goto(origin + '/preboot');
  await page.evaluate(async () => {
    localStorage.setItem('mythwrought-v010-render-preset', 'economy');
    await navigator.serviceWorker.register('/sw-m5.js', { scope: '/', updateViaCache: 'none' });
  });
  await wait(() => navigator.serviceWorker.controller?.state === 'activated', null, 420000);
  assert.ok(await recoverScopedSettlementFixture(page, { identity: scope, placement, paving, expected: [sha(placement), sha(paving)], name: settlement }));
  await note('installed sealed service worker and mounted the native pair');
  await boot();
  report.installed = true;
  report.held = await held();
  await note('exact site, paved road and all owner banks open offline from the installed build');
  report.front = await outside();
  await note(report.front.ready ? 'every visible section of the shop front drawn from natural ground' : 'shop front seen from natural ground, not every section drawn: ' + report.front.reason);
  if(warmExterior){
    try{
      const proof=await captureBakeryWarmExterior(page,warmExterior,exteriorIdentity,{file,writeFile});
      report.warmExterior={visualReportSha256:proof.sha256,visualOwners:proof.receipt.visualUnion.owners.length,wallSeconds:proof.receipt.wallSeconds,reviewPending:true};
      await note('actual complete exterior owner union captured in same warm session; independent review pending');
    }catch(error){
      // Do not falsify visual credit, discard a valid merchant job, or replay its
      // workday just because a camera requires a later visual-only supplement.
      report.warmExterior={failed:true,reason:error.message};
      await writeFile(file('visual-refusal.json'),JSON.stringify({...exteriorIdentity,reason:error.message,verified:false,jobReady:false},null,2)+'\n',{flag:'wx'});
      await note('warm exterior evidence refused; real workday continues');
    }
  }
  // The stock street validator covers both complete approaches. Only the measured portion below is a live input walk.
  await page.setViewportSize(travelSize);
  await guard('before-customer-approach');
  await stand(start, .1);
  const walked = await walk(walkIn);
  report.customerWalk = { fullWalk, from: start, stops: walkIn.length, completed: walked.completed.length, blocked: null,
    arrived: walked.completed.at(-1).reached, steps: walked.completed };
  await customer();
  await note('customer walked to the bakery counter on the verified public route');
  await guard('counter', counter, [centre(counter), centre(aside)]);
  report.firstShift = await baker(1, 900000);
  serviceMark('first-staffed');
  await faceBaker();
  await capture('counter.png');
  await note('baker back at the authored counter after shift ' + report.firstShift.completedCycles);
  await openTrade();
  const firstLedger = await readOrdinaryServiceLedger(page, scope);
  const initial = balances(firstLedger);
  assert.deepEqual(initial, { wallet: 1000, funds: 1000, stock: report.firstShift.completedCycles, bread: 0,
    cycle: report.firstShift.completedCycles });
  report.initial = initial;
  serviceMark('first-stock');
  await trade('Buy', 120, sha(firstLedger));
  await trade('Sell', 80, report.trades[0].ledgerSha256);
  await trade('Buy', 120, report.trades[1].ledgerSha256);
  await capture('trade.png');
  await closeTrade();
  report.surroundings = await around();
  await note('bought at 120, sold back at 80 and bought again at 120 coins');
  const paidAndRestocked = await observeRefill();
  report.warmTrace = await page.evaluate(() => globalThis.bakerTrace);
  requireRefillTrace(report.warmTrace, mounted.route, row.intents, report.firstShift.completedCycles);
  await note('next completed workday delivered one more Bread without changing the paid inventory or purse');
  if (!await page.locator('#save').isVisible()) {
    await page.locator('#menu').tap();
    if (await page.locator('#advancedMenu').getAttribute('open') === null) await page.locator('#advancedMenu summary').first().tap();
  }
  await guard('before-save', counter);
  await page.locator('#save').tap();
  assert.ok(await wait(() => document.querySelector('#status')?.textContent === 'World edits verified and saved'));
  report.saved = 'World edits verified and saved';
  await capture('saved.png');
  const workday = await readWorkday(), ledger = await readOrdinaryServiceLedger(page, scope), state = JSON.parse(JSON.parse(ledger).state);
  assert.equal(ledger, paidAndRestocked);
  assert.deepEqual(await held(), report.held);
  const restocks = outcomes(ledger, 'restock'), account = state.merchantAccount, movement = JSON.parse(JSON.parse(workday).payload);
  assert.deepEqual([state.merchantOffer.terms.merchantId, state.merchantOffer.terms.itemId, state.merchantOffer.terms.stockPolicyRevision,
    state.merchantOffer.terms.stockCapacity, state.merchantOffer.terms.stock], [row.canonicalId, item.id, row.stockPolicyRevision, supply.capacity, 0]);
  assert.equal(restocks.length, 2);
  assert.ok(restocks.every((lot, i) => lot.kind === 'adventure-merchant-restock' && lot.merchantId === row.canonicalId &&
    lot.itemId === item.id && lot.quantity === lot.cycle - (restocks[i - 1]?.cycle ?? 0) && lot.quantity > 0));
  assert.deepEqual(outcomes(ledger, 'action'), report.trades.map(t => t.actual));
  const lots = restocks.reduce((total, lot) => total + lot.quantity, 0);
  assert.equal(lots, account.lastSupplyCycle, 'One lot for each completed workday while the shelf has room');
  assert.deepEqual([account.wallet, account.funds, account.stock, state.inventory.stock], [840, 1160, lots - 1, { [item.id]: 1 }]);
  assert.deepEqual([movement.id, movement.placement], [workerId, sha(placement)]);
  assert.equal(movement.movement.completedCycles, account.lastSupplyCycle);
  Object.assign(report, { restocks, account, inventory: state.inventory.stock });
  await writeFile(file('ledger.json'), ledger);
  await writeFile(file('workday.json'), workday);
  report.warm = { ledgerSha256: sha(ledger), workdaySha256: sha(workday), completedCycles: movement.movement.completedCycles };
  await guard('after-save', counter);
  await note('normal Settings Save kept the paid ledger, the bought item and the workday');
  await retireSavedTab(page, origin);
  await context.close(); context = null;
  await custody.closed('warm');
  await stop(); serving = false;
  await assert.rejects(fetch(origin, { signal: AbortSignal.timeout(4000) }), error => error.cause?.code === 'ECONNREFUSED');
  await launch('cold');
  await boot();
  const coldWorkday = await page.evaluate(() => globalThis.initialBakerWorkday);
  assert.equal(coldWorkday, workday);
  assert.deepEqual(await held(), report.held);
  const coldLedger = await readOrdinaryServiceLedger(page, scope);
  assert.equal(coldLedger, ledger);
  await writeFile(file('cold-ledger.json'), coldLedger);
  await writeFile(file('cold-workday.json'), coldWorkday);
  await page.setViewportSize(travelSize);
  await guard('before-cold-counter');
  await stand(counter);
  const [visitor, recovered] = await Promise.all([customer(), baker(report.warm.completedCycles, 420000)]);
  assert.equal(await readOrdinaryServiceLedger(page, scope), ledger, 'Reopening must not change a paid ledger');
  await faceBaker();
  // A fresh owner key alone does not prove the physical Pack5 wall anchors were
  // drawn. Reuse the existing ray-selected ground Pack5 stock visual witness
  // after the real cold HP/workday/ledger gates, not an extra gameplay replay.
  const coldVisualHealth = async () => {
    await guard('cold-counter-visual-health', counter);
    const health = await player.evaluate(p => p.readiness());
    assert(health.state === 'ready' && health.measured?.authority === 'canonical' &&
      health.measured.health === 100 && !health.readinessFault && !health.incident &&
      health.lease === true, 'Cold visual requires actual unchanged authoritative HP100');
    return health;
  };
  const coldVisual = await waitPublicanColdPack5(page, { paving, stage: final, seat: counter,
    seed: scope.seed, scope, reportPath: file('cold-pack5-readiness.json'), writeFile,
    health: coldVisualHealth, capture: async () => {
      await capture('cold-counter.png'); return report.screenshots['cold-counter.png'];
    } });
  if (coldVisual) {
    report.coldPack5Readiness = coldVisual;
    if (row.canonicalId === 'r2:bakery:enchanted-forest:medium:01' &&
        row.sourceVersion === '8fbe7dcdd8ae6833ab04efd4bb107035a8a0c3a5c587a02f71770c0e173ccf17') {
      const evidence = JSON.parse(await readFile(file('cold-pack5-readiness.json')));
      const hasGroundWall = JSON.parse(final.staged.pack5[0]).entries.some(v => v[1] < 20 && v[3] === 'pack5:079');
      if (hasGroundWall) assert(evidence.plan.required.some(k => k.includes('/pack5:079/')),
        'Briarwood cold counter requires a physically first-hit backed wall anchor');
    }
  } else await capture('cold-counter.png');
  await guard('after-cold-counter', counter);
  const graphics = await page.evaluate(() => window.__mythwroughtTest.mobAcceptanceSnapshot());
  assert.deepEqual([graphics.glError, graphics.contextLost, report.errors], [0, false, []]);
  report.cold = { origin: 'ECONNREFUSED', fromServiceWorker: true, ledgerSha256: sha(coldLedger), workdaySha256: sha(coldWorkday), exactOwners: true,
    balances: balances(coldLedger), restoredTrace: await page.evaluate(() => globalThis.bakerTrace),
    worker: recovered, customer: visitor, glError: graphics.glError, contextLost: graphics.contextLost };
  await retireSavedTab(page, origin);
  await context.close(); context = null;
  await custody.closed('cold');
  // Persist the independently re-read closed History and session audit before any
  // subsequent visual-only browser launch can change the physical profile.
  const visitAudit = {launcherSha256: custody.data.launcherSha256,
    sessions: custody.data.launches[1].sessions,
    documentHistory: await readDocumentHistory(profile, custody.data)};
  checkColdCustody(custody.data, visitAudit);
  await writeFile(file('visit-audit.json'), JSON.stringify(visitAudit, null, 2) + '\n', {flag:'wx'});
  await mkdir(file('closed-custody'));
  const closedHistory = await readFile(resolve(profile,'Default','History'));
  assert.equal(sha(closedHistory), visitAudit.documentHistory.sha256);
  await writeFile(resolve(file('closed-custody'),'History'), closedHistory, {flag:'wx'});
  for (const session of visitAudit.sessions) {
    const raw = await readFile(resolve(profile,'Default','Sessions',session.name));
    assert.equal(sha(raw),session.sha256);
    await writeFile(resolve(file('closed-custody'),session.name), raw, {flag:'wx'});
  }
  assert.deepEqual(report.errors, []);
  report.verified = report.jobReady = true;
  await note('cold offline reopen kept the same baker, stock, ledger, road and building');
} catch (error) {
  report.failure = error.stack ?? String(error);
  if (error.dutyRefusal) {
    report.verified = report.jobReady = false;
    const sample = error.dutyRefusal.sample ?? error.dutyRefusal.last?.sample;
    if (sample) report.failureState = { pose: sample.customer, worker: sample.worker, status: sample.status };
    report.dutyRefusal = { ...error.dutyRefusal, workerId, scope, pairSha256: report.pairSha256,
      canonicalId: row.canonicalId, sourceVersion: row.sourceVersion, origin: plot.origin,
      wallMs: Math.round(performance.now() - started),
      paid: report.trades.length, lastLedgerSha256: report.trades.at(-1)?.ledgerSha256 };
    await writeFile(file('duty-refusal.json'), JSON.stringify(report.dutyRefusal, null, 2)+'\n', {flag:'wx'});
    console.error(JSON.stringify(report.dutyRefusal));
  }
  // A duty refusal already includes its triggering observation.
  if (!error.dutyRefusal) report.failureState = await page?.evaluate(site => {
    const game = window.__mythwroughtTest;
    return { pose: game?.m5ObservedPose(), trace: globalThis.bakerTrace, worker: game?.ordinaryVillageWorkday('baker', site), venue: game?.ordinaryVillageAcceptance(site),
      status: document.querySelector('#status')?.textContent, panel: document.querySelector('dialog.stock-commerce-dialog[open]')?.innerText };
  }, scope.site).catch(() => null);
  if (error.dutyRefusal?.reason !== 'observer-unavailable') await page?.screenshot({ path: file('failure.png'), timeout: 8000 }).catch(() => {});
  console.error(report.failure);
  process.exitCode = 1;
} finally {
  if (context) await context.close().catch(() => {});
  if (serving) await stop();
  report.custody = custody.data;
  report.wallSeconds = Math.round((performance.now() - started) / 100) / 10;
  await writeFile(file('report.json'), JSON.stringify(report, null, 2) + '\n');
}
