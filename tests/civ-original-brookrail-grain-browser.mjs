const __prestigeInstalledDependency=installedBrowserDependency({requireFromLauncher:createRequire(import.meta.url)});
import { installedBrowserDependency } from '../tools/civilization/ordinary-theater-browser-dependency.mjs';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { openVillagePlacementStage, villagePlacementStageScope } from '../src/civilization/placement-stage.mjs';
import { originalFiberBarns } from '../src/civilization/original-fiber-barns.mjs';
import { originalRegionalGrainBarns } from '../src/civilization/original-grain-barns.mjs';
import { originalRegionalInns } from '../src/civilization/original-regional-inns.mjs';
import { describeProceduralSettlement } from '../src/civilization/settlement-identity.mjs';
import { tradePlacementTransform } from '../src/civilization/trade-materializer.mjs';
import { VILLAGE_ROAD_PAVING_ID } from '../src/civilization/village-road.mjs';
import { SELECTED_SEED_KEY, worldSlotKey } from '../src/seeds.mjs';
import { recoverScopedSettlementFixture } from './helpers/civ-reviewed-offline-stage.mjs';

const { VEILREACH_ORIGIN: origin, CHROMIUM_EXECUTABLE_PATH: executablePath, CIV_BROOKRAIL_REPORT: output,
  CIV_FERNHOOK: fernhook, CIV_SWITCHBACK_SCOPED_STAGES: switchback, CIV_SWITCHBACK_PROFILE: directory,
  CIV_SWITCHBACK_VISUAL_PLAN: visualPath, CIV_SWITCHBACK_VISUAL_DIR: images, CIV_SWITCHBACK_PAID_VISUAL_RESUME: resume,
  CIV_SWITCHBACK_DRYING_ONLY: dryOnly, CIV_SWITCHBACK_RECOVERY: recover } = process.env;
const [option, ...extra] = process.argv.slice(2);
const preflight = option === '--native-preflight';
const checkLodging = process.env.CIV_SPINNERBROOK === '1';
assert.ok(!extra.length && (!option || preflight && switchback));
assert.ok(preflight || output && /^http:\/\/(localhost|127\.0\.0\.1):\d+\/$/.test(origin));
assert.ok(!(fernhook && checkLodging) && !(switchback && (fernhook || checkLodging)));
assert.ok(!(directory || visualPath || images || resume) || switchback);
assert.ok(!(images || resume) || visualPath && images && directory);
assert.ok(!visualPath || preflight || images);
assert.ok(!dryOnly || dryOnly === '1' && !preflight && resume);
assert.ok(!recover || recover === '1' && dryOnly);
const archiveName = fernhook ? 'v395-woodland' : 'v392-negative88-temperate-city';
const archive = switchback ?? new URL(`../docs/developer-checkpoints/evidence/2026-12-10/${archiveName}.stage.json.gz`, import.meta.url);
const bytes = await readFile(archive);
const fixture = JSON.parse(switchback && !switchback.endsWith('.gz') ? bytes : gunzipSync(bytes));
const { placement, paving = fixture.paved } = fixture;
const identity = villagePlacementStageScope(placement);
const { stage } = openVillagePlacementStage(placement, identity);
const { stage: paved } = openVillagePlacementStage(paving, identity);
const digest = value => createHash('sha256').update(value).digest('hex');
const expected = [digest(placement), digest(paving)];
const contract = fernhook ? originalFiberBarns.find(row => row.key === 'fernhook') :
  originalRegionalGrainBarns.find(row => row.key === (switchback ? 'switchback-quarry-granary' : 'brookrail'));
const product = fernhook ? { id: 'artifice:material:plant-fiber', label: 'Plant Fiber', kind: 'fiber' } :
  { id: 'artifice:material:threshed-grain', label: 'Threshed Grain', kind: 'grain' };
const worker = switchback ? 'Switchback Quarry Granary' : fernhook ? 'Fernhook' : 'Brookrail';
const plot = stage.plots.find(row => row.canonicalId === contract.canonicalId);
assert.ok(plot, 'The scoped fixture is missing original ' + contract.canonicalId);
assert.equal(plot.sourceVersion, contract.sourceVersion);
assert.equal(plot.turns, contract.turns);
assert.ok(paved.road.length);
const toWorld = tradePlacementTransform(contract, plot);
const visualBytes = visualPath && await readFile(visualPath);
const visualPlan = visualBytes && JSON.parse(visualPath.endsWith('.gz') ? gunzipSync(visualBytes) : visualBytes);
assert.ok(!dryOnly || visualPlan?.supplemental === true);
let settlementName = worker;
if (switchback) {
  const proof = JSON.parse(await readFile(new URL('../docs/developer-checkpoints/evidence/2026-12-14/original-switchback-quarry-granitestead-stock-preflight.json', import.meta.url)));
  assert.deepEqual([identity, ...expected], [proof.scope, proof.placementSha256, proof.pavingSha256]);
  assert.deepEqual(proof.candidate, { canonicalId: contract.canonicalId, sourceVersion: contract.sourceVersion, turns: contract.turns });
  assert.deepEqual([stage.plots.length, paved.plots, paved.road.length], [1, stage.plots, proof.pavingCells]);
  assert.deepEqual([toWorld(contract.publicCell), contract.routeOffset.map(point => toWorld(point, 0))], [proof.worker.publicCell, proof.worker.route]);
  assert.equal(proof.stock.policy, contract.stockPolicyRevision);
  assert.equal(proof.stock.itemId, product.id);
  const locality = describeProceduralSettlement({ id: identity.site, biome: 'mountain', classification: 'village' });
  assert.ok(locality);
  settlementName = locality.name;
  if (visualPlan) {
    assert.deepEqual([visualPlan.original, visualPlan.scope, visualPlan.stageSha256, visualPlan.pavingSha256, visualPlan.fixtureSha256],
      [proof.candidate, identity, ...expected, digest(bytes)], 'Switchback visual plan differs from its exact original stage');
    assert.deepEqual([visualPlan.roof.length, visualPlan.windows.length, visualPlan.furnishings.length], [483, 6, 7]);
    assert.equal(visualPlan.pendingCanonicalReview, true);
    const baselineViews = [
      'exterior-road', 'exterior-front', 'west-cart-depot', 'east-cart-depot', 'grain-drying', 'repair-and-packing',
    ];
    const supplementalViews = ['front-complete', 'opposite-facade-roof', 'drying-corner'];
    assert.deepEqual(visualPlan.views.map(({ id }) => id), visualPlan.supplemental ? supplementalViews : baselineViews);
    if (visualPlan.supplemental) {
      assert.equal(visualPlan.supplemental, true);
      assert.ok(preflight || resume, 'Supplemental optics must reopen the earlier exact paid profile');
      for (const view of visualPlan.views) assert.ok(view.visibleCells.length >= 2);
    }
  }
  if (preflight) {
    console.log(JSON.stringify({ stage: 'native scoped original grain preflight passed', identity, settlementName, original: proof.candidate,
      receipts: { placementSha256: expected[0], pavingSha256: expected[1] }, stock: proof.stock,
      ...(visualPlan && { visualPlanSha256: digest(visualBytes), visualViews: visualPlan.views.length }) }));
    process.exit(0);
  }
}
const resumeBytes = resume && await readFile(resume);
const earlier = resumeBytes && JSON.parse(resume.endsWith('.gz') ? gunzipSync(resumeBytes) : resumeBytes);
if (earlier) {
  assert.deepEqual([earlier.identity, earlier.sourceVersion, earlier.receipts, earlier.exactCold],
    [identity, contract.sourceVersion, { placementSha256: expected[0], pavedStageSha256: expected[1] }, true]);
  assert.deepEqual([earlier.paidGate?.passed, earlier.cold.offline, digest(earlier.paidGate.ledger)],
    [true, true, earlier.cold.ledgerSha256]);
}
const { chromium } = __prestigeInstalledDependency;
const view = { viewport: visualPlan ? { width: 932, height: 430 } : { width: 668, height: 375 }, isMobile: true, hasTouch: true };
const browser = directory ? null : await chromium.launch({ executablePath });
const context = directory ? await chromium.launchPersistentContext(directory, { executablePath, ...view }) : await browser.newContext(view);
const existing = context.pages();
const page = await context.newPage();
await Promise.all(existing.map(tab => tab.close()));
const report = { stage: 'reviewed original ' + worker + ' barn installation', identity, sourceVersion: plot.sourceVersion, errors: [],
  ...(switchback && { pendingCanonicalReview: true, productionQualified: false, wholeSettlementQualified: false }) };
const saveReport = () => writeFile(output, JSON.stringify(report, null, 2) + '\n');
const wait = (fn, arg, timeout = 240000) => page.waitForFunction(fn, arg, { timeout, polling: 90 });
const checkout = async () => {
  assert.ok((await page.reload({ waitUntil: 'domcontentloaded' })).fromServiceWorker());
  await wait(({ seed, generator, site, verifyLease }) => {
    const game = window.__mythwroughtTest, profile = game?.fourBiomeProfile();
    return profile?.seed === seed && profile.generator === generator && game.ordinaryVillageWorkday('barn-worker', site) &&
      (!verifyLease || game.ordinarySettlementStatus().saveLease && !navigator.onLine);
  }, { ...identity, site: switchback ? identity.site : undefined, verifyLease: Boolean(switchback) });
  if (await page.locator('#closeHelp').isVisible()) await page.locator('#closeHelp').tap();
};
const ledger = () => page.evaluate(async scope => {
  const [{ combinedVillagePlacementScope }, { GAMEPLAY_DB, GAMEPLAY_STORE }, { V8_STORAGE_PREFIX }] = await Promise.all([
    import('/src/civilization/service-placement.mjs'), import('/src/age-of-integration/gameplay-transactions.mjs'),
    import('/src/manual-biomes/mountain-v8-isolated-storage.mjs'),
  ]);
  const { worldId, profileId, generation } = combinedVillagePlacementScope(scope);
  return new Promise((resolve, reject) => {
    const opening = indexedDB.open(V8_STORAGE_PREFIX + GAMEPLAY_DB);
    opening.onerror = () => reject(opening.error);
    opening.onsuccess = () => {
      const database = opening.result, transaction = database.transaction(GAMEPLAY_STORE);
      const row = transaction.objectStore(GAMEPLAY_STORE).get(JSON.stringify([worldId, profileId, generation]));
      transaction.oncomplete = () => { database.close(); resolve(row.result); };
      transaction.onabort = () => { database.close(); reject(transaction.error); };
    };
  });
}, identity);
const receipts = () => page.evaluate(async identity => {
  const { inspectCombinedVillagePlacement } = await import('/src/civilization/service-placement.mjs');
  const { placementSha256, pavedStageSha256 } = await inspectCombinedVillagePlacement({
    indexedDB, identity, includePaving: true, isCurrent: () => true,
  });
  return { placementSha256, pavedStageSha256 };
}, identity);
async function stand([x, y, z], centered = true, grounded) {
  const px = x + (centered ? .5 : 0), pz = z + (centered ? .5 : 0);
  await page.evaluate(([x, y, z]) => {
    const game = window.__mythwroughtTest;
    game.teleportCave(Math.floor(x), y, Math.floor(z), { offsetX: x - Math.floor(x), offsetZ: z - Math.floor(z) });
    game.setOrientation(0, -1.15);
  }, [px, y, pz]);
  await wait(([x, y, z]) => {
    const pose = window.__mythwroughtTest?.m5ObservedPose();
    return pose?.onGround && !pose.creative && Math.hypot(pose.x - x, pose.feet - y, pose.z - z) < .075;
  }, grounded ?? [px, y, pz]);
}

async function checkSpinnerbrookLodging() {
  const inn = originalRegionalInns.find(value => value.key === 'spinnerbrook');
  const placed = stage.plots.find(value => value.canonicalId === inn.canonicalId);
  assert.equal(placed.sourceVersion, inn.sourceVersion);
  const move = tradePlacementTransform(inn, placed);
  const [first, second] = inn.rooms;
  await stand(move(inn.publicCell));
  await page.getByRole('button', { name: 'Rent a room' }).tap({ timeout: 420000 });
  const offer = page.getByRole('dialog', { name: inn.label });
  assert.equal(await offer.getByLabel('Guest room').locator('option').count(), inn.rooms.length);
  await offer.getByLabel('Guest room').selectOption(first.id);
  await offer.getByRole('button', { name: 'Rent room for 120 coins' }).tap();
  await wait(() => document.querySelector('#status').textContent === 'Room rented. Rest at your guest bed.');
  const paid = await ledger();
  assert.equal(JSON.parse(JSON.parse(paid).state).merchantAccount.wallet, 760);
  await checkout();
  assert.equal(await ledger(), paid);
  const rest = page.getByRole('button', { name: 'Rest in rented room' });
  await stand(move(second.stance, 0), false);
  assert.equal(await rest.isVisible(), false);
  await stand(move(first.stance, 0), false);
  await rest.tap();
  await wait(label => document.querySelector('#status').textContent === 'You rest in the ' + label.toLowerCase() + '.', first.label);
  const used = await ledger(), recovered = JSON.parse(used), state = JSON.parse(recovered.state);
  assert.equal(recovered.receipts.at(-1).request.source, 'civ:lodging:rest');
  assert.deepEqual(state.lodging, { funds: 120, stay: null });
  assert.equal(state.merchantAccount.wallet, 760);
  await checkout();
  assert.equal(await ledger(), used);
  await stand(move(first.stance, 0), false);
  assert.equal(await rest.isVisible(), false);
  return { sourceVersion: inn.sourceVersion, canonicalId: inn.canonicalId, guestRooms: inn.rooms.length,
    spent: 120, wallet: state.merchantAccount.wallet, exactCold: true, wrongRoomRefused: true, repeatRefused: true };
}

async function waitForDryingSightlines(landmarks) {
  const deadline = performance.now() + 48000;
  const details = { samples: 0, obstructedSamples: 0, missingRosterSamples: 0, consecutiveClear: 0,
    deadlineMilliseconds: 48000 };
  report.visual.pending.naturalMovement = details;
  do {
    const sample = await page.evaluate(async ({ seed, cells }) => {
      const [{ mobSaveKey }, { V8_STORAGE_PREFIX }, { raycast }] = await Promise.all([
        import('/src/mobs/live-game.mjs'), import('/src/manual-biomes/mountain-v8-isolated-storage.mjs'), import('/src/voxel.mjs'),
      ]);
      const raw = localStorage.getItem(V8_STORAGE_PREFIX + mobSaveKey(seed));
      const saved = raw && JSON.parse(JSON.parse(raw).payload).engine;
      if (saved?.seed !== seed) return { rosterAvailable: false };
      const game = window.__mythwroughtTest;
      const { x, feet, z } = game.m5ObservedPose(), eye = [x, feet + 1.55, z];
      const directions = cells.map(cell => cell.map((value, axis) => value + .5 - eye[axis]));
      const firstHits = directions.map(direction =>
        raycast({ get: game.block }, eye, direction, Math.hypot(...direction) + .05)?.hit ?? null);
      const sheep = saved.entities.filter(actor => actor.species === 'sheep').flatMap(({ id }) => {
        const snapshot = game.mobAcceptanceSnapshot(id);
        if (snapshot.glError || snapshot.contextLost || !snapshot.visible) throw Error('Original wildlife renderer is unavailable');
        const actor = snapshot.tracked;
        if (!actor) return [];
        const { radius, height } = actor.species.body;
        const relative = actor.position.map((value, axis) => value - eye[axis]);
        relative[1] += height / 2;
        const clearance = directions.map(direction => {
          const projection = relative.reduce((sum, value, axis) => sum + value * direction[axis], 0);
          const lengthSquared = direction.reduce((sum, value) => sum + value ** 2, 0);
          const along = Math.max(0, Math.min(1, projection / lengthSquared));
          return Math.hypot(...relative.map((value, axis) => value - along * direction[axis]));
        });
        // The body sphere includes room for the visible head and coat around the physical body.
        const requiredClearance = Math.hypot(radius * 2, height / 2) + .2;
        return [{ id, position: actor.position, clearance, requiredClearance,
          blocks: clearance.some(distance => distance <= requiredClearance) }];
      });
      return { rosterAvailable: true, rosterNext: saved.next, firstHits, sheep,
        clear: firstHits.every((hit, index) => hit?.every((coordinate, axis) => coordinate === cells[index][axis])) &&
          sheep.every(actor => !actor.blocks) };
    }, { seed: identity.seed, cells: landmarks });
    details.samples++;
    if (!sample.rosterAvailable) details.missingRosterSamples++;
    else if (!sample.clear) details.obstructedSamples++;
    details.first ??= sample;
    details.last = sample;
    details.consecutiveClear = sample.clear ? details.consecutiveClear + 1 : 0;
    if (details.consecutiveClear >= 3) return details;
    await page.waitForTimeout(350);
  } while (performance.now() < deadline);
  assert.fail('Original drying furnishings did not acquire a sustained, unobstructed sightline within 48 seconds');
}

async function captureSwitchback(paidLedger) {
  assert.equal(await ledger(), paidLedger);
  assert.deepEqual(await receipts(), report.receipts);
  await mkdir(images);
  report.visual = { ...visualPlan.original, scope: identity, viewport: view.viewport, pendingCanonicalReview: true,
    nativePlanSha256: digest(visualBytes), paidLedgerSha256: digest(paidLedger), captures: [],
    ...(visualPlan.supplemental && { supplemental: true }) };
  const selectedViews = dryOnly ? visualPlan.views.filter(({ id }) => id === 'drying-corner') : visualPlan.views;
  for (const { id, stance, aim, grounded, pavement, visibleCells } of selectedViews) {
    report.stage = 'capture original Switchback ' + id;
    report.visual.pending = { id, stance, aim, grounded };
    await saveReport();
    await stand(stance, false, grounded);
    const start = await page.evaluate(point => {
      window.__mythwroughtTest.aimAtStagedPoint(...point);
      return Number(document.querySelector('#scene').dataset.renderedFrames);
    }, aim);
    await wait(start => {
      const { renderedFrames, pendingChunks, renderedMeshVertices } = document.querySelector('#scene').dataset;
      return Number(renderedFrames) > start + 4 && Number(pendingChunks) === 0 && Number(renderedMeshVertices) > 0;
    }, start);
    const landmarks = visibleCells?.map(({ cell }) => cell);
    if (landmarks) {
      report.visual.pending.residency = await page.evaluate(
        cells => window.__mythwroughtTest.frontierFormationResidency(cells), landmarks);
      await saveReport();
      await wait(cells => window.__mythwroughtTest.frontierFormationResidency(cells).every(row => row.resident), landmarks, 90000);
    }
    const naturalMovement = dryOnly && await waitForDryingSightlines(landmarks);
    const observed = await page.evaluate(({ roof, windows, furnishings, pavement, landmarks }) => {
      const game = window.__mythwroughtTest;
      const { glError, contextLost } = game.mobAcceptanceSnapshot();
      return { pose: game.m5ObservedPose(), offline: !navigator.onLine, glError, contextLost,
        faults: game.gpuUploadFaults(), vertices: Number(document.querySelector('#scene').dataset.renderedMeshVertices),
        roof: roof.map(({ at }) => game.block(...at)), furnishings: furnishings.map(({ at }) => game.block(...at)),
        windows: windows.map(({ at }) => {
          const cell = game.manual14Block(...at);
          return cell && { at: cell.at, asset: cell.asset, numericId: cell.numericId, orientation: cell.orientation };
        }),
        pavement: pavement && game.block(...pavement),
        residency: landmarks && game.frontierFormationResidency(landmarks) };
    }, { roof: visualPlan.roof, windows: visualPlan.windows, furnishings: visualPlan.furnishings, pavement, landmarks });
    assert.ok(observed.pose.onGround && !observed.pose.creative && observed.vertices > 0);
    assert.ok(Math.hypot(observed.pose.x - grounded[0], observed.pose.feet - grounded[1], observed.pose.z - grounded[2]) < .075);
    assert.deepEqual([observed.offline, observed.glError, observed.contextLost, observed.faults], [true, 0, false, []]);
    assert.deepEqual(observed.roof, visualPlan.roof.map(({ numericId }) => numericId));
    assert.deepEqual(observed.furnishings, visualPlan.furnishings.map(({ numericId }) => numericId));
    assert.deepEqual(observed.windows, visualPlan.windows);
    if (pavement) assert.equal(observed.pavement, VILLAGE_ROAD_PAVING_ID);
    if (landmarks) {
      assert.deepEqual(observed.residency.map(({ cell }) => cell), landmarks);
      assert.ok(observed.residency.every(row => row.resident));
    }
    const filename = id + '.png';
    const png = await page.screenshot({ path: join(images, filename) });
    report.visual.captures.push({ id, filename, sha256: digest(png), bytes: png.length, aim, pose: observed.pose,
      vertices: observed.vertices, ...(landmarks && { residency: observed.residency }),
      ...(naturalMovement && { naturalMovement }) });
    delete report.visual.pending;
    await saveReport();
  }
  assert.equal(await ledger(), paidLedger);
  assert.deepEqual(await receipts(), report.receipts);
  assert.deepEqual(report.errors, []);
  Object.assign(report.visual, { roofCells: visualPlan.roof.length, windows: visualPlan.windows.length,
    furnishings: visualPlan.furnishings.length, offline: true, glError: 0, contextLost: false });
  report.stage = 'original Switchback Quarry Granary stock visual evidence captured for review';
}

async function reopenPaidVisualPhase() {
  if (recover) {
    report.stage = 'run the original online recovery page for the copied paid profile';
    await saveReport();
    const response = await page.goto(origin + 'recover.html', { waitUntil: 'domcontentloaded' });
    assert.equal(response.status(), 200);
    const recoveryRelease = await page.locator('html').getAttribute('data-mw-release');
    assert.equal(recoveryRelease, earlier.release);
    await wait(() => !document.querySelector('#openGame').hidden || !document.querySelector('#retryRecovery').hidden, null, 95000);
    const status = await page.locator('#recoveryStatus').textContent();
    report.onlineRecovery = { url: page.url(), status, release: recoveryRelease,
      openGame: await page.locator('#openGame').isVisible(), retry: await page.locator('#retryRecovery').isVisible() };
    await saveReport();
    assert.ok(report.onlineRecovery.openGame && !report.onlineRecovery.retry, status);
  }
  report.stage = 'offline reopen of the preserved Switchback paid visual phase';
  await saveReport();
  await context.setOffline(true);
  const cached = await page.goto(origin + '?alpha-preview', { waitUntil: 'domcontentloaded' });
  if (dryOnly) {
    const witness = await page.evaluate(async () => {
      const release = document.querySelector('meta[name="mythwrought-release"]')?.content ?? null;
      const registration = await navigator.serviceWorker?.getRegistration();
      const cacheNames = await globalThis.caches?.keys() ?? [];
      const banks = await Promise.all(cacheNames.filter(name => name.startsWith('mythwrought-m5-shell-')).map(async name => {
        const root = await caches.match(new URL('./', location.href), { cacheName: name });
        const index = await caches.match(new URL('index.html', location.href), { cacheName: name });
        return { name, rootStatus: root?.status ?? null, indexStatus: index?.status ?? null };
      }));
      return { release, recoveryRelease: document.documentElement.dataset.mwRelease ?? null, title: document.title,
        online: navigator.onLine, worker: registration?.active?.scriptURL ?? null, banks };
    }).catch(error => ({ probeError: error.message }));
    report.bootstrap = { url: page.url(), status: cached.status(), fromServiceWorker: cached.fromServiceWorker(), ...witness };
    await saveReport();
    assert.equal(report.bootstrap.release, earlier.release, 'Cold paid profile did not open the exact game shell');
  }
  assert.ok(cached.fromServiceWorker());
  report.release = await page.locator('meta[name="mythwrought-release"]').getAttribute('content');
  assert.equal(report.release, earlier.release);
  await checkout();
  assert.equal(await ledger(), earlier.paidGate.ledger);
  Object.assign(report, { receipts: earlier.receipts, paidGate: earlier.paidGate, exactCold: true, cold: earlier.cold,
    resumedPaidReportSha256: digest(resumeBytes) });
  await captureSwitchback(earlier.paidGate.ledger);
}

async function installAndPurchase() {
  await page.addInitScript(({ selection, slot }) => {
    if (localStorage.getItem(selection) === null) {
      localStorage.setItem(selection, '179');
      localStorage.setItem(slot, JSON.stringify({ seed: 179, schema: 1, edits: [] }));
    }
  }, { selection: SELECTED_SEED_KEY, slot: worldSlotKey(179) });
  await page.goto(origin + '?alpha-preview', { waitUntil: 'domcontentloaded' });
  await wait(() => Boolean(window.__mythwroughtTest));
  report.release = await page.locator('meta[name="mythwrought-release"]').getAttribute('content');
  await saveReport();
  assert.equal(await page.evaluate(async () => {
    const { ensureM5OfflineCache } = await import('/src/manual-biomes/m5-offline-registration.mjs');
    return (await ensureM5OfflineCache()).supported;
  }), true);
  await wait(() => Boolean(navigator.serviceWorker.controller));
  await context.setOffline(true);
  const prepared = await recoverScopedSettlementFixture(page, { identity, placement, paving, expected, name: settlementName });
  assert.equal(prepared, true);
  await checkout();
  if (switchback) {
    report.receipts = await receipts();
    assert.deepEqual([report.receipts.placementSha256, report.receipts.pavedStageSha256], expected);
    const unpaid = await ledger();
    assert.deepEqual(JSON.parse(unpaid).receipts.map(row => row.request.source), ['civ:placement', 'civ:road']);
    report.unpaidLedgerSha256 = digest(unpaid);
    report.worldLease = true;
    await saveReport();
  }
  report.stage = 'stream the original ' + worker + ' worker entrance';
  await stand(toWorld(contract.routeOffset[0], 0), false);
  await wait(() => window.__mythwroughtTest?.ordinaryVillageWorkday('barn-worker')?.actor?.grounded, undefined, 180000);
  report.stage = 'staff the original ' + worker + ' loading bay';
  await stand(toWorld(contract.publicCell));
  report.placedWorker = await page.evaluate(() => window.__mythwroughtTest.ordinaryVillageWorkday('barn-worker'));
  await saveReport();
  const actor = await wait(intent => {
    const worker = window.__mythwroughtTest?.ordinaryVillageWorkday('barn-worker');
    return worker?.actor?.grounded && worker.completedCycles >= 1 && worker.intent === intent && worker;
  }, `attend-${product.kind}-reception`, 420000).then(value => value.jsonValue());
  const trade = page.getByRole('button', { name: 'Trade', exact: true });
  await trade.waitFor({ state: 'visible', timeout: 420000 });
  await trade.tap();
  const panel = page.getByRole('dialog', { name: 'Trade at ' + contract.building });
  await panel.locator('article').filter({ hasText: 'Buy ' + product.label }).getByRole('button', { name: 'Review offer' }).tap();
  await panel.getByText('120 coins — confirm to trade.', { exact: true }).waitFor();
  await panel.getByRole('button', { name: 'Confirm trade', exact: true }).tap();
  await panel.getByText('Trade confirmed.', { exact: true }).waitFor();
  await panel.getByRole('button', { name: 'Close', exact: true }).tap();
  const before = await ledger(), saved = JSON.parse(before), state = JSON.parse(saved.state);
  const supply = saved.receipts.find(row => row.request.source === 'civ:commerce:restock');
  assert.ok(supply);
  const delivery = JSON.parse(supply.outcome);
  assert.equal(delivery.merchantId, contract.canonicalId);
  assert.ok(delivery.cycle >= 1 && delivery.cycle <= actor.completedCycles);
  assert.equal(delivery.itemId, product.id);
  if (switchback) {
    assert.deepEqual([delivery.cycle, delivery.quantity], [1, 1]);
    const receipt = saved.receipts.find(row => row.request.source === 'civ:commerce:action' &&
      JSON.parse(row.outcome).merchantId === contract.canonicalId);
    assert.ok(receipt?.revision > supply.revision);
    const { itemId, side, quantity, totalUnits } = JSON.parse(receipt.outcome);
    assert.deepEqual([itemId, side, quantity, totalUnits], [product.id, 'buy', 1, 120]);
    report.purchase = receipt;
  }
  assert.equal(state.inventory.stock[delivery.itemId], 1);
  assert.equal(state.merchantAccount.wallet, 880);
  assert.equal(state.merchantAccount.funds, 1120);
  await checkout();
  assert.equal(await ledger(), before);
  if (switchback) {
    assert.deepEqual(await receipts(), report.receipts);
    const recovered = await page.evaluate(site => window.__mythwroughtTest.ordinaryVillageWorkday('barn-worker', site), identity.site);
    assert.deepEqual([recovered?.id, recovered?.registrationRevision], [actor.id, actor.registrationRevision]);
    const { glError, contextLost } = await page.evaluate(() => window.__mythwroughtTest.mobAcceptanceSnapshot());
    assert.deepEqual([glError, contextLost], [0, false]);
    report.cold = { ledgerSha256: digest(before), exactReceipts: true, worker: recovered.id, glError, contextLost, offline: true };
  }
  if (checkLodging) {
    Object.assign(report, { stage: 'check paid lodging at the original Spinnerbrook reception', actor,
      delivery, account: state.merchantAccount, exactCold: true });
    await saveReport();
    report.lodging = await checkSpinnerbrookLodging();
  }
  assert.deepEqual(report.errors, []);
  assert.equal(await page.evaluate(() => navigator.onLine), false);
  Object.assign(report, { stage: `original ${worker} worker supplied ${product.kind}, traded and recovered offline`, actor,
    delivery, account: state.merchantAccount, exactCold: true });
  if (visualPlan) {
    report.paidGate = { passed: true, stage: report.stage, ledger: before };
    await saveReport();
    await captureSwitchback(before);
  }
}

page.on('pageerror', error => report.errors.push(error.message));
try {
  if (earlier) await reopenPaidVisualPhase();
  else await installAndPurchase();
} catch (error) {
  report.failure = error.message;
  throw error;
} finally {
  try {
    await saveReport();
  } finally {
    await context.close();
    await browser?.close();
  }
}
