const __prestigeInstalledDependency=installedBrowserDependency({requireFromLauncher:createRequire(import.meta.url)});
import { installedBrowserDependency } from '../tools/civilization/ordinary-theater-browser-dependency.mjs';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { gunzipSync } from 'node:zlib';
import { consecutiveVillageRoadStages, openVillagePlacementStage, villagePlacementStageScope }
  from '../src/civilization/placement-stage.mjs';
import { originalRegionalStableShelters } from '../src/civilization/original-stable-shelters.mjs';
import { V8_STORAGE_PREFIX } from '../src/manual-biomes/mountain-v8-isolated-storage.mjs';
import { mobSaveKey } from '../src/mobs/live-game.mjs';
import { SELECTED_SEED_KEY, worldSlotKey } from '../src/seeds.mjs';
import { recoverScopedSettlementFixture } from './helpers/civ-reviewed-offline-stage.mjs';

const { VEILREACH_ORIGIN: origin, CHROMIUM_EXECUTABLE_PATH: executablePath,
  CIV_STABLE_STAGE: input, CIV_STABLE_REPORT: output } = process.env;
const [mode, ...extra] = process.argv.slice(2);
const prepareOnly = mode === '--prepare';
assert.ok((mode === undefined || prepareOnly) && !extra.length && input && output &&
  (prepareOnly || /^http:\/\/(localhost|127\.0\.0\.1):\d+\/$/.test(origin)));
const bytes = await readFile(input);
const { placement, paving } = JSON.parse(input.endsWith('.gz') ? gunzipSync(bytes) : bytes);
const identity = villagePlacementStageScope(placement);
assert.ok(consecutiveVillageRoadStages(placement, paving, identity), 'Stable fixture requires consecutive exact placement and paving');
const { stage } = openVillagePlacementStage(placement, identity);
const stable = stage.plots.find(plot => originalRegionalStableShelters.some(policy =>
  plot.canonicalId === policy.canonicalId && plot.sourceVersion === policy.sourceVersion && plot.turns === policy.turns));
assert.ok(stable, 'The exact regional stable is absent from this native stage');
const policy = originalRegionalStableShelters.find(row => row.canonicalId === stable.canonicalId &&
  row.sourceVersion === stable.sourceVersion && row.turns === stable.turns);
assert.equal(stable.turns, 0);
const [x, floor, z] = stable.origin;
const columns = new Set(policy.columns.map(([dx, dz]) => [x + dx, z + dz].join(',')));
const directions = [[1, 0], [0, 1], [-1, 0], [0, -1]];
const approaches = policy.columns.flatMap(([dx, dz]) => directions.flatMap(([sx, sz]) => {
  const from = [x + dx - sx, z + dz - sz];
  return columns.has(from.join(',')) ? [{ stance: [from[0] + .5, floor + 1, from[1] + .5],
    position: [x + dx + .5, floor + 1, z + dz + .5], yaw: Math.atan2(sx, sz) }] : [];
}));
assert.ok(approaches.length);
const fixtureApproaches = approaches.slice(0, 16);
const sha = raw => createHash('sha256').update(raw).digest('hex');
const expected = [placement, paving].map(sha);
if (prepareOnly) {
  const report = { stage: 'prepared exact regional stable fixture', identity, stable, stageSha256: sha(bytes),
    receipts: expected, approachCandidates: approaches.length, plannedApproaches: fixtureApproaches,
    installedQualified: false };
  await writeFile(output, JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
  process.exit(0);
}
const key = V8_STORAGE_PREFIX + mobSaveKey(identity.seed);
const { chromium } = __prestigeInstalledDependency;
const browser = await chromium.launch({ executablePath });
const context = await browser.newContext({ viewport: { width: 668, height: 375 }, isMobile: true, hasTouch: true });
const page = await context.newPage();
page.setDefaultTimeout(420000);
const report = { stage: 'mount the exact original regional stable', identity, stable, errors: [] };
const saveReport = () => writeFile(output, JSON.stringify(report, null, 2) + '\n');
const wait = (fn, arg) => page.waitForFunction(fn, arg, { timeout: 420000, polling: 90 });
const checkout = async () => {
  assert.ok((await page.reload({ waitUntil: 'domcontentloaded' })).fromServiceWorker());
  await wait(({ seed, generator }) => {
    const game = window.__mythwroughtTest, profile = game?.fourBiomeProfile();
    return profile?.seed === seed && profile.generator === generator && game.ordinarySettlementStatus().saveLease &&
      document.querySelector('#scene').dataset.mobWriter === 'active';
  }, identity);
  if (await page.locator('#closeHelp').isVisible()) await page.locator('#closeHelp').tap();
  const receipts = await page.evaluate(async ({ seed, generator, site }) => {
    const [{ mountainV8Storage }, { readOrdinarySettlementIndex, verifyOrdinarySettlementLocation }] = await Promise.all([
      import('/src/manual-biomes/mountain-v8-isolated-storage.mjs'), import('/src/civilization/ordinary-settlement-index.mjs'),
    ]);
    const index = readOrdinarySettlementIndex(mountainV8Storage(localStorage), seed, generator);
    const location = index?.sites.find(entry => entry.scope.site === site);
    if (!location || !await verifyOrdinarySettlementLocation(indexedDB, location, () => true)) return null;
    return [location.placementSha256, location.pavedStageSha256];
  }, identity);
  assert.deepEqual(receipts, expected);
  return receipts;
};
const openMenu = async () => {
  if (!await page.locator('#closeHelp').isVisible()) await page.locator('#menu').tap();
  const advanced = page.locator('#advancedMenu');
  if (await advanced.getAttribute('open') === null) await advanced.locator('summary').tap();
};
const status = async () => {
  await page.locator('#mobStatus').tap();
  return page.locator('#mobInfo').textContent();
};
const move = async ([x, y, z], yaw) => {
  await page.evaluate(({ x, y, z, yaw }) => {
    const game = window.__mythwroughtTest;
    game.teleportCave(Math.floor(x), y, Math.floor(z), { offsetX: x - Math.floor(x), offsetZ: z - Math.floor(z) });
    game.setOrientation(yaw, 0);
  }, { x, y, z, yaw });
  await wait(() => {
    const game = window.__mythwroughtTest;
    return game.m5ObservedPose().onGround && game.flightInfo().resident;
  });
};
const roster = () => page.evaluate(key => JSON.parse(JSON.parse(localStorage.getItem(key)).payload), key);

page.on('pageerror', error => report.errors.push(error.message));
page.on('crash', () => report.errors.push('Browser renderer crashed'));
try {
  await page.addInitScript(({ choice, historical }) => {
    if (localStorage.getItem(choice) !== null) return;
    localStorage.setItem(choice, '179');
    localStorage.setItem(historical, JSON.stringify({ seed: 179, schema: 1, edits: [] }));
  }, { choice: SELECTED_SEED_KEY, historical: worldSlotKey(179) });
  await page.goto(origin + '?alpha-preview', { waitUntil: 'domcontentloaded' });
  await wait(() => Boolean(window.__mythwroughtTest));
  report.release = await page.locator('meta[name="mythwrought-release"]').getAttribute('content');
  await saveReport();
  assert.equal(await page.evaluate(async () => {
    const { ensureM5OfflineCache } = await import('/src/manual-biomes/m5-offline-registration.mjs');
    return (await ensureM5OfflineCache()).supported;
  }), true);
  await wait(() => Boolean(navigator.serviceWorker.controller));
  report.stage = 'apply verified placement and paving receipts';
  await saveReport();
  await context.setOffline(true);
  assert.equal(await recoverScopedSettlementFixture(page, { identity, placement, paving, expected, name: 'Stable' }), true);
  report.stage = 'cold reload of original stable terrain';
  await saveReport();
  report.receipts = await checkout();
  report.stage = 'verify the original roof with an owned animal';
  await saveReport();
  let cow, pen;
  report.refusedStances = [];
  for (const [index, approach] of fixtureApproaches.entries()) {
    await move(approach.stance, approach.yaw);
    await openMenu();
    const result = await page.evaluate(position => {
      try { return { animal: window.__mythwroughtTest.mobAcceptanceFixture('cow', { freeze: false, preserveCitizens: true, position }) }; }
      catch (error) { return { failure: error.message, pose: window.__mythwroughtTest.m5ObservedPose() }; }
    }, approach.position);
    if (result.animal?.position.every((value, axis) => value === approach.position[axis])) {
      cow = result.animal;
      pen = approach;
      report.attempt = index + 1;
      break;
    }
    report.refusedStances.push({ ...approach, result });
    await saveReport();
    await page.locator('#closeHelp').tap();
  }
  assert.ok(cow, 'No live grounded cow was admitted inside the source-proven roof');
  const sheltered = 'Cow sheltered at ' + policy.label;
  assert.ok(!(await status()).includes(sheltered));
  await page.locator('#mobInteract').tap();
  assert.match(await page.locator('#mobInfo').textContent(), /Cow tamed/);
  await page.locator('#mobStay').tap();
  assert.match(await page.locator('#mobInfo').textContent(), /Cow ordered to stay/);
  assert.ok((await status()).includes(sheltered));
  const record = await roster();
  assert.ok(record.stayingTames.includes(cow.entityId));
  report.stage = 'cold reopen of original stable and owned animal';
  await saveReport();
  await checkout();
  await move(pen.stance, pen.yaw);
  const actor = await wait(id => window.__mythwroughtTest.mobAcceptanceSnapshot(id).tracked, cow.entityId).then(value => value.jsonValue());
  await page.evaluate(([x, feet, z]) => window.__mythwroughtTest.aimAtStagedPoint(x, feet + .65, z), actor.position);
  await openMenu();
  assert.ok((await status()).includes(sheltered));
  const restored = await roster();
  assert.deepEqual(restored.stayingTames, record.stayingTames);
  assert.deepEqual(restored.tamed, record.tamed);
  assert.equal(await page.evaluate(() => navigator.onLine), false);
  assert.deepEqual(report.errors, []);
  Object.assign(report, { stage: 'original regional stable sheltered the same owned animal offline',
    cow, recoveredId: actor.id, untamedRefused: true, exactOfflineOwnership: true });
} catch (error) {
  report.failure = error.message;
  throw error;
} finally {
  await saveReport();
  await context.close();
  await browser.close();
}
