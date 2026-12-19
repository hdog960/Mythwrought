import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { SELECTED_SEED_KEY, worldSlotKey } from '../src/seeds.mjs';

const origin = process.env.VEILREACH_ORIGIN;
const output = process.env.CIV_ORDINARY_RANDOM_REPORT;
assert.ok(output && /^http:\/\/(localhost|127\.0\.0\.1):\d+\/$/.test(origin));
const originHost = new URL(origin).origin;
const replayDraw = process.env.CIV_ORDINARY_REPLAY_RANDOM_DRAW;
const expectedSeed = replayDraw === undefined ? null : Number(replayDraw);
assert.ok(expectedSeed === null || /^-?(0|[1-9]\d*)$/.test(replayDraw) && expectedSeed === (expectedSeed | 0));
const decisionPath = process.env.CIV_ORDINARY_CATALOG_DECISION;
const decision = decisionPath ? JSON.parse(await readFile(decisionPath, 'utf8')) : null;
const pendingCanonicalReview = decision?.status === 'pending-canonical-review';
const decisionCount = pendingCanonicalReview ? decision.candidateVersions : decision?.newlyAdmitted;
if (decision) {
  assert.ok(Number.isSafeInteger(decisionCount) && decisionCount > 0);
  assert.equal(decision.entries.length, decisionCount);
  if (pendingCanonicalReview) assert.equal(decision.newlyAdmitted, undefined);
}
const { chromium } = createRequire(import.meta.url)('playwright');
const { CIV_ORDINARY_CHROMIUM_PROFILE: directory, CHROMIUM_EXECUTABLE_PATH: executablePath } = process.env;
const viewport = { viewport: { width: 668, height: 375 }, isMobile: true, hasTouch: true };
const browser = directory ? null : await chromium.launch({ executablePath });
const context = directory ? await chromium.launchPersistentContext(directory, { executablePath, ...viewport }) : await browser.newContext(viewport);
const open = context.pages();
const page = await context.newPage();
page.setDefaultTimeout(120000);
await Promise.all(open.map(tab => tab.close()));
const historical = [179, 180, -743, 19, -88, 27051, 27193].map(seed =>
  [worldSlotKey(seed), JSON.stringify({ schema: 1, seed, edits: [] })]);
const report = { stage: 'install', errors: [] };
const save = () => writeFile(output, JSON.stringify(report, null, 2) + '\n');
page.on('pageerror', error => report.errors.push(error.message));
page.on('dialog', dialog => dialog.accept());

let installStep = 'open stock shell';
const installTraffic = { started: 0, responses: 0, lastResponses: [], failures: [], workerErrors: [] };
function installRequest(request) {
  if (installStep === null) return null;
  const url = new URL(request.url());
  if (url.origin !== originHost) return null;
  return url.pathname === '/sw-m5.js' || url.searchParams.has('mw-cache-install') ? url.pathname : null;
}
context.on('request', request => {
  if (installRequest(request)) installTraffic.started++;
});
context.on('response', response => {
  const path = installRequest(response.request());
  if (!path) return;
  installTraffic.responses++;
  const contentType = response.headers()['content-type'] ?? null;
  const status = response.status();
  const row = { path, status, contentType };
  installTraffic.lastResponses.push(row);
  if (installTraffic.lastResponses.length > 8) installTraffic.lastResponses.shift();
  if ((status >= 300 || (path !== '/' && contentType?.startsWith('text/html'))) &&
      installTraffic.failures.length < 12) installTraffic.failures.push(row);
});
context.on('requestfailed', request => {
  const path = installRequest(request);
  if (path && installTraffic.failures.length < 12) {
    installTraffic.failures.push({ path, error: request.failure()?.errorText });
  }
});
context.on('console', message => {
  if (installStep !== null && installTraffic.workerErrors.length < 8 && message.type() === 'error' &&
      message.text().startsWith('MYTHWROUGHT PWA ')) installTraffic.workerErrors.push(message.text());
});

async function workerInstallSnapshot() {
  const describeWorker = worker => worker ? { script: new URL(worker.scriptURL).pathname, state: worker.state } : null;
  const controller = describeWorker(navigator.serviceWorker?.controller);
  const registrations = (await navigator.serviceWorker?.getRegistrations() ?? []).map(registration => ({
    scope: new URL(registration.scope).pathname,
    installing: describeWorker(registration.installing),
    waiting: describeWorker(registration.waiting),
    active: describeWorker(registration.active),
  }));
  const cacheNames = (await globalThis.caches?.keys() ?? [])
    .filter(name => /^mythwrought-(?:m5-shell-|nonblock-stage-shell-)/.test(name));
  const release = document.querySelector('meta[name="mythwrought-release"]')?.content;
  const expected = 'mythwrought-m5-shell-' + release;
  const candidate = cacheNames.includes(expected) && await caches.open(expected);
  const entries = candidate && await candidate.keys();
  const browser = { online: navigator.onLine, release, controller, registrations, cacheNames,
    registrationStates: window.__civWorkerInstallStates ?? [] };
  if (entries) {
    browser.candidate = { name: expected, entries: entries.length,
      lastCached: entries.slice(-6).map(request => new URL(request.url).pathname),
      shell: Boolean(await candidate.match(new URL('./', location.href).href)),
      alias: Boolean(await candidate.match(new URL('index.html', location.href).href)),
      main: Boolean(await candidate.match(new URL('src/main.mjs', location.href).href)),
    };
  }
  return browser;
}

try {
  await page.addInitScript(({ historical, selected, expectedSeed }) => {
    if (localStorage.getItem(selected) !== null) return;
    localStorage.setItem(selected, '179');
    for (const [key, value] of historical) localStorage.setItem(key, value);
    if (expectedSeed !== null) {
      const random = crypto.getRandomValues.bind(crypto);
      crypto.getRandomValues = array => {
        if (!(array instanceof Int32Array) || array.length !== 1) return random(array);
        const draws = Number(sessionStorage.getItem('civ-ordinary-replayed-draws') ?? 0);
        sessionStorage.setItem('civ-ordinary-replayed-draws', String(draws + 1));
        if (draws !== 0) return random(array);
        array[0] = expectedSeed;
        return array;
      };
    }
  }, { historical, selected: SELECTED_SEED_KEY, expectedSeed });
  await page.goto(origin + '?alpha-preview', { waitUntil: 'domcontentloaded' });
  installStep = 'await stock game startup';
  await page.waitForFunction(() => Boolean(window.__mythwroughtTest));
  report.release = await page.locator('meta[name="mythwrought-release"]').getAttribute('content');
  installStep = 'register the M5 service worker';
  const registration = await page.evaluate(async () => {
    const { ensureM5OfflineCache } = await import('/src/manual-biomes/m5-offline-registration.mjs');
    const result = await ensureM5OfflineCache();
    const states = window.__civWorkerInstallStates = [];
    const watch = worker => {
      if (!worker) return;
      const record = () => states.push({ script: new URL(worker.scriptURL).pathname, state: worker.state,
        milliseconds: Math.round(performance.now()) });
      record();
      worker.addEventListener('statechange', record);
    };
    watch(result.registration?.installing ?? result.registration?.waiting ?? result.registration?.active);
    return { supported: result.supported, reason: result.reason };
  });
  assert.equal(registration.supported, true, registration.reason);
  installStep = 'await control from the M5 service worker';
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
  installStep = null;
  await context.setOffline(true);
  report.stage = 'ordinary New World with the browser random generator';
  await save();
  const started = performance.now();
  await page.locator('#menu').tap();
  await page.locator('#newWorld').tap({ timeout: 180000 });
  const created = await page.waitForFunction(occupied => {
    const game = window.__mythwroughtTest;
    const profile = game?.fourBiomeProfile();
    const status = game?.ordinarySettlementStatus();
    if (!profile || occupied.includes(profile.seed) || status?.enabled !== true || !status.saveLease) return false;
    if (document.querySelector('#scene').dataset.mobWriter !== 'active') return false;
    return { seed: profile.seed, generator: profile.generator, status, spawn: game.m5ObservedPose(),
      village: game.ordinaryVillageAcceptance(), offline: !navigator.onLine };
  }, [179, 180, -743, 19, -88, 27051, 27193], { timeout: 480000 }).then(handle => handle.jsonValue());
  report.creationMilliseconds = Math.round(performance.now() - started);
  assert.ok(created.offline && created.spawn.onGround && !created.spawn.creative);
  assert.deepEqual([created.village.site, created.village.citizens, created.village.tradeAvailable], [null, [], false]);
  assert.deepEqual(await page.evaluate(keys => keys.map(key => [key, localStorage.getItem(key)]),
    historical.map(([key]) => key)), historical);
  assert.deepEqual(report.errors, []);
  if (expectedSeed !== null) {
    assert.equal(created.seed, expectedSeed);
    report.replayedDraws = Number(await page.evaluate(() => sessionStorage.getItem('civ-ordinary-replayed-draws')));
    assert.equal(report.replayedDraws, 1);
  }
  Object.assign(report, { stage: expectedSeed === null ? 'stock random Survival world created offline' :
    'stock Survival world created offline after a controlled random draw', created });
  if (decision) {
    const expected = decision.entries.map(({ canonicalId, sourceVersion, classes, originalPlacement, turns, orientation }) => {
      const facing = originalPlacement?.turns ?? turns ?? orientation;
      return { canonicalId, sourceVersion, classes: classes.toSorted(), ...(facing === undefined ? {} : { turns: [facing].flat() }) };
    });
    const catalog = await page.evaluate(async expected => {
      const [{ openOrdinaryDesertProduction }, { inspectSettlementCatalogCapacity }] = await Promise.all([
        import('/src/civilization/ordinary-desert-production.mjs'), import('/src/civilization/settlement-catalog-offer.mjs'),
      ]);
      const fetched = [];
      const production = await openOrdinaryDesertProduction({ fetcher(url, options) {
        fetched.push(new URL(url).pathname);
        return fetch(url, options);
      } });
      const checked = [];
      for (const { canonicalId, sourceVersion, classes, turns } of expected) {
        const entry = production.catalog.get(canonicalId);
        const loaded = await production.catalog.inspectPlacementSource(canonicalId, sourceVersion);
        if (loaded?.blueprint.id !== canonicalId || loaded.entry.sourceVersion !== sourceVersion ||
            !classes.every(settlement => production.catalog.query({ biome: entry.biome, settlement }).includes(entry)))
          throw Error('Original catalog payload or settlement eligibility is unavailable offline');
        checked.push({ canonicalId, sourceVersion: entry.sourceVersion, classes: entry.settlements.toSorted(),
          ...(turns && { turns: entry.placement.orientations }) });
      }
      const city = inspectSettlementCatalogCapacity({ ...production, biome: 'desert', classification: 'city' });
      return { checked, city, fetched, offline: !navigator.onLine, qualifiedVersions: production.qualifiedVersions,
        originalVersions: production.catalog.query({}).length };
    }, expected);
    assert.deepEqual(catalog.checked, expected);
    assert.equal(catalog.fetched.filter(path => /\/[a-f0-9]{64}\.json\.gz$/.test(path)).length, expected.length);
    assert.equal(catalog.qualifiedVersions, decision.priorProductionVersions + decisionCount);
    assert.ok(catalog.offline && catalog.originalVersions === 3030);
    assert.deepEqual(report.errors, []);
    report.catalogVerification = pendingCanonicalReview ? { ...catalog, pendingCanonicalReview } : catalog;
  }
} catch (error) {
  report.failure = error.message;
  if (installStep !== null) {
    report.workerInstall = { step: installStep, traffic: installTraffic };
    let timer;
    try {
      report.workerInstall.browser = await Promise.race([page.evaluate(workerInstallSnapshot), new Promise((_, reject) => {
        timer = setTimeout(() => reject(Error('Worker state snapshot timed out')), 5000);
      })]);
    } catch (snapshotError) {
      report.workerInstall.snapshotError = snapshotError.message;
    } finally {
      clearTimeout(timer);
    }
  }
  throw error;
} finally {
  await save();
  await context.close();
  await browser?.close();
}
