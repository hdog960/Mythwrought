const __prestigeInstalledDependency=installedBrowserDependency({requireFromLauncher:createRequire(import.meta.url)});
import { installedBrowserDependency } from '../tools/civilization/ordinary-theater-browser-dependency.mjs';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, readFile, readdir, rename, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { basename, dirname, join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { decodeManual14ExpandedDocument } from '../src/builder-assets/manual14-expanded-documents.mjs';
import { consecutiveVillageRoadStages, openVillagePlacementStage } from '../src/civilization/placement-stage.mjs';
import { describeProceduralSettlement } from '../src/civilization/settlement-identity.mjs';
import { worldSlotKey } from '../src/seeds.mjs';
import { VILLAGE_ROAD_PAVING_ID } from '../src/civilization/village-road.mjs';
import { walkStockStopBatch } from './helpers/aetherwilds-stock-walk.mjs';
import { recoverScopedSettlementFixture } from './helpers/civ-reviewed-offline-stage.mjs';

const [fixturePath, output, ...flags] = process.argv.slice(2);
const prepare = flags.includes('--prepare'), smallOriginal = flags.includes('--small-original'), opticsOnly = flags.includes('--optics-only');
assert.ok(fixturePath && output && flags.length === Number(prepare) + Number(smallOriginal) + Number(opticsOnly) &&
  (!opticsOnly || smallOriginal));
const env = process.env;
const smallOpticalPath = env.MANUAL14_WATCHTOWER_VISUAL_PLAN, smallOpticalDir = env.MANUAL14_WATCHTOWER_VISUAL_DIR;
const smallOpticalPriorPath = env.MANUAL14_WATCHTOWER_VISUAL_PRIOR;
assert.ok(Boolean(smallOpticalPath) === Boolean(smallOpticalDir) && (!smallOpticalPath || smallOriginal));
assert.ok(opticsOnly === Boolean(smallOpticalPriorPath) && (!opticsOnly || smallOpticalPath));
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const fixture = await readFile(fixturePath);
assert.equal(hash(fixture), smallOriginal ? '1422e9ce8ddd14ca045bc2c88f0d9d1fc0dae9fd67da25674ee0b54438e81a6a' :
  '36920441f16aca3c26637ba9dfb14505c1e34a0941cd4490ec8c5ce19ed94f4e');
const { identity, tower, placement, paving, expected, walk, edit, native } = JSON.parse(gunzipSync(fixture));
assert.deepEqual(identity, { seed: -1777979795, generator: 'mythwrought-world-ascension-v120', site: 'civ:surface-v1:-1777979795:-4:-2' });
assert.deepEqual(tower, smallOriginal ? { canonicalId: 'r3:watchtower:temperate:small:1',
  sourceVersion: '5130693fa9a4cea4a61056aaaf17b9b6e4dcb34e87a7191641de91ce5bc04a10',
  origin: [-2702, 10, -1090], turns: 0 } : { canonicalId: 'r3:watchtower:temperate:large:1',
  sourceVersion: '4eacfe7051512366eb44bd8cb1b0ded4b6c3b8337cfd89a66e3000a1fb26a17b',
  origin: [-2707, 10, -1098], turns: 0 });
assert.deepEqual(expected, [hash(placement), hash(paving)]);
assert.deepEqual(expected, smallOriginal ?
  ['eecaaac9e743a372c53892b49f5ddf89a2ff78d8e78d448e6b7cbdcb39dce0e5', '96870dfb5f7465bfb11f57a81bbf93e39d6e425b3cb070b89b0a31fbcb5df5a4'] :
  ['66fcc3ffe34c2232b7a849fcae6f5eb1ee1b267d9cab09cda1c4dc52be79640c', '53d249a91a2b7a1923f20c44a73d8a828abf4242bf79f8f82ae6e960c5dd7eb9']);
assert.ok(consecutiveVillageRoadStages(placement, paving, identity));
const { stage: roads } = openVillagePlacementStage(paving, identity);
assert.deepEqual(roads.plots, [tower]);
assert.equal(JSON.parse(paving).version, smallOriginal ? 8 : 12);
const originalRows = smallOriginal ? 1192 : 2628;
const baseline = smallOriginal ? null : decodeManual14ExpandedDocument(roads.staged.manual14[0], identity);
assert.ok(native.forward.ok && native.reverse.ok && native.originalObservationStops === (smallOriginal ? 41 : 65));
assert.equal(native.forward.reached, walk.length);
let editIndex = 0;
if (smallOriginal) {
  assert.equal(JSON.parse(roads.staged.manual14[0]).entries.length, originalRows);
  assert.equal(Object.hasOwn(roads.staged, 'constructionFence'), false);
  assert.equal(edit, undefined);
} else {
  assert.equal(baseline.revision, 1);
  assert.equal(baseline.pages.reduce((sum, page) => sum + page.changes.length, 0), originalRows);
  assert.ok(roads.road.some(row => row.at.join(',') === edit.support.join(',')));
  editIndex = walk.findIndex(point => point.join(',') === edit.stance.join(','));
  assert.ok(editIndex >= 0 && editIndex < native.roadStops);
}

const smallOpticalBytes = smallOpticalPath && await readFile(smallOpticalPath);
const smallOptical = smallOpticalBytes && JSON.parse(gunzipSync(smallOpticalBytes));
const smallOpticalPriorBytes = smallOpticalPriorPath && await readFile(smallOpticalPriorPath);
const smallOpticalPrior = smallOpticalPriorBytes && JSON.parse(gunzipSync(smallOpticalPriorBytes));
if (smallOptical) {
  assert.equal(hash(smallOpticalBytes), opticsOnly ? '867f2553328406b40431551b88a3ae6c564475436633952e84fc9e0cc19e84dc' :
    'b26f0022a7db33779b03dd69008d0e6d09cc2e097758f0d72d2fcdf7039b5379');
  assert.deepEqual([smallOptical.identity, smallOptical.tower, smallOptical.fixtureSha256, smallOptical.expected, smallOptical.refusedViews],
    [identity, tower, hash(fixture), expected, []]);
  assert.deepEqual(smallOptical.views.map(({ id }) => id), opticsOnly ?
    ['threshold-sill', 'south-lowest-footing', 'north-lowest-footing'] :
    ['front-south', 'rear-north', 'paved-open-entrance', 'original-tread-relief', 'static-original-signal-and-lookout']);
  if (opticsOnly) {
    assert.equal(hash(smallOpticalPriorBytes), 'f6c42e343324c35b92428616b5f63a6def3bcc599fec9e664c85ce27a34b38d9');
    assert.equal(smallOptical.firstInstalledOpticsSha256, hash(smallOpticalPriorBytes));
    assert.deepEqual([smallOpticalPrior.identity, smallOpticalPrior.tower, smallOpticalPrior.receipts, smallOpticalPrior.stockLeaseMode,
      smallOpticalPrior.cold.baselineOwnerBytesExact, smallOpticalPrior.optics.frames.length, smallOpticalPrior.errors],
    [identity, tower, expected, 'shared', true, 5, []]);
  }
}
const name = describeProceduralSettlement({ id: identity.site, biome: 'temperate', classification: 'town' }).name;
const report = { identity, name, tower, fixtureSha256: hash(fixture), receipts: expected, stage: 'verified native fixture',
  native, originalRows, edit, errors: [], originalSignal: 'static original mount', ordinaryTownQualified: false,
  ...(smallOptical && { nativeOpticalPlanSha256: hash(smallOpticalBytes), nativeOpticalViews: smallOptical.views.length }),
  ...(opticsOnly && { priorInstalledStockAndOpticsSha256: hash(smallOpticalPriorBytes), originalStockRouteReplayed: false }) };
const save = async () => {
  await writeFile(output + '.writing', JSON.stringify(report, null, 2) + '\n');
  await rename(output + '.writing', output);
};
await writeFile(output, JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
if (prepare && !env.VEILREACH_ORIGIN) process.exit(0);

const origin = env.VEILREACH_ORIGIN, release = env.MANUAL14_WATCHTOWER_RELEASE, manifest = env.MANUAL14_WATCHTOWER_MANIFEST_SHA256;
assert.match(origin, /^http:\/\/127\.0\.0\.1:\d+\/$/);
assert.match(manifest, /^[a-f0-9]{64}$/);
assert.ok(release);
const asset = async path => {
  const response = await fetch(new URL(path, origin), { signal: AbortSignal.timeout(15000) });
  assert.equal(response.status, 200, path);
  return Buffer.from(await response.arrayBuffer());
};
const [index, manifestBytes] = await Promise.all([asset('index.html'), asset('nonblock-stage-assets.json')]);
assert.ok(index.toString().includes('content="' + release + '"'));
assert.equal(hash(manifestBytes), manifest);
report.runtime = { origin, release, manifest };
if (opticsOnly) assert.deepEqual(report.runtime, smallOpticalPrior.runtime);
report.stage = 'exact installed origin verified';
await save();
if (prepare) process.exit(0);

const profile = env.MANUAL14_WATCHTOWER_PROFILE;
assert.ok(profile, 'Supply a disposable Chromium profile directory');
if (opticsOnly) assert.ok((await readdir(profile)).length > 0, 'Supply a disposable copy of the verified closed Small Watchtower profile');
else assert.deepEqual(await readdir(profile), [], 'The disposable Chromium profile must be empty');
const { chromium } = __prestigeInstalledDependency;
const browserOptions = { executablePath: env.CHROMIUM_EXECUTABLE_PATH, viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true };
const wait = { timeout: 150000, polling: 130 };
const historical = { key: worldSlotKey(179), bytes: JSON.stringify({ schema: 1, seed: 179, edits: [[42, 64, -42, 3]] }) };
const screenshot = (page, label) => page.screenshot({ path: join(dirname(output), basename(output, '.json') + '-' + label + '.png') });
let context;

async function openProcess(offline) {
  context = await chromium.launchPersistentContext(profile, browserOptions);
  await Promise.all(context.pages().map(page => page.close()));
  if (offline) await context.setOffline(true);
}
function watchErrors(page) {
  page.on('pageerror', error => report.errors.push(error.message));
  page.on('crash', () => report.errors.push('Browser renderer crashed'));
  return page;
}
async function openStock(offline, count = originalRows) {
  const page = watchErrors(await context.newPage());
  const response = await page.goto(origin + '?alpha-preview', { waitUntil: 'domcontentloaded' });
  assert.equal(await page.locator('meta[name="mythwrought-release"]').getAttribute('content'), release);
  if (offline) assert.equal(response.fromServiceWorker(), true);
  try {
    await page.waitForFunction(({ seed, generator, count }) => {
      const game = window.__mythwroughtTest, profile = game?.fourBiomeProfile();
      return profile?.seed === seed && profile.generator === generator && game.ordinarySettlementStatus().saveLease &&
        Number(document.querySelector('#scene')?.dataset.manual14PhysicalCount) === count && navigator.serviceWorker.controller;
    }, { ...identity, count }, wait);
  } catch (error) {
    report.startupRefusal = await page.evaluate(site => {
      const game = window.__mythwroughtTest, canvas = document.querySelector('#scene'), notice = document.querySelector('#notice');
      return { profile: game?.fourBiomeProfile(), ordinary: game?.ordinarySettlementStatus(),
        location: game?.ordinaryVillageAcceptance(site), actualManual14: canvas?.dataset.manual14PhysicalCount,
        notice: notice?.hidden ? undefined : notice?.textContent, worker: Boolean(navigator.serviceWorker.controller),
        gpu: game?.gpuUploadFaults() };
    }, identity.site).catch(error => ({ error: error.message }));
    throw error;
  }
  if (await page.locator('#closeHelp').isVisible()) await page.locator('#closeHelp').tap();
  return page;
}
const capture = page => page.evaluate(async ({ identity, historical, fenced }) => {
  const [{ readVillagePlacementSave }, { inspectCombinedVillagePlacement }, { mountainV8Storage, V8_STORAGE_PREFIX }, { worldSlotKey }] =
    await Promise.all([
    import('/src/civilization/placement-save-repair.mjs'), import('/src/civilization/service-placement.mjs'),
    import('/src/manual-biomes/mountain-v8-isolated-storage.mjs'), import('/src/seeds.mjs'),
  ]);
  const pair = await inspectCombinedVillagePlacement({ indexedDB, identity, includePaving: true, isCurrent: () => true });
  const leaseName = 'mythwrought-village-placement:' + V8_STORAGE_PREFIX + worldSlotKey(identity.seed);
  const leaseModes = (await navigator.locks.query()).held.filter(lock => lock.name === leaseName).map(lock => lock.mode);
  return { image: readVillagePlacementSave(mountainV8Storage(localStorage), identity.seed, {
    includePack3: true, includeConstructionFence: fenced }), receipts: [pair.receipt, pair.paving], revisions: [pair.receipt?.revision, pair.paving?.revision],
    stageDigests: [pair.placementSha256, pair.pavedStageSha256], historical: localStorage.getItem(historical.key),
    offline: !navigator.onLine, gpu: window.__mythwroughtTest.gpuUploadFaults(), leaseModes };
}, { identity, historical, fenced: !smallOriginal });
const verifyOwners = (result, initial, offline) => {
  const shared = ({ manual14, ...others }) => others;
  assert.deepEqual(shared(result.image), shared(roads.staged));
  assert.deepEqual(result.receipts, initial.receipts);
  assert.deepEqual(result.revisions, [1, 2]);
  assert.deepEqual(result.stageDigests, expected);
  assert.deepEqual(result.leaseModes, [smallOriginal ? 'shared' : 'exclusive']);
  assert.equal(result.offline, offline);
  assert.equal(result.historical, historical.bytes);
  assert.deepEqual(result.gpu, []);
};
async function standAt(page, [x, y, z]) {
  await page.evaluate(([x, y, z]) => window.__mythwroughtTest.teleportCave(Math.floor(x), y, Math.floor(z), {
    offsetX: x - Math.floor(x), offsetZ: z - Math.floor(z),
  }), [x, y, z]);
  await page.waitForFunction(([x, y, z]) => {
    const game = window.__mythwroughtTest, pose = game.m5ObservedPose();
    return pose.onGround && !pose.creative && Math.hypot(pose.x - x, pose.z - z) < .14 &&
      Math.abs(pose.feet - y) < .045 && game.flightInfo().resident;
  }, [x, y, z], wait);
}
async function walkRoute(page, points, progress) {
  const positions = [];
  report[progress] = { positions };
  for (let start = 0; start < points.length; start += 32) {
    const result = await walkStockStopBatch(page, points.slice(start, start + 32));
    positions.push(...result.completed);
    if (result.blocked) report[progress].blocked = result.blocked;
    await save();
    assert.equal(result.blocked, undefined, JSON.stringify(result.blocked));
  }
  assert.equal(positions.length, points.length);
}
async function aim(page, point, expectedCell) {
  await page.evaluate(target => window.__mythwroughtTest.aimAtStagedPoint(...target), point);
  await page.waitForFunction(cell => document.querySelector('#scene').dataset.targetBlock === cell.join(','), expectedCell, wait);
}

async function captureSmallWatchtowerViews(page, initial) {
  await mkdir(smallOpticalDir);
  await page.setViewportSize(smallOptical.viewport);
  if (!await page.locator('#closeHelp').isVisible()) await page.locator('#menu').tap();
  const menu = page.locator('#advancedMenu');
  if (!await menu.evaluate(node => node.open)) await menu.locator('summary').tap();
  await page.locator('#renderPreset').selectOption('balanced');
  await page.locator('#skySetDay').tap();
  await page.locator('#closeHelp').tap();
  report.optics = { pendingCanonicalReview: true, nativePlanSha256: hash(smallOpticalBytes), frames: [] };
  for (const view of smallOptical.views) {
    report.stage = 'capture original Small Watchtower ' + view.id;
    report.optics.pending = view.id;
    await save();
    const initialFrames = await page.evaluate(({ stance: [x, feet, z], aim, targets, emptyAnchor, visiblePaving, pavingId }) => {
      const test = window.__mythwroughtTest;
      if (targets.some(({ point, numericId }) => test.block(...point) !== numericId) ||
          emptyAnchor && test.block(...emptyAnchor) !== 0 ||
          visiblePaving?.some(point => test.block(...point) !== pavingId))
        throw Error('The stock view differs from the original Small Watchtower source or signed paving');
      test.teleportCave(Math.floor(x), Math.ceil(feet - .002), Math.floor(z), { offsetX: x - Math.floor(x), offsetZ: z - Math.floor(z) });
      test.aimAtStagedPoint(...aim);
      return Number(document.querySelector('#scene').dataset.renderedFrames);
    }, { ...view, pavingId: VILLAGE_ROAD_PAVING_ID });
    const observed = await page.waitForFunction(({ stance, initialFrames, seed }) => {
      const game = window.__mythwroughtTest, scene = document.querySelector('#scene'), data = scene.dataset;
      const pose = game.m5ObservedPose(), phase = Number(data.skyClockPhaseMs), sun = Number(data.skySunAltitude);
      if (navigator.onLine || pose.seed !== seed || !pose.onGround || pose.creative || !game.flightInfo().resident ||
          Math.hypot(pose.x - stance[0], pose.feet - stance[1], pose.z - stance[2]) >= .06 ||
          Number(data.renderedFrames) <= initialFrames + 4 || Number(data.pendingChunks) !== 0 || Number(data.renderedMeshVertices) <= 0 ||
          data.renderPreset !== 'balanced' || phase < 720000 || phase >= 750000 || sun <= .25 || !document.querySelector('#notice').hidden) return null;
      const { glError, contextLost } = game.mobAcceptanceSnapshot();
      return { pose, framebuffer: [scene.width, scene.height], phase, sun, glError, contextLost, vertices: Number(data.renderedMeshVertices),
        faults: game.gpuUploadFaults() };
    }, { stance: view.stance, initialFrames, seed: identity.seed }, { timeout: 45000 }).then(handle => handle.jsonValue());
    assert.deepEqual(observed.framebuffer, smallOptical.framebuffer);
    assert.deepEqual([observed.glError, observed.contextLost, observed.faults], [0, false, []]);
    const filename = view.id + '.png';
    const png = await page.screenshot({ path: join(smallOpticalDir, filename) });
    report.optics.frames.push({ id: view.id, filename, sha256: hash(png), originalTargets: view.targets.length, observed });
    delete report.optics.pending;
    await save();
  }
  const after = await capture(page);
  verifyOwners(after, initial, true);
  assert.deepEqual(after.image, initial.image);
  assert.deepEqual(report.errors, []);
  report.stage = opticsOnly ? 'original Small Watchtower close sill and foundation photos captured for individual review' :
    'original Small Watchtower stock walk and cold recovery verified with five photos for individual review';
  await save();
}

try {
  if (opticsOnly) {
    report.stage = 'open an offline copy of the already verified Small Watchtower stock profile for optical details';
    await save();
    await openProcess(true);
    const page = await openStock(true);
    const baseline = await capture(page);
    verifyOwners(baseline, baseline, true);
    assert.deepEqual(baseline.image, roads.staged);
    await captureSmallWatchtowerViews(page, baseline);
    await context.close();
    context = undefined;
    process.exit(0);
  }
  await openProcess(false);
  const setupUrl = origin + '__original_watchtower_install';
  await context.route(setupUrl, request => request.fulfill({ contentType: 'text/html', body: '<title>Private exact settlement fixture</title>' }));
  const setup = watchErrors(await context.newPage());
  await setup.goto(setupUrl);
  report.stage = 'recover exact v' + JSON.parse(placement).version + ' placement and road through their leased writers';
  await save();
  assert.ok(await recoverScopedSettlementFixture(setup, { identity, placement, paving, expected, name }));
  assert.equal(await setup.evaluate(async ({ historical }) => {
    const [{ ensureM5OfflineCache }, { RENDER_PREF }] = await Promise.all([
      import('/src/manual-biomes/m5-offline-registration.mjs'), import('/src/render-budget.mjs'),
    ]);
    localStorage.setItem(historical.key, historical.bytes);
    localStorage.setItem(RENDER_PREF, 'battery');
    return (await ensureM5OfflineCache()).supported;
  }, { historical }), true);
  await setup.waitForFunction(() => Boolean(navigator.serviceWorker.controller), null, wait);
  await setup.close();
  await context.unroute(setupUrl);

  report.stage = 'walk the stock paved approach, original stair and observation route';
  await save();
  const stock = await openStock(false);
  const initial = await capture(stock);
  report.stockLeaseMode = initial.leaseModes[0];
  verifyOwners(initial, initial, false);
  assert.deepEqual(initial.image, roads.staged);
  await standAt(stock, walk[0]);
  const camera = smallOriginal ? [7, 8, 18] : [12, 12, 26];
  await stock.evaluate(point => window.__mythwroughtTest.aimAtStagedPoint(...point), tower.origin.map((n, i) => n + camera[i]));
  await screenshot(stock, 'approach');
  await walkRoute(stock, walk.slice(1), 'forward');
  await screenshot(stock, 'observation');
  assert.deepEqual((await capture(stock)).gpu, []);
  await walkRoute(stock, walk.slice(editIndex, -1).toReversed(), 'reverse');
  if (smallOriginal) {
    report.stage = 'independent disconnected recovery of the original Small Watchtower legacy owners';
    await save();
    const warm = await capture(stock);
    verifyOwners(warm, initial, false);
    assert.deepEqual(warm.image, initial.image);
    await context.close();
    context = undefined;
    await openProcess(true);
    const cold = await openStock(true);
    const recovered = await capture(cold);
    verifyOwners(recovered, initial, true);
    assert.deepEqual(recovered.image, initial.image);
    const graphics = await cold.evaluate(() => window.__mythwroughtTest.mobAcceptanceSnapshot());
    assert.deepEqual([graphics.glError, graphics.contextLost, report.errors], [0, false, []]);
    report.cold = { offline: true, originalRows, baselineOwnerBytesExact: true, receipts: expected, glError: graphics.glError,
      contextLost: graphics.contextLost };
    report.stage = 'original Small Watchtower stock road, lookout and exact legacy offline recovery passed';
    await save();
    if (smallOptical) await captureSmallWatchtowerViews(cold, initial);
    await context.close();
    context = undefined;
    process.exit(0);
  }
  report.stage = 'place an exact loose stock brick at the verified road ray';
  await save();
  await stock.locator('#menu').tap();
  if (await stock.locator('#advancedMenu').getAttribute('open') === null) await stock.locator('#advancedMenu summary').tap();
  await stock.locator('#manual14Select').selectOption('10');
  if (await stock.locator('#closeHelp').isVisible()) await stock.locator('#closeHelp').tap();
  await aim(stock, edit.aim, edit.support);
  assert.equal(await stock.evaluate(cell => window.__mythwroughtTest.block(...cell), edit.cell), 0);
  await stock.locator('#place').tap();
  await stock.waitForFunction(cell => window.__mythwroughtTest.block(...cell) === 10, edit.cell, wait);
  const placed = await capture(stock);
  verifyOwners(placed, initial, false);
  assert.equal(placed.image.manual14[1], initial.image.manual14[0]);
  assert.equal(hash(placed.image.manual14[0]), edit.hashes[0]);
  report.placedRevision = decodeManual14ExpandedDocument(placed.image.manual14[0], identity).revision;
  assert.equal(report.placedRevision, 2);
  await context.close();
  context = undefined;

  report.stage = 'independent offline worker recovery and stock mine';
  await save();
  await openProcess(true);
  const cold = await openStock(true, 2629);
  const recovered = await capture(cold);
  verifyOwners(recovered, initial, true);
  assert.deepEqual(recovered.image, placed.image);
  await standAt(cold, edit.stance);
  await aim(cold, edit.removeAim, edit.cell);
  await cold.locator('#dig').tap();
  await cold.waitForFunction(cell => window.__mythwroughtTest.block(...cell) === 0, edit.cell, wait);
  const removed = await capture(cold);
  verifyOwners(removed, initial, true);
  assert.equal(removed.image.manual14[1], placed.image.manual14[0]);
  assert.equal(hash(removed.image.manual14[0]), edit.hashes[1]);
  const final = decodeManual14ExpandedDocument(removed.image.manual14[0], identity);
  assert.equal(final.revision, 3);
  assert.deepEqual(final.pages, baseline.pages);
  await context.close();
  context = undefined;
  report.stage = 'verify the second disconnected browser reopens the unmodified original geometry';
  await save();
  await openProcess(true);
  const reopened = await openStock(true);
  const finalCold = await capture(reopened);
  verifyOwners(finalCold, initial, true);
  assert.deepEqual(finalCold.image, removed.image);
  assert.deepEqual(report.errors, []);
  report.cold = { revision: final.revision, previousGood: edit.hashes[0], primary: edit.hashes[1], receipts: expected, exactOriginalRows: 2628 };
  report.stage = 'original Watchtower stock approach, observation route and offline construction recovery passed';
} catch (error) {
  report.failure = error.message;
  throw error;
} finally {
  await save();
  await context?.close();
}
