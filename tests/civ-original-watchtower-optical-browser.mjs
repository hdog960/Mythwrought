import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { cp, mkdir, mkdtemp, readFile, readdir, rename, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { basename, join, resolve } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { openVillagePlacementStage } from '../src/civilization/placement-stage.mjs';
import { walkStockStopBatch } from './helpers/aetherwilds-stock-walk.mjs';

const [oldProfile, planPath, output, pictures, mode, ...extra] = process.argv.slice(2);
assert.ok(oldProfile && planPath && output && pictures && !extra.length && (mode === undefined || mode === '--prepare'));
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const evidence = new URL('../docs/developer-checkpoints/evidence/2026-12-14/', import.meta.url);
const planBytes = await readFile(planPath), plan = JSON.parse(gunzipSync(planBytes));
const { identity, tower, captures } = plan;
const medium = tower.canonicalId === 'r3:watchtower:temperate:medium:1';
const [fixtureBytes, priorBytes] = await Promise.all([
  readFile(new URL(medium ? 'original-temperate-medium-watchtower-native-v12-fixture.json.gz' :
    'original-temperate-watchtower-expanded-stock-fixture.json.gz', evidence)),
  readFile(new URL(medium ? 'original-temperate-medium-watchtower-v1272-stock-compact.json' :
    'original-temperate-watchtower-v1268-stock-and-cold.json.gz', evidence)),
]);
const planPins = new Map([
  ['099a592a31bbeea870bd0024a692c625a801db57f7634e2bb5446f0ead38ada3',
    ['front-south', 'back-north', 'original-stair', 'static-signal-anchor']],
  ['26775bf388e21697bd591f94ff44f6c2ba3c2046826cc8b439241adf12f806fc', ['rear-foundation', 'stair-treads']],
  ['24f5c39d00fb138a2e2abf9e6cb1c4a27bb94d514f0602092070cbed2c9021f4',
    ['front-south', 'rear-foundation', 'stair-treads', 'lookout-and-static-signal']],
  ['f366cd104e819a0de8132d6c2936169d75fe756ca242dfe85d5ffd54e6bb6035',
    ['entrance-frame-and-footing', 'stair-close-ascent']],
]);
const expectedCaptures = planPins.get(hash(planBytes));
assert.ok(expectedCaptures, 'Unknown exact Watchtower optical plan');
const fixture = JSON.parse(gunzipSync(fixtureBytes));
const rawPrior = medium ? priorBytes : gunzipSync(priorBytes), prior = JSON.parse(rawPrior);
const priorSha256 = medium ? '499b9e36d6894e53701066fec9f48fb970644c27a412b520db8b3b4c19ee5718' :
  '1dd68a12788b920801c46c14137d9a118ccf21f398dd6f41bbc1936dc310474e';
assert.equal(hash(rawPrior), priorSha256);
const pinnedTower = medium ? prior.city : prior.tower;
const receipts = medium ? prior.cold.receipts[1] : prior.receipts;
const saveDigests = medium ? prior.cold.hashes : [prior.cold.primary, prior.cold.previousGood];
assert.deepEqual([identity, tower, plan.receipts, plan.fixtureSha256], [prior.identity, pinnedTower, receipts, hash(fixtureBytes)]);
assert.equal(prior.cold.revision, medium ? 6 : 3);
if (medium) assert.ok(prior.pass && prior.nativeAndInstalledRows === 4470);
else assert.deepEqual(saveDigests, [fixture.edit.hashes[1], fixture.edit.hashes[0]]);
assert.deepEqual(captures.map(view => view.id), expectedCaptures);
assert.deepEqual(plan.framebuffer, [596, 369]);
const { stage: paving } = openVillagePlacementStage(fixture.paving, identity);
const runtime = medium ? prior.runtime.current : prior.runtime;
const { origin, release, manifest } = runtime;
assert.match(origin, /^http:\/\/127\.0\.0\.1:\d+\/$/);
const count = medium ? 4470 : 2628;
const report = { runtime, identity, tower, priorSha256, planSha256: hash(planBytes),
  stage: 'authenticated optical preflight', captures: [], errors: [] };
const save = async () => {
  await writeFile(output + '.writing', JSON.stringify(report, null, 2) + '\n');
  await rename(output + '.writing', output);
};
await save();
if (mode === '--prepare') process.exit(0);

async function liveAsset(path) {
  const response = await fetch(new URL(path, origin), { signal: AbortSignal.timeout(15000) });
  assert.equal(response.status, 200, path);
  return Buffer.from(await response.arrayBuffer());
}
const [liveIndex, liveManifest] = await Promise.all([liveAsset('index.html'), liveAsset('nonblock-stage-assets.json')]);
assert.equal(hash(liveManifest), manifest);
assert.ok(liveIndex.toString().includes('content="' + release + '"'));
report.servedIndexSha256 = hash(liveIndex);

async function profileStores(profile) {
  const files = [];
  async function read(path) {
    const entries = await readdir(join(profile, path), { withFileTypes: true });
    for (const entry of entries.sort((a, b) => a.name.localeCompare(b.name))) {
      const child = join(path, entry.name);
      if (entry.isDirectory()) await read(child);
      else if (entry.isFile()) files.push([child, hash(await readFile(join(profile, child)))]);
    }
  }
  await read(join('Default', 'Local Storage', 'leveldb'));
  await read(join('Default', 'IndexedDB'));
  return hash(JSON.stringify(files));
}

const sourceProfile = resolve(oldProfile), sourceStores = await profileStores(sourceProfile);
const clone = join(await mkdtemp(join(tmpdir(), 'mw-watchtower-views-')), 'p');
assert.notEqual(resolve(clone), sourceProfile);
await cp(sourceProfile, clone, { recursive: true, force: false, errorOnExist: true,
  filter: path => !['SingletonLock', 'SingletonCookie', 'SingletonSocket', 'lockfile'].includes(basename(path)) });
await mkdir(pictures);
const { chromium } = createRequire(import.meta.url)('playwright');
const context = await chromium.launchPersistentContext(clone, { executablePath: process.env.CHROMIUM_EXECUTABLE_PATH,
  viewport: plan.viewport, isMobile: true, hasTouch: true });
await context.setOffline(true);
const page = await context.newPage();
await Promise.all(context.pages().filter(tab => tab !== page).map(tab => tab.close()));
page.on('pageerror', error => report.errors.push(error.message));
page.on('crash', () => report.errors.push('Browser renderer crashed'));
const started = performance.now();
const wait = (fn, arg, timeout = 30000) => page.waitForFunction(fn, arg, { timeout }).then(handle => handle.jsonValue());

function readOwners() {
  return page.evaluate(async identity => {
    const [{ readVillagePlacementSave }, { inspectCombinedVillagePlacement }, { mountainV8Storage, V8_STORAGE_PREFIX }, { worldSlotKey }] =
      await Promise.all([
        import('/src/civilization/placement-save-repair.mjs'), import('/src/civilization/service-placement.mjs'),
        import('/src/manual-biomes/mountain-v8-isolated-storage.mjs'), import('/src/seeds.mjs'),
      ]);
    const place = await inspectCombinedVillagePlacement({ indexedDB, identity, includePaving: true, isCurrent: () => true });
    return { bytes: readVillagePlacementSave(mountainV8Storage(localStorage), identity.seed, {
      includePack3: true, includeConstructionFence: true }), receipts: [place.receipt, place.paving],
    digests: [place.placementSha256, place.pavedStageSha256], offline: !navigator.onLine,
    lease: (await navigator.locks.query()).held.filter(lock =>
      lock.name === 'mythwrought-village-placement:' + V8_STORAGE_PREFIX + worldSlotKey(identity.seed)).map(lock => lock.mode) };
  }, identity);
}

const outdoors = () => {
  const data = document.querySelector('#scene').dataset;
  return Number(data.skyClockPhaseMs) >= 720000 && Number(data.skyClockPhaseMs) < 750000 && Number(data.skySunAltitude) > .25;
};
async function daylight(force) {
  if (!force && await page.evaluate(outdoors)) return;
  if (!await page.locator('#closeHelp').isVisible()) await page.locator('#menu').tap();
  const menu = page.locator('#advancedMenu');
  if (!await menu.evaluate(node => node.open)) await menu.locator('summary').tap();
  if (force) await page.locator('#renderPreset').selectOption('balanced');
  await page.locator('#skySetDay').tap();
  await page.locator('#closeHelp').tap();
  await wait(outdoors, undefined, 15000);
}

try {
  report.stage = 'reopen exact installed Watchtower profile copy disconnected';
  await save();
  const response = await page.goto(origin + '?alpha-preview', { waitUntil: 'domcontentloaded' });
  assert.equal(await page.locator('meta[name="mythwrought-release"]').getAttribute('content'), release);
  assert.equal(response.fromServiceWorker(), true);
  assert.equal(hash(await response.body()), report.servedIndexSha256);
  const savedManifest = await page.evaluate(async () => {
    const response = await caches.match(new URL('/nonblock-stage-assets.json', location.href));
    if (!response?.ok) return null;
    return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', await response.arrayBuffer())),
      byte => byte.toString(16).padStart(2, '0')).join('');
  });
  if (savedManifest !== null) assert.equal(savedManifest, manifest);
  report.offlineAssetPin = { workerIndexSha256: report.servedIndexSha256, cacheManifestSha256: savedManifest };
  await wait(({ seed, generator, count }) => {
    const game = window.__mythwroughtTest, profile = game?.fourBiomeProfile();
    return profile?.seed === seed && profile.generator === generator && game.ordinarySettlementStatus().saveLease &&
        Number(document.querySelector('#scene')?.dataset.manual14PhysicalCount) === count && navigator.serviceWorker.controller;
  }, { ...identity, count }, 150000);
  const before = await readOwners();
  assert.deepEqual(before.digests, receipts);
  assert.deepEqual(before.receipts.map(receipt => receipt.revision), [1, 2]);
  assert.deepEqual(before.lease, ['exclusive']);
  assert.ok(before.offline);
  for (const [owner, bytes] of Object.entries(before.bytes)) if (owner !== 'manual14') assert.deepEqual(bytes, paving.staged[owner]);
  assert.deepEqual(before.bytes.manual14.map(hash), saveDigests);
  await daylight(true);
  for (const view of captures) {
    report.stage = 'capture exact Watchtower ' + view.id;
    report.pending = view.id;
    await save();
    await page.evaluate(({ stance: [x, feet, z], targets, emptyAnchor }) => {
      const game = window.__mythwroughtTest;
      if (targets.some(({ point, numericId }) => game.block(...point) !== numericId) || emptyAnchor && game.block(...emptyAnchor) !== 0)
        throw Error('The actual stock view no longer matches its original target cells');
      game.teleportCave(Math.floor(x), Math.ceil(feet - .002), Math.floor(z), { offsetX: x - Math.floor(x), offsetZ: z - Math.floor(z) });
    }, view);
    await daylight(false);
    const frames = await page.evaluate(aim => {
      window.__mythwroughtTest.aimAtStagedPoint(...aim);
      return Number(document.querySelector('#scene').dataset.renderedFrames);
    }, view.aim);
    const observed = await wait(({ stance, frames, seed }) => {
      const game = window.__mythwroughtTest, scene = document.querySelector('#scene'), data = scene.dataset, pose = game.m5ObservedPose();
      const phase = Number(data.skyClockPhaseMs), sun = Number(data.skySunAltitude);
      if (navigator.onLine || pose.seed !== seed || !pose.onGround || pose.creative || !game.flightInfo().resident ||
          Math.hypot(pose.x - stance[0], pose.feet - stance[1], pose.z - stance[2]) >= .06 ||
          Number(data.renderedFrames) <= frames + 4 || Number(data.pendingChunks) !== 0 || Number(data.renderedMeshVertices) <= 0 ||
          data.renderPreset !== 'balanced' || phase < 720000 || phase >= 750000 || sun <= .25 || !document.querySelector('#notice').hidden)
        return null;
      const { glError, contextLost } = game.mobAcceptanceSnapshot();
      return { pose, framebuffer: [scene.width, scene.height], phase, sun, vertices: Number(data.renderedMeshVertices),
        glError, contextLost, faults: game.gpuUploadFaults() };
    }, { stance: view.stance, frames, seed: identity.seed }, 45000);
    assert.deepEqual(observed.framebuffer, plan.framebuffer);
    assert.deepEqual([observed.glError, observed.contextLost, observed.faults], [0, false, []]);
    const filename = view.id + '.png';
    const image = await page.screenshot({ path: join(pictures, filename) });
    report.captures.push({ view, observed, filename, sha256: hash(image) });
    delete report.pending;
    await save();
  }
  if (medium && expectedCaptures.includes('stair-close-ascent')) {
    report.stage = 'walk the original medium lookout to the paved entrance in reverse';
    await save();
    const walk = fixture.result.navigation.route.toReversed().map(({ x, feet, z }) => [x + .5, feet, z + .5]);
    await page.evaluate(([x, feet, z]) => window.__mythwroughtTest.teleportCave(Math.floor(x), Math.ceil(feet - .002), Math.floor(z)), walk[0]);
    await wait(([x, feet, z]) => {
      const game = window.__mythwroughtTest, pose = game.m5ObservedPose();
      return pose.onGround && !pose.creative && game.flightInfo().resident &&
        Math.hypot(pose.x - x, pose.feet - feet, pose.z - z) < .06;
    }, walk[0]);
    report.reverse = await walkStockStopBatch(page, walk.slice(1));
    assert.equal(report.reverse.completed.length, walk.length - 1, JSON.stringify(report.reverse.blocked));
  }
  assert.deepEqual(await readOwners(), before);
  assert.deepEqual(report.errors, []);
  report.stage = 'original Watchtower disconnected optical supplement captured';
  report.pass = true;
} catch (error) {
  report.failure = error.message;
  throw error;
} finally {
  await context.close();
  report.sourceStores = sourceStores;
  report.sourceStoresUnchanged = await profileStores(sourceProfile) === sourceStores;
  report.elapsedMs = Math.round(performance.now() - started);
  await save();
  assert.ok(report.sourceStoresUnchanged);
}
