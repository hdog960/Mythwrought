import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';

const { VEILREACH_ORIGIN: origin, CHROMIUM_EXECUTABLE_PATH: executablePath,
  CIV_CATALOG_PROFILE: directory, CIV_CATALOG_REPORT: output } = process.env;
const [bootPath, decisionPath, capacityPath] = process.argv.slice(2);
assert.ok(bootPath && decisionPath && capacityPath && directory && output && /^http:\/\/(localhost|127\.0\.0\.1):\d+\/$/.test(origin));
const [boot, decision, capacity] = await Promise.all([bootPath, decisionPath, capacityPath].map(path => readFile(path).then(JSON.parse)));
assert.equal(boot.stage, 'stock mode creation, installed cold reload and original save preservation verified');
assert.equal(boot.mode, 'rpg');
const classification = decision.additionalCityUses ? 'city' :
  ['town', 'city', 'village'].find(name => decision.entries.every(row => row.classes.includes(name)));
assert.ok(classification);
const label = classification[0].toUpperCase() + classification.slice(1);
const originals = decision.entries.map(({ canonicalId, sourceVersion, classes, turns, orientation, rooms = 0 }) =>
  ({ canonicalId, sourceVersion, classes, turns: [turns ?? orientation].flat(), rooms }));
assert.ok(originals.length && originals.every(row => row.classes.includes(classification)));
const biome = originals[0].canonicalId.split(':')[2];
assert.ok(biome && originals.every(row => row.canonicalId.split(':')[2] === biome));

const { chromium } = createRequire(import.meta.url)('playwright');
const context = await chromium.launchPersistentContext(directory, { executablePath,
  viewport: { width: 668, height: 375 }, isMobile: true, hasTouch: true });
const report = { release: boot.release, errors: [] };
try {
  const page = await context.newPage();
  await Promise.all(context.pages().filter(tab => tab !== page).map(tab => tab.close()));
  page.on('pageerror', error => report.errors.push(error.message));
  await context.setOffline(true);
  const response = await page.goto(origin + '?alpha-preview&offline-check=' + classification + '-catalog', { waitUntil: 'domcontentloaded' });
  assert.ok(response.fromServiceWorker());
  assert.equal(await page.locator('meta[name="mythwrought-release"]').getAttribute('content'), boot.release);
  report.catalog = await page.evaluate(async ({ biome, originals, classification }) => {
    const [{ openOrdinaryDesertProduction }, { inspectSettlementCatalogCapacity }] = await Promise.all([
      import('/src/civilization/ordinary-desert-production.mjs'), import('/src/civilization/settlement-catalog-offer.mjs'),
    ]);
    const fetched = [];
    const production = await openOrdinaryDesertProduction({ fetcher(url, options) {
      fetched.push(new URL(url).pathname);
      return fetch(url, options);
    } });
    const capacity = inspectSettlementCatalogCapacity({ ...production, biome, classification });
    const checked = [];
    for (const original of originals) {
      const { canonicalId, sourceVersion } = original;
      const entry = production.catalog.get(canonicalId);
      const source = await production.catalog.inspectPlacementSource(canonicalId, sourceVersion);
      if (source?.blueprint?.id !== canonicalId || source.entry.sourceVersion !== sourceVersion ||
          !original.classes.every(settlement => production.catalog.query({ biome, settlement }).some(row => row.canonicalId === canonicalId)))
        throw Error('Original version is unavailable for the requested settlement class in the offline production catalog');
      checked.push({ canonicalId, sourceVersion: entry.sourceVersion, classes: entry.settlements.slice().sort(),
        turns: entry.placement.orientations, rooms: production.residentCapacity(entry) });
    }
    return { checked, offline: !navigator.onLine, qualifiedVersions: production.qualifiedVersions,
      originalVersions: production.catalog.query({}).length, [classification]: capacity, fetched };
  }, { biome, originals, classification });
  const { catalog } = report;
  assert.ok(catalog.offline);
  assert.deepEqual(report.errors, []);
  assert.equal(catalog.qualifiedVersions, capacity.qualifiedVersions);
  assert.equal(catalog.originalVersions, capacity.originalVersions);
  assert.deepEqual(catalog[classification], capacity.matrix.find(row => row.biome === biome && row.classification === classification));
  assert.deepEqual(catalog.checked, originals.map(row => ({ ...row, classes: row.classes.slice().sort() })));
  assert.equal(catalog.fetched.filter(path => /\/[a-f0-9]{64}\.json\.gz$/.test(path)).length, originals.length);
  report.stage = `exact original ${label} catalog and building payloads verified offline`;
} catch (error) {
  report.failure = error.message;
  throw error;
} finally {
  await writeFile(output, JSON.stringify(report, null, 2) + '\n');
  await context.close();
}
