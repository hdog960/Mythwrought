const __prestigeInstalledDependency=installedBrowserDependency({requireFromLauncher:createRequire(import.meta.url)});
import { installedBrowserDependency } from '../tools/civilization/ordinary-theater-browser-dependency.mjs';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { connect } from 'node:net';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { aimStockVoxel, walkStockStop } from './helpers/aetherwilds-stock-walk.mjs';
import { recoverScopedSettlementFixture } from './helpers/civ-reviewed-offline-stage.mjs';

const [origin, manifest, draftPath, profile, output] = process.argv.slice(2);
const serverPid = Number(process.env.CLOVERSTEAD_PRIVATE_PREVIEW_PID);
const visualDirectory = process.env.CLOVERSTEAD_COLD_VISUAL_DIR;
assert.match(origin, /^http:\/\/127\.0\.0\.1:\d+\/$/u);
assert.ok(visualDirectory ? process.env.CLOVERSTEAD_COLD_SEAL : Number.isSafeInteger(serverPid) && serverPid > 1);
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const { record, report: native } = JSON.parse(gunzipSync(await readFile(draftPath)));
const { placement, paving } = JSON.parse(gunzipSync(await readFile(new URL(
  '../docs/developer-checkpoints/evidence/2026-12-14/ordinary-temperate-v1162-recovered-stages.json.gz', import.meta.url))));
const identity = native.scope;
assert.deepEqual([sha(placement), sha(paving), sha(record)], [native.placementDigest, native.pavingDigest, native.native.stage.sha256]);
const publishedManifest = visualDirectory ? await readFile(process.env.CLOVERSTEAD_COLD_SEAL) :
  Buffer.from(await (await fetch(origin + 'nonblock-stage-assets.json')).arrayBuffer());
assert.equal(sha(publishedManifest), manifest);
const seal = JSON.parse(publishedManifest);
const shellHash = seal.assets['./'];
const { chromium } = __prestigeInstalledDependency;
const report = { manifest, seal: seal.version, shellHash, site: identity.site, sourceVersion: native.sourceVersion,
  extension: sha(record), errors: [], browser: null, phases: [] };
const start = performance.now();
const save = async phase => {
  report.phases.push({ phase, milliseconds: Math.round(performance.now() - start) });
  await writeFile(output, JSON.stringify(report, null, 2) + '\n');
};
async function launch() {
  const context = await chromium.launchPersistentContext(profile, {
    executablePath: process.env.CHROMIUM_EXECUTABLE_PATH,
    viewport: { width: 668, height: 375 }, isMobile: true, hasTouch: true,
  });
  const page = await context.newPage();
  await Promise.all(context.pages().filter(tab => tab !== page).map(tab => tab.close()));
  report.browser = context.browser()?.version() ?? report.browser;
  page.on('pageerror', error => report.errors.push(error.message));
  page.setDefaultTimeout(60000);
  return { context, page };
}

const port = Number(new URL(origin).port);
const refused = () => new Promise((resolve, reject) => {
  const socket = connect({ host: '127.0.0.1', port });
  socket.once('connect', () => { socket.destroy(); reject(Error('Private preview still serves')) });
  socket.once('error', error => error.code === 'ECONNREFUSED' ? resolve(error.code) : reject(error));
});
async function bootStock(context, page) {
  await context.setOffline(true);
  const response = await page.goto(origin + '?alpha-preview', { waitUntil: 'domcontentloaded' });
  assert.equal(response.fromServiceWorker(), true);
  assert.equal(sha(await response.body()), shellHash);
  await page.waitForFunction(({ seed, generator }) => {
    const game = window.__mythwroughtTest, profile = game?.fourBiomeProfile();
    return profile?.seed === seed && profile.generator === generator &&
      game.ordinarySettlementStatus().saveLease && document.querySelector('#scene').dataset.mobWriter === 'active';
  }, identity);
  if (await page.locator('#closeHelp').isVisible()) await page.locator('#closeHelp').tap();
}

async function checkReceipt(page, write = false) {
  const state = await page.evaluate(async ({ identity, record, native, write }) => {
    const [{ placeCombinedReviewedExtension, readCombinedVillagePlacementReceipt, inspectCombinedVillagePlacement },
      { openVillagePlacementStage, villagePlacementReceiptReference, readVillageExtensionPlacements,
        readVillageCohortPlacements }, { mountainV8Storage }, { readVillagePlacementSave }] = await Promise.all([
      import('/src/civilization/service-placement.mjs'), import('/src/civilization/placement-stage.mjs'),
      import('/src/manual-biomes/mountain-v8-isolated-storage.mjs'), import('/src/civilization/placement-save-repair.mjs'),
    ]);
    const { stage } = openVillagePlacementStage(record, identity);
    const readImage = () => readVillagePlacementSave(mountainV8Storage(localStorage), identity.seed, { includePack3: true });
    const authority = scope => scope?.seed === identity.seed && scope.generator === identity.generator && scope.isolated === true;
    const { placementDigest, pavingDigest } = native;
    const linked = villagePlacementReceiptReference(identity, native.native.stage.sha256, 'extension', stage.extension);
    const owner = {
      indexedDB, storage: localStorage, record, scope: identity,
      placementReference: villagePlacementReceiptReference(identity, placementDigest),
      pavingReference: villagePlacementReceiptReference(identity, pavingDigest, 'road'),
      extensionReference: linked,
    };
    if (write) {
      if (JSON.stringify(readImage()) !== JSON.stringify(stage.before)) throw Error('Initial reviewed save has changed');
      const wrong = await placeCombinedReviewedExtension({ ...owner, verifyWriteAuthority: () => false });
      if (wrong.ok || JSON.stringify(readImage()) !== JSON.stringify(stage.before)) throw Error('Denied write changed the save');
      const result = await placeCombinedReviewedExtension({ ...owner, verifyWriteAuthority: authority });
      if (!result.ok || result.receipt.revision !== 3) throw Error('Signed extension refused: ' + JSON.stringify(result));
    }
    const active = await inspectCombinedVillagePlacement({ indexedDB, identity, includePaving: true, isCurrent: () => true });
    const extension = await readCombinedVillagePlacementReceipt({ indexedDB, reference: linked, isCurrent: () => true });
    if (!extension?.ok || !extension.replayed || extension.receipt.revision !== 3) throw Error('Extension receipt could not independently open');
    const basePlots = readVillageCohortPlacements(active.receipt.request.evidence, active.receipt.outcome);
    const finalPlots = readVillageExtensionPlacements(linked, extension.receipt.outcome);
    const image = readImage();
    for (const [name, values] of Object.entries(stage.staged))
      if (image[name][0] !== values[0]) throw Error('Exact primary differs: ' + name);
    return { basePlots, finalPlots, revision: extension.receipt.revision,
      originalRevisions: [active.receipt.revision, active.paving.revision], digests: [active.placementSha256, active.pavedStageSha256],
      primary: Object.fromEntries(Object.entries(image).map(([key, rows]) => [key, rows[0]])) };
  }, { identity, record, native, write });
  assert.deepEqual(state.digests, [native.placementDigest, native.pavingDigest]);
  assert.deepEqual(state.originalRevisions, [1, 2]);
  assert.equal(state.basePlots.length, 6);
  assert.deepEqual(state.finalPlots, [...state.basePlots, { canonicalId: native.canonicalId,
    sourceVersion: native.sourceVersion, origin: [1990, 9, 329], turns: 0 }]);
  return { ...state, primary: Object.fromEntries(Object.entries(state.primary).map(([key, bytes]) => [key, sha(bytes ?? '')])) };
}
async function stand(page, position) {
  const actual = await page.evaluate(([x, y, z]) => {
    const game = window.__mythwroughtTest;
    game.setOrientation(0, 0);
    return game.teleportCave(x, y, z, { offsetZ: .5 });
  }, position);
  await page.waitForFunction(({ x, z }) => {
    const game = window.__mythwroughtTest, state = game.m5ObservedPose();
    return state.onGround && game.flightInfo().resident && Math.abs(state.x - x) < .04 && Math.abs(state.z - z) < .04;
  }, actual);
}

async function stopPreview() {
  process.kill(serverPid, 'SIGTERM');
  for (let attempt = 0; ; attempt++) {
    try { report.stoppedOrigin = await refused(); return; }
    catch (error) { if (attempt === 15) throw error; await new Promise(resolve => setTimeout(resolve, 100)); }
  }
}

async function marker(page) {
  return page.evaluate(async seed => {
    const { mountainV8Storage } = await import('/src/manual-biomes/mountain-v8-isolated-storage.mjs');
    const { NAVIGATION_LANDMARK_STORAGE_PREFIX } = await import('/src/navigation00/navigation-observation-catalog.mjs');
    const { marks = [] } = JSON.parse(mountainV8Storage(localStorage).getItem(NAVIGATION_LANDMARK_STORAGE_PREFIX + seed) ?? '{}');
    return marks.find(mark => mark.label === 'Thistle and Tankard') ?? null;
  }, identity.seed);
}

async function verifiedPublican(page) {
  const handle = await page.waitForFunction(site => {
    const game = window.__mythwroughtTest;
    const citizen = game.ordinaryVillageWorkday('publican', site);
    return citizen?.registrationRevision === 1 && citizen.placementRevision === 3 &&
      citizen.intent === 'staff-tavern-counter' && citizen.actor?.grounded === true &&
      Math.abs(citizen.actor.position[1] - 10) < .025 &&
      Math.hypot(citizen.actor.position[0] - 1992.5, citizen.actor.position[2] - 332.5) < .18 && citizen;
  }, identity.site);
  return handle.jsonValue();
}

async function proveStaffedVisit() {
  const expected = '20261216-cloverstead-publican-rc1';
  const warm = await launch();
  try {
    await warm.page.goto(origin + '?alpha-preview', { waitUntil: 'domcontentloaded' });
    const release = warm.page.locator('meta[name="mythwrought-release"]');
    if (await release.getAttribute('content') !== expected) {
      await warm.page.waitForFunction(() => Boolean(window.__mythwroughtTest));
      if (!await warm.page.locator('#closeHelp').isVisible()) await warm.page.locator('#menu').tap();
      const advanced = warm.page.locator('#advancedMenu');
      if (await advanced.getAttribute('open') === null) await advanced.locator('summary').tap();
      await warm.page.locator('#checkGameUpdate').tap();
      await warm.page.waitForURL(url => url.searchParams.get('mw-refresh') === expected, { waitUntil: 'domcontentloaded' });
    }
    assert.equal(await release.getAttribute('content'), expected);
    await warm.page.waitForFunction(async current => {
      const worker = navigator.serviceWorker.controller;
      if (!worker) return false;
      const { port1, port2 } = new MessageChannel();
      return new Promise(resolve => {
        const timeout = setTimeout(() => { port1.close(); resolve(false); }, 1500);
        port1.onmessage = event => {
          clearTimeout(timeout);
          port1.close();
          resolve(event.data === current);
        };
        worker.postMessage('mythwrought-worker-release', [port2]);
      });
    }, expected);
    report.sameInstall = await checkReceipt(warm.page);
    assert.equal(await marker(warm.page), null);
    await save('Stock update kept signed extension');
  } finally { await warm.context.close(); }
  await stopPreview();

  const visit = await launch();
  try {
    await bootStock(visit.context, visit.page);
    await stand(visit.page, [1995, 10, 332]);
    await walkStockStop(visit.page, [1994.5, 10, 332.5], -.06);
    report.publican = await verifiedPublican(visit.page);
    for (let attempt = 0; !(report.landmark = await marker(visit.page)); attempt++) {
      assert.ok(attempt < 20, 'Grounded staffed visit did not reach the normal exploration catalog');
      await new Promise(resolve => setTimeout(resolve, 125));
    }
    assert.deepEqual([report.landmark.x, report.landmark.y, report.landmark.z], [1994.5, 10, 332.5]);
    const graphics = await visit.page.evaluate(() => {
      const { contextLost, glError } = window.__mythwroughtTest.mobAcceptanceSnapshot();
      return { contextLost, glError };
    });
    assert.deepEqual(graphics, { contextLost: false, glError: 0 });
    await save('Original publican staffed the counter and stock map recorded the visit');
    await visit.page.locator('#menu').tap();
    if (await visit.page.locator('#advancedMenu').getAttribute('open') === null)
      await visit.page.locator('#advancedMenu summary').first().tap();
    await visit.page.locator('#save').tap();
    await visit.page.waitForFunction(() => document.querySelector('#status').textContent === 'World edits verified and saved');
    report.saved = await checkReceipt(visit.page);
    assert.deepEqual(await marker(visit.page), report.landmark);
    await save('Normal Settings Save after staffed visit');
  } finally { await visit.context.close(); }

  const cold = await launch();
  try {
    assert.equal(await refused(), 'ECONNREFUSED');
    await bootStock(cold.context, cold.page);
    report.independentCold = await checkReceipt(cold.page);
    assert.deepEqual(report.independentCold, report.saved);
    assert.deepEqual(await marker(cold.page), report.landmark);
    await stand(cold.page, [1995, 10, 332]);
    report.coldPublican = await verifiedPublican(cold.page);
    assert.equal(await refused(), 'ECONNREFUSED');
    assert.deepEqual(report.errors, []);
    await save('Independent worker recovered the signed construction, map and publican');
  } finally { await cold.context.close(); }
}

async function captureColdVisuals() {
  const expected = JSON.parse(await readFile(new URL(
    '../docs/developer-checkpoints/evidence/2026-12-16/business-v1331-cloverstead-publican-stock.json', import.meta.url)));
  assert.equal(manifest, expected.manifest);
  report.stoppedOrigin = await refused();
  const { context, page } = await launch();
  try {
    await bootStock(context, page);
    assert.deepEqual(await checkReceipt(page), expected.independentCold);
    assert.deepEqual(await marker(page), expected.landmark);
    report.views = [];
    for (const { label, stance, aim, staff } of [
      { label: 'frontage', stance: [1995, 10, 324], aim: [1995, 12, 329] },
      { label: 'staffed-taproom', stance: [1995, 10, 332], aim: [1992, 11, 332], staff: true },
    ]) {
      await stand(page, stance);
      if (staff) report.publican = await verifiedPublican(page);
      const frame = await page.locator('#scene').evaluate(canvas => Number(canvas.dataset.renderedFrames));
      await aimStockVoxel(page, aim);
      await page.waitForFunction(prior => {
        const { renderedFrames, pendingChunks } = document.querySelector('#scene').dataset;
        return Number(renderedFrames) >= prior + 5 && Number(pendingChunks) === 0;
      }, frame);
      const observed = await page.evaluate(() => {
        const game = window.__mythwroughtTest;
        const { glError, contextLost } = game.mobAcceptanceSnapshot();
        const { renderedMeshVertices, pack3IndexedDraws } = document.querySelector('#scene').dataset;
        return { pose: game.m5ObservedPose(), faults: game.gpuUploadFaults(), glError, contextLost,
          terrainVertices: Number(renderedMeshVertices), indexedDraws: Number(pack3IndexedDraws) };
      });
      assert.ok(observed.pose.onGround && !observed.pose.creative && observed.terrainVertices > 0);
      assert.deepEqual([observed.faults, observed.glError, observed.contextLost], [[], 0, false]);
      const filename = label + '.png';
      const screenshot = await page.screenshot({ path: join(visualDirectory, filename) });
      report.views.push({ label, filename, sha256: sha(screenshot), observed });
    }
    report.independentCold = await checkReceipt(page);
    assert.deepEqual(report.independentCold, expected.independentCold);
    assert.deepEqual(await marker(page), expected.landmark);
    assert.equal(await refused(), 'ECONNREFUSED');
    assert.deepEqual(report.errors, []);
    await save('Cold stock frontage and staffed taproom');
  } finally { await context.close(); }
}

if (visualDirectory) {
  try { await captureColdVisuals(); }
  catch (error) { report.error = String(error.stack ?? error); await save('Cold visual proof stopped'); throw error; }
  process.exit(0);
}

if (process.env.CLOVERSTEAD_STAFFED === '1') {
  try { await proveStaffedVisit(); }
  catch (error) { report.error = String(error.stack ?? error); await save('Staffed proof stopped'); throw error; }
  process.exit(0);
}

const installed = await launch();
try {
  await installed.page.addInitScript(() => {
    const selection = 'mythwrought-v002-selected-seed';
    if (localStorage.getItem(selection) === null) {
      localStorage.setItem(selection, '179');
      localStorage.setItem('mythwrought-v002-world-179', JSON.stringify({ seed: 179, schema: 1, edits: [] }));
    }
  });
  await installed.page.goto(origin + '?alpha-preview', { waitUntil: 'domcontentloaded' });
  await installed.page.waitForFunction(() => Boolean(window.__mythwroughtTest));
  await installed.page.evaluate(async () => {
    const { ensureM5OfflineCache } = await import('/src/manual-biomes/m5-offline-registration.mjs');
    if (!(await ensureM5OfflineCache()).supported) throw Error('Stock worker unavailable');
  });
  await installed.page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
  await installed.context.setOffline(true);
  assert.equal(await recoverScopedSettlementFixture(installed.page, { identity, placement, paving,
    expected: [native.placementDigest, native.pavingDigest], name: 'Cloverstead' }), true);
  report.committed = await checkReceipt(installed.page, true);
  await save('Signed extension revision 3');
} finally { await installed.context.close(); }

await stopPreview();

const visit = await launch();
try {
  await bootStock(visit.context, visit.page);
  report.firstOffline = await checkReceipt(visit.page);
  await stand(visit.page, [1995, 10, 312]);
  const route = native.approach.routes[0];
  for (const i of [1, 6, 7, 8, 12, 14, 16]) {
    const [x, feet, z] = route[i];
    await walkStockStop(visit.page, [x + .5, feet, z + .5], -.06);
  }
  await visit.page.keyboard.press('Space');
  await walkStockStop(visit.page, [1995.6, 10, 329.5], -.06);
  report.entrance = await walkStockStop(visit.page, [1995.6, 10, 331.5], -.06);
  await save('Entered signed tavern through stock movement');
  await visit.page.locator('#menu').tap();
  if (await visit.page.locator('#advancedMenu').getAttribute('open') === null)
    await visit.page.locator('#advancedMenu summary').first().tap();
  await visit.page.locator('#save').tap();
  await visit.page.waitForFunction(() => document.querySelector('#status').textContent === 'World edits verified and saved');
  report.saved = await checkReceipt(visit.page);
  await save('Normal Settings Save');
} finally { await visit.context.close(); }

const cold = await launch();
try {
  assert.equal(await refused(), 'ECONNREFUSED');
  await bootStock(cold.context, cold.page);
  report.independentCold = await checkReceipt(cold.page);
  assert.deepEqual(report.saved, report.independentCold);
  await stand(cold.page, [1995, 10, 332]);
  for (const target of [[1995.6, 10, 331.5], [1995.6, 10, 329.5], [1995.5, 9, 328.5], [1995.5, 9, 325.5]])
    report.exit = await walkStockStop(cold.page, target, -.06);
  assert.equal(await refused(), 'ECONNREFUSED');
  assert.deepEqual(report.errors, []);
  await save('Independent stopped-origin recovery and stock exit');
} finally { await cold.context.close(); }
