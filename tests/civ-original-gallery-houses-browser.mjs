import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { resolveManualFivePackAsset } from '../src/builder-assets/manual-five-pack.mjs';
import { openVillagePlacementStage } from '../src/civilization/placement-stage.mjs';
import { V8_ACTIVE_KEY, V8_STORAGE_PREFIX } from '../src/manual-biomes/mountain-v8-isolated-storage.mjs';
import { SELECTED_SEED_KEY, worldSlotKey } from '../src/seeds.mjs';
import { storageForVillageImage } from '../tools/civilization/village-plot-replay.mjs';
import { walkStockStopBatch } from './helpers/aetherwilds-stock-walk.mjs';

const [intrinsicPath, terrainPath, canonicalId, output] = process.argv.slice(2);
const { VEILREACH_ORIGIN: origin, CHROMIUM_EXECUTABLE_PATH: executablePath, CIV_GALLERY_PROFILE: profile,
  CIV_GALLERY_RELEASE: expectedRelease } = process.env;
assert.ok(intrinsicPath && terrainPath && canonicalId && output && /^http:\/\/(localhost|127\.0\.0\.1):\d+\/$/.test(origin));
assert.ok(!profile || expectedRelease);
const [intrinsic, terrain] = await Promise.all([intrinsicPath, terrainPath].map(path => readFile(path).then(JSON.parse)));
const source = intrinsic.results.find(row => row.canonicalId === canonicalId);
const placement = terrain.results.find(row => row.canonicalId === canonicalId);
assert.equal(source?.state, 'native-compatible');
assert.equal(placement?.state, 'native-placement');
assert.equal(placement.sourceVersion, source.sourceVersion);
const scope = { seed: terrain.seed, generator: terrain.generator, site: terrain.site.id };
const record = await readFile(terrainPath + '.' + canonicalId.replaceAll(':', '-') + '.stage.json', 'utf8');
const stageSha256 = createHash('sha256').update(record).digest('hex');
assert.equal(stageSha256, placement.accepted.stageSha256);
const { stage } = openVillagePlacementStage(record, scope);
assert.deepEqual(stage.plots, [{ canonicalId, sourceVersion: source.sourceVersion, origin: placement.accepted.origin, turns: 0 }]);
const moves = source.fixtureOverrides.filter(([, patch]) => patch.at);
assert.equal(moves.length, 1);
const [, mount] = moves[0];
const fixture = resolveManualFivePackAsset('pack4:064', { numericId: 177, orientation: mount.orientation });
const at = (point, from = [0, 0, 0]) => point.map((coordinate, axis) => coordinate - from[axis] + placement.accepted.origin[axis]);
const lamp = at(mount.at), [offset] = fixture.supportOffsets;
const backing = lamp.map((coordinate, axis) => coordinate + offset[axis]);
const bed = at(source.rooms[0].bed, source.nativeOrigin);
const route = source.rooms[0].route.map(point => at(point, source.nativeOrigin));
const save = storageForVillageImage(scope.seed, stage.staged);
const legacy = [worldSlotKey(179), JSON.stringify({ schema: 1, seed: 179, edits: [[42, 64, -42, 3]] })];
const rows = Array.from({ length: save.length }, (_, index) => {
  const key = save.key(index);
  return [V8_STORAGE_PREFIX + key, save.getItem(key)];
});
rows.push([V8_ACTIVE_KEY, '1'], [SELECTED_SEED_KEY, '179'], legacy);

const { chromium } = createRequire(import.meta.url)('playwright');
const options = { executablePath, args: ['--enable-webgl', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] };
const viewport = { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true };
const browser = profile ? null : await chromium.launch(options);
const context = profile ? await chromium.launchPersistentContext(profile, { ...options, ...viewport }) : await browser.newContext(viewport);
const page = await context.newPage();
page.setDefaultNavigationTimeout(180000);
if (profile) await Promise.all(context.pages().filter(tab => tab !== page).map(tab => tab.close()));
const report = { canonicalId, sourceVersion: source.sourceVersion, scope, stageSha256, stage: 'open the exact original house in stock RPG',
  groundStops: [], errors: [] };
page.on('pageerror', error => report.errors.push(error.message));
const write = () => writeFile(output, JSON.stringify(report, null, 2) + '\n');
async function ready() {
  await page.waitForFunction(({ seed, generator, lamp, backing }) => {
    const test = window.__mythwroughtTest, profile = test?.fourBiomeProfile();
    return profile?.seed === seed && profile.generator === generator && test.m5ObservedPose()?.creative === false &&
      test.manual14Block(...lamp)?.asset === 'pack4:064' && test.pack5Block(...backing)?.symbolicId === 'pack5:080' &&
      document.querySelector('#notice').hidden;
  }, { ...scope, lamp, backing }, { timeout: 150000 });
}
async function readHouse() {
  return page.evaluate(async ({ seed, lamp, backing, bed, includePack3, legacy }) => {
    const [{ readVillagePlacementSave }, { mountainV8Storage }] = await Promise.all([
      import('/src/civilization/placement-save-repair.mjs'), import('/src/manual-biomes/mountain-v8-isolated-storage.mjs'),
    ]);
    const test = window.__mythwroughtTest, light = test.manual14Block(...lamp), wall = test.pack5Block(...backing),
      bedding = test.pack5Block(...bed);
    return { image: readVillagePlacementSave(mountainV8Storage(localStorage), seed, { includePack3 }),
      light: { asset: light.asset, orientation: light.orientation, supports: light.supports },
      wall: { asset: wall.symbolicId, variant: wall.variant, rotation: wall.rotation },
      bed: { asset: bedding.symbolicId, variant: bedding.variant, rotation: bedding.rotation },
      historical: localStorage.getItem(legacy), glError: test.mobAcceptanceSnapshot().glError };
  }, { seed: scope.seed, lamp, backing, bed, includePack3: Object.hasOwn(stage.staged, 'pack3'), legacy: legacy[0] });
}

try {
  await write();
  await page.addInitScript(({ active, rows, reuse }) => {
    const key = 'mythwrought-gallery-fixture-loaded';
    if (reuse && sessionStorage.getItem(key) === null || localStorage.getItem(active) === null) {
      for (const [key, value] of rows) localStorage.setItem(key, value);
      sessionStorage.setItem(key, 'true');
    }
  }, { active: V8_ACTIVE_KEY, rows, reuse: Boolean(profile) });
  if (profile) await context.setOffline(true);
  const response = await page.goto(origin + '?alpha-preview', { waitUntil: 'domcontentloaded' });
  if (profile) assert.ok(response.fromServiceWorker());
  await ready();
  report.release = await page.locator('meta[data-mw-release]').getAttribute('content');
  if (expectedRelease) assert.equal(report.release, expectedRelease);
  if (!profile) assert.ok(await page.evaluate(async () =>
    (await (await import('/src/manual-biomes/m5-offline-registration.mjs')).ensureM5OfflineCache()).supported));
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
  await context.setOffline(true);
  const before = await readHouse();
  assert.deepEqual(before.image, stage.staged);
  assert.deepEqual(before.light, { asset: 'pack4:064', orientation: fixture.orientation, supports: [backing] });
  assert.equal(before.wall.variant, 'hearth-running-bond');
  assert.deepEqual(before.bed, { asset: 'pack5:082', variant: source.rooms[0].bedVariant, rotation: source.rooms[0].bedRotation });
  assert.equal(before.historical, legacy[1]);
  assert.equal(before.glError, 0);
  report.stage = 'walk the original grounded bedroom route through live construction';
  await write();
  if (await page.locator('#closeHelp').isVisible()) await page.locator('#closeHelp').tap();
  await page.evaluate(([x, y, z]) => {
    const cx = Math.floor(x), cz = Math.floor(z);
    return window.__mythwroughtTest.teleportCave(cx, y, cz, { offsetX: x - cx, offsetZ: z - cz });
  }, route[0]);
  await page.waitForFunction(([x, y, z]) => {
    const pose = window.__mythwroughtTest.m5ObservedPose();
    return pose.onGround && Math.abs(pose.feet - y) < .035 && Math.hypot(pose.x - x, pose.z - z) < .15;
  }, route[0], { timeout: 75000 });
  report.stage = 'wait for the original house to stream into the game renderer';
  await write();
  const mesh = await page.waitForFunction(() => {
    const canvas = document.querySelector('#scene');
    const furnishingVertices = Number(canvas.dataset.pack5MeshVertices);
    return furnishingVertices > 0 && { furnishingVertices, chunks: Number(canvas.dataset.loadedChunks) };
  }).then(handle => handle.jsonValue());
  report.stage = 'walk the original grounded bedroom route through live construction';
  await write();
  const { completed, blocked } = await walkStockStopBatch(page, route.slice(1), -.18);
  report.groundStops = completed;
  assert.equal(blocked, undefined, JSON.stringify(blocked));
  report.stage = 'recover both construction owners from the offline stock save';
  await write();
  assert.equal((await page.reload({ waitUntil: 'domcontentloaded' }))?.fromServiceWorker(), true);
  await ready();
  assert.ok(await page.evaluate(() => !navigator.onLine));
  assert.deepEqual(await readHouse(), before);
  assert.deepEqual(report.errors, []);
  report.recovered = { lamp, backing, bed, light: before.light, wall: before.wall, bedding: before.bed, mesh,
    exactSave: true, historical: true, offline: true };
  report.stage = 'original gallery mounting, grounded bedroom route and cold stock recovery verified';
} catch (error) {
  report.failure = error.message;
  throw error;
} finally {
  await write();
  await context.close();
  await browser?.close();
}
