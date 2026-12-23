import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { openVillagePlacementStage } from '../src/civilization/placement-stage.mjs';
import { V8_ACTIVE_KEY, V8_STORAGE_PREFIX } from '../src/manual-biomes/mountain-v8-isolated-storage.mjs';
import { SELECTED_SEED_KEY, worldSlotKey } from '../src/seeds.mjs';
import { storageForVillageImage } from '../tools/civilization/village-plot-replay.mjs';
import { overlandStops, walkStockStop } from './helpers/aetherwilds-stock-walk.mjs';

const [reportPath, stagePath, routesPath, output] = process.argv.slice(2);
assert.ok(reportPath && stagePath && routesPath && output);
const stageBytes = await readFile(stagePath);
const record = (stagePath.endsWith('.gz') ? gunzipSync(stageBytes) : stageBytes).toString();
const sha = value => createHash('sha256').update(value).digest('hex');
const [source, routes] = await Promise.all([readFile(reportPath, 'utf8').then(JSON.parse),
  readFile(routesPath, 'utf8').then(JSON.parse)]);
const { scope } = source;
assert.deepEqual([routes.scope, routes.id, routes.sourceVersion, routes.stageSha256],
  [scope, source.id, source.sourceVersion, sha(record)]);
assert.equal(sha(record), source.stageSha256);
assert.equal(source.replay.exactLeasedWrite, true);
assert.equal(source.productionAdmitted, false);
const { stage } = openVillagePlacementStage(record, scope);
assert.deepEqual(stage?.plots, [{ canonicalId: source.id, sourceVersion: source.sourceVersion,
  origin: source.origin, turns: source.turns }]);
for (const route of [routes.exterior, ...routes.connections, ...routes.lanes.flatMap(row => row.lanes)]) {
  assert.ok(route.forward.ok && route.reverse.ok);
  assert.equal(route.forward.reached, route.path.length);
  assert.equal(route.reverse.reached, route.path.length);
}
const storage = storageForVillageImage(scope.seed, stage.staged);
const stagedRows = Array.from({ length: storage.length }, (_, index) => {
  const key = storage.key(index);
  return [V8_STORAGE_PREFIX + key, storage.getItem(key)];
});
const legacy = [worldSlotKey(179), JSON.stringify({ schema: 1, seed: 179, edits: [[42, 64, -42, 3]] })];
const entries = [...stagedRows, [V8_ACTIVE_KEY, '1'], [SELECTED_SEED_KEY, '179'], legacy];
await mkdir(output, { recursive: true });
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE_PATH });
const context = await browser.newContext({ viewport: { width: 956, height: 440 }, hasTouch: true, isMobile: true });
const page = await context.newPage();
const report = { scope, stageSha256: source.stageSha256, sourceVersion: source.sourceVersion, preparation: 'exact native stage',
  stage: 'installed worker', errors: [], walked: [], productionAdmitted: false };
const origin = process.env.VEILREACH_ORIGIN ?? 'http://127.0.0.1:4185/';
page.on('pageerror', error => report.errors.push(error.message));
const wait = (fn, arg, timeout = 95000) => page.waitForFunction(fn, arg, { timeout, polling: 120 });
const active = () => wait(({ seed, generator }) => {
  const game = window.__mythwroughtTest, profile = game?.fourBiomeProfile();
  return profile?.seed === seed && profile.generator === generator && document.querySelector('#notice').hidden &&
    document.querySelector('#scene').dataset.mobWriter === 'active';
}, scope, 150000);
const owners = () => page.evaluate(async seed => {
  const [{ readVillagePlacementSave }, { mountainV8Storage }] = await Promise.all([
    import('/src/civilization/placement-save-repair.mjs'), import('/src/manual-biomes/mountain-v8-isolated-storage.mjs'),
  ]);
  const game = window.__mythwroughtTest, snapshot = game.snapshot(), gpu = game.mobAcceptanceSnapshot();
  return { image: readVillagePlacementSave(mountainV8Storage(localStorage), seed, { includePack3: true }),
    manual14: snapshot.manual14PhysicalBlocks, pack3: snapshot.pack3PhysicalBlocks,
    glError: gpu.glError, contextLost: gpu.contextLost };
}, scope.seed);
async function saveReport() {
  const path = join(output, 'report.json');
  await writeFile(path + '.writing', JSON.stringify(report, null, 2) + '\n');
  await rename(path + '.writing', path);
}
async function walk(label, path) {
  const visited = [];
  report.walked.push({ label, nativePositions: path.length, visited });
  for (const point of overlandStops(path, [], true)) visited.push(await walkStockStop(page, point));
  await saveReport();
}
try {
  await page.addInitScript(({ activeKey, entries }) => {
    if (localStorage.getItem(activeKey) !== null) return;
    for (const [key, value] of entries) localStorage.setItem(key, value);
  }, { activeKey: V8_ACTIVE_KEY, entries });
  await page.goto(new URL('/?alpha-preview', origin).href, { waitUntil: 'domcontentloaded', timeout: 180000 });
  await active();
  assert.equal(await page.evaluate(async () => {
    const { ensureM5OfflineCache } = await import('/src/manual-biomes/m5-offline-registration.mjs');
    return (await ensureM5OfflineCache()).supported;
  }), true);
  await wait(() => Boolean(navigator.serviceWorker.controller));
  report.release = await page.locator('meta[data-mw-release]').getAttribute('content');
  await context.setOffline(true);
  if (await page.locator('#closeHelp').isVisible()) await page.locator('#closeHelp').tap();
  const [x, y, z] = routes.exterior.path[0];
  await page.evaluate(point => window.__mythwroughtTest.teleportCave(...point), [x, y, z]);
  await wait(([x, y, z]) => {
    const game = window.__mythwroughtTest, pose = game.m5ObservedPose();
    return pose.onGround && !pose.creative && game.flightInfo().resident &&
      Math.hypot(pose.x - x - .5, pose.feet - y, pose.z - z - .5) < .10;
  }, [x, y, z]);
  const before = await owners();
  assert.deepEqual(before.image, stage.staged);
  assert.deepEqual([before.manual14, before.pack3, before.glError, before.contextLost],
    [source.replay.manual14Cells, source.replay.pack3Cells, 0, false]);
  await page.screenshot({ path: join(output, 'original-forest-approach.png') });
  report.stage = 'walk the prepared exterior and six original lanes';
  await walk('south approach', routes.exterior.path);
  const [entry, ...branches] = routes.lanes;
  for (const [index, connection] of routes.connections.entries()) {
    const entryPath = entry.lanes[index].path;
    await walk('entry to lane ' + index, connection.path);
    await walk('lane ' + index + ' to the central court', entryPath);
    if (index === 0) await page.screenshot({ path: join(output, 'original-forest-central-court.png') });
    for (const { to, lanes } of branches) {
      const { path } = lanes[index];
      await walk('lane ' + index + ' to ' + to, path);
      await walk('lane ' + index + ' back from ' + to, path.toReversed());
    }
    await walk('lane ' + index + ' to the original exit', entryPath.toReversed());
    await walk('lane ' + index + ' back to the entrance', connection.path.toReversed());
  }
  await walk('south approach return', routes.exterior.path.toReversed());
  report.stage = 'recover the exact original stage through the disconnected worker';
  assert.ok((await page.reload({ waitUntil: 'domcontentloaded' })).fromServiceWorker());
  await active();
  assert.equal(await page.evaluate(() => navigator.onLine), false);
  assert.deepEqual(await owners(), before);
  assert.equal(await page.evaluate(key => localStorage.getItem(key), legacy[0]), legacy[1]);
  assert.deepEqual(report.errors, []);
  report.owners = { pack3: before.pack3, manual14: before.manual14, glError: before.glError, contextLost: before.contextLost };
  report.exactColdSave = true;
  report.stage = 'complete';
} catch (error) {
  report.failure = String(error);
  throw error;
} finally {
  await saveReport();
  await browser.close();
}
