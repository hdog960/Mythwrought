const __prestigeInstalledDependency=ordinaryTheaterBrowserDependency({requireFromLauncher:exactRunnerRequire(import.meta.url)});
import { createRequire as exactRunnerRequire } from 'node:module';
// One registered Village butcher at one real site: street walk, completed shift, paid trades, normal Save, cold offline reopen.
// Runs a sealed candidate-only build in an empty profile. It writes evidence only and grants no catalog or site authority.
// node tests/civ-village-butcher-browser.mjs NATIVE_REPORT PAIR SEAL_SHA256 OUT   (CHROMIUM_EXECUTABLE_PATH, PRESTIGE_NATIVE_GPU=1)
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, resolve } from 'node:path';
import { deliveryStockForPolicy } from '../src/age-of-discovery/commerce-settlement.mjs';
import { inspectVillageWorkplaces } from '../src/civilization/desert-village-workplaces.mjs';
import { openOrdinaryDesertProduction } from '../src/civilization/ordinary-desert-production.mjs';
import { villageButcherForPlot } from '../src/civilization/original-village-butchers.mjs';
import { villageButcherWares } from '../src/civilization/original-shop-wares.mjs';
import { villageButcherStreet } from '../src/civilization/ordinary-village-butcher.mjs';
import { consecutiveVillageRoadStages, openVillagePlacementStage, villagePlacementStageScope } from '../src/civilization/placement-stage.mjs';
import { describeProceduralSettlement } from '../src/civilization/settlement-identity.mjs';
import { readSettlementPlotBearing } from '../src/civilization/site-discovery.mjs';
import { collides } from '../src/voxel.mjs';
import { ordinaryTheaterBrowserDependency } from '../tools/civilization/ordinary-theater-browser-dependency.mjs';
import { inspectSavedVillageStage } from '../tools/civilization/village-plot-replay.mjs';
import { aimStockVoxel, walkStockStopBatch } from './helpers/aetherwilds-stock-walk.mjs';
import { readOrdinaryPlacementReceipts, readOrdinaryServiceLedger } from './helpers/civ-ordinary-service-ledger.mjs';
import { retireSavedTab, startColdCustody } from './helpers/civ-prestige-cold-custody.mjs';
import { visualFrameHandoff } from './helpers/civ-prestige-visual-handoff.mjs';
import { recoverScopedSettlementFixture } from './helpers/civ-reviewed-offline-stage.mjs';

const [nativeFile, pairFile, seal, out] = process.argv.slice(2);
assert.ok(nativeFile && pairFile && /^[a-f0-9]{64}$/.test(seal ?? '') && out, 'Pass NATIVE_REPORT PAIR SEAL_SHA256 OUT');
const sha = value => createHash('sha256').update(typeof value === 'string' || Buffer.isBuffer(value) ? value : JSON.stringify(value)).digest('hex');
const nativeBytes = await readFile(nativeFile), pairBytes = await readFile(pairFile), manifestBytes = await readFile('nonblock-stage-assets.json');
assert.equal(sha(manifestBytes), seal, 'This checkout is not the sealed build');
const { assets } = JSON.parse(manifestBytes), native = JSON.parse(nativeBytes), { placement, paving } = JSON.parse(pairBytes);
const scope = villagePlacementStageScope(placement);
assert.ok(consecutiveVillageRoadStages(placement, paving, scope));
const final = openVillagePlacementStage(paving, scope).stage, [plot] = final.plots, row = villageButcherForPlot(plot);
assert.ok(final.plots.length === 1 && row, 'Expected one registered Village butcher');
const placed = native.results.find(result => result.canonicalId === row.canonicalId)?.accepted;
assert.deepEqual([native.saveUnchanged, native.site.id, placed?.stageSha256, placed?.pavedStageSha256, placed?.publicApproachCourse?.placementSha256],
  [true, scope.site, sha(placement), sha(paving), sha(placement)], 'The native report must describe this exact pair');
const stock = await openOrdinaryDesertProduction({ assets: new URL('http://localhost/'),
  fetcher: async url => new Response(await readFile('assets/civilization/' + new URL(url).pathname.slice(1))) });
const entry = stock.catalog.get(row.canonicalId);
assert.ok(entry?.settlements?.includes('village') && sha(entry.placement) === row.placementContractSha256, 'Expected the candidate-only catalog row');
const roads = final.road.map(({ at }) => at.join(',')), at = local => local.map((value, axis) => value + plot.origin[axis]);
const door = at(row.publicCourse[0]), blueprint = await stock.catalog.loadBlueprint(row.canonicalId, { settlement: 'village', version: row.sourceVersion });
const saved = await inspectSavedVillageStage(paving, world => ({
  mounted: villageButcherStreet(world, scope, plot, roads) ? inspectVillageWorkplaces(world, [plot], [row])[0] : undefined,
  // Natural dry standing places north of the door, far enough to see the whole front.
  views: [22, 24, 20, 26, 18, 16, 14].flatMap(back => [0, 3, -3, 6, -6].map(side => [door[0] + side, door[2] - back])).flatMap(([x, z]) => {
    const ground = readSettlementPlotBearing(world, x, z, row.biome), feet = ground && ground.topY + 1;
    return ground && !ground.water && !collides(world, x + .5, feet, z + .5) && collides(world, x + .5, feet - .002, z + .5) ? [[x, feet, z]] : [];
  }),
}), { allowCompactPack1: true });
const { mounted, views } = saved;
assert.ok(mounted && views.length, 'The saved pair lost its street, butcher course or outside view');
const { item } = villageButcherWares.find(ware => ware.canonicalId === row.canonicalId), supply = deliveryStockForPolicy(row.stockPolicyRevision);
const counter = at(row.publicCell), workerId = scope.site + ':' + row.key + ':butcher';
const savedKey = 'mythwrought-civ-' + scope.site + ':' + row.key + '-workday-v1:' + scope.seed;
// Real steps from the paved street, up the natural approach, through the one north door and along the shop floor.
const centre = ([x, y, z]) => [x + .5, y, z + .5];
const street = placed.publicApproachCourse.winner.course.map(({ x, feet, z }) => [x + .5, feet, z + .5]);
const customerCourse = [...street, ...row.publicCourse.slice(2).map(local => centre(at(local)))];
const front = blueprint.voxels.map(({ x, y, z }) => ({ at: at([x, y, z]) }));
const sign = [door[0], door[1] + 2, door[2]];
const settlement = describeProceduralSettlement(native.site).name;

const report = { schema: 'mythwrought.village-butcher-installed-job.v1', canonicalId: row.canonicalId, sourceVersion: row.sourceVersion,
  placementContractSha256: row.placementContractSha256, scope, settlement, plot, pairSha256: sha(pairBytes), nativeReportSha256: sha(nativeBytes),
  manifestSha256: seal, candidateOnly: true, admitted: false, verified: false, steps: [], errors: [], trades: [] };
const started = performance.now(), file = name => resolve(out, name);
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
    if (path === '/preboot') return response.writeHead(200, { 'content-type': 'text/html' }).end('<!doctype html><title>Private butcher check</title>');
    assert.ok(Object.hasOwn(assets, '.' + path), 'unsealed');
    const body = await readFile(path === '/' ? 'index.html' : '.' + path);
    assert.equal(sha(body), assets['.' + path]);
    response.writeHead(200, { 'content-type': path === '/' ? 'text/html' : mime[extname(path)] ?? 'application/octet-stream', 'cache-control': 'no-store' }).end(body);
  } catch { response.writeHead(404).end(); }
});
await new Promise((ready, refused) => server.once('error', refused).listen(0, '127.0.0.1', ready));
const origin = 'http://127.0.0.1:' + server.address().port, profile = file('profile'), custody = await startColdCustody(profile, origin);
const stop = () => new Promise(done => { server.close(done); server.closeAllConnections(); });
const { chromium, executablePath, identity } = __prestigeInstalledDependency;
report.browser = identity;
let context, page, serving = true;
const wait = (check, arg, timeout = 60000) => page.waitForFunction(check, arg, { timeout, polling: 100 }).then(handle => handle.jsonValue());

async function launch(label) {
  context = await chromium.launchPersistentContext(profile, { executablePath, headless: true, viewport: { width: 640, height: 360 },
    isMobile: true, hasTouch: true, args: [...process.env.PRESTIGE_NATIVE_GPU === '1' ? ['--enable-gpu'] :
      ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'], '--disable-crash-reporter'] });
  page = context.pages()[0] ?? await context.newPage();
  page.setDefaultTimeout(30000);
  page.on('pageerror', error => report.errors.push(error.message));
  page.on('crash', () => report.errors.push('renderer crashed'));
  await custody.begin(page, label);
  if (label === 'cold') await page.addInitScript(key => { globalThis.initialButcherWorkday = localStorage.getItem(key); },
    'mythwrought-mountain-v8-isolated-v1:' + savedKey);
}
async function boot() {
  await context.setOffline(true);
  const response = await page.goto(origin + '/?alpha-preview', { waitUntil: 'domcontentloaded' });
  assert.ok(response?.fromServiceWorker());
  assert.equal(sha(await response.body()), assets['./']);
  await wait(({ seed, generator }) => {
    const game = window.__mythwroughtTest, world = game?.fourBiomeProfile();
    return world?.seed === seed && world.generator === generator && game.ordinarySettlementStatus().saveLease;
  }, scope, 180000);
  if (await page.locator('#closeHelp').isVisible()) await page.locator('#closeHelp').tap();
}
/** Exact committed receipts, six saved owner banks, every paver and every named fixture. */
async function held() {
  const receipt = await readOrdinaryPlacementReceipts(page, scope);
  assert.deepEqual(receipt, { placementSha256: sha(placement), pavedStageSha256: sha(paving), plots: final.plots });
  const live = await page.evaluate(async ({ seed, road, fixtures }) => {
    const [{ readVillagePlacementSave }, { mountainV8Storage }] = await Promise.all([
      import('/src/civilization/placement-save-repair.mjs'), import('/src/manual-biomes/mountain-v8-isolated-storage.mjs')]);
    const game = window.__mythwroughtTest;
    return { banks: readVillagePlacementSave(mountainV8Storage(localStorage), seed, { includePack3: true }),
      road: road.map(point => game.block(...point)), fixtures: fixtures.map(({ point, pack5 }) => {
        const cell = pack5 ? game.pack5Block(...point) : game.manual14Block(...point);
        return cell && (pack5 ? { asset: cell.symbolicId, variant: cell.variant, orientation: cell.rotation } :
          { numericId: cell.numericId, orientation: cell.orientation });
      }) };
  }, { seed: scope.seed, road: final.road.map(paver => paver.at), fixtures: row.fixtures.map(f => ({ point: at(f.at), pack5: Boolean(f.asset) })) });
  assert.deepEqual(live.road, final.road.map(() => 71));
  assert.deepEqual(live.fixtures, row.fixtures.map(({ at: _, ...fixture }) => fixture.asset ?
    { asset: fixture.asset, variant: fixture.variant, orientation: fixture.orientation } : fixture));
  const base = raw => { const saved = JSON.parse(raw); return { ...saved, edits: [...saved.edits].sort((a, b) =>
    a[0] - b[0] || a[1] - b[1] || a[2] - b[2] || a[3] - b[3]) }; };
  assert.deepEqual(base(live.banks.base[0]), base(final.staged.base[0]));
  const banks = Object.keys(final.staged).filter(owner => owner !== 'base');
  for (const owner of banks) assert.deepEqual(live.banks[owner], final.staged[owner], owner);
  return { receipt, road: live.road, fixtures: live.fixtures,
    banks: { base: sha(base(live.banks.base[0])), ...Object.fromEntries(banks.map(owner => [owner, sha(live.banks[owner])])) } };
}
const stand = async (point, tolerance = .05) => {
  await page.evaluate(to => window.__mythwroughtTest.teleportCave(...to), point);
  return wait(({ point: [x, y, z], tolerance }) => {
    const game = window.__mythwroughtTest, now = game.m5ObservedPose();
    return game.flightInfo().resident && now.onGround && Math.floor(now.x) === x && Math.floor(now.z) === z && Math.abs(now.feet - y) < tolerance && now;
  }, { point, tolerance });
};
const faceButcher = async () => {
  await aimStockVoxel(page, mounted.route.at(-1).map((value, axis) => axis === 1 ? value : Math.floor(value)), 1.2);
  await page.waitForTimeout(400);
};
/** Whole shop front from natural ground, kept only when the game has drawn every visible section of it. */
async function outside() {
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
    await page.screenshot({ path: file('front.png') });
    if (witness.ready) break;
  }
  return witness;
}
/** What else was near: customer health and every hostile creature the game had put within 24 cells. */
const around = () => page.evaluate(() => {
  const game = window.__mythwroughtTest, now = game.m5ObservedPose();
  return { health: game.mobAcceptanceSnapshot().health, creatures: game.mobRoster().map(({ species, position }) =>
    ({ species, position, distance: Math.round(Math.hypot(position[0] - now.x, position[2] - now.z) * 10) / 10 }))
    .filter(({ species, distance }) => !species.endsWith(':butcher') && distance <= 24) };
});
const customer = () => wait(([x, y, z]) => {
  const game = window.__mythwroughtTest, now = game.m5ObservedPose();
  return game.flightInfo().resident && now.onGround && !now.creative && Math.floor(now.x) === x && Math.floor(now.z) === z &&
    Math.abs(now.feet - y) <= .025 && now;
}, counter);
/** The registered butcher itself, grounded at its station, after at least this many whole completed shifts. */
const butcher = (cycles, timeout) => wait(({ site, id, intent, cycles, station }) => {
  const game = window.__mythwroughtTest, worker = game?.ordinaryVillageWorkday('butcher', site), spot = worker?.actor?.position;
  return worker?.id === id && worker.actor.grounded && worker.intent === intent && worker.completedCycles >= cycles &&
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
async function openTrade() {
  await page.getByRole('button', { name: 'Trade', exact: true }).tap();
  await panel().waitFor();
  assert.equal(await panel().getAttribute('aria-label'), 'Trade at ' + row.building);
}
async function trade(side, units) {
  const offer = panel().locator('article').filter({ hasText: side + ' ' + item.name });
  await offer.waitFor();
  assert.equal(await offer.count(), 1);
  await offer.getByRole('button', { name: 'Review offer', exact: true }).tap();
  await panel().getByText(units + ' coins — confirm to trade.', { exact: true }).waitFor();
  await panel().getByRole('button', { name: 'Confirm trade', exact: true }).tap();
  await panel().getByText('Trade confirmed.', { exact: true }).waitFor();
  const actual = outcomes(await readOrdinaryServiceLedger(page, scope), 'action').at(-1);
  assert.deepEqual([actual.kind, actual.merchantId, actual.itemId, actual.side, actual.quantity, actual.totalUnits],
    ['adventure-trade', row.canonicalId, item.id, side.toLowerCase(), 1, units]);
  report.trades.push({ quote: units + ' coins', actual, worker: await butcher(1), customer: await customer() });
}

try {
  await launch('warm');
  await page.goto(origin + '/preboot');
  await page.evaluate(() => navigator.serviceWorker.register('/sw-m5.js', { scope: '/', updateViaCache: 'none' }).then(() => true));
  await wait(() => navigator.serviceWorker.controller?.state === 'activated', null, 180000);
  assert.ok(await recoverScopedSettlementFixture(page, { identity: scope, placement, paving, expected: [sha(placement), sha(paving)], name: settlement }));
  await boot();
  report.held = await held();
  await note('exact site, paved road and all six owner banks open offline from the installed build');
  report.front = await outside();
  await note(report.front.ready ? 'every visible section of the shop front drawn from natural ground' : 'shop front seen from natural ground, not every section drawn: ' + report.front.reason);
  // The first completed shift is what stocks the shop, so the customer sets out once the butcher is on the way back.
  const paver = final.road.toSorted((a, b) => Math.hypot(a.at[0] - street[0][0], a.at[2] - street[0][2]) -
    Math.hypot(b.at[0] - street[0][0], b.at[2] - street[0][2]))[0].at;
  await stand([paver[0], paver[1] + 1, paver[2]], .1);
  await wait(({ site, travel }) => {
    const worker = window.__mythwroughtTest.ordinaryVillageWorkday('butcher', site);
    return worker?.completedCycles >= 1 && worker.intent === travel;
  }, { site: scope.site, travel: row.intents.travel[row.publicShift] }, 420000);
  const walk = await walkStockStopBatch(page, customerCourse, 0, 240000);
  report.customerWalk = { from: paver, stops: customerCourse.length, completed: walk.completed.length, blocked: walk.blocked ?? null, arrived: walk.completed.at(-1)?.reached };
  assert.ok(!walk.blocked && walk.completed.length === customerCourse.length, 'The customer could not walk from the street to the counter');
  await customer();
  await note('customer walked from the paved street through the north door to the counter');
  report.firstShift = await butcher(1, 420000);
  await faceButcher();
  await page.screenshot({ path: file('counter.png') });
  await note('butcher back at the authored counter after shift ' + report.firstShift.completedCycles);
  await openTrade();
  await trade('Buy', 120);
  await trade('Sell', 80);
  await trade('Buy', 120);
  await page.screenshot({ path: file('trade.png') });
  await panel().getByRole('button', { name: 'Close', exact: true }).tap();
  report.surroundings = await around();
  await note('bought at 120, sold back at 80 and bought again at 120 coins');
  if (!await page.locator('#save').isVisible()) {
    await page.locator('#menu').tap();
    if (await page.locator('#advancedMenu').getAttribute('open') === null) await page.locator('#advancedMenu summary').first().tap();
  }
  await page.locator('#save').tap();
  assert.ok(await wait(() => document.querySelector('#status')?.textContent === 'World edits verified and saved'));
  report.saved = 'World edits verified and saved';
  const workday = await readWorkday(), ledger = await readOrdinaryServiceLedger(page, scope), state = JSON.parse(JSON.parse(ledger).state);
  const restocks = outcomes(ledger, 'restock'), account = state.merchantAccount, movement = JSON.parse(JSON.parse(workday).payload);
  assert.deepEqual([state.merchantOffer.terms.merchantId, state.merchantOffer.terms.itemId, state.merchantOffer.terms.stockPolicyRevision,
    state.merchantOffer.terms.stockCapacity, state.merchantOffer.terms.stock], [row.canonicalId, item.id, row.stockPolicyRevision, supply.capacity, 0]);
  assert.ok(restocks.length >= 1 && restocks.every(lot => lot.merchantId === row.canonicalId && lot.itemId === item.id));
  const lots = restocks.reduce((total, lot) => total + lot.quantity, 0);
  assert.equal(lots, Math.min(account.lastSupplyCycle, supply.capacity), 'One lot for each completed workday');
  assert.deepEqual([account.wallet, account.funds, account.stock, state.inventory.stock], [840, 1160, lots - 1, { [item.id]: 1 }]);
  assert.deepEqual([movement.id, movement.placement], [workerId, sha(placement)]);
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
  assert.equal(await page.evaluate(() => globalThis.initialButcherWorkday), workday);
  assert.deepEqual(await held(), report.held);
  assert.equal(await readOrdinaryServiceLedger(page, scope), ledger);
  await stand(counter);
  const visitor = await customer(), recovered = await butcher(report.warm.completedCycles, 420000);
  assert.equal(await readOrdinaryServiceLedger(page, scope), ledger, 'Reopening must not change a paid ledger');
  await faceButcher();
  await page.screenshot({ path: file('cold-counter.png') });
  const graphics = await page.evaluate(() => window.__mythwroughtTest.mobAcceptanceSnapshot());
  assert.deepEqual([graphics.glError, graphics.contextLost, report.errors], [0, false, []]);
  report.cold = { origin: 'ECONNREFUSED', fromServiceWorker: true, ledgerSha256: sha(ledger), workdaySha256: sha(workday), exactOwners: true,
    worker: recovered, customer: visitor, glError: graphics.glError, contextLost: graphics.contextLost };
  report.verified = report.jobReady = true;
  await note('cold offline reopen kept the same butcher, stock, ledger, road and building');
} catch (error) {
  report.failure = error.stack ?? String(error);
  report.failureState = await page?.evaluate(site => {
    const game = window.__mythwroughtTest;
    return { pose: game?.m5ObservedPose(), worker: game?.ordinaryVillageWorkday('butcher', site), venue: game?.ordinaryVillageAcceptance(site),
      status: document.querySelector('#status')?.textContent, panel: document.querySelector('dialog.stock-commerce-dialog[open]')?.innerText };
  }, scope.site).catch(() => null);
  await page?.screenshot({ path: file('failure.png'), timeout: 8000 }).catch(() => {});
  console.error(report.failure);
  process.exitCode = 1;
} finally {
  if (context) {
    if (report.verified) await retireSavedTab(page, origin).catch(() => {});
    await context.close().catch(() => {});
    if (report.verified) await custody.closed('cold');
  }
  if (serving) await stop();
  report.custody = custody.data;
  report.wallSeconds = Math.round((performance.now() - started) / 100) / 10;
  await writeFile(file('report.json'), JSON.stringify(report, null, 2) + '\n');
}
