// Test-only isolated Chromium qualification of the exact Prestige v120 Craggrove Screeledge pair (Prestige plan;
// installed with the existing scoped receiving path). Disposable profile, loopback origin, offline.
// Usage: ORIGIN=… PROFILE=<dir> REPORT=<file> REPO=<a7110d7e> node craggrove-browser.mjs input.json [--reopen]
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, rename, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
const { ORIGIN: origin, PROFILE: profile, REPORT: output, REPO: repo } = process.env;
const [inputPath, mode] = process.argv.slice(2);
const reopen = mode === '--reopen';
assert.ok(origin && profile && output && repo && inputPath);
const sha = b => createHash('sha256').update(b).digest('hex');
const input = JSON.parse(await readFile(inputPath));
const { scope } = input;
const { walkStockStop } = await import(repo + '/tests/helpers/aetherwilds-stock-walk.mjs');
const { recoverScopedSettlementFixture } = await import(repo + '/tests/helpers/civ-reviewed-offline-stage.mjs');
const { chromium } = createRequire('/opt/npm-tools/node_modules/')('playwright');
const context = await chromium.launchPersistentContext(profile, { headless: true,
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  viewport: { width: 668, height: 375 }, isMobile: true, hasTouch: true });
await Promise.all(context.pages().map(t => t.close()));
const page = await context.newPage();
page.setDefaultTimeout(480000);
const report = { mode: reopen ? 'new-process offline reopen' : 'bootstrap', scopeLabel: 'prestige placement (detached receiver plan, installed under isolated test authority)',
  inputSha256: sha(await readFile(inputPath)), scope, checks: {}, errors: [], timings: {} };
page.on('pageerror', e => report.errors.push(e.message));
page.on('console', m => { if (m.type() === 'error') report.errors.push('console: ' + m.text().slice(0, 400)); });
page.on('dialog', d => d.accept());
const save = async () => { await writeFile(output + '.w', JSON.stringify(report, null, 2) + '\n'); await rename(output + '.w', output); };
const wait = (fn, arg, timeout = 480000) => page.waitForFunction(fn, arg, { timeout, polling: 120 }).then(h => h.jsonValue());
const t0 = Date.now(), lap = n => { report.timings[n] = Date.now() - t0; };
const attendant = () => page.evaluate(site => window.__mythwroughtTest.ordinaryVillageWorkday('bath-attendant', site), scope.site);
const status = () => page.evaluate(() => document.querySelector('#status')?.textContent ?? null);
async function walk(points, field) {
  report.checks[field] = [];
  for (const point of points) report.checks[field].push({ point, reached: await walkStockStop(page, point, -.4) ?? true });
}
async function bathe(field) {
  // Stand on the authored public bathing-court cell until the stock control offers the staffed court, then use it.
  const button = page.getByRole('button', { name: 'Use the bathing court', exact: true });
  await button.waitFor({ state: 'visible', timeout: 420000 });
  const before = await attendant();
  await button.tap();
  const message = await wait(() => { const t = document.querySelector('#status').textContent;
    return /^You use the staffed bathing court at /.test(t) && t; }, undefined, 60000);
  report.checks[field] = { attendant: before, message, pose: await page.evaluate(() => window.__mythwroughtTest.m5ObservedPose()) };
}
async function normalSave(field) {
  await page.locator('#menu').tap();
  const advanced = page.locator('#advancedMenu');
  if (await advanced.getAttribute('open') === null) await advanced.locator('summary').tap();
  await page.locator('#save').tap();
  report.checks[field] = await wait(() => { const t = document.querySelector('#status').textContent;
    return /sav/i.test(t) && !/sav(ing|e failed)/i.test(t) && t; }, undefined, 60000);
  await page.locator('#closeHelp').tap();
}
const villageSave = () => page.evaluate(async seed => {
  const [{ mountainV8Storage }, { readVillagePlacementSave }] = await Promise.all([
    import('/src/manual-biomes/mountain-v8-isolated-storage.mjs'), import('/src/civilization/placement-save-repair.mjs')]);
  const bytes = new TextEncoder().encode(JSON.stringify(readVillagePlacementSave(mountainV8Storage(localStorage), seed, { includePack3: true })));
  return [...new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))].map(b => b.toString(16).padStart(2, '0')).join('');
}, scope.seed);
try {
  if (!reopen) {
    const shell = origin + 'native-stage-start';
    await page.route(shell, r => r.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html>' }));
    await page.goto(shell);
    await page.unroute(shell);
    assert.equal(await page.evaluate(async () => (await (await import('/src/manual-biomes/m5-offline-registration.mjs')).ensureM5OfflineCache()).supported), true);
    await wait(() => Boolean(navigator.serviceWorker.controller));
    await context.setOffline(true);
    lap('offlineCache');
    // Existing scoped receiving path (tests/helpers/civ-reviewed-offline-stage.mjs), isolated authority.
    report.checks.scopedReceiving = await recoverScopedSettlementFixture(page, { identity: scope, placement: input.placementRecord,
      paving: input.pavingRecord, expected: [input.placementSha256, input.pavedStageSha256], name: input.name });
    lap('scopedReceiving');
    await page.evaluate(async () => { const { RENDER_PREF } = await import('/src/render-budget.mjs'); localStorage.setItem(RENDER_PREF, 'battery'); });
  } else await context.setOffline(true);
  const response = await page.goto(origin + '?alpha-preview', { waitUntil: 'domcontentloaded' });
  report.checks.fromServiceWorker = Boolean(response?.fromServiceWorker());
  report.release = await page.locator('meta[name="mythwrought-release"]').getAttribute('content');
  report.checks.profile = await wait(({ seed, generator }) => {
    const g = window.__mythwroughtTest, p = g?.fourBiomeProfile(), d = document.querySelector('#scene')?.dataset;
    if (d?.mobWriter === 'unavailable') return { unavailable: true };
    return p?.seed === seed && p.generator === generator && d.mobWriter === 'active' && p;
  }, scope);
  assert.ok(!report.checks.profile.unavailable, 'creature system unavailable');
  lap('gameReady');
  report.checks.receipts = await page.evaluate(async scope => {
    const { inspectCombinedVillagePlacement } = await import('/src/civilization/service-placement.mjs');
    const r = await inspectCombinedVillagePlacement({ indexedDB, identity: scope, isCurrent: () => true, includePaving: true });
    return { placementSha256: r.placementSha256 ?? null, pavedStageSha256: r.pavedStageSha256 ?? null };
  }, scope);
  report.checks.settlement = await wait(site => { const v = window.__mythwroughtTest.ordinaryVillageAcceptance(site);
    return v?.site?.site === site ? v : false; }, scope.site, 240000).catch(() => null);
  report.checks.villageSaveBefore = await villageSave();
  report.prestigePlanSha256 = input.prestigePlanSha256;
  // Road -> doorway -> bath route start -> public bathing-court cell, with the stock controls.
  const road = input.roadToDoor;
  await page.evaluate(([x, z]) => window.__mythwroughtTest.teleport(x, z), [road[0][0], road[0][2]]);
  await wait(() => Number(document.querySelector('#scene').dataset.pendingChunks) === 0, undefined, 240000);
  report.checks.start = await page.evaluate(() => window.__mythwroughtTest.m5ObservedPose());
  report.checks.pavers = await page.evaluate(cells => cells.filter(c => window.__mythwroughtTest.block(...c) === 71).length, input.paverCells);
  const inward = [...road, ...input.doorToRoute, ...input.interior.slice(0, -2), [input.publicCell[0] + .5, input.publicCell[1], input.publicCell[2] + .5]];
  await walk(inward, reopen ? 'walkInAfterReopen' : 'walkIn');
  lap('walkIn');
  await bathe(reopen ? 'bathingAfterReopen' : 'bathing');
  report.checks.attendantAtCourt = await attendant();
  lap('bathing');
  await save();
  await walk([...inward.slice(0, -1).reverse()], reopen ? 'walkOutAfterReopen' : 'walkOut');
  lap('walkOut');
  if (!reopen) {
    await normalSave('saveStatus');
    report.checks.villageSaveAfter = await villageSave();
    lap('save');
  } else {
    report.checks.landmark = await (async () => { await page.locator('#miniMapButton').tap();
      const options = await page.evaluate(() => [...document.querySelectorAll('#navLandmarkList option')].map(o => [o.value, o.textContent]));
      await page.locator('#closeExploration').tap(); return options.filter(([, label]) => /Screeledge/.test(label)); })();
  }
} catch (error) {
  report.failure = String(error?.stack ?? error).slice(0, 2000);
} finally {
  await save();
  await context.close();
}
console.log(JSON.stringify({ failure: report.failure?.slice(0, 500), receipts: report.checks.receipts, settlement: report.checks.settlement?.citizens?.length ?? report.checks.settlement,
  bathing: report.checks.bathing ?? report.checks.bathingAfterReopen, save: report.checks.saveStatus, errors: report.errors.slice(0, 3), timings: report.timings }).slice(0, 2500));
