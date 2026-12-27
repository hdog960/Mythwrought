const __prestigeInstalledDependency=installedBrowserDependency({requireFromLauncher:createRequire(import.meta.url)});
import { installedBrowserDependency } from '../tools/civilization/ordinary-theater-browser-dependency.mjs';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { once } from 'node:events';
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gunzipSync } from 'node:zlib';
import { openVillagePlacementStage } from '../src/civilization/placement-stage.mjs';
import { V8_STORAGE_PREFIX } from '../src/manual-biomes/mountain-v8-isolated-storage.mjs';
import { worldSlotKey } from '../src/seeds.mjs';
import { aimStockVoxel, walkStockStop } from './helpers/aetherwilds-stock-walk.mjs';
import { recoverScopedSettlementFixture } from './helpers/civ-reviewed-offline-stage.mjs';

const [stagePath, manifestHash, profilePath, evidencePath, port, priorEvidence] = process.argv.slice(2);
assert.ok(stagePath && /^[a-f0-9]{64}$/.test(manifestHash) && profilePath && evidencePath && Number(port) > 1024);
const origin = 'http://127.0.0.1:' + port + '/', url = origin + '?alpha-preview';
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const manifestBytes = await readFile(join(stagePath, 'nonblock-stage-assets.json'));
assert.equal(digest(manifestBytes), manifestHash);
const seal = JSON.parse(manifestBytes);
const readFixture = name => readFile(new URL('../docs/developer-checkpoints/evidence/' + name, import.meta.url))
  .then(bytes => JSON.parse(gunzipSync(bytes)));
const [{ report: native, record }, { placement, paving }] = await Promise.all([
  readFixture('2026-12-16/business-1349-coppermarket-small-forge-portable.json.gz'),
  readFixture('2026-12-14/ordinary-desert-town-v1080-native-stages.json.gz'),
]);
const { scope: identity, draw, workday } = native;
const { stage } = openVillagePlacementStage(record, identity);
const [plot] = stage.plots.slice(-1);
const receipts = [native.predecessor.placement, native.predecessor.paving, native.digest];
assert.deepEqual([digest(placement), digest(paving), digest(record)], receipts);
assert.deepEqual(plot, {canonicalId: 'r3:blacksmith:desert:small:1',
  sourceVersion: '0b2d65cc23c3045dc02b445046d416c82ea754823b2e784d01511c4e4ffa18ea', origin: [4153,14,1175], turns: 0});
assert.deepEqual([stage.plots.length, native.addedPavers, draw.vertexBytes, draw.count, draw.indexCount], [13, 13, 355104, 9864, 0]);
assert.deepEqual(await readdir(profilePath).catch(error => {
  if (error.code === 'ENOENT') return [];
  throw error;
}), [], 'Use an independent fresh profile');
await mkdir(evidencePath, { recursive: true });
const report = { manifestHash, seal: seal.version, identity, plot, receipts, draw, errors: [], phases: [], visuals: [] };
if (priorEvidence) {
  const bytes = await readFile(join(priorEvidence, 'stock-proof.json'));
  assert.equal(digest(bytes), '479ea6350ac386502549ccbfa22d37f451af4d6c18fb942fa942b524fb301405');
  const original = JSON.parse(bytes), [view] = original.visuals;
  assert.deepEqual([original.manifestHash, original.receipts, original.identity, original.draw],
    [manifestHash, receipts, identity, draw]);
  assert.ok(original.failure.includes('at worker'));
  const png = await readFile(join(priorEvidence, view.filename));
  assert.equal(digest(png), view.sha256);
  await writeFile(join(evidencePath, view.filename), png, { flag: 'wx' });
  report.reusedApproach = digest(bytes);
  report.visuals.push(view);
}
const start = performance.now();
const phase = async label => {
  report.phases.push({ label, elapsedMs: Math.round(performance.now() - start) });
  await writeFile(join(evidencePath, 'stock-proof.json'), JSON.stringify(report, null, 2) + '\n');
};
const legacyKey = worldSlotKey(179), legacy = JSON.stringify({ schema: 1, seed: 179, edits: [[42,64,-42,3]] });
const preview = fileURLToPath(new URL('../tools/devkit/preview.mjs', import.meta.url));
const host = spawn(process.execPath, [preview, port], { cwd: stagePath, stdio: ['ignore', 'pipe', 'inherit'] });
const { chromium } = __prestigeInstalledDependency;
let context, page;

function installDrawTrace(expected) {
  const hashes = new WeakMap(), handles = new WeakSet();
  window.__coppermarketForgeDraws = [];
  const proto = WebGL2RenderingContext.prototype, upload = proto.bufferData, drawArrays = proto.drawArrays;
  proto.bufferData = function (target, data, ...args) {
    upload.call(this, target, data, ...args);
    if (target !== this.ARRAY_BUFFER || !(data instanceof Float32Array) || data.byteLength !== expected.vertexBytes) return;
    const buffer = this.getParameter(this.ARRAY_BUFFER_BINDING);
    if (!buffer) return;
    hashes.set(buffer, crypto.subtle.digest('SHA-256', data).then(bytes => Array.from(new Uint8Array(bytes),
      value => value.toString(16).padStart(2, '0')).join('')));
  };
  proto.drawArrays = function (mode, first, count) {
    drawArrays.call(this, mode, first, count);
    if (mode !== this.TRIANGLES || first !== 0 || count !== expected.count) return;
    const program = this.getParameter(this.CURRENT_PROGRAM);
    const position = this.getAttribLocation(program, 'aPos'), material = this.getAttribLocation(program, 'aMat');
    if (position < 0 || material < 0 ||
        this.getVertexAttrib(position, this.VERTEX_ATTRIB_ARRAY_STRIDE) !== 36 ||
        !this.getVertexAttrib(material, this.VERTEX_ATTRIB_ARRAY_ENABLED)) return;
    const buffer = this.getVertexAttrib(position, this.VERTEX_ATTRIB_ARRAY_BUFFER_BINDING);
    if (!buffer || !hashes.has(buffer) || handles.has(buffer)) return;
    handles.add(buffer);
    void hashes.get(buffer).then(hash => {
      if (hash === expected.vertexSha256) window.__coppermarketForgeDraws.push({ hash, count, first });
    });
  };
}
async function launch(offline = false) {
  context = await chromium.launchPersistentContext(profilePath, {
    executablePath: process.env.CHROMIUM_EXECUTABLE_PATH, viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true,
    args: ['--enable-webgl', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  });
  if (offline) await context.setOffline(true);
  page = await context.newPage();
  await Promise.all(context.pages().filter(tab => tab !== page).map(tab => tab.close()));
  page.setDefaultTimeout(150000);
  page.on('pageerror', error => report.errors.push(error.message));
  page.on('crash', () => report.errors.push('Chromium renderer crashed'));
  await page.addInitScript(installDrawTrace, draw);
}
const wait = (predicate, input) => page.waitForFunction(predicate, input).then(handle => handle.jsonValue());
const stopped = async () => assert.rejects(fetch(origin, { signal: AbortSignal.timeout(4000) }),
  error => error.cause?.code === 'ECONNREFUSED');
const ready = () => wait(({ seed, generator }) => {
  const game = window.__mythwroughtTest, profile = game?.fourBiomeProfile();
  return profile?.seed === seed && profile.generator === generator &&
    game.ordinarySettlementStatus()?.saveLease && document.querySelector('#scene').dataset.mobWriter === 'active';
}, identity);
async function boot() {
  const response = await page.goto(url, { waitUntil: 'domcontentloaded' });
  assert.ok(response?.fromServiceWorker());
  assert.equal(digest(await response.body()), seal.assets['./']);
  await ready();
  if (await page.locator('#closeHelp').isVisible()) await page.locator('#closeHelp').tap();
}

async function visitExactForge() {
  const [x, feet, z] = workday.publicCell;
  await page.evaluate(at => window.__mythwroughtTest.teleportCave(...at), [x, Math.ceil(feet), z]);
  await wait(feet => {
    const game = window.__mythwroughtTest, pose = game.m5ObservedPose();
    return pose.onGround && Math.abs(pose.feet - feet) < .045 && game.flightInfo().resident;
  }, feet);
}

async function reviewExtension(write) {
  const result = await page.evaluate(async ({ identity, record, receipts, write, legacyKey, legacy }) => {
    const [{ placeCombinedReviewedExtension, readCombinedVillagePlacementReceipt, inspectCombinedVillagePlacement },
      { openVillagePlacementStage, readVillageExtensionPlacements, readVillageCohortPlacements, villagePlacementReceiptReference },
      { mountainV8Storage }, { readVillagePlacementSave }] = await Promise.all([
      import('/src/civilization/service-placement.mjs'), import('/src/civilization/placement-stage.mjs'),
      import('/src/manual-biomes/mountain-v8-isolated-storage.mjs'), import('/src/civilization/placement-save-repair.mjs'),
    ]);
    const { stage } = openVillagePlacementStage(record, identity);
    const options = { includePack3: Object.hasOwn(stage.before, 'pack3'),
      includeConstructionFence: Object.hasOwn(stage.before, 'constructionFence') };
    const image = () => readVillagePlacementSave(mountainV8Storage(localStorage), identity.seed, options);
    const extensionReference = villagePlacementReceiptReference(identity, receipts[2], 'extension', stage.extension);
    if (write) {
      if (JSON.stringify(image()) !== JSON.stringify(stage.before)) throw Error('Mismatched Coppermarket before-image');
      const candidate = { indexedDB, storage: localStorage, record, scope: identity, extensionReference,
        placementReference: villagePlacementReceiptReference(identity, receipts[0]),
        pavingReference: villagePlacementReceiptReference(identity, receipts[1], 'road') };
      const denied = await placeCombinedReviewedExtension({ ...candidate, verifyWriteAuthority: () => false });
      if (denied.ok || JSON.stringify(image()) !== JSON.stringify(stage.before)) throw Error('Denied write changed Coppermarket');
      const accepted = await placeCombinedReviewedExtension({ ...candidate, verifyWriteAuthority: proposed =>
        proposed.isolated && proposed.seed === identity.seed && proposed.generator === identity.generator });
      if (!accepted.ok || accepted.receipt.revision !== 3) throw Error('Exact Coppermarket extension refused: ' + accepted.state);
    }
    const base = await inspectCombinedVillagePlacement({ indexedDB, identity, includePaving: true, isCurrent: () => true });
    const latest = await readCombinedVillagePlacementReceipt({ indexedDB, reference: extensionReference, isCurrent: () => true });
    if (!latest?.replayed) throw Error('Coppermarket extension could not reopen');
    const recent = image();
    for (const [owner, bytes] of Object.entries(recent)) {
      if (bytes[0] !== stage.staged[owner][0]) throw Error('Coppermarket primary differs: ' + owner);
    }
    if (localStorage.getItem(legacyKey) !== legacy) throw Error('Independent historical save changed');
    return { reference: extensionReference, old: [base.placementSha256, base.pavedStageSha256],
      revisions: [base.receipt.revision, base.paving.revision, latest.receipt.revision],
      before: readVillageCohortPlacements(base.receipt.request.evidence, base.receipt.outcome),
      after: readVillageExtensionPlacements(extensionReference, latest.receipt.outcome),
      primary: Object.fromEntries(Object.entries(recent).map(([owner, bytes]) => [owner, bytes[0]])) };
  }, { identity, record, receipts, write, legacyKey, legacy });
  assert.deepEqual(result.old, receipts.slice(0, 2));
  assert.deepEqual(result.revisions, [1, 2, 3]);
  assert.equal(result.before.length, 12);
  assert.deepEqual(result.after, [...result.before, plot]);
  result.primary = Object.fromEntries(Object.entries(result.primary).map(([key, bytes]) => [key, digest(bytes ?? '')]));
  return result;
}

async function capture(label, aim) {
  await aimStockVoxel(page, aim);
  await wait(() => {
    const { pendingChunks } = document.querySelector('#scene').dataset;
    return pendingChunks === '0' && window.__coppermarketForgeDraws?.length > 0;
  });
  const metrics = await page.evaluate(() => {
    const game = window.__mythwroughtTest, { glError, contextLost } = game.mobAcceptanceSnapshot();
    return { glError, contextLost, faults: game.gpuUploadFaults(), pose: game.m5ObservedPose(), draws: window.__coppermarketForgeDraws };
  });
  assert.deepEqual([metrics.glError, metrics.contextLost, metrics.faults], [0, false, []]);
  assert.ok(metrics.pose.onGround && !metrics.pose.creative);
  const filename = label + '.png';
  const bytes = await page.screenshot({ path: join(evidencePath, filename) });
  report.visuals.push({ filename, sha256: digest(bytes), metrics });
}

const workerId = identity.site + ':blacksmith';
async function workerDiagnostics() {
  return page.evaluate(async ({ identity, workerId, plot }) => {
    const game = window.__mythwroughtTest;
    const [{ openGameplayTransactions }, { mountainV8DatabaseFactory, mountainV8Storage },
      { villagePlacementSiteWorldId }, { openOrdinaryDesertProduction }] = await Promise.all([
      import('/src/age-of-integration/gameplay-transactions.mjs'), import('/src/manual-biomes/mountain-v8-isolated-storage.mjs'),
      import('/src/civilization/placement-stage.mjs'), import('/src/civilization/ordinary-desert-production.mjs'),
    ]);
    const citizenScope = { worldId: villagePlacementSiteWorldId(identity), profileId: identity.generator, generation: 'civ-desert-blacksmith' };
    const owner = await openGameplayTransactions({ indexedDB: mountainV8DatabaseFactory(indexedDB), scope: citizenScope,
      readContext: () => ({ ...citizenScope, actorId: 'civ-builder', mode: 'survival', active: true, writable: true }),
      existingOnly: true, canInitialize: () => false, initialState: '{}', validateState: () => true, plan: () => null });
    const registration = await (async () => {
      if (!owner) return null;
      try { return await owner.snapshot(); }
      finally { owner.close(); }
    })();
    const { catalog } = await openOrdinaryDesertProduction();
    const bp = await catalog.inspectBlueprint(plot.canonicalId, plot.sourceVersion);
    const storage = mountainV8Storage(localStorage);
    const savedSchedule = storage.getItem('mythwrought-civ-' + workerId + '-workday-v1:' + identity.seed);
    const { renderedFrames, pendingChunks, mobWriter } = document.querySelector('#scene').dataset;
    return { worker: game.ordinaryVillageWorkday('blacksmith', identity.site), pose: game.m5ObservedPose(),
      catalogueSource: bp?.id ?? null, mobWriter, renderedFrames, pendingChunks, savedSchedule, registration,
      runtime: game.mobAcceptanceSnapshot(), settlement: game.ordinarySettlementStatus() };
  }, { identity, workerId, plot });
}
const worker = (cold, minimumCycles = 1, timeout = 150000) => page.waitForFunction(({ identity, workerId, cold, minimumCycles }) => {
  const row = window.__mythwroughtTest.ordinaryVillageWorkday('blacksmith', identity.site);
  if (row?.id !== workerId || row.registrationRevision !== 1 || row.placementRevision !== 3 ||
      !row.actor?.grounded || row.completedCycles < minimumCycles) return false;
  return (cold ? row.restored : row.intent === 'work-at-anvil') && row;
}, { identity, workerId, cold, minimumCycles }, { timeout }).then(handle => handle.jsonValue());

async function readEconomy() {
  return page.evaluate(async ({ identity, workerId }) => {
    const [{ openGameplayTransactions }, { mountainV8DatabaseFactory, mountainV8Storage },
      { combinedVillagePlacementScope }, { saveFingerprint }] = await Promise.all([
      import('/src/age-of-integration/gameplay-transactions.mjs'), import('/src/manual-biomes/mountain-v8-isolated-storage.mjs'),
      import('/src/civilization/service-placement.mjs'), import('/src/persistence.mjs'),
    ]);
    const scope = combinedVillagePlacementScope(identity);
    const owner = await openGameplayTransactions({ indexedDB: mountainV8DatabaseFactory(indexedDB), scope,
      readContext: () => ({ ...scope, actorId: 'civ-builder', mode: 'survival', active: true, writable: true }),
      existingOnly: true, canInitialize: () => false, initialState: '{}', validateState: () => true, plan: () => null });
    if (!owner) throw Error('Missing canonical shared economy');
    try {
      const result = await owner.snapshot();
      if (!result.ok) throw Error('Coppermarket economy could not be read: ' + result.reason);
      const raw = mountainV8Storage(localStorage).getItem('mythwrought-civ-' + workerId + '-workday-v1:' + identity.seed);
      const row = JSON.parse(raw);
      if (saveFingerprint(row.payload) !== row.checksum) throw Error('Forge workday checksum differs');
      return { economy: result.raw, schedule: JSON.parse(row.payload) };
    } finally { owner.close(); }
  }, { identity, workerId });
}
const item = 'artifice:material:flint-flake';
const account = ({ merchantOffer, merchantAccount, additionalMerchants }) => merchantOffer.terms.merchantId === plot.canonicalId ?
  merchantAccount : additionalMerchants?.find(row => row.binding.terms.merchantId === plot.canonicalId)?.account;

try {
  await Promise.race([once(host.stdout, 'data'), once(host, 'exit').then(() => { throw Error('Private preview failed'); })]);
  await launch();
  await phase('Install exact receiver worker and commit the signed Town extension');
  const blank = origin + 'native-stage-start';
  await page.route(blank, route => route.fulfill({ contentType: 'text/html', body: '<!doctype html>' }));
  await page.goto(blank);
  await page.unroute(blank);
  assert.equal(await page.evaluate(async ({ legacyKey, legacy }) => {
    localStorage.setItem(legacyKey, legacy);
    const { ensureM5OfflineCache } = await import('/src/manual-biomes/m5-offline-registration.mjs');
    return (await ensureM5OfflineCache()).supported;
  }, { legacyKey, legacy }), true);
  await wait(() => Boolean(navigator.serviceWorker.controller));
  await context.setOffline(true);
  assert.ok(await recoverScopedSettlementFixture(page, { identity, placement, paving, expected: receipts.slice(0, 2), name: 'Coppermarket' }));
  report.installation = await reviewExtension(true);
  await context.close();
  context = null;
  const closed = once(host, 'exit');
  host.kill();
  await closed;
  await stopped();

  await launch(true);
  await boot();
  assert.deepEqual(await reviewExtension(false), report.installation);
  if (priorEvidence) {
    await visitExactForge();
    report.workdayStart = await workerDiagnostics();
    await phase('Resumed at the exact grounded forge visitor stance after authenticating the prior approach');
    assert.equal(report.workdayStart.catalogueSource, plot.canonicalId);
    assert.equal(report.workdayStart.registration?.ok, true);
  } else {
    const roadEnd = native.route.at(-1);
    await page.evaluate(point => window.__mythwroughtTest.teleportCave(...point), roadEnd);
    await wait(() => window.__mythwroughtTest.m5ObservedPose()?.onGround && window.__mythwroughtTest.flightInfo().resident);
    await walkStockStop(page, [4160.5, 12, 1194.5]);
    await capture('grounded-approach-and-original-forge', [4160, 18, 1189]);
    for (const [x, y, z] of native.approaches[0].toReversed().slice(1)) await walkStockStop(page, [x + .5, y, z + .5]);
    for (const z of [1189, 1188, 1187, 1186, 1185]) await walkStockStop(page, [4160.5, 15.5, z + .5]);
    for (const x of [4161, 4162, 4163, 4164, 4165]) await walkStockStop(page, [x + .5, 15.5, 1185.5]);
  }
  await aimStockVoxel(page, [workday.publicCell[0], Math.floor(workday.publicCell[1]) - 1, workday.publicCell[2]]);
  report.firstAnvil = await worker(false, 0);
  assert.ok(Math.hypot(...report.firstAnvil.actor.position.map((value, axis) => value - workday.route.at(-1)[axis])) < .18);
  await phase('Verified the real grounded first anvil visit before completed delivery');
  // Hosted rendering accumulated only 507 frames in 151 seconds during the
  // prior proof. Observe the remaining physical return, rests and next anvil
  // visit at the unchanged schedule before requiring delivered stock.
  report.workAtAnvil = await worker(false, 1, 260000).catch(async error => {
    report.workdayEnd = await workerDiagnostics().catch(failure => ({ error: String(failure) }));
    throw error;
  });
  assert.ok(Math.hypot(...report.workAtAnvil.actor.position.map((value, axis) => value - workday.route.at(-1)[axis])) < .18);
  await capture('anvil-and-staffed-forge-interior', workday.anvil);
  await capture('original-open-flue', workday.hearth);
  await phase('Verified original work-at-anvil and exact live terrain draw');

  await page.getByRole('button', { name: 'Trade', exact: true }).tap();
  const trade = page.getByRole('dialog', { name: 'Trade at Desert Blacksmith', exact: true });
  await trade.getByRole('article').filter({ hasText: 'Buy Flint Flake' }).getByRole('button', { name: 'Review offer' }).tap();
  await trade.getByText('120 coins — confirm to trade.', { exact: true }).waitFor();
  report.beforeTrade = await readEconomy();
  await trade.getByRole('button', { name: 'Confirm trade' }).tap();
  await trade.getByText('Trade confirmed.', { exact: true }).waitFor();
  await trade.getByRole('button', { name: 'Close', exact: true }).tap();

  await phase('Paid Flint Flake through stock Trade and requested normal Settings Save');
  await page.locator('#menu').tap();
  if (await page.locator('#advancedMenu').getAttribute('open') === null) await page.locator('#advancedMenu summary').first().tap();
  await page.locator('#save').tap();
  await page.getByText('World edits verified and saved', { exact: true }).waitFor();
  report.saved = await readEconomy();
  await phase('Normal Settings Save verified paid owner bytes');
  const ledger = JSON.parse(report.saved.economy), before = JSON.parse(JSON.parse(report.beforeTrade.economy).state);
  const after = JSON.parse(ledger.state), { inventory, merchantAccount } = after;
  const restocked = ledger.receipts.filter(row => row.request.source === 'civ:commerce:restock')
    .map(row => JSON.parse(row.outcome)).find(row => row.merchantId === plot.canonicalId);
  assert.deepEqual([restocked.itemId, restocked.recipeId, restocked.quantity, restocked.consumed],
    [item, 'artifice:recipe:flint-flake', restocked.cycle * 2,
      [{ itemId: 'artifice:material:flint-shard', quantity: restocked.cycle }]]);
  assert.equal(merchantAccount.wallet, before.merchantAccount.wallet - 120);
  assert.equal(account(after).funds, account(before).funds + 120);
  assert.equal(account(after).stock, account(before).stock - 1);
  assert.equal(inventory.stock[item], (before.inventory?.stock?.[item] ?? 0) + 1);
  assert.equal(report.saved.schedule.placement, native.digest);
  report.savedReceipts = await reviewExtension(false);
  await context.close();

  await stopped();
  await launch(true);
  await page.addInitScript(key => { window.__forgeSavedSchedule = localStorage.getItem(key); },
    V8_STORAGE_PREFIX + 'mythwrought-civ-' + workerId + '-workday-v1:' + identity.seed);
  await boot();
  const coldBeforeFrames = JSON.parse(await page.evaluate(() => window.__forgeSavedSchedule));
  assert.deepEqual(JSON.parse(coldBeforeFrames.payload), report.saved.schedule);
  report.coldExactSchedule = coldBeforeFrames;
  report.cold = await readEconomy();
  assert.equal(report.cold.economy, report.saved.economy);
  assert.deepEqual(await reviewExtension(false), report.savedReceipts);
  // Resume boots at the current world spawn. Enter the already verified service
  // area to check the restored worker after proving exact persisted bytes.
  await visitExactForge();
  await phase('Read identical paid bytes and remounted the forge offline');
  report.coldWorkday = await worker(true);
  assert.equal(report.cold.schedule.placement, native.digest);
  assert.ok(report.cold.schedule.movement.completedCycles >= report.saved.schedule.movement.completedCycles);
  await stopped();
  assert.deepEqual(report.errors, []);
  await phase('Verified paid owner bytes and signed staffing in independent stopped-origin Chromium');
} catch (error) {
  report.failure = String(error.stack ?? error);
  await phase('Stopped at the first unmet gate');
  throw error;
} finally {
  await context?.close();
  if (host.exitCode === null && host.signalCode === null) host.kill();
}
