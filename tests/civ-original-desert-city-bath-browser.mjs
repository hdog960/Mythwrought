const __prestigeInstalledDependency=installedBrowserDependency({requireFromLauncher:createRequire(import.meta.url)});
import { installedBrowserDependency } from '../tools/civilization/ordinary-theater-browser-dependency.mjs';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { createRequire } from 'node:module';
import { gunzipSync } from 'node:zlib';
import { originalDesertHearthWorkplaces } from '../assets/civilization/ordinary-desert-production/hearth-workplaces.mjs';
import { fixtureOverlays } from '../assets/civilization/ordinary-desert-production/service-receiving.mjs';
import { consecutiveVillageRoadStages, openVillagePlacementStage } from '../src/civilization/placement-stage.mjs';
import { describeProceduralSettlement, settlementLandmarkId } from '../src/civilization/settlement-identity.mjs';
import { VILLAGE_ROAD_PAVING_ID } from '../src/civilization/village-road.mjs';
import { recoverScopedSettlementFixture } from './helpers/civ-reviewed-offline-stage.mjs';

const { VEILREACH_ORIGIN: origin, CHROMIUM_EXECUTABLE_PATH: executablePath, CIV_CITY_BATH_PROFILE: directory,
  CIV_CITY_BATH_REPORT: output, CIV_CITY_BATH_RELEASE: release, CIV_CITY_BATH_STOCK_PROOF: stockProof,
  CIV_CITY_BATH_VISUAL_PLAN: visualPlan, CIV_CITY_BATH_VISUAL_DIR: images,
  CIV_CITY_BATH_FIRST_VISUAL_PROOF: firstVisualProof } = process.env;
const [mode, ...extra] = process.argv.slice(2);
const preflight = mode === '--native-preflight';
const independentCold = mode === '--independent-cold';
const capture = mode === '--visual';
const visualPreflight = mode === '--visual-preflight';
const visual = capture || visualPreflight;
assert.ok(!extra.length && (!mode || preflight || independentCold || visual));
assert.ok(Boolean(stockProof) === (independentCold || visual) && (!stockProof || stockProof !== output));
assert.ok(Boolean(visualPlan) === visual && (!capture || images) && (!firstVisualProof || visual));
assert.ok(preflight || visualPreflight && release || directory && output && release && /^http:\/\/127\.0\.0\.1:\d+\/$/.test(origin));
const canonicalId = 'r1:bathhouse:desert:large:002';
const sourceVersion = '603cce996b46dd0a7726872d5c9140f0d9c625e87fe61c29a573e3e0e0088fce';
const scope = { site: 'civ:surface-v1:1775983142:1:2', seed: 1775983142, generator: 'mythwrought-world-ascension-v120' };
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const evidence = new URL('../docs/developer-checkpoints/evidence/2026-12-14/', import.meta.url);
const [fixture, witness] = await Promise.all([
  readFile(new URL('original-large-desert-hearth-1775983142-city.r1-bathhouse-desert-large-002.stage-pair.json.gz', evidence)),
  readFile(new URL('original-sirocco-city-native-workplace-binding.json', evidence)).then(JSON.parse),
]);
const native = witness.sites.find(row => row.scope.site === scope.site);
const { placement, paving } = JSON.parse(gunzipSync(fixture));
const expected = [sha(placement), sha(paving)];
assert.deepEqual([sha(fixture), ...expected], [native.pairSha256, native.placementSha256, native.pavingSha256]);
assert.ok(consecutiveVillageRoadStages(placement, paving, scope));
const { stage } = openVillagePlacementStage(paving, scope);
assert.deepEqual(stage.plots, [native.plot]);
const contract = originalDesertHearthWorkplaces.find(row => row.canonicalId === canonicalId);
const building = describeProceduralSettlement({ id: scope.site, biome: 'desert', classification: 'city' });
const landmarkId = settlementLandmarkId(scope.site, contract.key);
assert.ok(landmarkId);
assert.deepEqual([building.name, native.plot.canonicalId, native.plot.sourceVersion, native.plot.turns, stage.road.length,
  contract.sourceVersion, contract.turns, contract.publicService, contract.routeOffset.length, native.visitor],
['Ochrekeep', canonicalId, sourceVersion, 0, 5, sourceVersion, 0, 'bathhouse', 71, [1162, 13, 1898]]);
assert.deepEqual(fixtureOverlays[canonicalId], { sourceVersion, overrides: [[4045, { variant: 'hearth-running-bond' }]] });
const report = { stage: 'exact Sirocco signed native scope verified', scope, settlement: building.name, original: native.plot,
  fixtureSha256: sha(fixture), receipts: { placementSha256: expected[0], pavedStageSha256: expected[1] },
  privateSiteOnly: true, productionQualified: false, errors: [] };
if (preflight) {
  console.log(JSON.stringify({ ...report, publicCell: native.visitor, mountedFixture: native.mountedFixture, paidStockActions: 0 }));
  process.exit(0);
}
const terminalStockStage = 'original Sirocco stock bathing court served and recovered offline at scoped Ochrekeep City';
const stockBytes = stockProof && await readFile(stockProof);
const stock = stockBytes && JSON.parse(stockProof.endsWith('.gz') ? gunzipSync(stockBytes) : stockBytes);
if (stock) {
  assert.deepEqual([stock.stage, stock.scope, stock.original, stock.receipts, stock.release, stock.errors],
    [terminalStockStage, scope, native.plot, report.receipts, release, []]);
  assert.ok(stock.action.once && stock.landmark && stock.cold.offline && stock.cold.exactLandmark && stock.cold.exactReceipts);
  assert.equal(stock.cold.commerceActions, 0);
}
const planBytes = visualPlan && await readFile(visualPlan);
const plan = planBytes && JSON.parse(visualPlan.endsWith('.gz') ? gunzipSync(planBytes) : planBytes);
const firstVisual = firstVisualProof && await readFile(firstVisualProof);
if (visual) {
  assert.deepEqual([plan.status, plan.ochrekeepSirocco, plan.pendingCanonicalReview, plan.scope, plan.fixtureSha256,
    plan.placementSha256, plan.pavingSha256, plan.selections.length],
  ['native capture locations verified', true, true, scope, sha(fixture), ...expected, 1]);
  const selection = plan.selections[0];
  assert.equal(Boolean(firstVisual), Boolean(plan.ochrekeepSiroccoGrade));
  if (firstVisual) assert.equal(sha(firstVisual), 'a84b7e1da6b162cf8a600355d9099f4d20ed8dbf504d4db9dc5d255e659cc402');
  assert.deepEqual([selection.plot, selection.visibleSources.length, selection.views.map(view => view.id)], [native.plot, 1148,
    firstVisual ? ['paved-grade', 'front-base'] : ['front', 'rear', 'entrance', 'entrance-sill', 'inert-sun-basin', 'desert-thermal-record', 'dry-water-well',
      'unheated-relief-bench', 'archived-sauna-chart', 'stone-cloak-locker', 'sunstone-facade-sample']]);
  if (visualPreflight) {
    console.log(JSON.stringify({ original: selection.plot, scope, release, planSha256: sha(planBytes), stockSha256: sha(stockBytes),
      views: selection.views.map(view => view.id), mountedSourceChecks: selection.visibleSources.length }));
    process.exit(0);
  }
}
const remnant = await readdir(directory).catch(error => {
  if (error.code === 'ENOENT') return [];
  throw error;
});
if (stock) assert.ok(remnant.length, 'Readback requires the installed Sirocco profile');
else assert.deepEqual(remnant, [], 'Use a fresh disposable Sirocco profile for the first stock action');
const { chromium } = __prestigeInstalledDependency;
const viewport = capture ? { width: 932, height: 430 } : { width: 668, height: 375 };
const context = await chromium.launchPersistentContext(directory, { executablePath, viewport,
  isMobile: true, hasTouch: true });
const page = await context.newPage();
await Promise.all(context.pages().filter(tab => tab !== page).map(tab => tab.close()));
page.on('pageerror', error => report.errors.push(error.message));
page.on('dialog', dialog => dialog.accept());
const save = () => writeFile(output, JSON.stringify(report, null, 2) + '\n');
const wait = (predicate, arg) => page.waitForFunction(predicate, arg, { timeout: 240000 }).then(handle => handle.jsonValue());
async function readSaved() {
  return page.evaluate(async ({ scope, key }) => {
    const [{ combinedVillagePlacementScope, inspectCombinedVillagePlacement }, { GAMEPLAY_DB, GAMEPLAY_STORE },
      { V8_STORAGE_PREFIX, mountainV8Storage }, { NAVIGATION_LANDMARK_STORAGE_PREFIX }] = await Promise.all([
      import('/src/civilization/service-placement.mjs'), import('/src/age-of-integration/gameplay-transactions.mjs'),
      import('/src/manual-biomes/mountain-v8-isolated-storage.mjs'), import('/src/navigation00/navigation-observation-catalog.mjs'),
    ]);
    const receipt = await inspectCombinedVillagePlacement({ indexedDB, identity: scope, isCurrent: () => true, includePaving: true });
    const { worldId, profileId, generation } = combinedVillagePlacementScope(scope);
    const ledger = await new Promise((resolve, reject) => {
      const request = indexedDB.open(V8_STORAGE_PREFIX + GAMEPLAY_DB);
      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        const database = request.result, txn = database.transaction(GAMEPLAY_STORE);
        const row = txn.objectStore(GAMEPLAY_STORE).get(JSON.stringify([worldId, profileId, generation]));
        txn.oncomplete = () => { database.close(); resolve(row.result); };
        txn.onabort = () => { database.close(); reject(txn.error); };
      };
    });
    const map = mountainV8Storage(localStorage).getItem(NAVIGATION_LANDMARK_STORAGE_PREFIX + scope.seed);
    return { receipts: { placementSha256: receipt.placementSha256, pavedStageSha256: receipt.pavedStageSha256 }, ledger,
      landmark: map ? JSON.parse(map).marks.find(row => row.id === key) ?? null : null };
  }, { scope, key: landmarkId });
}
async function assertCold(used, worker) {
  await wait(() => !navigator.onLine && document.querySelector('#scene').dataset.mobWriter === 'active');
  assert.deepEqual(await readSaved(), used);
  await wait(({ site, id, registrationRevision, placementRevision }) => {
    const current = window.__mythwroughtTest?.ordinaryVillageWorkday('bath-attendant', site);
    return current?.id === id && current.registrationRevision === registrationRevision && current.placementRevision === placementRevision;
  }, { site: scope.site, id: worker.id, registrationRevision: worker.registrationRevision, placementRevision: worker.placementRevision });
  const { glError, contextLost } = await page.evaluate(() => window.__mythwroughtTest.mobAcceptanceSnapshot());
  assert.deepEqual([glError, contextLost, report.errors], [0, false, []]);
  report.cold = { offline: true, exactLandmark: true, exactReceipts: true, ledgerSha256: sha(used.ledger),
    commerceActions: 0, glError, contextLost };
}
async function readIndependentCold() {
  report.stage = 'read the original Sirocco landmark and staffed service in a separate offline context';
  await save();
  const launch = new URL('?alpha-preview&civ-sirocco-independent-cold=1', origin);
  await context.setOffline(true);
  assert.ok((await page.goto(launch.href, { waitUntil: 'domcontentloaded' })).fromServiceWorker());
  report.release = await page.locator('meta[name="mythwrought-release"]').getAttribute('content');
  assert.equal(report.release, release);
  await wait(({ seed, generator }) => {
    const game = window.__mythwroughtTest, profile = game?.fourBiomeProfile();
    return !navigator.onLine && profile?.seed === seed && profile.generator === generator && game.ordinarySettlementStatus().saveLease;
  }, scope);
  const used = await readSaved();
  assert.deepEqual([used.receipts, used.landmark, sha(used.ledger)], [stock.receipts, stock.landmark, stock.cold.ledgerSha256]);
  await assertCold(used, stock.worker);
  report.landmark = used.landmark;
  report.independentCold = { stockProofSha256: sha(stockBytes), bathReplayed: false, commerceReplayed: false, exactWorker: stock.worker.id };
  report.stage = 'original Sirocco bathing landmark and attendant recovered in a separate offline context';
}
async function captureOriginal() {
  await readIndependentCold();
  const before = await readSaved();
  const { plot, visibleSources, views } = plan.selections[0];
  report.visual = { plot, viewport, nativePlanSha256: sha(planBytes), stockProofSha256: sha(stockBytes),
    ...(firstVisual && { firstVisualProofSha256: sha(firstVisual) }), captures: [], pendingCanonicalReview: true };
  await mkdir(images);
  if (!await page.locator('#closeHelp').isVisible()) await page.locator('#menu').tap();
  const menu = page.locator('#advancedMenu');
  if (!await menu.evaluate(row => row.open)) await menu.locator('summary').tap();
  await page.locator('#skySetDay').tap();
  await page.locator('#closeHelp').tap();
  for (const view of views) {
    report.stage = 'capture original Sirocco ' + view.id;
    report.visual.pending = view.id;
    await save();
    await page.evaluate(([x, y, z]) => window.__mythwroughtTest.teleportCave(Math.floor(x), y, Math.floor(z),
      { offsetX: x - Math.floor(x), offsetZ: z - Math.floor(z) }), view.stance);
    await wait(([x, y, z]) => {
      const pose = window.__mythwroughtTest.m5ObservedPose();
      return pose.onGround && !pose.creative && Math.hypot(pose.x - x, pose.feet - y, pose.z - z) < .055;
    }, view.stance);
    const firstFrame = await page.evaluate(aim => {
      window.__mythwroughtTest.aimAtStagedPoint(...aim);
      return Number(document.querySelector('#scene').dataset.renderedFrames);
    }, view.aim);
    await wait(before => {
      const canvas = document.querySelector('#scene');
      return Number(canvas.dataset.renderedFrames) > before + 4 && Number(canvas.dataset.pendingChunks) === 0;
    }, firstFrame);
    if (!report.visual.originalCells) {
      const mismatches = await page.evaluate(rows => {
        const game = window.__mythwroughtTest;
        return rows.filter(({ at, asset, numericId, orientation, owner, variant }) => {
          if (owner === 'live') return game.block(...at) !== numericId;
          if (owner === 'pack3') {
            const cell = game.pack3Block(...at);
            return cell?.asset !== asset || cell.yaw !== orientation;
          }
          if (owner === 'manual14') {
            const cell = game.manual14Block(...at);
            return cell?.asset !== asset || cell.numericId !== numericId || cell.orientation !== orientation;
          }
          const cell = game.pack5Block(...at);
          return cell?.symbolicId !== asset || cell.variant !== variant || cell.rotation !== orientation || cell.anchor.join(',') !== at.join(',');
        }).slice(0, 8);
      }, visibleSources);
      assert.deepEqual(mismatches, [], 'Stock visual scene must mount all exact original materials and orientations');
      report.visual.originalCells = visibleSources.length;
    }
    if (view.visiblePaving) {
      const tiles = await page.evaluate(rows => rows.map(at => window.__mythwroughtTest.block(...at)), view.visiblePaving);
      assert.ok(tiles.every(id => id === VILLAGE_ROAD_PAVING_ID));
    }
    const observed = await page.evaluate(() => {
      const game = window.__mythwroughtTest, scene = document.querySelector('#scene').dataset;
      const { glError, contextLost } = game.mobAcceptanceSnapshot();
      return { pose: game.m5ObservedPose(), glError, contextLost, faults: game.gpuUploadFaults(), offline: !navigator.onLine,
        terrainVertices: Number(scene.renderedMeshVertices), phaseMs: Number(scene.skyClockPhaseMs), sunAltitude: Number(scene.skySunAltitude) };
    });
    assert.ok(observed.offline && observed.pose.onGround && !observed.pose.creative && observed.terrainVertices > 0 &&
      observed.phaseMs >= 720000 && observed.phaseMs < 750000 && observed.sunAltitude > .25);
    assert.deepEqual([observed.glError, observed.contextLost, observed.faults], [0, false, []]);
    const filename = canonicalId.replaceAll(':', '-') + '-' + view.id + '.png';
    const image = await page.screenshot({ path: join(images, filename) });
    report.visual.captures.push({ id: view.id, filename, sha256: sha(image), observed });
    delete report.visual.pending;
    await save();
  }
  assert.deepEqual(await readSaved(), before);
  assert.deepEqual(report.errors, []);
  report.visual.exactLedgerAndLandmarkRetained = true;
  report.stage = firstVisual ? 'original Sirocco lower facade and paving captured for independent review' :
    'original Sirocco daylight coverage captured for independent review';
}
async function runStock() {
  report.stage = 'install the exact private Sirocco release';
  await save();
  const blank = new URL('native-stage-start', origin).href;
  await page.route(blank, route => route.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html>' }));
  await page.goto(blank);
  await page.unroute(blank);
  assert.equal(await page.evaluate(async () => {
    const { ensureM5OfflineCache } = await import('/src/manual-biomes/m5-offline-registration.mjs');
    return (await ensureM5OfflineCache()).supported;
  }), true);
  await wait(() => Boolean(navigator.serviceWorker.controller));
  await context.setOffline(true);
  assert.ok(await recoverScopedSettlementFixture(page, { identity: scope, placement, paving, expected, name: building.name }));
  await page.evaluate(async () => {
    const { RENDER_PREF } = await import('/src/render-budget.mjs');
    localStorage.setItem(RENDER_PREF, 'battery');
  });
  const launch = new URL('?alpha-preview', origin).href;
  assert.ok((await page.goto(launch, { waitUntil: 'domcontentloaded' })).fromServiceWorker());
  report.release = await page.locator('meta[name="mythwrought-release"]').getAttribute('content');
  assert.equal(report.release, release);
  report.worldLease = await wait(({ seed, generator }) => {
    const game = window.__mythwroughtTest, profile = game?.fourBiomeProfile();
    const status = game?.ordinarySettlementStatus();
    return !navigator.onLine && profile?.seed === seed && profile.generator === generator && status?.enabled && status.saveLease &&
      document.querySelector('#scene').dataset.mobWriter === 'active' && { seed, generator, saveLease: status.saveLease, offline: true };
  }, scope);
  const start = await readSaved();
  assert.deepEqual([start.receipts, start.landmark], [report.receipts, null]);
  assert.deepEqual(JSON.parse(start.ledger).receipts.map(row => row.request.source), ['civ:placement', 'civ:road']);
  report.productionCatalog = await page.evaluate(async canonicalId => {
    const { openOrdinaryDesertProduction } = await import('/src/civilization/ordinary-desert-production.mjs');
    const { catalog, qualifiedVersions } = await openOrdinaryDesertProduction();
    const row = catalog.get(canonicalId);
    return { qualifiedVersions, originals: catalog.query({}).length, cityEligible: row.settlements.includes('city'), catalogVersion: row.sourceVersion };
  }, canonicalId);
  assert.deepEqual(report.productionCatalog, { qualifiedVersions: 197, originals: 3030, cityEligible: false, catalogVersion: null });
  const fitting = await page.evaluate(anchor => window.__mythwroughtTest.pack5Block(...anchor), native.mountedFixture.anchor);
  assert.deepEqual([fitting.anchor, fitting.symbolicId, fitting.variant, fitting.rotation],
    [native.mountedFixture.anchor, native.mountedFixture.symbolicId, native.mountedFixture.variant, native.mountedFixture.rotation]);
  report.mountedFixture = native.mountedFixture;
  if (await page.locator('#closeHelp').isVisible()) await page.locator('#closeHelp').tap();
  await page.evaluate(([x, y, z]) => window.__mythwroughtTest.teleportCave(x, y, z, { offsetX: .5, offsetZ: .5 }), native.visitor);
  report.groundedVisitor = await wait(([x, y, z]) => {
    const pose = window.__mythwroughtTest?.m5ObservedPose();
    return pose?.onGround && !pose.creative && Math.hypot(pose.x - x - .5, pose.feet - y, pose.z - z - .5) < .05 && pose;
  }, native.visitor);
  report.stage = 'wait for the exact staffed Sirocco bathing court';
  await save();
  const action = page.getByRole('button', { name: 'Use the bathing court', exact: true });
  await action.waitFor({ state: 'visible', timeout: 240000 });
  report.worker = await page.evaluate(site => window.__mythwroughtTest.ordinaryVillageWorkday('bath-attendant', site), scope.site);
  assert.ok(report.worker.actor.grounded);
  assert.equal(report.worker.intent, contract.intents.rest[contract.publicShift]);
  await action.tap();
  report.action = { label: 'Use the bathing court', once: true };
  await save();
  await wait(message => document.querySelector('#status').textContent === message,
    'You use the staffed bathing court at ' + contract.building + '.');
  await page.locator('#miniMapButton').tap();
  await page.locator('#navLandmarkList').getByRole('option', { name: contract.building, exact: true }).waitFor({ state: 'attached' });
  await page.locator('#closeExploration').tap();
  const used = await readSaved();
  const [x, y, z] = native.visitor;
  assert.deepEqual(used.landmark, { id: landmarkId, label: contract.building, kind: 'institution', x: x + .5, y, z: z + .5 });
  assert.deepEqual([used.receipts, used.ledger], [start.receipts, start.ledger]);
  report.stage = 'cold recover Sirocco landmark and both exact receipts';
  report.landmark = used.landmark;
  await save();
  assert.ok((await page.reload({ waitUntil: 'domcontentloaded' })).fromServiceWorker());
  await assertCold(used, report.worker);
  report.stage = terminalStockStage;
}
try {
  if (capture) await captureOriginal();
  else if (independentCold) await readIndependentCold();
  else await runStock();
} catch (error) {
  report.failure = error.message;
  throw error;
} finally {
  await save();
  await context.close();
}
