import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, readdir, rename, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { groundShape } from '../src/block-packs/pack-2/ground.mjs';
import { decodeManual14ExpandedDocument, encodeManual14ConstructionFence } from '../src/builder-assets/manual14-expanded-documents.mjs';
import { openVillagePlacementStage, villagePlacementReceiptReference } from '../src/civilization/placement-stage.mjs';
import { V8_STORAGE_PREFIX } from '../src/manual-biomes/mountain-v8-isolated-storage.mjs';
import { authoredTerrainSlotKey, authoredTerrainSlotRecord } from '../src/persistence.mjs';
import { worldSlotKey } from '../src/seeds.mjs';
import { openManual14CityTownReceipts } from '../tools/civilization/inspect-manual14-city-town-receipts.mjs';
import { walkStockStopBatch } from './helpers/aetherwilds-stock-walk.mjs';

const [output, mode, priorPath, placedPath, ...extra] = process.argv.slice(2);
const preflight = mode === '--preflight';
const stockEdit = mode === '--stock-edit';
const resumeEdit = mode === '--resume-edit';
const resumeMine = mode === '--resume-mine';
const missingFence = mode === '--missing-fence';
const continuation = resumeEdit || resumeMine || missingFence;
assert.ok(output && !extra.length && (mode === undefined || preflight || stockEdit || continuation) &&
  Boolean(priorPath) === continuation && Boolean(placedPath) === resumeMine);
const { VEILREACH_ORIGIN: origin, CIV_CITY_TOWN_V2_PROFILE: profile, CIV_CITY_TOWN_V2_RELEASE: release,
  CIV_CITY_TOWN_V2_MANIFEST_SHA256: manifest, CIV_CITY_TOWN_V2_ORIGINAL_PROFILE: originalProfile,
  CHROMIUM_EXECUTABLE_PATH: executablePath } = process.env;
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const receipt = await openManual14CityTownReceipts();
const { seed, generator, totalFinalOwnerRows } = receipt.report;
const identity = { seed, generator };
const [cityInput, townInput] = receipt.sources;
const plans = [
  { input: cityInput, road: Array.from({ length: 5 }, (_, i) => [10309 + i, 6, -948]),
    manualAt: [10309, 10, -952], roofAt: [10309, 18, -952] },
  { input: townInput, road: Array.from({ length: 5 }, (_, i) => [-1189, 8, -1188 + i]),
    manualAt: [-1191, 14, -1188] },
];
const scopes = plans.map(({ input, road, manualAt, roofAt }) => {
  const scope = { ...identity, site: input.site };
  const { stage } = openVillagePlacementStage(input.record, scope);
  const paving = new Map(stage.road.map(row => [row.at.join(','), row]));
  const stops = road.map(at => {
    const { state } = paving.get(at.join(','));
    assert.equal(state.id, 71);
    const top = Math.max(...groundShape(state.id, state.rotation).boxes.map(box => box[4]));
    return { at, state, pose: [at[0] + .5, at[1] + top, at[2] + .5] };
  });
  const manual = JSON.parse(stage.staged.manual14[0]).entries.find(row => row.at.join(',') === manualAt.join(','));
  assert.ok(manual);
  const roof = roofAt && JSON.parse(stage.staged.pack3[0]).entries.find(row => row.at.join(',') === roofAt.join(','));
  if (roofAt) assert.ok(roof);
  const roofBytesSha256 = roof && sha(stage.staged.pack3[0]);
  return { scope, stops, manual, roof, roofBytesSha256, plots: stage.plots.length, expectedPlots: stage.plots,
    placementSha256: input.placementSha256, pavingSha256: input.roadSha256, sha256: input.sha256,
    references: [villagePlacementReceiptReference(scope, input.placementSha256, 'placement'),
      villagePlacementReceiptReference(scope, input.roadSha256, 'road')] };
});
assert.deepEqual(scopes.map(scope => scope.plots), [20, 14]);
const expectedRoof = scopes[0].roof;
const editSupport = scopes[1].stops[2].at;
const editCell = [editSupport[0], editSupport[1] + 1, editSupport[2]];
const before = { ...receipt.before[0], constructionFence: [null] };
const priorRaw = continuation && await readFile(priorPath);
const prior = priorRaw && JSON.parse(priorRaw);
const placedRaw = resumeMine && await readFile(placedPath);
const priorPlace = placedRaw && JSON.parse(placedRaw);
if (prior) {
  assert.deepEqual([prior.identity, prior.immutable?.release, prior.immutable?.manifest, prior.stage, prior.errors,
    prior.sunford.walked.completed.length, prior.town.walked.completed.length, prior.cold, prior.stockEdit],
  [identity, release, manifest, 'stock joint reviewed construction, scoped paved walks and separate cold worker verified',
    [], 4, 4, prior.first, undefined]);
}
if (priorPlace) {
  assert.deepEqual([priorPlace.firstPassingRunSha256, priorPlace.immutable, priorPlace.continuation,
    priorPlace.stockEdit.manualRevision, priorPlace.stockEdit.pack3, priorPlace.stockEdit.cell],
  [sha(priorRaw), prior.immutable, '--resume-edit', prior.cold.manualRevision + 1, prior.cold.pack3, editCell]);
}
const report = { identity, scopes: scopes.map(({ expectedPlots, ...scope }) => scope), expectedOwners: totalFinalOwnerRows,
  ...(prior && { firstPassingRunSha256: sha(priorRaw), continuation: mode }),
  ...(priorPlace && { priorPlaceRunSha256: sha(placedRaw) }),
  stage: 'exact receipt and paving inputs verified', pendingCanonicalReview: true, errors: [] };
await writeFile(output, JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
if (preflight) process.exit(0);

assert.match(origin, /^http:\/\/127\.0\.0\.1:\d+\/$/);
assert.ok(profile && release && /^[a-f0-9]{64}$/.test(manifest));
const fresh = await readdir(profile).catch(error => {
  if (error.code === 'ENOENT') return [];
  throw error;
});
if (continuation) {
  assert.ok(originalProfile && resolve(profile) !== resolve(originalProfile) && fresh.includes('Local State'),
    'Provide an independent closed copy of the proven profile');
} else assert.deepEqual(fresh, [], 'Use a new isolated profile for this first stock attempt');
const get = async path => {
  const response = await fetch(new URL(path, origin), { signal: AbortSignal.timeout(15000) });
  assert.equal(response.status, 200, path);
  return Buffer.from(await response.arrayBuffer());
};
const [html, bytes] = await Promise.all([get('index.html'), get('nonblock-stage-assets.json')]);
assert.ok(html.toString().includes('content="' + release + '"'));
assert.equal(sha(bytes), manifest);
report.immutable = { release, manifest, assets: Object.keys(JSON.parse(bytes).assets).length };

const historical = { key: worldSlotKey(179), bytes: JSON.stringify({ schema: 1, seed: 179, edits: [[42, 64, -42, 3]] }) };
const roofDigest = scopes[0].roofBytesSha256;
const save = async () => {
  await writeFile(output + '.writing', JSON.stringify(report, null, 2) + '\n');
  await rename(output + '.writing', output);
};
const { chromium } = createRequire(import.meta.url)('playwright');
const browserOptions = { executablePath, viewport: { width: 844, height: 414 }, isMobile: true, hasTouch: true };
const timeout = { timeout: 180000, polling: 200 };
const begin = performance.now();
let context, page;
async function launch(offline) {
  context = await chromium.launchPersistentContext(profile, browserOptions);
  page = await context.newPage();
  for (const tab of context.pages()) if (tab !== page) await tab.close();
  page.on('pageerror', error => report.errors.push(error.message));
  page.on('crash', () => report.errors.push('Browser renderer crashed'));
  if (offline) await context.setOffline(true);
}
async function boot(mode, expectedManual = 2135) {
  const response = await page.goto(new URL('?alpha-preview&civ-city-town-v2=' + mode, origin).href, { waitUntil: 'domcontentloaded' });
  assert.equal(response?.fromServiceWorker(), true);
  assert.equal(await page.locator('meta[name="mythwrought-release"]').getAttribute('content'), release);
  await page.waitForFunction(({ seed, generator, expectedManual }) => {
    const game = window.__mythwroughtTest, profile = game?.fourBiomeProfile();
    return profile?.seed === seed && profile.generator === generator && game.ordinarySettlementStatus()?.saveLease &&
      navigator.serviceWorker.controller && Number(document.querySelector('#scene').dataset.manual14PhysicalCount) === expectedManual;
  }, { ...identity, expectedManual }, timeout);
}
async function capture() {
  return page.evaluate(async ({ identity, scopes, historical }) => {
    const [saves, service, storage, owner] = await Promise.all([
      import('/src/civilization/placement-save-repair.mjs'), import('/src/civilization/service-placement.mjs'),
      import('/src/manual-biomes/mountain-v8-isolated-storage.mjs'), import('/src/civilization/placement-owner.mjs'),
    ]);
    const local = storage.mountainV8Storage(localStorage);
    const image = saves.readVillagePlacementSave(local, identity.seed, { includePack3: true, includeConstructionFence: true });
    const receipts = [];
    for (const { references } of scopes) {
      const chain = [];
      for (const reference of references) {
        const result = await service.readCombinedVillagePlacementReceipt({ indexedDB, reference, isCurrent: () => true });
        chain.push(result?.ok ? result.receipt : null);
      }
      receipts.push(chain);
    }
    return { image, receipts, historical: localStorage.getItem(historical.key), offline: !navigator.onLine,
      reservation: local.getItem(owner.reviewedSettlementReservationKey(identity.seed)) };
  }, { identity, scopes: scopes.map(({ references }) => ({ references })), historical });
}
function checkReady(state, count, offline = true) {
  const { image, receipts } = state;
  assert.equal(state.historical, historical.bytes);
  assert.equal(state.reservation, null);
  assert.equal(state.offline, offline);
  assert.ok(image.constructionFence[0]);
  assert.deepEqual(JSON.parse(image.base[0]), { schema: 1, seed, edits: [] });
  assert.equal(JSON.parse(image.pack2[0]).cells.length, totalFinalOwnerRows.pack2);
  assert.equal(JSON.parse(image.pack5[0]).entries.length, totalFinalOwnerRows.pack5);
  assert.equal(sha(image.pack3[0]), roofDigest);
  const manual = decodeManual14ExpandedDocument(image.manual14[0], identity);
  assert.equal(manual.pages.reduce((sum, entry) => sum + entry.changes.filter(change => change.row !== null).length, 0), count);
  for (const [index, chain] of receipts.entries()) {
    assert.deepEqual(chain.map(item => item?.revision), [1, 2]);
    assert.deepEqual(chain.map(item => item.request.evidence), scopes[index].references);
    assert.deepEqual(JSON.parse(chain[0].outcome).placements, scopes[index].expectedPlots);
  }
  return { manualRevision: manual.revision, base: sha(image.base[0]), pack2: sha(image.pack2[0]),
    manual14: sha(image.manual14[0]), manual14Previous: sha(image.manual14[1]), pack3: sha(image.pack3[0]),
    pack5: sha(image.pack5[0]), fence: sha(image.constructionFence[0]), receipts: scopes.map(scope => scope.references) };
}
async function visit(scope, walk = true) {
  if (await page.locator('#closeHelp').isVisible()) await page.locator('#closeHelp').tap();
  const { stops, manual } = scope;
  const [x, y, z] = stops[0].at;
  await page.evaluate(({ start, look }) => {
    const game = window.__mythwroughtTest;
    game.teleportCave(...start);
    game.aimAtStagedPoint(look[0] + .5, look[1] + .5, look[2] + .5);
  }, { start: [x, y + 1, z], look: scope.roof?.at ?? manual.at });
  await page.waitForFunction(({ expected, roof }) => {
    const game = window.__mythwroughtTest, scene = document.querySelector('#scene'), live = game.manual14Block(...expected.at);
    const p = game.m5ObservedPose(), roofCell = game.pack3Block(...roof.at);
    return p.onGround && !p.creative && game.flightInfo().resident && game.flightInfo().bodyClear &&
      scene.dataset.chunkCenter.startsWith([Math.floor(p.x / 16), Math.floor(p.z / 16)].join(',')) &&
      Number(scene.dataset.manual14MeshVertices) > 0 && Number(scene.dataset.renderedMeshVertices) > 0 &&
      Number(scene.dataset.pack3PhysicalCount) === 583 && live?.numericId === expected.numericId &&
      live.orientation === expected.orientation && roofCell?.asset === roof.asset && roofCell.yaw === roof.orientation;
  }, { expected: manual, roof: expectedRoof }, timeout);
  const live = await page.evaluate(({ stops, roof }) => {
    const game = window.__mythwroughtTest, scene = document.querySelector('#scene'), gpu = game.mobAcceptanceSnapshot();
    const row = game.pack3Block(...roof.at);
    return { pose: game.m5ObservedPose(), pavers: stops.map(stop => game.block(...stop.at)),
      actualRoof: { asset: row.asset, yaw: row.yaw, authoredRoof: row.authoredRoof },
      chunkCenter: scene.dataset.chunkCenter, frames: Number(scene.dataset.renderedFrames),
      manualRenderVertices: Number(scene.dataset.manual14MeshVertices), worldRenderVertices: Number(scene.dataset.renderedMeshVertices),
      uploads: game.gpuUploadFaults(), glError: gpu.glError, contextLost: gpu.contextLost };
  }, { stops, roof: expectedRoof });
  assert.deepEqual(live.pavers, stops.map(stop => stop.state.id));
  assert.deepEqual(live.actualRoof, { asset: expectedRoof.asset, yaw: expectedRoof.orientation, authoredRoof: true });
  assert.deepEqual([live.uploads, live.glError, live.contextLost], [[], 0, false]);
  const walked = walk ? await walkStockStopBatch(page, stops.slice(1).map(stop => stop.pose)) : null;
  if (walked) assert.equal(walked.completed.length, stops.length - 1, JSON.stringify(walked));
  return { placedTestPose: true, live, walked };
}

function sameOutsideManual(a, b) {
  for (const owner of Object.keys(a.image).filter(owner => owner !== 'manual14')) {
    assert.deepEqual(b.image[owner], a.image[owner]);
  }
  assert.deepEqual([b.receipts, b.historical, b.reservation], [a.receipts, a.historical, a.reservation]);
}

async function placeStockCell(before) {
  report.stage = 'stock place a removable Manual 1/4 test cell above a signed Town paver';
  await save();
  const [x, y, z] = editSupport;
  const cell = editCell, support = editSupport;
  await page.locator('#menu').tap();
  if (await page.locator('#advancedMenu').getAttribute('open') === null) await page.locator('#advancedMenu summary').tap();
  await page.locator('#manual14Select').selectOption('10');
  if (await page.locator('#closeHelp').isVisible()) await page.locator('#closeHelp').tap();
  await page.evaluate(({ x, y, z }) => window.__mythwroughtTest.aimAtStagedPoint(x + .5, y + .88, z + .5), { x, y, z });
  await page.waitForFunction(({ support, cell }) => window.__mythwroughtTest.block(...cell) === 0 &&
    document.querySelector('#scene').dataset.targetBlock === support.join(','), { support, cell }, timeout);
  await page.locator('#place').tap();
  await page.waitForFunction(cell => window.__mythwroughtTest.block(...cell) === 10, cell, timeout);
  const after = await capture();
  const changed = decodeManual14ExpandedDocument(after.image.manual14[0], identity);
  const added = changed.pages.flatMap(entry => entry.changes).find(change => change.at.join(',') === cell.join(','));
  assert.deepEqual(added, { at: cell, row: { asset: 'pack1:002', numericId: 10, at: cell, orientation: 0, variant: 'lower' } });
  assert.equal(after.image.manual14[1], before.image.manual14[0]);
  assert.equal(changed.revision, decodeManual14ExpandedDocument(before.image.manual14[0], identity).revision + 1);
  sameOutsideManual(before, after);
  report.stockEdit = { cell, ...checkReady(after, 2136) };
  return { cell, after };
}

async function reopen(mode, expectedManual) {
  await context.close();
  context = null;
  await launch(true);
  await boot(mode, expectedManual);
  return capture();
}

async function runEditResume() {
  report.stage = 'disconnected reopen of the cloned untouched stock proof';
  await save();
  await launch(true);
  await boot('edit-before');
  const pristine = await capture();
  assert.deepEqual(checkReady(pristine, 2135), prior.cold);
  report.actionApproach = await visit(scopes[1], false);
  const { cell, after: placed } = await placeStockCell(pristine);
  report.stage = 'separate worker cold recovery reads the new exact owned cell';
  await save();
  const placedCold = await reopen('edit-placed-cold', 2136);
  assert.deepEqual(placedCold, placed);
  report.placedCold = checkReady(placedCold, 2136);
  assert.equal(await page.evaluate(cell => window.__mythwroughtTest.block(...cell), cell), 10);

  await mineStockCell(cell, placed);
}

async function runMineResume() {
  const { cell, ...expected } = priorPlace.stockEdit;
  report.stage = 'separate worker cold recovery verifies the already committed stock Place';
  await save();
  await launch(true);
  await boot('edit-already-placed', 2136);
  const placed = await capture();
  report.placedCold = checkReady(placed, 2136);
  assert.deepEqual(report.placedCold, expected);
  assert.equal(await page.evaluate(cell => window.__mythwroughtTest.block(...cell), cell), 10);
  await mineStockCell(cell, placed);
}

async function mineStockCell(cell, placed) {
  report.stage = 'stock Mine removes only the new auxiliary Manual 1/4 cell';
  await save();
  await visit(scopes[1], false);
  await page.evaluate(([x, y, z]) => window.__mythwroughtTest.aimAtStagedPoint(x + .5, y + .55, z + .5), cell);
  await page.waitForFunction(cell => window.__mythwroughtTest.block(...cell) === 10 &&
    document.querySelector('#scene').dataset.targetBlock === cell.join(','), cell, timeout);
  await page.locator('#dig').tap();
  await page.waitForFunction(cell => window.__mythwroughtTest.block(...cell) === 0, cell, timeout);
  const mined = await capture();
  const final = decodeManual14ExpandedDocument(mined.image.manual14[0], identity);
  const original = decodeManual14ExpandedDocument(placed.image.manual14[1], identity);
  assert.equal(mined.image.manual14[1], placed.image.manual14[0]);
  assert.equal(final.revision, original.revision + 2);
  assert.deepEqual([final.pages, final.sources], [original.pages, original.sources]);
  sameOutsideManual(placed, mined);
  report.mined = checkReady(mined, 2135);
  report.stage = 'separate worker cold recovery reads the exact Mine outcome';
  await save();
  const minedCold = await reopen('edit-mined-cold');
  assert.deepEqual(minedCold, mined);
  assert.equal(await page.evaluate(cell => window.__mythwroughtTest.block(...cell), cell), 0);
  report.minedCold = checkReady(minedCold, 2135);
  assert.deepEqual(report.errors, []);
  report.stage = 'stock Place, Mine and both exact offline recoveries verified on the independent clone';
}

async function runMissingFence() {
  report.stage = 'remove only the construction fence from a separate closed profile copy';
  await save();
  const sites = Object.freeze(receipt.sources.map(({ site, sha256 }) => ({ site, sha256 })));
  const descriptor = authoredTerrainSlotRecord(Object.freeze({ ...identity, version: 1, sites }));
  const fence = encodeManual14ConstructionFence(identity, descriptor);
  assert.equal(sha(fence), prior.cold.fence);
  await launch(true);
  await page.addInitScript(({ siteOrigin, key, expected }) => {
    if (window !== window.top || location.origin !== siteOrigin) return;
    const original = localStorage.getItem(key);
    if (original === expected) localStorage.removeItem(key);
    window.__jointCityTownFenceObservation = { originalMatched: original === expected, removed: localStorage.getItem(key) === null };
  }, { siteOrigin: new URL(origin).origin, key: V8_STORAGE_PREFIX + authoredTerrainSlotKey(seed), expected: fence });
  report.stage = 'stock offline startup refuses the missing construction fence';
  await save();
  const response = await page.goto(new URL('?alpha-preview&civ-city-town-v2=missing-fence', origin).href, { waitUntil: 'domcontentloaded' });
  assert.equal(response?.fromServiceWorker(), true);
  await page.waitForFunction(() => document.querySelector('#notice')?.textContent.includes(
    'World requires its verified expanded construction fence'), null, timeout);
  assert.deepEqual(await page.evaluate(() => window.__jointCityTownFenceObservation), { originalMatched: true, removed: true });
  const rejected = await capture();
  assert.deepEqual(rejected.image.constructionFence, [null]);
  const verified = checkReady({ ...rejected, image: { ...rejected.image, constructionFence: [fence] } }, 2135);
  assert.deepEqual(verified, prior.cold);
  report.notice = await page.locator('#notice').textContent();
  report.refused = { offline: true, serviceWorker: true, survivingOwnerHashes: prior.cold,
    originalReceiptsUnchanged: true, historicalSchema1Unchanged: true };
  assert.deepEqual(report.errors, []);
  report.stage = 'stock missing-fence refusal preserved all other exact owners and receipts in the clone';
}

async function runFirst() {
  report.stage = 'verify exact private source pins and seed only the pristine before-image';
  await save();
  await launch(false);
  const setupUrl = new URL('__city_town_v2_before', origin).href;
  await context.route(setupUrl, route => route.fulfill({ contentType: 'text/html', body: '<title>Private initial save preparation</title>' }));
  await page.goto(setupUrl);
  report.preBoot = await page.evaluate(async ({ identity, scopes, before, historical }) => {
    const [{ reviewedAuthoredReceiptPins, reviewedAuthoredReservationValue }, { reserveNewReviewedSettlement },
      { reviewedSettlementReservationKey }, { readVillagePlacementSave, villagePlacementSaveKeys },
      { mountainV8Storage, setMountainV8Active }, { SELECTED_SEED_KEY }, { ensureM5OfflineCache }] = await Promise.all([
      import('/src/civilization/reviewed-authored-source.mjs'), import('/src/civilization/reviewed-settlement-startup.mjs'),
      import('/src/civilization/placement-owner.mjs'), import('/src/civilization/placement-save-repair.mjs'),
      import('/src/manual-biomes/mountain-v8-isolated-storage.mjs'), import('/src/seeds.mjs'),
      import('/src/manual-biomes/m5-offline-registration.mjs'),
    ]);
    const { seed, generator } = identity;
    const reservation = reviewedAuthoredReservationValue(seed, generator, 1);
    const pins = reviewedAuthoredReceiptPins(seed, generator, 1);
    const compare = rows => JSON.stringify(rows.map(row => [row.site, row.placementSha256, row.roadSha256 ?? row.sha256, row.sha256]).sort());
    if (!reservation || !pins || compare(pins) !== compare(scopes)) throw Error('Private installed review source differs from both original pins');
    const options = { includeConstructionFence: true, includePack3: true };
    const local = mountainV8Storage(localStorage);
    if ((await indexedDB.databases()).length) throw Error('The fresh profile already contains receipt storage');
    localStorage.setItem(historical.key, historical.bytes);
    for (const [owner, keys] of Object.entries(villagePlacementSaveKeys(seed, options))) {
      for (const [index, key] of keys.entries()) if (before[owner][index] !== null) local.setItem(key, before[owner][index]);
    }
    const readback = readVillagePlacementSave(local, seed, options);
    if (Object.keys(before).some(owner => JSON.stringify(before[owner]) !== JSON.stringify(readback[owner])))
      throw Error('Exact pristine source before-image did not read back');
    reserveNewReviewedSettlement(local, seed, generator, 1);
    if (local.getItem(reviewedSettlementReservationKey(seed)) !== reservation) throw Error('Stock reservation failed');
    setMountainV8Active(localStorage, true);
    local.setItem(SELECTED_SEED_KEY, String(seed));
    if (!(await ensureM5OfflineCache()).supported) throw Error('Worker install unavailable');
    return { reservation, beforeOwners: Object.keys(readback), initialIndexedDBEmpty: true };
  }, { identity, scopes: scopes.map(({ scope, placementSha256, pavingSha256, sha256 }) => ({
    site: scope.site, placementSha256, roadSha256: pavingSha256, sha256 })), before, historical });
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller), null, timeout);
  await context.unroute(setupUrl);
  await context.setOffline(true);
  report.stage = 'stock offline startup writes the two reviewed construction receipt chains';
  await save();
  await boot('first');
  const warm = await capture();
  report.first = checkReady(warm, 2135);
  report.stage = 'stock grounded Sunford paving and original roof';
  await save();
  report.sunford = await visit(scopes[0]);
  report.stage = 'stock grounded remote Town paving and retained Sunford roof';
  await save();
  report.town = await visit(scopes[1]);
  const traversed = await capture();
  assert.deepEqual(traversed, warm);
  report.afterTravel = checkReady(traversed, 2135);

  let expected = traversed;
  if (stockEdit) {
    const { after } = await placeStockCell(traversed);
    expected = after;
  }
  await context.close();
  context = null;
  report.stage = 'separate disconnected stock process reopens the exact joint construction';
  await save();
  await launch(true);
  await boot('cold', stockEdit ? 2136 : 2135);
  const cold = await capture();
  assert.deepEqual(cold, expected);
  report.cold = checkReady(cold, stockEdit ? 2136 : 2135);
  if (report.stockEdit) assert.equal(await page.evaluate(cell => window.__mythwroughtTest.block(...cell), report.stockEdit.cell), 10);
  report.coldRoof = await visit(scopes[0], false);
  assert.deepEqual(await capture(), cold);
  assert.deepEqual(report.errors, []);
  report.stage = 'stock joint reviewed construction, scoped paved walks and separate cold worker verified';
}

try {
  if (resumeEdit) await runEditResume();
  else if (resumeMine) await runMineResume();
  else if (missingFence) await runMissingFence();
  else await runFirst();
} catch (error) {
  report.failure = error.message;
  report.failureState = await page?.evaluate(() => Object.fromEntries(['notice', 'status', 'seedMessage', 'scene'].map(
    id => [id, id === 'scene' ? { ...document.getElementById(id)?.dataset } : document.getElementById(id)?.textContent]))).catch(() => null);
  throw error;
} finally {
  report.elapsedMilliseconds = Math.round(performance.now() - begin);
  await save();
  await context?.close();
}
