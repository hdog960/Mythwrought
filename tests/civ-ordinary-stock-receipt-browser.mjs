import assert from 'node:assert/strict';
import { readFile, stat, writeFile } from 'node:fs/promises';
import { connect } from 'node:net';
import { createRequire } from 'node:module';
import { paidVillageRecovery } from './helpers/civ-ordinary-paid-recovery.mjs';

const [output, profileDirectory, release, seedText, generator, site, paidReport, ...extra] = process.argv.slice(2);
const origin = process.env.VEILREACH_ORIGIN;
const seed = Number(seedText);
assert.ok(output && profileDirectory && release && Number.isInteger(seed) && seed === (seed | 0) &&
  generator && site?.startsWith('civ:surface-v1:' + seed + ':') && !extra.length &&
  /^http:\/\/(localhost|127\.0\.0\.1):\d+\/$/.test(origin),
  'Pass a fresh OUTPUT, an existing disposable PROFILE, RELEASE, SEED, GENERATOR and SITE. A terminal PAID_REPORT is optional.');
assert.ok((await stat(profileDirectory)).isDirectory());
const identity = { seed, generator, site };
const { chromium } = createRequire(import.meta.url)('playwright');
const report = { scope: identity, errors: [] };
const paid = paidReport && JSON.parse(await readFile(paidReport, 'utf8'));
if (paid) {
  assert.equal(paid.stage, 'ordinary placement, resident registration and offline evidence verified');
  assert.equal(paid.seed, seed);
  assert.equal(paid.generator, generator);
  assert.equal(paid.release, release);
  assert.equal(paid.liveVillage.site.site, site);
  assert.deepEqual(paid.errors, []);
  assert.ok(paid.cold?.exactLedger && paid.paidRecovery?.markers.length === 2);
  const {hostname, port} = new URL(origin);
  await assert.rejects(new Promise((resolve, reject) => {
    const socket = connect({host: hostname, port: Number(port)});
    socket.once('connect', () => { socket.destroy(); resolve(); });
    socket.once('error', reject);
    socket.setTimeout(5000, () => { socket.destroy(); reject(Error('Origin probe timed out')); });
  }), {code: 'ECONNREFUSED'});
  report.originRefused = 'ECONNREFUSED';
}
const start = performance.now();
const context = await chromium.launchPersistentContext(profileDirectory, {
  executablePath: process.env.CHROMIUM_EXECUTABLE_PATH,
  viewport: { width: 932, height: 430 }, isMobile: true, hasTouch: true,
});
try {
  const restored = context.pages();
  const page = await context.newPage();
  await Promise.all(restored.map(existing => existing.close()));
  page.on('pageerror', error => report.errors.push(error.message));
  await context.setOffline(true);
  const navigation = await page.goto(origin + '?alpha-preview', { waitUntil: 'domcontentloaded' });
  report.fromServiceWorker = Boolean(navigation?.fromServiceWorker());
  report.release = await page.locator('meta[name="mythwrought-release"]').getAttribute('content');
  assert.ok(report.fromServiceWorker);
  assert.equal(report.release, release);
  await page.waitForFunction(({ seed, generator }) => {
    const game = window.__mythwroughtTest, profile = game?.fourBiomeProfile();
    return profile?.seed === seed && profile.generator === generator && game.ordinarySettlementStatus().saveLease;
  }, identity, { timeout: 180000, polling: 200 });
  if (paid) await page.waitForFunction(({site, citizens}) => {
    const restored = window.__mythwroughtTest?.ordinaryVillageAcceptance(site);
    return restored?.phase === 'reopened' && restored.citizens.length === citizens.length &&
      citizens.every(id => restored.citizens.includes(id));
  }, {site, citizens: paid.savedCitizens}, {timeout: 180000, polling: 200});
  report.observation = await page.evaluate(async identity => {
    const [service, saves, indices, isolation] = await Promise.all([
      import('/src/civilization/service-placement.mjs'),
      import('/src/civilization/placement-save-repair.mjs'),
      import('/src/civilization/ordinary-settlement-index.mjs'),
      import('/src/manual-biomes/mountain-v8-isolated-storage.mjs'),
    ]);
    const storage = isolation.mountainV8Storage(localStorage);
    const index = indices.readOrdinarySettlementIndex(storage, identity.seed, identity.generator);
    const location = index?.sites.find(entry => entry.scope.site === identity.site) ?? null;
    const placement = await service.inspectCombinedVillagePlacement({
      indexedDB, identity, isCurrent: () => true, includePaving: true,
    });
    const game = window.__mythwroughtTest;
    return { online: navigator.onLine, pose: game.m5ObservedPose(), live: game.ordinaryVillageAcceptance(identity.site),
      status: game.ordinarySettlementStatus(), location, placement,
      indexVerified: Boolean(location && await indices.verifyOrdinarySettlementLocation(indexedDB, location, () => true)),
      ownerSnapshot: saves.readVillagePlacementSave(storage, identity.seed, { includePack3: true }) };
  }, identity);
  assert.ok(report.observation.indexVerified && !report.observation.online);
  if (paid) {
    const labels = paid.paidRecovery.markers;
    report.paidRecovery = await paidVillageRecovery(page, identity, labels.map(({id}) => id));
    assert.deepEqual(report.paidRecovery, paid.paidRecovery);
    assert.equal(paid.bath.bathMapId, labels[1].id);
    assert.equal(paid.bath.label, labels[1].label);
    assert.equal(report.observation.placement.placementSha256, paid.receipts.placement);
    assert.equal(report.observation.placement.pavedStageSha256, paid.receipts.paving);
    assert.deepEqual(report.observation.live.citizens.toSorted(), paid.savedCitizens);
    if (await page.locator('#closeHelp').isVisible()) await page.locator('#closeHelp').tap();
    await page.locator('#miniMapButton').tap();
    const list = page.locator('#navLandmarkList');
    for (const {id, label} of labels) {
      const option = list.locator('option[value="' + id + '"]');
      await option.waitFor({state: 'attached'});
      assert.equal(await option.textContent(), label);
      await list.selectOption(id);
      await page.waitForFunction(label => document.querySelector('#navMarkerStatus').textContent.startsWith(label + ' · '), label);
    }
    report.paidMapUI = true;
    await page.locator('#closeExploration').tap();
  }
  assert.deepEqual(report.errors, []);
  const { pose, location, placement } = report.observation;
  console.log(JSON.stringify({ pose, road: location.roads.length, placement: placement.placementSha256,
    paving: placement.pavedStageSha256 }));
} catch (error) {
  report.failure = error.stack ?? String(error);
  throw error;
} finally {
  await context.close();
  report.elapsedMs = performance.now() - start;
  await writeFile(output, JSON.stringify(report) + '\n', { flag: 'wx' });
}
