// One real visit to a registered self-service Village temple, in a detached candidate build that already carries its pending row.
//   NODE_PATH=... CHROMIUM_EXECUTABLE_PATH=... node tests/civ-village-temple-browser.mjs MANIFEST_SHA256 PLAN_DIR NEW_OUTPUT [--preflight]
// PLAN_DIR holds the bound request.json, summary.json and ordinary-theater.json of the pending receiver. This runner adds no row, stage or approval.
// The player walks in from the paved road by every authored door, reads and joins at the authored altar and walks out again. After the normal Settings
// Save the server stops, and a separate offline start must reach the same altar on foot and find the same membership.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, join, resolve } from 'node:path';
import { buildStageCacheManifest } from '../scripts/ci/build-stage-cache-manifest.mjs';
import { openOrdinaryDesertProduction } from '../src/civilization/ordinary-desert-production.mjs';
import { openVillagePlacementStage } from '../src/civilization/placement-stage.mjs';
import { describeProceduralSettlement } from '../src/civilization/settlement-identity.mjs';
import { inspectPlacedSettlementTemple, villageTempleForPlot } from '../src/civilization/settlement-temple.mjs';
import { tradePlacementTransform } from '../src/civilization/trade-materializer.mjs';
import { inspectWalkableSettlementEntrance, verifyPavedVillageConnections } from '../src/civilization/village-connection.mjs';
import { pavedRoadPosition } from '../src/civilization/village-road.mjs';
import { collides } from '../src/voxel.mjs';
import { physicalRegionAt } from '../src/world-height.mjs';
import { ordinaryTheaterBrowserDependency } from '../tools/civilization/ordinary-theater-browser-dependency.mjs';
import { covenantName, verifyVillageTempleSource, verifyVillageTempleVisit } from '../tools/civilization/reviewed-village-temple.mjs';
import { inspectSavedVillageStage } from '../tools/civilization/village-plot-replay.mjs';
import { aimStockVoxel, walkStockStopBatch } from './helpers/aetherwilds-stock-walk.mjs';
import { readOrdinaryServiceLedger } from './helpers/civ-ordinary-service-ledger.mjs';
import { retireSavedTab, startColdCustody } from './helpers/civ-prestige-cold-custody.mjs';
import { recoverScopedSettlementFixture } from './helpers/civ-reviewed-offline-stage.mjs';

const [manifestPin, planDir, outputArgument, mode, ...extra] = process.argv.slice(2);
assert(/^[a-f0-9]{64}$/.test(manifestPin ?? '') && outputArgument && !extra.length && [undefined, '--preflight'].includes(mode),
  'Pass MANIFEST_SHA256 PLAN_DIR NEW_OUTPUT [--preflight]');
const sha = bytes => createHash('sha256').update(bytes).digest('hex'), hash = value => sha(JSON.stringify(value));
const out = name => resolve(outputArgument, name), started = performance.now();

// 1. The exact sealed build, bound plan and pending row.
const manifest = await readFile('nonblock-stage-assets.json'), { assets } = JSON.parse(manifest);
assert.equal(sha(manifest), manifestPin, 'This is not the pinned build');
assert.deepEqual(await buildStageCacheManifest(process.cwd()), JSON.parse(manifest), 'Reseal this build first');
const [request, summary, pair] = await Promise.all(['request.json', 'summary.json', 'ordinary-theater.json'].map(name => readFile(join(planDir, name))));
const { site } = JSON.parse(request), native = JSON.parse(summary), { scope, placement, paving } = JSON.parse(pair), { name: villageName } = describeProceduralSettlement(site);
const [plot] = openVillagePlacementStage(placement, scope).stage.plots, paved = openVillagePlacementStage(paving, scope).stage;
const contract = villageTempleForPlot(plot), root = new URL('http://localhost/assets/civilization/');
assert(contract, 'The plan does not hold a registered Village temple');
const { catalog } = await openOrdinaryDesertProduction({ assets: root, fetcher: async url =>
  new Response(await readFile('assets/civilization/' + new URL(url).pathname.slice(root.pathname.length))) });
const entry = catalog.get(plot.canonicalId);
assert(entry?.sourceVersion === plot.sourceVersion && entry.settlements?.includes('village') && hash(entry.placement) === contract.placementContractSha256,
  'Blocked: this build carries no pending Village row for this temple under its pinned contract');
const blueprint = await catalog.loadBlueprint(plot.canonicalId, { settlement: 'village', version: plot.sourceVersion });
const source = verifyVillageTempleSource(blueprint, contract), at = tradePlacementTransform(blueprint, plot), covenant = covenantName(contract);

// 2. The real way in through each authored door, on the mounted and paved Village.
const doors = await inspectSavedVillageStage(paving, async world => {
  assert(verifyPavedVillageConnections(world, [native.route]).ok);
  assert.deepEqual(inspectPlacedSettlementTemple(world, [plot], contract), at(contract.altar), 'The mounted altar is not the authored one');
  const key = cell => cell.join(), floor = new Set(blueprint.voxels.filter(({ kind }) => kind === 'floor').map(({ x, y, z }) => key([x, y + 1, z])));
  const centre = ([x, y, z]) => at([x + .5, y, z + .5], 0);
  const clear = cell => { const [x, y, z] = centre(cell); return floor.has(key(cell)) && !collides(world, x, y, z) && collides(world, x, y - .002, z); };
  const feet = ([x, y, z]) => [x + .5, world.get(x, y - 1, z) === 71 ? pavedRoadPosition(world, x, y, z).feet : y, z + .5];
  return blueprint.openings.filter(({ type }) => type === 'entrance').map((opening, index) => {
    const door = native.entrances[index].door, threshold = { at: door.at, facing: door.facing, road: true };
    const walk = inspectWalkableSettlementEntrance(world, { plan: { entrances: [threshold] }, approaches: [native.approaches[index]] }, threshold);
    assert(walk?.forward.ok && walk.reverse.ok, 'Unwalkable authored door ' + index);
    const from = [opening.x, opening.y, opening.z + 1], seen = new Map([[key(from), null]]), queue = [from];
    assert(clear(from) && clear(contract.altar), 'The authored floor is not clear');
    for (const cell of queue) for (const [dx, dz] of [[0, 1], [1, 0], [-1, 0], [0, -1]]) {
      const next = [cell[0] + dx, cell[1], cell[2] + dz];
      if (seen.has(key(next)) || !clear(next)) continue;
      const a = centre(cell), b = centre(next);
      if (!Array.from({ length: 9 }, (_, i) => i / 8).every(t => !collides(world, ...a.map((v, i) => v + (b[i] - v) * t)))) continue;
      seen.set(key(next), cell);
      queue.push(next);
    }
    assert(seen.has(key(contract.altar)), 'No grounded route from door ' + index + ' to the altar');
    const inside = [];
    for (let cell = contract.altar; cell; cell = seen.get(key(cell))) inside.unshift(centre(cell));
    const course = walk.course.map(({ x, feet: y, z }) => [x + .5, y, z + .5]);
    const road = native.route.slice(0, index ? undefined : -1).map(feet);
    return { door, route: [...road, ...course, ...inside.filter((p, i) => i || !p.every((v, j) => Math.abs(v - course.at(-1)[j]) < .04))] };
  });
}, { allowCompactPack1: true });
const banks = Object.fromEntries(Object.entries(paved.staged).map(([key, value]) => [key, hash(value)]));
const stages = [sha(placement), sha(paving)], report = { schema: 'mythwrought.village-temple-visit.v1', scope, plot, manifestSha256: manifestPin, pairSha256: sha(pair),
  summarySha256: sha(summary), stages, source, altar: {}, images: {}, errors: [], elapsed: {}, settlementApproval: false, catalogApproval: false };
if (mode) {
  console.log(JSON.stringify({ ...report, installed: false, doors: doors.map(({ door, route }) => ({ door, steps: route.length })) }));
  process.exit(0);
}

// 3. The sealed game in one throwaway profile, offline from the first boot.
const { chromium, executablePath, identity: browser } = ordinaryTheaterBrowserDependency();
report.browser = browser;
await mkdir(outputArgument);
const mime = { '.html': 'text/html', '.mjs': 'text/javascript', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css',
  '.webmanifest': 'application/manifest+json', '.gz': 'application/gzip', '.svg': 'image/svg+xml', '.png': 'image/png' };
const server = createServer(async (req, res) => {
  try {
    const { pathname } = new URL(req.url, 'http://localhost');
    if (pathname === '/preboot') return res.writeHead(200, { 'content-type': 'text/html' }).end('<!doctype html><title>Isolated stock fixture</title>');
    if (!Object.hasOwn(assets, '.' + pathname)) throw Error('unsealed path');
    const body = await readFile(pathname === '/' ? 'index.html' : '.' + pathname);
    if (sha(body) !== assets['.' + pathname]) throw Error('stale asset');
    res.writeHead(200, { 'content-type': mime[extname(pathname)] ?? (pathname === '/' ? 'text/html' : 'application/octet-stream'), 'cache-control': 'no-store' }).end(body);
  } catch { res.writeHead(404).end(); }
});
await new Promise((done, fail) => server.once('error', fail).listen(0, '127.0.0.1', done));
const origin = 'http://127.0.0.1:' + server.address().port, profile = out('profile');
const stop = () => new Promise(done => { server.close(done); server.closeAllConnections(); });
let context, page, custody;
const progress = phase => { report.elapsed[phase] = Math.round(performance.now() - started); console.log(phase, report.elapsed[phase]); };
async function launch(label) {
  context = await chromium.launchPersistentContext(profile, { executablePath, headless: true, viewport: { width: 932, height: 430 }, isMobile: true, hasTouch: true,
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-crash-reporter'] });
  page = context.pages()[0] ?? await context.newPage();
  page.on('pageerror', error => report.errors.push(error.message));
  page.on('crash', () => report.errors.push('renderer crashed'));
  page.on('dialog', dialog => dialog.accept());
  page.setDefaultTimeout(120000);
  await custody.begin(page, label);
}
async function boot() {
  await context.setOffline(true);
  const response = await page.goto(origin + '/?alpha-preview', { waitUntil: 'domcontentloaded' });
  assert(response.fromServiceWorker());
  await page.waitForFunction(expected => {
    const test = window.__mythwroughtTest, world = test?.fourBiomeProfile();
    return world?.seed === expected.seed && world.generator === expected.generator && test.ordinarySettlementStatus().saveLease;
  }, scope);
  if (await page.locator('#closeHelp').isVisible()) await page.locator('#closeHelp').tap();
}
// The saved Village itself, read back through the stock owners. No player position is part of it.
const inspect = () => page.evaluate(async ({ scope, roads, fitting, altar }) => {
  const [{ inspectCombinedVillagePlacement }, { mountainV8Storage }, { readVillagePlacementSave }, { settlementStageDigest }] = await Promise.all([
    import('/src/civilization/service-placement.mjs'), import('/src/manual-biomes/mountain-v8-isolated-storage.mjs'),
    import('/src/civilization/placement-save-repair.mjs'), import('/src/civilization/combined-settlement-region.mjs')]);
  const test = window.__mythwroughtTest, storage = mountainV8Storage(localStorage);
  const journal = await inspectCombinedVillagePlacement({ indexedDB, identity: scope, isCurrent: () => true, includePaving: true });
  const image = readVillagePlacementSave(storage, scope.seed, { includePack3: true });
  const cell = altar.asset ? test.pack5Block(...fitting) : test.block(...fitting);
  return { stages: [journal.placementSha256, journal.pavedStageSha256], revisions: [journal.receipt?.revision, journal.paving?.revision], roads,
    paving: roads.map(road => test.block(...road.split(',').map(Number))), faults: test.gpuUploadFaults(),
    altar: altar.asset ? cell?.symbolicId === altar.asset && cell.variant === altar.variant : cell === altar.block,
    banks: Object.fromEntries(await Promise.all(Object.entries(image).map(async ([key, value]) => [key, await settlementStageDigest(JSON.stringify(value))]))) };
}, { scope, roads: paved.road.map(cell => cell.at.join()), fitting: at(contract.fitting.point), altar: contract.fitting });
const controls = page => ({ read: page.getByRole('button', { name: 'Read inscription', exact: true }),
  join: page.getByRole('button', { name: 'Join ' + covenant, exact: true }), leave: page.getByRole('button', { name: 'Leave ' + covenant, exact: true }) });
const workers = () => page.evaluate(id => [...window.__mythwroughtTest.ordinaryVillageAcceptance(id).citizens], scope.site);
const says = async text => (await page.getByText(text, { exact: true }).first().waitFor(), text);
async function picture(name, cell, height) {
  await aimStockVoxel(page, cell, height);
  await page.waitForTimeout(900);
  report.images[name] = sha(await page.screenshot({ path: out(name) }));
}
async function toRoad([x, y, z]) {
  await page.evaluate(([x, y, z]) => window.__mythwroughtTest.teleportCave(Math.floor(x), Math.ceil(y), Math.floor(z)), [x, y, z]);
  await page.waitForFunction(([x, y, z]) => {
    const test = window.__mythwroughtTest, pose = test.m5ObservedPose();
    return test.flightInfo().resident && pose.onGround && !pose.creative && Math.hypot(pose.x - x, pose.z - z) < .06 && Math.abs(pose.feet - y) < .025;
  }, [x, y, z]);
}
// The outside view needs every wall section in the window drawn, not only the player's own.
async function exterior(name) {
  const [x, , z] = doors[0].route[0], keys = [...new Set(blueprint.voxels.map(cell => physicalRegionAt(...at([cell.x, cell.y, cell.z])))
    .filter(cell => Math.abs(cell.cx - Math.floor(x / 16)) <= 2 && Math.abs(cell.cz - Math.floor(z / 16)) <= 2).map(cell => cell.key))];
  const read = () => page.evaluate(keys => {
    const { chunks, pending, graphics } = window.__mythwroughtTest.snapshot();
    return { missing: keys.filter(key => !chunks.includes(key)), pending: keys.filter(key => pending.includes(key)),
      faults: window.__mythwroughtTest.gpuUploadFaults(), ready: graphics.shaderReady && !graphics.lost };
  }, keys);
  let drawn, waited = 0;
  while (!(drawn = await read()).ready || drawn.missing.length || drawn.pending.length || drawn.faults.length) {
    assert(!await page.getByText(/^CREATURE ENCOUNTER/).isVisible(), 'A wild creature sent the player back to spawn. Run this visit again in a new output');
    assert(!drawn.faults.length && (waited += 500) < 60000, 'The outside never finished drawing: ' + JSON.stringify(drawn));
    await page.waitForTimeout(500);
  }
  await picture(name, doors[0].door.at, 1.8);
}
async function walk(points) {
  const trip = await walkStockStopBatch(page, points, 0, 210000);
  assert.equal(trip.completed.length, points.length, JSON.stringify(trip.blocked));
  return trip;
}
try {
  custody = await startColdCustody(profile, origin);
  report.browserCustody = custody.data;
  await launch('warm');
  await page.goto(origin + '/preboot');
  await page.evaluate(async () => { await navigator.serviceWorker.register('/sw-m5.js', { scope: '/', updateViaCache: 'none' }); });
  await page.waitForFunction(() => navigator.serviceWorker.controller?.state === 'activated');
  assert(await recoverScopedSettlementFixture(page, { identity: scope, placement, paving, expected: stages, name: villageName }));
  progress('placed');
  await boot();
  report.warm = await inspect();
  await toRoad(doors[0].route[0]);
  await exterior('front.png');
  const warm = controls(page);
  report.altar.hiddenOnRoad = !await warm.read.isVisible();
  report.doors = [];
  for (const [index, { door, route }] of doors.entries()) {
    const inward = await walk(route);
    await warm.read.waitFor();
    if (!index) {
      assert(!await warm.join.isVisible() && !await warm.leave.isVisible(), 'The covenant was offered before the inscription was read');
      await warm.read.tap();
      report.altar.discovered = await says('Discovered ' + covenant);
      await warm.join.tap();
      report.altar.joined = await says('Joined ' + covenant);
    }
    await warm.leave.waitFor();
    report.altar.member = await warm.leave.textContent();
    if (!index) {
      report.altar.workers = await workers();
      await picture('altar.png', at(contract.fitting.point), .5);
    }
    report.doors.push({ door, route, inward, outward: await walk(route.toReversed()) });
    progress('door-' + index);
  }
  await exterior('returned.png');
  report.ledger = await readOrdinaryServiceLedger(page, scope, 'divinity-v1');
  report.ledgerSha256 = sha(report.ledger);
  await page.locator('#menu').tap();
  if (await page.locator('#advancedMenu').getAttribute('open') === null) await page.locator('#advancedMenu summary').first().tap();
  await page.locator('#save').tap();
  report.settingsSave = await says('World edits verified and saved');
  report.saved = await inspect();
  await retireSavedTab(page, origin);
  await context.close(); context = null;
  await custody.closed('warm');
  await stop();
  await assert.rejects(fetch(origin, { signal: AbortSignal.timeout(4000) }), error => error.cause?.code === 'ECONNREFUSED');
  report.originClosed = 'ECONNREFUSED';
  progress('saved');

  await launch('cold');
  await boot();
  report.cold = await inspect();
  await toRoad(doors[0].route[0]);
  report.coldInward = await walk(doors[0].route);
  const cold = controls(page);
  await cold.leave.waitFor();
  report.altar.coldMember = await cold.leave.textContent();
  await cold.read.tap();
  report.altar.coldReplay = await says('Inscription recorded · ' + covenant);
  report.altar.coldWorkers = await workers();
  await picture('cold-altar.png', at(contract.fitting.point), .5);
  report.coldLedgerSha256 = sha(await readOrdinaryServiceLedger(page, scope, 'divinity-v1'));
  await context.close(); context = null;
  await custody.closed('cold');
  report.ok = true;
  progress('cold');
  const reportBytes = Buffer.from(JSON.stringify(report) + '\n');
  const images = Object.fromEntries(await Promise.all(Object.keys(report.images).map(async name => [name, await readFile(out(name))])));
  console.log(JSON.stringify(verifyVillageTempleVisit({ request, summary, pair, report: reportBytes, blueprint, images })));
} catch (error) {
  report.ok = false;
  report.error = String(error);
  if (page && !page.isClosed()) await page.screenshot({ path: out('failure.png'), timeout: 6000 }).catch(() => {});
  throw error;
} finally {
  await context?.close();
  if (server.listening) await stop();
  await writeFile(out('report.json'), JSON.stringify(report) + '\n', { flag: 'wx' });
}
