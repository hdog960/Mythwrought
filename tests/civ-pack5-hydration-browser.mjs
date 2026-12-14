import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { consecutiveVillageRoadStages, openVillagePlacementStage, villagePlacementStageScope }
  from '../src/civilization/placement-stage.mjs';
import { villagePlacementSaveKeys } from '../src/civilization/placement-save-repair.mjs';
import { SELECTED_SEED_KEY, worldSlotKey } from '../src/seeds.mjs';
import { recoverScopedSettlementFixture } from './helpers/civ-reviewed-offline-stage.mjs';

const { VEILREACH_ORIGIN: origin, CHROMIUM_EXECUTABLE_PATH: executablePath,
  CIV_PACK5_HYDRATION_RELEASE: expectedRelease, CIV_PACK5_HYDRATION_REPORT: output,
  CIV_PACK5_HYDRATION_PROFILE_ROOT: profileRoot } = process.env;
const [mode, ...extra] = process.argv.slice(2);
const prepare = mode === '--prepare';
assert.ok(output && !extra.length && (mode === undefined || prepare), 'Supply a fresh CIV_PACK5_HYDRATION_REPORT');
assert.ok(prepare || expectedRelease && origin && ['localhost', '127.0.0.1'].includes(new URL(origin).hostname) &&
  new URL(origin).protocol === 'http:' && new URL(origin).pathname === '/' && !new URL(origin).search && origin.endsWith('/'),
  'Supply the exact release marker and private loopback VEILREACH_ORIGIN');

const archive = new URL('../docs/developer-checkpoints/evidence/2026-12-14/ordinary-temperate-neg1777979795-v1226-production-stage.json.gz', import.meta.url);
const sha = raw => createHash('sha256').update(raw).digest('hex');
const bytes = await readFile(archive);
const archiveSha256 = sha(bytes);
assert.equal(archiveSha256, 'e73203ab1154ec39772c42490eafb046818fb95495fa89e2ca823d306b01f4d2');
const { placement, paving } = JSON.parse(gunzipSync(bytes));
const identity = villagePlacementStageScope(paving);
assert.deepEqual(identity, { site: 'civ:surface-v1:-1777979795:-2:0', seed: -1777979795,
  generator: 'mythwrought-world-ascension-v120' });
assert.ok(consecutiveVillageRoadStages(placement, paving, identity));
const expected = [placement, paving].map(sha);
const { stage } = openVillagePlacementStage(paving, identity);
const keys = villagePlacementSaveKeys(identity.seed, { includePack3: true });
const expectedSaves = Object.fromEntries(Object.entries(stage.staged).map(([owner, slots]) =>
  [owner, slots.map(raw => raw === null ? null : sha(raw))]));
const furnishings = JSON.parse(stage.staged.pack5[0]).entries;
const quilt = [-1172, 10, 258], support = [-1172, 9, 258], stance = [-1171.5, 10, 257.5];
assert.equal(furnishings.length, 14);
assert.ok(furnishings.some(row => JSON.stringify(row) === JSON.stringify([...quilt, 'pack5:082', 0, 'wanderer-quilt'])));
const report = { stage: 'prepared', identity, archiveSha256, receipts: expected, expectedSaves, furnishings,
  witness: { stance, support, quilt, material: 116, orientation: 1 },
  observationScope: 'Exact mounted Yarrowbrook fixture and stock Place. The pending request uses the network with the worker bypassed temporarily. Cold verification uses the installed worker with the origin disconnected.',
  installedQualified: false };
await writeFile(output, JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
if (prepare) process.exit(0);

const { chromium } = createRequire(import.meta.url)('playwright');
const profile = await mkdtemp(join(profileRoot || tmpdir(), 'mw-p5-'));
const context = await chromium.launchPersistentContext(profile, {
  executablePath, headless: true, viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true,
  args: ['--enable-webgl', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
}).catch(async error => {
  report.stage = 'Chromium launch';
  report.failure = String(error?.stack || error);
  await writeFile(output, JSON.stringify(report, null, 2) + '\n');
  throw error;
});
const page = context.pages()[0] ?? await context.newPage();
page.setDefaultTimeout(120000);
report.profile = profile;
report.browserMode = { headlessChromium: true, viewport: [844, 390], physicalIPhoneTested: false };
report.errors = [];
const persist = () => writeFile(output, JSON.stringify(report, null, 2) + '\n');
const wait = (fn, arg) => page.waitForFunction(fn, arg, { timeout: 120000, polling: 90 });
const session = await context.newCDPSession(page);
const asset = '**/src/pack5-integration/terrain-buffer.mjs';
let unblock, seen;
const held = new Promise(resolve => { unblock = resolve; });
const requested = new Promise(resolve => { seen = resolve; });
let timer;
page.on('pageerror', error => report.errors.push(error.message));
page.on('crash', () => report.errors.push('Chromium renderer crashed'));

async function verifyRelease() {
  const release = await page.locator('meta[name="mythwrought-release"]').getAttribute('content');
  assert.equal(release, expectedRelease);
  report.release = release;
}

async function verifyWorld() {
  await wait(({ seed, generator }) => {
    const game = window.__mythwroughtTest, profile = game?.fourBiomeProfile();
    return profile?.seed === seed && profile.generator === generator && game.ordinarySettlementStatus().saveLease;
  }, identity);
  await verifyRelease();
}

async function verifySaves(phase) {
  const saved = await page.evaluate(async keys => {
    const { mountainV8Storage } = await import('/src/manual-biomes/mountain-v8-isolated-storage.mjs');
    const storage = mountainV8Storage(localStorage);
    const result = {};
    for (const [owner, slots] of Object.entries(keys)) {
      result[owner] = await Promise.all(slots.map(async key => {
        const raw = storage.getItem(key);
        if (raw === null) return null;
        const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(raw));
        return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
      }));
    }
    return result;
  }, keys);
  assert.deepEqual(saved, expectedSaves, phase + ' save generation changed');
  (report.savedGenerations ??= {})[phase] = saved;
}

async function verifyFurniture() {
  await wait(rows => rows.every(([x,y,z]) => window.__mythwroughtTest?.pack5Block(x,y,z)), furnishings);
  const rows = await page.evaluate(expected => expected.map(([x,y,z]) => {
    const row = window.__mythwroughtTest.pack5Block(x,y,z);
    return [...row.anchor, row.symbolicId, row.rotation, row.variant];
  }), furnishings);
  assert.deepEqual(rows, furnishings);
  return rows;
}

try {
  report.chromium = (await session.send('Browser.getVersion')).product;
  report.stage = 'install exact release and recover the reviewed settlement';
  await persist();
  await page.addInitScript(({ choice, historical }) => {
    if (localStorage.getItem(choice) !== null) return;
    localStorage.setItem(choice, '179');
    localStorage.setItem(historical, JSON.stringify({ seed: 179, schema: 1, edits: [] }));
  }, { choice: SELECTED_SEED_KEY, historical: worldSlotKey(179) });
  await page.goto(origin + '?alpha-preview', { waitUntil: 'domcontentloaded' });
  await wait(() => Boolean(window.__mythwroughtTest));
  await verifyRelease();
  assert.equal(await page.evaluate(async () => {
    const { ensureM5OfflineCache } = await import('/src/manual-biomes/m5-offline-registration.mjs');
    return (await ensureM5OfflineCache()).supported;
  }), true);
  await wait(() => Boolean(navigator.serviceWorker.controller));
  assert.equal(await recoverScopedSettlementFixture(page, { identity, placement, paving, expected, name: 'Yarrowbrook' }), true);
  await verifySaves('verified-source');

  report.stage = 'defer only the original Pack 5 renderer module during stock startup';
  await persist();
  await session.send('Network.enable');
  await session.send('Network.setBypassServiceWorker', { bypass: true });
  await page.route(asset, async route => {
    seen(route.request().url());
    await held;
    await route.continue();
  });
  await page.reload({ waitUntil: 'domcontentloaded' });
  report.deferredRequest = await Promise.race([requested, new Promise((_, reject) => {
    timer = setTimeout(() => reject(Error('Stock startup did not request the Pack 5 renderer')), 60000);
  })]);
  clearTimeout(timer);
  await verifyWorld();
  assert.equal(await page.evaluate(cell => window.__mythwroughtTest.pack5Block(...cell), quilt), null);
  await verifySaves('pending-before-press');

  report.stage = 'stock Place refuses the original quilt cell while hydration is pending';
  await persist();
  if (!await page.locator('#closeHelp').isVisible()) await page.locator('#menu').tap();
  const advanced = page.locator('#advancedMenu');
  if (await advanced.getAttribute('open') === null) await advanced.locator('summary').tap();
  await page.locator('#pack3Material').selectOption('116');
  await page.locator('#pack3Rotation').selectOption('1');
  await page.locator('#closeHelp').tap();
  report.preparedStance = await page.evaluate(({ stance: [x,y,z], support }) => {
    const game = window.__mythwroughtTest, cx = Math.floor(x), cz = Math.floor(z);
    const pose = game.teleportCave(cx, y, cz, { offsetX: x - cx, offsetZ: z - cz });
    game.aimAt(...support);
    return pose;
  }, { stance, support });
  await wait(({ support, quilt }) => {
    const scene = document.querySelector('#scene');
    return window.__mythwroughtTest.m5ObservedPose().onGround &&
      scene?.dataset.targetBlock === support.join(',') && scene.dataset.targetPlace === quilt.join(',') &&
      scene.dataset.pack3SelectedId === '116' && scene.dataset.canPlace === 'true';
  }, { support, quilt });
  await page.locator('#place').tap();
  await wait(() => document.querySelector('#status')?.textContent?.includes('Saved Pack 5 furniture is loading'));
  assert.equal(await page.evaluate(cell => window.__mythwroughtTest.pack3Block(...cell), quilt), null);
  await verifySaves('pending-after-stock-place');

  report.stage = 'release the unmodified renderer request, then cold reopen through the installed worker';
  await persist();
  unblock();
  await verifyFurniture();
  await verifySaves('mounted');
  await page.unroute(asset);
  await session.send('Network.setBypassServiceWorker', { bypass: false });
  await context.setOffline(true);
  const cold = await page.reload({ waitUntil: 'domcontentloaded' });
  assert.ok(cold?.fromServiceWorker(), 'Cold shell must come from the installed worker');
  await verifyWorld();
  report.coldFurniture = await verifyFurniture();
  await verifySaves('offline-cold');
  report.coldReceipts = await page.evaluate(async scope => {
    const [{ mountainV8Storage }, { readOrdinarySettlementIndex, verifyOrdinarySettlementLocation }] = await Promise.all([
      import('/src/manual-biomes/mountain-v8-isolated-storage.mjs'), import('/src/civilization/ordinary-settlement-index.mjs'),
    ]);
    const index = readOrdinarySettlementIndex(mountainV8Storage(localStorage), scope.seed, scope.generator);
    const location = index?.sites.find(entry => entry.scope.site === scope.site);
    if (!location || !await verifyOrdinarySettlementLocation(indexedDB, location, () => true)) return null;
    return [location.placementSha256, location.pavedStageSha256];
  }, identity);
  assert.deepEqual(report.coldReceipts, expected);
  assert.deepEqual(report.errors, []);
  report.stage = 'complete';
  report.installedQualified = true;
  await persist();
} catch (error) {
  report.failure = String(error?.stack || error);
  await persist();
  throw error;
} finally {
  clearTimeout(timer);
  unblock();
  await context.close();
}
