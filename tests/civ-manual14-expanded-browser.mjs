const __prestigeInstalledDependency=installedBrowserDependency({requireFromLauncher:createRequire(import.meta.url)});
import { installedBrowserDependency } from '../tools/civilization/ordinary-theater-browser-dependency.mjs';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, readdir, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { decodeManual14ExpandedDocument } from '../src/builder-assets/manual14-expanded-documents.mjs';
import { openVillagePlacementStage, villagePlacementStageScope } from '../src/civilization/placement-stage.mjs';
import { recoverScopedSettlementFixture } from './helpers/civ-reviewed-offline-stage.mjs';

const [directory, profile] = process.argv.slice(2);
const preflightOnly = directory === '--preflight';
const env = process.env;
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const evidence = new URL('../docs/developer-checkpoints/evidence/2026-12-14/', import.meta.url);
const pairBytes = await readFile(new URL('ordinary-ochrehollow-v1253-stock-recovered-stages.json.gz', evidence));
assert.equal(digest(pairBytes), '0f357c2e399827882cc134fa3c71a69622c6a81c1c72cde1735de2942e607b05');
const { placement, paving } = JSON.parse(gunzipSync(pairBytes));
const identity = villagePlacementStageScope(placement);
const expected = [digest(placement), digest(paving)];
assert.deepEqual(expected, ['3412b2954bb3c6edefda5f442d4f923742518af8d62cab109b62d7a586296ea2',
  '0e5c2033036d714ec9f68150ed0a4165c66d08959b179f896fbe696b12160d10']);
const { stage: roads } = openVillagePlacementStage(paving, identity);
const beforeRows = JSON.parse(roads.staged.manual14[0]).entries;
assert.equal(beforeRows.length, 116);
const routeBytes = await readFile(new URL('ordinary-ochrehollow-v1253-stock-native-service-journey.json.gz', evidence));
assert.equal(digest(routeBytes), '2525771e90d65c7e50e74a570a90838f6cc0ba45ca59134ef755717f12f5b0d0');
const target = { from: [-1166, 9, 2573], support: [-1168, 8, 2574], cell: [-1168, 9, 2574],
  aim: [-1167.5, 8.99, 2574.5], removeAim: [-1167.5, 9.55, 2574.5] };
const { street } = JSON.parse(gunzipSync(routeBytes));
assert.ok(street.route.some(at => at.join(',') === target.from.join(',')));
assert.ok(roads.road.some(({ at, state }) => at.join(',') === target.support.join(',') && state.id === 71));

async function pin(origin, release, checksum) {
  assert.match(origin, /^http:\/\/(localhost|127\.0\.0\.1):\d+\/$/);
  assert.ok(release);
  assert.match(checksum, /^[a-f0-9]{64}$/);
  const get = async path => {
    const response = await fetch(new URL(path, origin), { signal: AbortSignal.timeout(15000) });
    assert.equal(response.status, 200, path);
    return Buffer.from(await response.arrayBuffer());
  };
  const [index, manifest] = await Promise.all([get('index.html'), get('nonblock-stage-assets.json')]);
  assert.ok(index.toString().includes('content="' + release + '"'), 'Unexpected installed release');
  assert.equal(digest(manifest), checksum);
  return { origin, release, manifest: checksum, assets: Object.keys(JSON.parse(manifest).assets).length };
}

const setup = { identity, expected, target, exactOriginalManual14Rows: beforeRows.length };
if (env.VEILREACH_ORIGIN) {
  [setup.current, setup.older] = await Promise.all([
    pin(env.VEILREACH_ORIGIN, env.MANUAL14_V2_RELEASE, env.MANUAL14_V2_MANIFEST_SHA256),
    pin(env.MANUAL14_V2_OLDER_ORIGIN, env.MANUAL14_V2_OLDER_RELEASE, env.MANUAL14_V2_OLDER_MANIFEST_SHA256),
  ]);
  assert.notEqual(setup.current.origin, setup.older.origin);
}
if (preflightOnly) {
  console.log(JSON.stringify(setup));
  process.exit(0);
}
assert.ok(directory && profile && setup.current && setup.older, 'Pass fresh report and disposable profile directories and both exact releases');
assert.deepEqual(await readdir(profile), [], 'The disposable Chromium profile must be empty');
const reportPath = join(directory, 'manual14-expanded-stock.json');
const report = { ...setup, stage: 'launch', errors: [] };
const save = flag => writeFile(reportPath, JSON.stringify(report, null, 2) + '\n', { flag });
await save('wx');
const { chromium } = __prestigeInstalledDependency;
const browserOptions = { executablePath: env.CHROMIUM_EXECUTABLE_PATH,
  viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true };
let context, olderBrowser;
const action = 'manual14-v2';
const timeout = { timeout: 120000, polling: 130 };
const originKey = port => new URL(port).origin;
const equalOrigin = (state, address) => state.origins.find(row => row.origin === originKey(address));
const byName = (a, b) => a.name.localeCompare(b.name);
const normalizedOrigin = ({ localStorage, indexedDB, ...identityState }) => ({
  ...identityState,
  localStorage: [...localStorage].sort(byName),
  indexedDB: [...indexedDB].sort(byName).map(db => ({
    ...db, stores: [...db.stores].sort(byName).map(store => ({
      ...store, records: [...store.records].sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b))),
    })),
  })),
});
const capture = page => page.evaluate(async ({ identity, action }) => {
  const [saves, service, keys, storage] = await Promise.all([
    import('/src/civilization/placement-save-repair.mjs'), import('/src/civilization/service-placement.mjs'),
    import('/src/seeds.mjs'), import('/src/manual-biomes/mountain-v8-isolated-storage.mjs'),
  ]);
  const scoped = storage.mountainV8Storage(localStorage);
  const pair = await service.inspectCombinedVillagePlacement({ indexedDB, identity, includePaving: true, isCurrent: () => true });
  const reference = localStorage.getItem('v2-fixture-reference');
  const expanded = await service.readCombinedVillagePlacementReceipt({ indexedDB, reference, isCurrent: () => true });
  return { save: saves.readVillagePlacementSave(scoped, identity.seed, { includePack3: true, includeConstructionFence: true }),
    receipts: [pair.receipt, pair.paving, expanded?.receipt], prior: localStorage.getItem(keys.worldSlotKey(179)),
    ordinary: window.__mythwroughtTest?.ordinaryVillageAcceptance(identity.site), offline: !navigator.onLine,
    protection: document.querySelector('#notice')?.textContent,
    expectedClaim: identity.site + ':extension:' + action };
}, { identity, action });
const goStock = async (active, offline) => {
  const page = await active.newPage();
  page.on('pageerror', error => report.errors.push(error.message));
  const response = await page.goto(setup.current.origin + '?alpha-preview', { waitUntil: 'domcontentloaded' });
  assert.equal(await page.locator('meta[name="mythwrought-release"]').getAttribute('content'), setup.current.release);
  if (offline) assert.equal(response.fromServiceWorker(), true);
  await page.waitForFunction(({ seed, generator, site }) => {
    const game = window.__mythwroughtTest, profile = game?.fourBiomeProfile();
    return profile?.seed === seed && profile.generator === generator && game.ordinarySettlementStatus().saveLease &&
      game.ordinaryVillageAcceptance(site).phase === 'reopened' && navigator.serviceWorker.controller;
  }, identity, timeout);
  return page;
};

try {
  context = await chromium.launchPersistentContext(profile, browserOptions);
  await Promise.all(context.pages().map(page => page.close()));
  const setupUrl = setup.current.origin + '__manual14_test_setup';
  await context.route(setupUrl, route => route.fulfill({ contentType: 'text/html', body: '<title>Private settlement fixture</title>' }));
  const page = await context.newPage();
  page.on('pageerror', error => report.errors.push(error.message));
  await page.goto(setupUrl);
  report.stage = 'recover the two original receipts through the native owners';
  await save();
  assert.ok(await recoverScopedSettlementFixture(page, { identity, placement, paving, expected, name: 'Ochrehollow' }));
  report.stage = 'publish a fenced version-12 migration under the existing exclusive owner';
  await save();
  report.migration = await page.evaluate(async ({ identity, placement, paving, expected, action }) => {
    const [store, stages, saves, service, isolation, seeds, rendering] = await Promise.all([
      import('/src/builder-assets/manual14-expanded-store.mjs'), import('/src/civilization/placement-stage.mjs'),
      import('/src/civilization/placement-save-repair.mjs'), import('/src/civilization/service-placement.mjs'),
      import('/src/manual-biomes/mountain-v8-isolated-storage.mjs'), import('/src/seeds.mjs'), import('/src/render-budget.mjs'),
    ]);
    const storage = isolation.mountainV8Storage(localStorage);
    const scope = { ...identity, isolated: true };
    const { stage: roads } = stages.openVillagePlacementStage(paving, scope);
    const includePack3 = Object.hasOwn(roads.staged, 'pack3');
    const before = saves.readVillagePlacementSave(storage, scope.seed, { includePack3, includeConstructionFence: true });
    const conversion = await store.prepareManual14Expansion(storage, scope);
    if (conversion.before.fence !== before.constructionFence[0] ||
        JSON.stringify(before.manual14) !== JSON.stringify([conversion.before.primary, conversion.before.previousGood]))
      throw Error('Private migration is not based on the recovered original before-image');
    const record = stages.encodeVillagePlacementStage({ ...scope, plans: roads.plots, extension: action, before,
      staged: { ...before, constructionFence: [conversion.staged.fence],
        manual14: [conversion.staged.primary, conversion.staged.previousGood] } });
    const referenceFor = stages.villagePlacementReceiptReference;
    const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(record));
    const sha = [...new Uint8Array(bytes)].map(byte => byte.toString(16).padStart(2, '0')).join('');
    const extensionReference = referenceFor(scope, sha, 'extension', action);
    const verifyWriteAuthority = candidate => candidate.seed === scope.seed && candidate.generator === scope.generator &&
      (candidate.site === undefined || candidate.site === scope.site) && candidate.isolated === true;
    const result = await service.placeCombinedReviewedExtension({ indexedDB, storage: localStorage, record, scope,
      placementReference: referenceFor(scope, expected[0], 'placement'), pavingReference: referenceFor(scope, expected[1], 'road'),
      extensionReference, verifyWriteAuthority });
    if (!result.ok) throw Error('The private v12 owner did not finalize: ' + JSON.stringify(result));
    const receipt = await service.readCombinedVillagePlacementReceipt({
      indexedDB, reference: extensionReference, isCurrent: () => true,
    });
    if (!receipt?.ok || receipt.receipt.revision !== 3) throw Error('The v12 extension receipt did not recover');
    localStorage.setItem('v2-fixture-reference', extensionReference);
    localStorage.setItem(seeds.worldSlotKey(179), JSON.stringify({ schema: 1, seed: 179, edits: [[42, 64, -42, 3]] }));
    localStorage.setItem(rendering.RENDER_PREF, 'battery');
    return { recordVersion: JSON.parse(record).version, reference: extensionReference, receipt: receipt.receipt,
      fence: conversion.staged.fence, primary: conversion.staged.primary };
  }, { identity, placement, paving, expected, action });
  assert.equal(report.migration.recordVersion, 12);
  const warm = await page.evaluate(async () => {
    const { ensureM5OfflineCache } = await import('/src/manual-biomes/m5-offline-registration.mjs');
    return (await ensureM5OfflineCache()).supported;
  });
  assert.ok(warm);
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller), null, timeout);
  await page.close();
  await context.unroute(setupUrl);

  report.stage = 'stock boot and authenticated placement';
  await save();
  const stock = await goStock(context, false);
  const base = await capture(stock);
  assert.equal(base.save.constructionFence[0], report.migration.fence);
  assert.equal(base.save.manual14[0], report.migration.primary);
  assert.deepEqual(base.receipts.map(receipt => receipt.revision), [1, 2, 3]);
  assert.equal(base.receipts[2].claim, base.expectedClaim);
  await stock.waitForFunction(count => Number(document.querySelector('#scene').dataset.manual14PhysicalCount) === count,
    beforeRows.length, timeout);
  const stage = async (page, aim) => {
    if (await page.locator('#closeHelp').isVisible()) await page.locator('#closeHelp').tap();
    await page.evaluate(({ from, aim }) => {
      const game = window.__mythwroughtTest;
      game.teleportCave(...from);
      game.aimAtStagedPoint(...aim);
    }, { from: target.from, aim });
  };
  await stock.locator('#menu').tap();
  if (await stock.locator('#advancedMenu').getAttribute('open') === null) await stock.locator('#advancedMenu summary').tap();
  await stock.locator('#manual14Select').selectOption('10');
  await stage(stock, target.aim);
  await stock.waitForFunction(({ support, cell }) => {
    const game = window.__mythwroughtTest;
    return game.m5ObservedPose().onGround && game.block(...cell) === 0 &&
      document.querySelector('#scene').dataset.targetBlock === support.join(',');
  }, target, timeout);
  await stock.locator('#place').tap();
  await stock.waitForFunction(cell => window.__mythwroughtTest.block(...cell) === 10, target.cell, timeout);
  const placed = await capture(stock);
  const added = decodeManual14ExpandedDocument(placed.save.manual14[0], identity);
  assert.equal(added.revision, 1);
  assert.equal(placed.save.manual14[1], base.save.manual14[0]);
  const changed = added.pages.flatMap(page => page.changes).filter(change => change.at.join(',') === target.cell.join(','));
  assert.deepEqual(changed, [{ at: target.cell, row: { asset: 'pack1:002', numericId: 10, at: target.cell, orientation: 0, variant: 'lower' } }]);
  const untouched = state => Object.fromEntries(Object.entries(state.save).filter(([key]) => key !== 'manual14'));
  assert.deepEqual(untouched(placed), untouched(base));
  assert.deepEqual(placed.receipts, base.receipts);
  assert.equal(placed.prior, base.prior);
  report.placed = { revision: added.revision, cell: target.cell, primarySha256: digest(placed.save.manual14[0]) };
  await save();
  await context.close();
  context = null;

  report.stage = 'cold stock worker reopen and removal';
  await save();
  context = await chromium.launchPersistentContext(profile, browserOptions);
  await Promise.all(context.pages().map(page => page.close()));
  await context.setOffline(true);
  const cold = await goStock(context, true);
  const recovered = await capture(cold);
  assert.ok(recovered.offline);
  assert.deepEqual(recovered.save, placed.save);
  assert.deepEqual(recovered.receipts, placed.receipts);
  await stage(cold, target.removeAim);
  await cold.waitForFunction(cell => {
    const game = window.__mythwroughtTest;
    return game.m5ObservedPose().onGround && game.block(...cell) === 10 &&
      document.querySelector('#scene').dataset.targetBlock === cell.join(',');
  }, target.cell, timeout);
  await cold.locator('#dig').tap();
  await cold.waitForFunction(cell => window.__mythwroughtTest.block(...cell) === 0, target.cell, timeout);
  const removed = await capture(cold);
  const final = decodeManual14ExpandedDocument(removed.save.manual14[0], identity);
  assert.equal(final.revision, 2);
  assert.deepEqual(final.pages, decodeManual14ExpandedDocument(base.save.manual14[0], identity).pages);
  assert.equal(removed.save.manual14[1], placed.save.manual14[0]);
  assert.deepEqual(untouched(removed), untouched(base));
  assert.deepEqual(removed.receipts, base.receipts);
  assert.equal(removed.prior, base.prior);
  await cold.close();
  const removedCold = await goStock(context, true);
  const finalCold = await capture(removedCold);
  assert.ok(finalCold.offline);
  assert.deepEqual(finalCold.save, removed.save);
  assert.deepEqual(finalCold.receipts, removed.receipts);
  await stage(removedCold, target.removeAim);
  await removedCold.waitForFunction(cell => Number(document.querySelector('#scene').dataset.manual14PhysicalCount) === 116 &&
    window.__mythwroughtTest.block(...cell) === 0, target.cell, timeout);
  const complete = equalOrigin(await context.storageState({ indexedDB: true }), setup.current.origin);
  assert.ok(complete.indexedDB.some(db => db.stores.some(store => store.records.length)));
  await context.close();
  context = null;

  report.stage = 'older installed release refuses the complete fenced world';
  await save();
  olderBrowser = await chromium.launch({ executablePath: env.CHROMIUM_EXECUTABLE_PATH });
  const older = await olderBrowser.newContext({ storageState: { cookies: [],
    origins: [{ ...complete, origin: originKey(setup.older.origin) }] } });
  const old = await older.newPage();
  const oldResponse = await old.goto(setup.older.origin + '?alpha-preview', { waitUntil: 'domcontentloaded' });
  assert.ok(oldResponse?.ok() && !oldResponse.fromServiceWorker());
  assert.equal(await old.locator('meta[name="mythwrought-release"]').getAttribute('content'), setup.older.release);
  await old.waitForFunction(() => /World creation refused|SAVE PROTECTION/.test(document.querySelector('#notice')?.textContent ?? ''),
    null, timeout);
  report.olderRefusal = await old.locator('#notice').textContent();
  assert.match(report.olderRefusal, /verified settlement source and receipts|authored terrain source/i);
  assert.deepEqual(normalizedOrigin(equalOrigin(await older.storageState({ indexedDB: true }), setup.older.origin)),
    normalizedOrigin({ ...complete, origin: originKey(setup.older.origin) }));
  assert.deepEqual(report.errors, []);
  report.coldStock = { offline: true, exactReceipts: removed.receipts, beforeRows: beforeRows.length, removedRevision: final.revision,
    exactOtherOwners: true, exactPriorSave: true };
  report.stage = 'complete';
  report.pass = true;
} catch (error) {
  report.error = error.stack ?? String(error);
  throw error;
} finally {
  await context?.close();
  await olderBrowser?.close();
  await save();
}
