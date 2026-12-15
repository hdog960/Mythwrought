import assert from 'node:assert/strict';
import { stat, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';

const [output, profileDirectory, release, seedText, generator, site, ...extra] = process.argv.slice(2);
const origin = process.env.VEILREACH_ORIGIN;
const seed = Number(seedText);
assert.ok(output && profileDirectory && release && Number.isInteger(seed) && seed === (seed | 0) &&
  generator && site?.startsWith('civ:surface-v1:' + seed + ':') && !extra.length &&
  /^http:\/\/(localhost|127\.0\.0\.1):\d+\/$/.test(origin),
  'Pass a fresh OUTPUT, an existing disposable PROFILE, RELEASE, SEED, GENERATOR and SITE.');
assert.ok((await stat(profileDirectory)).isDirectory());
const identity = { seed, generator, site };
const { chromium } = createRequire(import.meta.url)('playwright');
const report = { scope: identity, errors: [] };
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
  assert.deepEqual(report.errors, []);
  const { pose, location, placement } = report.observation;
  console.log(JSON.stringify({ pose, road: location.roads.length, placement: placement.placementSha256,
    paving: placement.pavedStageSha256 }));
} catch (error) {
  report.failure = error.stack ?? String(error);
  throw error;
} finally {
  await context.close();
  await writeFile(output, JSON.stringify(report) + '\n', { flag: 'wx' });
}
