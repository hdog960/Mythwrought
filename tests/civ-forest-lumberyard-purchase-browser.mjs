const __prestigeInstalledDependency=installedBrowserDependency({requireFromLauncher:createRequire(import.meta.url)});
import { installedBrowserDependency } from '../tools/civilization/ordinary-theater-browser-dependency.mjs';
// One real purchase at the exact Forest yard, in a detached build that its owner has already prepared.
//   CHROMIUM_EXECUTABLE_PATH=... node tests/civ-forest-lumberyard-purchase-browser.mjs STAGE MANIFEST_SHA256 PAIR PAIR_SHA256 NEW_OUTPUT [--preflight]
// The build must already carry the confirmed lumber terms and an owner-made Town row for this yard, and the pair must already hold the
// placement and road. This runner adds none of them: when one is missing it stops before opening a browser.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { createServer } from 'node:net';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { gunzipSync } from 'node:zlib';
import { describeProceduralSettlement } from '../src/civilization/settlement-identity.mjs';
import { receiveForestLumberyardTown, verifyForestLumberyardPurchase } from '../tools/civilization/forest-lumberyard-town.mjs';
import { recoverScopedSettlementFixture } from './helpers/civ-reviewed-offline-stage.mjs';
import { readOrdinaryPlacementReceipts, readOrdinaryServiceLedger } from './helpers/civ-ordinary-service-ledger.mjs';

const [stageArgument, manifestSha256, pairPath, pairSha256, outputArgument, mode, ...extra] = process.argv.slice(2);
assert.ok(outputArgument && !extra.length && (mode === undefined || mode === '--preflight') && /^[a-f0-9]{64}$/.test(manifestSha256),
  'Pass STAGE MANIFEST_SHA256 PAIR PAIR_SHA256 NEW_OUTPUT [--preflight]');
const stage = resolve(stageArgument), output = resolve(outputArgument), sha = bytes => createHash('sha256').update(bytes).digest('hex');

const manifest = await readFile(join(stage, 'nonblock-stage-assets.json'));
assert.equal(sha(manifest), manifestSha256, 'This is not the pinned build');
const packed = await readFile(pairPath), received = receiveForestLumberyardTown(pairPath.endsWith('.gz') ? gunzipSync(packed) : packed, { pairSha256 });
const { scope, plot, counter, workerId, pair } = received, staged = path => import(pathToFileURL(join(stage, path)));
const [yard, policies, production] = await Promise.all([staged('src/civilization/original-forest-lumberyard.mjs'),
  staged('src/age-of-discovery/commerce-settlement.mjs'), staged('src/civilization/ordinary-desert-production.mjs')]);
const terms = policies.forestLumberyardStockPolicy && policies.deliveryStockForPolicy(policies.forestLumberyardStockPolicy);
assert.deepEqual({ ...terms }, { canonicalId: plot.canonicalId, itemId: 'artifice:material:splitwood-slat', capacity: 8 },
  'Blocked: this build does not carry the confirmed lumber terms');
const root = new URL('http://localhost/assets/civilization/');
const { catalog } = await production.openOrdinaryDesertProduction({ assets: root, fetcher: async url =>
  new Response(await readFile(join(stage, 'assets/civilization', new URL(url).pathname.slice(root.pathname.length)))) });
assert.ok(yard.admittedForestLumberyardPlot([plot], catalog), 'Blocked: this build\'s own catalog does not approve this yard for Towns');
if (mode) {
  console.log(JSON.stringify({ ready: true, scope, plot, counter, workerId, pairSha256, manifestSha256, terms, installed: false }));
  process.exit(0);
}

await mkdir(output);
const probe = createServer().listen(0, '127.0.0.1');
await new Promise(ready => probe.once('listening', ready));
const { port } = probe.address(), origin = 'http://127.0.0.1:' + port;
await new Promise(closed => probe.close(closed));
const server = spawn(process.execPath, [fileURLToPath(new URL('../tools/devkit/preview.mjs', import.meta.url)), String(port)], { cwd: stage, stdio: ['ignore', 'pipe', 'inherit'] });
await new Promise((ready, failed) => { server.stdout.once('data', ready); server.once('exit', code => failed(Error('Preview server stopped: ' + code))); });

const { chromium } = __prestigeInstalledDependency, launch = origin + '/?alpha-preview';
const report = { scope, plot, pairSha256, manifestSha256, candidateOnly: true, installed: false, admitted: false, errors: [], steps: [] };
const started = performance.now(), step = message => report.steps.push({ message, seconds: Math.round(performance.now() - started) / 1000 });
let ledger;
const record = async () => { await writeFile(join(output, 'report.json'), JSON.stringify(report, null, 2) + '\n'); if (ledger) await writeFile(join(output, 'ledger.json'), ledger); };

async function openBrowser() {
  const startedMs = Date.now();
  const context = await chromium.launchPersistentContext(join(output, 'profile'), { executablePath: process.env.CHROMIUM_EXECUTABLE_PATH,
    args: process.env.CHROMIUM_ARGS?.split(' '), viewport: { width: 668, height: 375 }, isMobile: true, hasTouch: true });
  const page = context.pages()[0] ?? await context.newPage();
  page.on('pageerror', error => report.errors.push(error.message));
  const wait = (test, argument, timeout = 240000) => page.waitForFunction(test, argument, { timeout, polling: 90 }).then(handle => handle.jsonValue());
  return { startedMs, context, page, wait,
    enterWorld: () => wait(({ seed, generator }) => {
      const profile = window.__mythwroughtTest?.fourBiomeProfile();
      return profile?.seed === seed && profile.generator === generator && document.querySelector('#scene').dataset.mobWriter === 'active';
    }, scope, 420000),
    /** Hold the customer at the counter until the named worker is serving there. */
    async meetWorker(cycles) {
      await page.evaluate(([x, feet, z]) => { window.__mythwroughtTest.teleportCave(x, feet, z); window.__mythwroughtTest.setOrientation(0, -.6); }, counter);
      const worker = await wait(({ site, intent, cycles }) => {
        const worker = window.__mythwroughtTest.ordinaryVillageWorkday('lumber-worker', site);
        return worker?.actor?.grounded && worker.intent === intent && worker.completedCycles === cycles && worker;
      }, { site: scope.site, intent: yard.forestLumberyardTrade.intents.rest[0], cycles }, 600000);
      return { worker, pose: await page.evaluate(() => window.__mythwroughtTest.m5ObservedPose()) };
    },
    read: async () => {
      const bytes = await readOrdinaryServiceLedger(page, scope), workplace = scope.site + ':' + yard.forestLumberyardTrade.key;
      const workday = await page.evaluate(async key => {
        const { mountainV8Storage } = await import('/src/manual-biomes/mountain-v8-isolated-storage.mjs');
        return mountainV8Storage(localStorage).getItem(key);
      }, 'mythwrought-civ-' + workplace + '-workday-v1:' + scope.seed);
      return { bytes, ledgerSha256: sha(bytes), workdaySha256: workday && sha(workday), receipt: await readOrdinaryPlacementReceipts(page, scope) };
    } };
}

try {
  const warm = await openBrowser(), { page } = warm;
  await page.route(origin + '/native-stage-start', route => route.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html>' }));
  await page.goto(origin + '/native-stage-start');
  assert.equal(await page.evaluate(async () => (await (await import('/src/manual-biomes/m5-offline-registration.mjs')).ensureM5OfflineCache()).supported), true);
  await warm.wait(() => Boolean(navigator.serviceWorker.controller), undefined, 420000);
  step('the pinned build is installed for offline use');
  const { name } = describeProceduralSettlement(received.site);
  await recoverScopedSettlementFixture(page, { identity: scope, placement: pair.placement, paving: pair.paving,
    expected: [received.placementSha256, received.pavedStageSha256], name });
  await page.evaluate(async () => localStorage.setItem((await import('/src/render-budget.mjs')).RENDER_PREF, 'battery'));
  await page.goto(launch, { waitUntil: 'domcontentloaded' });
  await warm.enterWorld();
  assert.deepEqual(JSON.parse((await warm.read()).bytes).receipts.map(({ request }) => request.source), ['civ:placement', 'civ:road'], 'This site has traded before');
  step('the stock placement owner signed the exact yard and road; no trade yet');
  if (await page.locator('#closeHelp').isVisible()) await page.locator('#closeHelp').tap();
  Object.assign(report.warm = {}, await warm.meetWorker(1));
  step('the authored lumber worker finished one full day and stands at the freight stop');

  await page.getByRole('button', { name: 'Trade', exact: true }).tap({ timeout: 240000 });
  const panel = page.getByRole('dialog', { name: 'Trade at ' + yard.forestLumberyardTrade.building, exact: true });
  await panel.locator('article').filter({ hasText: 'Buy Splitwood Slat' }).getByRole('button', { name: 'Review offer', exact: true }).tap({ timeout: 240000 });
  await panel.getByText('120 coins — confirm to trade.', { exact: true }).waitFor();
  await page.screenshot({ path: join(output, 'counter.png') });
  await panel.getByRole('button', { name: 'Confirm trade', exact: true }).tap();
  await panel.getByText('Trade confirmed.', { exact: true }).waitFor();
  await panel.getByRole('button', { name: 'Close', exact: true }).tap();
  step('the real trade panel sold one Splitwood Slat for 120 coins');

  await page.locator('#menu').tap();
  if (await page.locator('#advancedMenu').getAttribute('open') === null) await page.locator('#advancedMenu summary').tap();
  await page.locator('#save').tap({ timeout: 65000 });
  report.saved = await page.locator('#status').textContent();
  const { bytes, ...held } = await warm.read();
  ledger = bytes;
  Object.assign(report.warm, held, { startedMs: warm.startedMs });
  await warm.context.close();
  report.warm.closedMs = Date.now();
  step('the normal Settings Save confirmed');
  await record();

  server.removeAllListeners('exit');
  await new Promise(stopped => { server.once('exit', stopped); server.kill(); });
  report.originClosed = await fetch(launch).then(() => 'still open', error => error.cause?.code);
  const cold = await openBrowser(), response = await cold.page.goto(launch, { waitUntil: 'domcontentloaded' });
  report.cold = { startedMs: cold.startedMs, fromServiceWorker: response.fromServiceWorker() };
  await cold.enterWorld();
  const { bytes: reopened, ...recovered } = await cold.read();
  assert.equal(reopened, ledger, 'The offline browser recovered a different ledger');
  if (await cold.page.locator('#closeHelp').isVisible()) await cold.page.locator('#closeHelp').tap();
  const { glError, contextLost } = await cold.page.evaluate(() => window.__mythwroughtTest.mobAcceptanceSnapshot());
  Object.assign(report.cold, recovered, { glError, contextLost }, await cold.meetWorker(1));
  await cold.context.close();
  step('a separate offline browser recovered the same worker, workday, purse and slat');
  report.installed = true;
  verifyForestLumberyardPurchase({ report, ledger, received, terms });
  report.verified = true;
} catch (error) {
  report.failure = String(error?.stack ?? error);
  throw error;
} finally {
  await record();
  server.kill();
}
console.log(JSON.stringify({ verified: true, reportSha256: sha(await readFile(join(output, 'report.json'))), ledgerSha256: sha(ledger), seconds: report.steps.at(-1).seconds }));
