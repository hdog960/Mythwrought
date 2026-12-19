import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';

const { VEILREACH_ORIGIN: origin, CHROMIUM_EXECUTABLE_PATH: executablePath,
  CIV_CATALOG_PROFILE: directory, CIV_CATALOG_REPORT: output } = process.env;
const [bootPath, decisionPath, capacityPath] = process.argv.slice(2);
assert.ok(bootPath && decisionPath && capacityPath && directory && output && /^http:\/\/(localhost|127\.0\.0\.1):\d+\/$/.test(origin));
const [boot, decision, capacity] = await Promise.all([bootPath, decisionPath, capacityPath].map(path => readFile(path).then(JSON.parse)));
const modeCheck = boot.stage === 'stock mode creation, installed cold reload and original save preservation verified' && boot.mode === 'rpg';
const ordinaryWorld = boot.stage === 'stock random Survival world created offline' ||
  boot.stage === 'stock Survival world created offline after a controlled random draw' && boot.replayedDraws === 1;
assert.ok(modeCheck || ordinaryWorld && boot.created.offline && boot.created.status.saveLease);
assert.deepEqual(boot.errors, []);
const originals = decision.entries.map(({ canonicalId, sourceVersion, classes, turns, orientation, rooms = 0 }) =>
  ({ canonicalId, sourceVersion, classes, turns: [turns ?? orientation].flat(), rooms }));
const preferred = ['town', 'city', 'village'];
const common = decision.additionalCityUses ? 'city' : preferred.find(name => originals.every(row => row.classes.includes(name)));
const groups = new Map();
for (const original of originals) {
  const biome = original.canonicalId.split(':')[2];
  const classification = common ?? preferred.find(name => original.classes.includes(name));
  const expected = capacity.matrix.find(row => row.biome === biome && row.classification === classification);
  assert.ok(expected && original.classes.includes(classification));
  groups.set(biome + '/' + classification, { biome, classification, expected });
}
assert.ok(groups.size);
const single = groups.size === 1 ? groups.values().next().value : null;

const { chromium } = createRequire(import.meta.url)('playwright');
const context = await chromium.launchPersistentContext(directory, { executablePath,
  viewport: { width: 668, height: 375 }, isMobile: true, hasTouch: true });
const report = { release: boot.release, errors: [] };
try {
  const page = await context.newPage();
  page.setDefaultNavigationTimeout(180000);
  await Promise.all(context.pages().filter(tab => tab !== page).map(tab => tab.close()));
  page.on('pageerror', error => report.errors.push(error.message));
  await context.setOffline(true);
  assert.equal(await page.evaluate(() => navigator.onLine), false);
  const transport = await context.newCDPSession(page);
  try {
    await transport.send('Network.setBypassServiceWorker', { bypass: true });
    try {
      const url = new URL('nonblock-stage-assets.json?cold-network-probe=brassscarab-v1292', origin).href;
      const probe = await transport.send('Page.navigate', { url });
      report.coldTransport = { path: new URL(url).pathname, error: probe.errorText ?? null };
      assert.equal(probe.errorText, 'net::ERR_INTERNET_DISCONNECTED');
    } finally {
      await transport.send('Network.setBypassServiceWorker', { bypass: false });
    }
  } finally {
    await transport.detach();
  }
  const response = await page.goto(origin + '?alpha-preview&offline-check=' + (single?.classification ?? 'regional') + '-catalog', { waitUntil: 'domcontentloaded' });
  assert.ok(response.fromServiceWorker());
  assert.equal(await page.locator('meta[name="mythwrought-release"]').getAttribute('content'), boot.release);
  if (ordinaryWorld) {
    const { seed, generator } = boot.created;
    await page.waitForFunction(({ seed, generator }) => {
      const game = window.__mythwroughtTest;
      const profile = game?.fourBiomeProfile();
      return profile?.seed === seed && profile.generator === generator && game.ordinarySettlementStatus().saveLease;
    }, { seed, generator }, { timeout: 180000 });
    report.stockWorld = { seed, generator };
  }
  report.catalog = await page.evaluate(async ({ groups, originals, single }) => {
    const [{ openOrdinaryDesertProduction }, { inspectSettlementCatalogCapacity }] = await Promise.all([
      import('/src/civilization/ordinary-desert-production.mjs'), import('/src/civilization/settlement-catalog-offer.mjs'),
    ]);
    const fetched = [];
    const production = await openOrdinaryDesertProduction({ fetcher(url, options) {
      fetched.push(new URL(url).pathname);
      return fetch(url, options);
    } });
    const capacities = groups.map(({ biome, classification }) => inspectSettlementCatalogCapacity({ ...production, biome, classification }));
    const checked = [];
    for (const original of originals) {
      const { canonicalId, sourceVersion } = original;
      const entry = production.catalog.get(canonicalId);
      const source = await production.catalog.inspectPlacementSource(canonicalId, sourceVersion);
      if (source?.blueprint?.id !== canonicalId || source.entry.sourceVersion !== sourceVersion ||
          !original.classes.every(settlement => production.catalog.query({ biome: entry.biome, settlement }).some(row => row.canonicalId === canonicalId)))
        throw Error('Original version is unavailable for the requested settlement class in the offline production catalog');
      checked.push({ canonicalId, sourceVersion: entry.sourceVersion, classes: entry.settlements.slice().sort(),
        turns: entry.placement.orientations, rooms: production.residentCapacity(entry) });
    }
    return { checked, offline: !navigator.onLine, qualifiedVersions: production.qualifiedVersions,
      originalVersions: production.catalog.query({}).length, ...(single ? { [single]: capacities[0] } : { capacities }), fetched };
  }, { groups: [...groups.values()], originals, single: single?.classification });
  const { catalog } = report;
  assert.ok(catalog.offline);
  assert.deepEqual(report.errors, []);
  assert.equal(catalog.qualifiedVersions, capacity.qualifiedVersions);
  assert.equal(catalog.originalVersions, capacity.originalVersions);
  if (single) assert.deepEqual(catalog[single.classification], single.expected);
  else assert.deepEqual(catalog.capacities, [...groups.values()].map(({ expected }) => expected));
  assert.deepEqual(catalog.checked, originals.map(row => ({ ...row, classes: row.classes.slice().sort() })));
  assert.equal(catalog.fetched.filter(path => /\/[a-f0-9]{64}\.json\.gz$/.test(path)).length, originals.length);
  const label = single ? single.classification[0].toUpperCase() + single.classification.slice(1) : 'regional';
  report.stage = `exact original ${label} catalog and building payloads verified offline`;
} catch (error) {
  report.failure = error.message;
  throw error;
} finally {
  await writeFile(output, JSON.stringify(report, null, 2) + '\n');
  await context.close();
}
