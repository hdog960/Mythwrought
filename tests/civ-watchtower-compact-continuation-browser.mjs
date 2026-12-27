const __prestigeInstalledDependency=installedBrowserDependency({requireFromLauncher:createRequire(import.meta.url)});
import { installedBrowserDependency } from '../tools/civilization/ordinary-theater-browser-dependency.mjs';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, readdir, rename, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { gunzipSync } from 'node:zlib';
import { decodeManual14ExpandedDocument } from '../src/builder-assets/manual14-expanded-documents.mjs';
import { consecutiveVillageRoadStages, openVillagePlacementStage } from '../src/civilization/placement-stage.mjs';
import { describeProceduralSettlement } from '../src/civilization/settlement-identity.mjs';
import { worldSlotKey } from '../src/seeds.mjs';
import { walkStockStopBatch } from './helpers/aetherwilds-stock-walk.mjs';
import { recoverScopedSettlementFixture } from './helpers/civ-reviewed-offline-stage.mjs';

const [cityPath, output, mode, ...extra] = process.argv.slice(2);
assert.ok(cityPath && output && !extra.length && (mode === undefined || mode === '--preflight'));
const env = process.env;
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const townBytes = await readFile(new URL('../docs/developer-checkpoints/evidence/2026-12-14/original-temperate-watchtower-expanded-stock-fixture.json.gz', import.meta.url));
assert.equal(sha(townBytes), '36920441f16aca3c26637ba9dfb14505c1e34a0941cd4490ec8c5ce19ed94f4e');
const cityBytes = await readFile(cityPath);
assert.equal(sha(cityBytes), '1f180c161a2752cd33f632e5e90bffe40dc7c8ac09bd85d55a7c302a64fec1e8');
const town = JSON.parse(gunzipSync(townBytes));
const city = JSON.parse(gunzipSync(cityBytes));
const { identity, result } = city;
assert.deepEqual(identity, { ...town.identity, site: 'civ:surface-v1:-1777979795:-1:-2' });
assert.deepEqual([sha(city.placement), sha(city.paving)], [
  'e6cb6a1e40b1fcdc3c95cf8f4e0c138a6a2ef1c8136a88d8a3affda6e85328e9',
  'bcfe724f384f6aa9d421702c253e99b253bdbc83979b22103a9c69aee9ed0bb4',
]);
assert.ok(consecutiveVillageRoadStages(city.placement, city.paving, identity));
const { stage: cityPlaced } = openVillagePlacementStage(city.placement, identity);
const { stage: cityPaved } = openVillagePlacementStage(city.paving, identity);
const expected = [result.placement, result.paving];
assert.deepEqual(cityPlaced.before.manual14.map(sha), [town.edit.hashes[1], town.edit.hashes[0]]);
assert.deepEqual(cityPaved.staged.manual14.map(sha), result.constructionDigests);
assert.deepEqual(cityPaved.staged.manual14.map(raw => raw.length), [132994, 324026]);
assert.equal(result.sourceRows, 4470);
const cityPlot = cityPlaced.plots.find(plot => plot.canonicalId === 'r3:watchtower:temperate:medium:1');
assert.deepEqual([cityPlot.origin, cityPlot.turns, cityPlot.sourceVersion], [[-440, 8, -1046], 0,
  'ff2e4c1324692fcd19937fad8ca6874febf00f2e08c32957e08e984e97e2547d']);
const [outsideX, outsideY, outsideZ] = city.exterior[0];
const cityEntrance = [outsideX + .5, outsideY, outsideZ + .5];
const compact = decodeManual14ExpandedDocument(cityPaved.staged.manual14[0], identity);
assert.equal(compact.revision, 4);
const historical = { key: worldSlotKey(179), raw: JSON.stringify({ schema: 1, seed: 179, edits: [[42, 64, -42, 3]] }) };
const report = { identity, town: town.tower, city: cityPlot, inputs: [sha(townBytes), sha(cityBytes)],
  cityStages: expected, scopedConstructionOnly: true, errors: [] };
const save = async stage => {
  if (stage) report.stage = stage;
  await writeFile(output + '.writing', JSON.stringify(report, null, 2) + '\n');
  await rename(output + '.writing', output);
};
await save('authenticated original stages and exact save bytes');
if (mode === '--preflight') process.exit(0);

async function pin(origin, release, manifest) {
  assert.match(origin, /^http:\/\/127\.0\.0\.1:\d+\/$/);
  assert.match(manifest, /^[a-f0-9]{64}$/);
  const get = async path => {
    const response = await fetch(new URL(path, origin), { signal: AbortSignal.timeout(15000) });
    assert.ok(response.ok, path);
    return Buffer.from(await response.arrayBuffer());
  };
  const [html, bytes, worker] = await Promise.all([get('index.html'), get('nonblock-stage-assets.json'), get('sw-m5.js')]);
  assert.ok(release && html.toString().includes('content="' + release + '"'));
  assert.equal(sha(bytes), manifest);
  assert.ok(worker.toString().includes("const CACHE_NAME=CACHE_PREFIX+'" + release + "';"));
  return { origin, release, manifest };
}
const [current, older] = await Promise.all([
  pin(env.VEILREACH_ORIGIN, env.CIV_COMPACT_RELEASE, env.CIV_COMPACT_MANIFEST),
  pin(env.CIV_COMPACT_OLD_ORIGIN, env.CIV_COMPACT_OLD_RELEASE, env.CIV_COMPACT_OLD_MANIFEST),
]);
assert.notEqual(current.origin, older.origin);
report.runtime = { current, older };
const profile = env.CIV_COMPACT_PROFILE;
assert.deepEqual(await readdir(profile), [], 'Provide an empty disjoint disposable profile');
const timeout = { timeout: 140000, polling: 160 };
const { chromium } = __prestigeInstalledDependency;
const browserOptions = { executablePath: env.CHROMIUM_EXECUTABLE_PATH,
  viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true };
const started = performance.now();
let context, oldBrowser;

async function launch(offline) {
  context = await chromium.launchPersistentContext(profile, browserOptions);
  await Promise.all(context.pages().map(page => page.close()));
  if (offline) await context.setOffline(true);
}
async function newPage(active) {
  const page = await active.newPage();
  page.on('pageerror', error => report.errors.push(error.message));
  page.on('crash', () => report.errors.push('Chromium renderer crashed'));
  return page;
}
async function openStock(offline, count) {
  const page = await newPage(context);
  const response = await page.goto(current.origin + '?alpha-preview', { waitUntil: 'domcontentloaded' });
  assert.equal(await page.locator('meta[name="mythwrought-release"]').getAttribute('content'), current.release);
  if (offline) assert.ok(response.fromServiceWorker());
  await page.waitForFunction(({ seed, generator, count }) => {
    const game = window.__mythwroughtTest, slot = game?.fourBiomeProfile(), scene = document.querySelector('#scene');
    return slot?.seed === seed && slot.generator === generator && navigator.serviceWorker.controller &&
      game.ordinarySettlementStatus()?.saveLease && Number(scene?.dataset.manual14PhysicalCount) === count;
  }, { ...identity, count }, timeout);
  if (await page.locator('#closeHelp').isVisible()) await page.locator('#closeHelp').tap();
  return page;
}
const capture = page => page.evaluate(async ({ scopes, historical }) => {
  const [{ readVillagePlacementSave }, { inspectCombinedVillagePlacement }, { mountainV8Storage }] = await Promise.all([
    import('/src/civilization/placement-save-repair.mjs'), import('/src/civilization/service-placement.mjs'),
    import('/src/manual-biomes/mountain-v8-isolated-storage.mjs'),
  ]);
  const receipts = await Promise.all(scopes.map(async identity => {
    const result = await inspectCombinedVillagePlacement({ indexedDB, identity, includePaving: true, isCurrent: () => true });
    return { stages: [result.placementSha256, result.pavedStageSha256], receipts: [result.receipt, result.paving] };
  }));
  const game = window.__mythwroughtTest;
  return { image: readVillagePlacementSave(mountainV8Storage(localStorage), scopes[0].seed,
    { includePack3: true, includeConstructionFence: true }), receipts, historical: localStorage.getItem(historical.key),
    uploads: game.gpuUploadFaults(), offline: !navigator.onLine };
}, { scopes: [town.identity, identity], historical });

async function standAt(page, point) {
  await page.evaluate(([x, y, z]) => window.__mythwroughtTest.teleportCave(Math.floor(x), y, Math.floor(z),
    { offsetX: x - Math.floor(x), offsetZ: z - Math.floor(z) }), point);
  await page.waitForFunction(([x, y, z]) => {
    const game = window.__mythwroughtTest, pose = game.m5ObservedPose();
    return pose.onGround && !pose.creative && Math.hypot(pose.x - x, pose.z - z) < .14 &&
      Math.abs(pose.feet - y) < .045 && game.flightInfo().resident;
  }, point, timeout);
}
async function useTownEdit(page, placing) {
  const { stance, cell, support, aim, removeAim } = town.edit;
  await standAt(page, stance);
  if (placing) {
    await page.locator('#menu').tap();
    if (await page.locator('#advancedMenu').getAttribute('open') === null) await page.locator('#advancedMenu summary').tap();
    await page.locator('#manual14Select').selectOption('10');
    if (await page.locator('#closeHelp').isVisible()) await page.locator('#closeHelp').tap();
  }
  await page.evaluate(point => window.__mythwroughtTest.aimAtStagedPoint(...point), placing ? aim : removeAim);
  await page.waitForFunction(target => document.querySelector('#scene')?.dataset.targetBlock === target.join(','),
    placing ? support : cell, timeout);
  await page.locator(placing ? '#place' : '#dig').tap();
  await page.waitForFunction(({ cell, numericId }) => window.__mythwroughtTest.block(...cell) === numericId,
    { cell, numericId: placing ? 10 : 0 }, timeout);
  return capture(page);
}
function verifyEdit(before, after, newCount) {
  const { manual14, ...otherOwners } = after.image;
  const { manual14: old, ...oldOtherOwners } = before.image;
  assert.deepEqual([otherOwners, after.receipts, after.historical, after.uploads],
    [oldOtherOwners, before.receipts, historical.raw, []]);
  assert.equal(manual14[1], old[0]);
  const document = decodeManual14ExpandedDocument(manual14[0], identity);
  assert.equal(document.revision, decodeManual14ExpandedDocument(old[0], identity).revision + 1);
  assert.equal(document.pages.reduce((sum, page) => sum + page.changes.filter(({ row }) => row !== null).length, 0), newCount);
  return document;
}

try {
  await launch(false);
  const setupUrl = current.origin + '__watchtower_compact_private';
  await context.route(setupUrl, route => route.fulfill({ contentType: 'text/html', body: '<title>Private reviewed continuation</title>' }));
  const setup = await newPage(context);
  await setup.goto(setupUrl);
  const input = (value, classification) => ({ ...value, name: describeProceduralSettlement({
    id: value.identity.site, biome: 'temperate', classification,
  }).name });
  await save('recover exact original Town pair with the reviewed owner');
  assert.ok(await recoverScopedSettlementFixture(setup, input(town, 'town')));
  assert.ok(await setup.evaluate(async historical => {
    const [{ ensureM5OfflineCache }, { RENDER_PREF }] = await Promise.all([
      import('/src/manual-biomes/m5-offline-registration.mjs'), import('/src/render-budget.mjs'),
    ]);
    localStorage.setItem(historical.key, historical.raw);
    localStorage.setItem(RENDER_PREF, 'battery');
    return (await ensureM5OfflineCache()).supported;
  }, historical));
  await setup.waitForFunction(() => Boolean(navigator.serviceWorker.controller), null, timeout);
  await save('reproduce the exact earlier Town Place and Mine with stock controls');
  const townPage = await openStock(false, 2628);
  assert.equal(sha((await useTownEdit(townPage, true)).image.manual14[0]), town.edit.hashes[0]);
  const prior = await useTownEdit(townPage, false);
  assert.deepEqual(prior.image, cityPlaced.before);
  await townPage.close();
  await save('apply the signed City placement and road to the unmodified exact Town before-image');
  assert.ok(await recoverScopedSettlementFixture(setup, { ...input(city, 'city'), expected, requireExistingBefore: true }));
  await setup.close();
  await context.unroute(setupUrl);
  const stock = await openStock(false, 4470);
  const warm = await capture(stock);
  assert.deepEqual(warm.image, cityPaved.staged);
  assert.deepEqual(warm.receipts[0], prior.receipts[0]);
  assert.deepEqual(warm.receipts.map(chain => chain.stages), [town.expected, expected]);
  assert.deepEqual(warm.receipts.map(chain => chain.receipts.map(receipt => receipt.revision)), [[1, 2], [1, 2]]);
  await save('walk the City’s exact natural original entrance, stair, and observation route');
  const walk = result.navigation.route.map(({ x, z, feet }) => [x + .5, feet, z + .5]);
  assert.equal(walk.length, 53);
  await standAt(stock, cityEntrance);
  report.walk = await walkStockStopBatch(stock, walk);
  assert.equal(report.walk.completed.length, walk.length, JSON.stringify(report.walk.blocked));
  assert.ok(await stock.evaluate(() => {
    const scene = document.querySelector('#scene'), state = window.__mythwroughtTest.mobAcceptanceSnapshot();
    return Number(scene.dataset.manual14MeshVertices) > 0 && Number(scene.dataset.renderedMeshVertices) > 0 &&
      state.glError === 0 && state.contextLost === false;
  }));
  report.nativeAndInstalledRows = 4470;
  const downgradeState = (await context.storageState({ indexedDB: true })).origins.find(row => row.origin === new URL(current.origin).origin);
  assert.ok(downgradeState.indexedDB.some(db => db.stores.some(store => store.records.length)));
  await save('place a stock brick after returning from the City to the original Town');
  const placed = await useTownEdit(stock, true);
  assert.equal(verifyEdit(warm, placed, 4471).revision, 5);
  assert.equal(JSON.parse(placed.image.manual14[0]).state.pageEncoding, 'cells-v1');
  await context.close();
  context = undefined;
  await save('open a new disconnected process and Mine the same stock brick');
  await launch(true);
  const cold = await openStock(true, 4471);
  assert.deepEqual(await capture(cold), { ...placed, offline: true });
  const mined = await useTownEdit(cold, false);
  const final = verifyEdit(placed, mined, 4470);
  assert.deepEqual([final.revision, final.sources, final.pages], [6, compact.sources, compact.pages]);
  await context.close();
  context = undefined;
  await save('reopen both exact original scopes and the recovered Mine offline');
  await launch(true);
  const reopened = await openStock(true, 4470);
  assert.deepEqual(await capture(reopened), mined);
  await standAt(reopened, cityEntrance);
  assert.deepEqual(await capture(reopened), mined);
  report.cold = { hashes: mined.image.manual14.map(sha), revision: final.revision, receipts: warm.receipts.map(chain => chain.stages),
    legacySchema1Unchanged: mined.historical === historical.raw };
  await context.close();
  context = undefined;

  await save('verify the previous installed version refuses the compact generation with literal previous-good');
  const oldOrigin = new URL(older.origin).origin;
  const oldState = { ...downgradeState, origin: oldOrigin };
  oldBrowser = await chromium.launch({ executablePath: browserOptions.executablePath });
  const oldContext = await oldBrowser.newContext({ storageState: { cookies: [], origins: [oldState] } });
  const oldPage = await newPage(oldContext);
  const cloned = () => oldContext.storageState({ indexedDB: true });
  // Use the cloned origin’s serializer order before and after stock startup.
  const beforeDowngrade = await cloned();
  const response = await oldPage.goto(older.origin + '?alpha-preview', { waitUntil: 'domcontentloaded' });
  assert.ok(response.ok() && !response.fromServiceWorker());
  assert.equal(await oldPage.locator('meta[name="mythwrought-release"]').getAttribute('content'), older.release);
  await oldPage.waitForFunction(() => /(?:SAVE PROTECTION|World creation refused).*(?:expanded|construction)/i.test(
    document.querySelector('#notice')?.textContent ?? ''), null, timeout);
  assert.deepEqual(await cloned(), beforeDowngrade);
  report.olderRefusal = await oldPage.locator('#notice').textContent();
  assert.deepEqual(report.errors, []);
  report.pass = true;
  report.stage = 'complete compact stock continuation and rollback protection';
} catch (error) {
  report.failure = error.stack;
  throw error;
} finally {
  report.elapsedMs = Math.round(performance.now() - started);
  await context?.close();
  await oldBrowser?.close();
  await save();
}
