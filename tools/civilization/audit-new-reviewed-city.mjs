import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { extname, resolve, sep } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { V8_STORAGE_PREFIX } from '../../src/manual-biomes/mountain-v8-isolated-storage.mjs';
import { GAMEPLAY_DB, GAMEPLAY_STORE } from '../../src/age-of-integration/gameplay-transactions.mjs';
import { temperateCityHealthScope } from '../../src/civilization/garden-court-health.mjs';
import { readReviewedTemperateClinicPlan } from '../../src/civilization/temperate-town-clinic.mjs';
import { cloverbridgeSchool } from '../../src/civilization/temperate-city-institutions.mjs';
import { reviewedSettlementReservationKey, villagePlacementWitnessKey } from '../../src/civilization/placement-owner.mjs';
import { villagePlacementSaveKeys } from '../../src/civilization/placement-save-repair.mjs';
import { reviewedSettlementReservationValue } from '../../src/civilization/reviewed-settlement-startup.mjs';
import { openVillagePlacementStage, villagePlacementReceiptReference } from '../../src/civilization/placement-stage.mjs';
import { SELECTED_SEED_KEY } from '../../src/seeds.mjs';

const root = resolve(import.meta.dirname, '../..');
const offline = process.argv.includes('--offline');
const temperate = process.argv.includes('--temperate');
const woodland = process.argv.includes('--woodland');
const town = process.argv.includes('--town');
const snow = process.argv.includes('--snow');
const historical = process.argv.includes('--historical');
const earlierSnow = process.env.MYTHWROUGHT_PRIOR_SNOW_ROOT && resolve(process.env.MYTHWROUGHT_PRIOR_SNOW_ROOT);
const retrySetup = process.argv.includes('--retry-setup');
const initialFallback = process.argv.includes('--initial-fallback');
const firstLaunch = process.argv.includes('--first-launch');
const reviewedArchive = process.argv.includes('--reviewed-archive');
const useWebKit = process.argv.includes('--webkit');
const frostmug = process.argv.includes('--frostmug');
const dunefluteInnkeeper = process.argv.includes('--duneflute-innkeeper');
const redwash = process.argv.includes('--redwash');
const sunshale = process.argv.includes('--sunshale');
const cinnabar = process.argv.includes('--cinnabar');
const cinnabarQuest = process.argv.includes('--cinnabar-quest');
const forgottenDepths = process.argv.includes('--forgotten-depths');
const townCitizen = redwash || sunshale || cinnabar;
const courtWorkday = sunshale || cinnabar;
const mountainVisit = process.argv.includes('--mountain-visit');
const larkhollowVisit = process.argv.includes('--larkhollow-visit');
const brookmereVisit = process.argv.includes('--brookmere-visit');
const pearvesperCovenant = process.argv.includes('--pearvesper-covenant');
const pearvesperInteriorPath = process.env.PEARVESPER_INTERIOR_PLAN;
assert.ok(!pearvesperInteriorPath || pearvesperCovenant, 'Use PEARVESPER_INTERIOR_PLAN with --pearvesper-covenant');
const athenaeum = process.argv.includes('--athenaeum');
const gardenCourt = process.argv.includes('--garden-court');
const cloverbridge = process.argv.includes('--cloverbridge');
const publican = process.argv.includes('--publican');
assert.ok([offline && !reviewedArchive, historical, retrySetup, initialFallback, firstLaunch, reviewedArchive].filter(Boolean).length <= 1);
assert.ok(!earlierSnow || historical && snow && !frostmug, 'Use the previous Snow release path with --snow --historical');
assert.ok(!useWebKit || offline, 'Use --webkit with --offline for an installed profile');
assert.ok(!frostmug || snow && (firstLaunch || offline || historical),
  'Use --snow --frostmug with --first-launch, --offline or --historical');
assert.ok(!dunefluteInnkeeper || snow && (firstLaunch || offline),
  'Use --snow --duneflute-innkeeper with --first-launch or --offline');
assert.ok(!townCitizen || town && (initialFallback || offline || historical || reviewedArchive) ||
  snow && (firstLaunch || offline || historical || reviewedArchive),
  'Use --redwash, --sunshale or --cinnabar with --town or --snow and a startup mode');
assert.ok(!cinnabarQuest || town && (initialFallback || offline || reviewedArchive),
  'Use --cinnabar-quest with --town and --initial-fallback, --offline or --reviewed-archive');
assert.ok(!forgottenDepths || (snow || woodland) && reviewedArchive,
  'Use --forgotten-depths with --reviewed-archive and --snow or --woodland');
assert.ok(!(mountainVisit || larkhollowVisit || brookmereVisit) || snow && (firstLaunch || offline),
  'Use a Snow village visit with --first-launch or --offline');
assert.ok(!pearvesperCovenant || brookmereVisit && reviewedArchive,
  'Use --pearvesper-covenant with --brookmere-visit and --reviewed-archive');
assert.ok(!athenaeum || temperate && !retrySetup, 'Use --temperate --athenaeum with ordinary, offline or historical play');
assert.ok(!gardenCourt || temperate && offline && reviewedArchive,
  'Use --temperate --offline --reviewed-archive with --garden-court');
assert.ok(!cloverbridge || temperate && offline && reviewedArchive,
  'Use --temperate --offline --reviewed-archive with --cloverbridge');
assert.ok(!publican || !temperate && !woodland && !town && !snow && !retrySetup,
  'Use --publican for ordinary, offline or historical seed-42 play');
assert.ok([frostmug, dunefluteInnkeeper, redwash, sunshale, cinnabar, cinnabarQuest, forgottenDepths, mountainVisit,
  larkhollowVisit, brookmereVisit, athenaeum, gardenCourt, cloverbridge, publican].filter(Boolean).length <= 1);
assert.ok(!initialFallback || woodland || town);
assert.ok(!firstLaunch || snow);
assert.ok(!reviewedArchive || snow || town || woodland || gardenCourt || cloverbridge,
  'Use --reviewed-archive with --snow, --town, --woodland or a reviewed Temperate institution');
assert.ok([temperate, woodland, town, snow].filter(Boolean).length <= 1);
assert.ok(process.argv.slice(2).every(argument => ['--offline', '--temperate', '--woodland', '--town', '--snow', '--historical',
  '--retry-setup', '--initial-fallback', '--first-launch', '--reviewed-archive', '--webkit', '--frostmug', '--duneflute-innkeeper',
  '--redwash', '--sunshale', '--cinnabar', '--cinnabar-quest', '--forgotten-depths', '--mountain-visit', '--larkhollow-visit',
  '--brookmere-visit', '--pearvesper-covenant', '--athenaeum', '--garden-court', '--cloverbridge', '--publican'].includes(argument)));
const stockCitizen = frostmug ? { probe: 'stockFrostmugInnkeeper', serving: 'serve-at-counter', result: 'innkeeper' } :
  dunefluteInnkeeper ? { probe: 'stockDunefluteInnkeeper', serving: 'staff-ledger', result: 'dunefluteInnkeeper' } :
  redwash ? { probe: 'stockRedwashMerchant', serving: 'staff-counter', result: 'merchant' } :
  sunshale ? { probe: 'stockSunshaleAttendant', serving: 'attend-lamp-court', result: 'attendant' } :
  cinnabar ? { probe: 'stockCinnabarWorker', serving: 'staff-market-court', result: 'marketWorker' } :
  athenaeum ? { probe: 'stockAthenaeumLibrarian', serving: 'tend-reading-hall', result: 'librarian' } :
  publican ? { probe: 'stockSaffroncupPublican', serving: 'serve-in-taproom', result: 'publican' } : null;
const directory = snow ? 'seed180-snow' : town ? 'seed19-town' : woodland ? 'negative743-woodland' :
  temperate ? 'negative88-temperate' : 'seed42';
const { review } = await import('../../assets/civilization/' + directory + '/review.mjs');
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
const { scope, placementSha256, pavedStageSha256 } = review;
const archive = resolve(root, 'docs/developer-checkpoints/evidence', snow ? '2026-12-10/v397-snow.stage.json.gz' :
  town ? '2026-12-10/v396-seed19-town.stage.json.gz' :
  woodland ? '2026-12-10/v395-woodland.stage.json.gz' :
  temperate ? '2026-12-10/v392-negative88-temperate-city.stage.json.gz' : '2026-12-05/v362-seed42-terrain-planned-city.stage.json.gz');
async function readRegion(review, archive) {
  const { scope, placementSha256, pavedStageSha256 } = review;
  const { placement, paved } = JSON.parse(gunzipSync(await readFile(archive)));
  assert.equal(sha256(placement), placementSha256);
  assert.equal(sha256(paved), pavedStageSha256);
  return { review, city: openVillagePlacementStage(placement, scope).stage,
    road: openVillagePlacementStage(paved, scope).stage,
    ...(reviewedArchive ? { placement, paved } : {}),
    refs: [villagePlacementReceiptReference(scope, placementSha256), villagePlacementReceiptReference(scope, pavedStageSha256, 'road')] };
}
const first = await readRegion(review, archive);
const institutionApproaches = athenaeum ? new Map(JSON.parse(await readFile(resolve(root,
  'docs/developer-checkpoints/evidence/2026-12-10/v392-negative88-temperate-city-native.json'), 'utf8')).native.buildings
  .filter(({ id }) => id.startsWith('r4:')).map(({ id, exteriorWalk }) => [id, exteriorWalk.from])) : null;
const mountainReview = snow && (await import('../../assets/civilization/seed180-mountain/review.mjs')).review;
const mountain = mountainReview && await readRegion(mountainReview,
  resolve(root, 'docs/developer-checkpoints/evidence/2026-12-10/v401-mountain-after-snow.stage.json.gz'));
const larkhollowReview = snow && (await import('../../assets/civilization/seed180-larkhollow/review.mjs')).review;
const larkhollow = larkhollowReview && await readRegion(larkhollowReview,
  resolve(root, 'docs/developer-checkpoints/evidence/2026-12-10/v408-larkhollow-after-snow-mountain.stage.json.gz'));
const brookmereReview = snow && (await import('../../assets/civilization/seed180-brookmere/review.mjs')).review;
const brookmere = brookmereReview && await readRegion(brookmereReview,
  resolve(root, 'docs/developer-checkpoints/evidence/2026-12-10/v410-brookmere-after-larkhollow.stage.json.gz'));
const dunefluteReview = snow && (await import('../../assets/civilization/seed180-duneflute/review.mjs')).review;
const duneflute = dunefluteReview && await readRegion(dunefluteReview,
  resolve(root, 'docs/developer-checkpoints/evidence/2026-12-10/v412-duneflute-after-brookmere.stage.json.gz'));
const regions = pearvesperCovenant ? [brookmere] : snow ? [first, mountain, larkhollow, brookmere, duneflute] : [first];
for (let index = 1; index < regions.length; index++)
  assert.deepEqual(regions[index].city.before, regions[index - 1].road.staged);
const last = regions.at(-1);
const reservationValue = reviewedSettlementReservationValue(scope.seed, scope.generator);
const reservationKey = V8_STORAGE_PREFIX + reviewedSettlementReservationKey(scope.seed);
const revisions = regions.flatMap(() => [1, 2]);
const buildingCount = regions.reduce((sum, { city }) => sum + city.plots.length, 0);
const receiptsBeforeLast = revisions.map((revision, index) => index < revisions.length - 2 ? revision : null);
const catalogRequest = snow ? '**/seed180-duneflute/catalog.json.gz' : '**/catalog.json.gz';
const keys = villagePlacementSaveKeys(scope.seed, last.review);
const witness = V8_STORAGE_PREFIX + villagePlacementWitnessKey(scope.seed);
const interruption = V8_STORAGE_PREFIX + keys.pack2[0];
const base = V8_STORAGE_PREFIX + keys.base[0];
const priorSeeds = firstLaunch || reviewedArchive ? [] : snow ? [42] : initialFallback && town ? [180, -743] : [180];
const prior = priorSeeds.map(seed => V8_STORAGE_PREFIX + villagePlacementSaveKeys(seed).base[0]);
const expected = { scope, includePack3: last.review.includePack3, witness,
  exact: sha256(JSON.stringify(last.road.staged)), refs: regions.flatMap(({ refs }) => refs) };

const mime = { '.html': 'text/html', '.mjs': 'text/javascript', '.js': 'text/javascript',
  '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
let originDisconnected = false, sourceRoot = earlierSnow || root;
const server = createServer(async (request, response) => {
  if (originDisconnected) return request.socket.destroy();
  const { pathname } = new URL(request.url, 'http://localhost');
  if ((historical || initialFallback || snow || athenaeum || publican || reviewedArchive) && pathname === '/rehearse')
    return response.writeHead(200, { 'Content-Type': 'text/html' }).end('<title>World save rehearsal</title>');
  const file = resolve(sourceRoot, '.' + (pathname === '/' ? '/index.html' : pathname));
  if (!file.startsWith(sourceRoot + sep)) return response.writeHead(404).end();
  try {
    const bytes = await readFile(file);
    response.writeHead(200, { 'Content-Type': mime[extname(file)] ?? 'application/octet-stream' }).end(bytes);
  } catch { response.writeHead(404).end(); }
});
await new Promise(ready => server.listen(0, '127.0.0.1', ready));
const origin = 'http://127.0.0.1:' + server.address().port;
const { chromium, webkit } = createRequire(import.meta.url)('playwright');
let browser, webkitContext, webkitProfile;
const timeout = 240_000;
const startupProbe = process.env.MYTHWROUGHT_STARTUP_PROBE_MS;
const startupTimeout = startupProbe === undefined ? timeout : Number(startupProbe);
assert.ok(Number.isSafeInteger(startupTimeout) && startupTimeout > 0);
const startupTimings = [];
const workdayProbe = process.env.MYTHWROUGHT_WORKDAY_PROBE_MS;
const workdayTimeout = workdayProbe === undefined ? 105000 : Number(workdayProbe);
assert.ok(Number.isSafeInteger(workdayTimeout) && workdayTimeout > 0);
const workdayTimings = [];

async function enterSeed(page, seed) {
  const started = performance.now();
  try {
    return await page.waitForFunction(seed => window.__mythwroughtTest?.fourBiomeProfile()?.seed === seed ||
      document.querySelector('#notice')?.textContent.includes('World creation refused'), seed,
    { timeout: startupTimeout, polling: 200 });
  } finally {
    if (startupProbe !== undefined) startupTimings.push({ seed, elapsedMs: Math.round(performance.now() - started) });
  }
}

async function recoverReviewedArchive(page) {
  await page.goto(origin + '/rehearse');
  await page.evaluate(async ({ archives, previous }) => {
    const [{ mountainV8Storage, setMountainV8Active }, { SELECTED_SEED_KEY }, { villagePlacementSaveKeys },
      { withVillagePlacementOwner }, { recoverReviewedVillagePlacement }, { matchesReviewedSettlementDraft }] = await Promise.all([
      import('/src/manual-biomes/mountain-v8-isolated-storage.mjs'), import('/src/seeds.mjs'),
      import('/src/civilization/placement-save-repair.mjs'), import('/src/civilization/placement-owner.mjs'),
      import('/src/civilization/service-placement.mjs'), import('/src/civilization/combined-settlement-region.mjs'),
    ]);
    const { seed, generator } = archives[0].review.scope;
    const scoped = mountainV8Storage(localStorage);
    const keys = villagePlacementSaveKeys(seed, { includePack3: Object.hasOwn(previous, 'pack3') });
    for (const [owner, list] of Object.entries(keys)) list.forEach((key, index) => {
      if (previous[owner][index] !== null) scoped.setItem(key, previous[owner][index]);
    });
    scoped.setItem(SELECTED_SEED_KEY, String(seed));
    setMountainV8Active(localStorage, true);
    for (const { review, placement, paved } of archives) {
      const { scope } = review;
      const verifyWriteAuthority = identity => identity.seed === seed && identity.generator === generator &&
        (identity.site === undefined || identity.site === scope.site);
      if (!await matchesReviewedSettlementDraft(review, { scope, record: placement, roadRecord: paved }))
        throw Error('The reviewed placement and paving archive changed');
      const prepared = await withVillagePlacementOwner({ scope, isolated: true, storage: localStorage, verifyWriteAuthority },
        owner => owner.prepare(placement, { pavingRecord: paved }));
      if (prepared.state !== 'prior') throw Error('Could not prepare ' + scope.site + ' ' + prepared.state);
      const result = await recoverReviewedVillagePlacement({ storage: localStorage, indexedDB, seed, generator, verifyWriteAuthority,
        verifyReview: ({ scope, record, pavingRecord }) => matchesReviewedSettlementDraft(review, { scope, record, roadRecord: pavingRecord }) });
      if (!result.ok) throw Error('Could not recover ' + scope.site + ' ' + result.state);
    }
  }, { archives: regions.map(({ review, placement, paved }) => ({ review, placement, paved })), previous: regions[0].city.before });
}

async function disconnectInstalledShell(page, context) {
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller), null, { timeout, polling: 250 });
  if (useWebKit) originDisconnected = true;
  else await context.setOffline(true);
}

async function prepareForgottenDepthsReopen(page) {
  const readSource = () => page.evaluate(() => window.__mythwroughtTest?.forgottenDepthsSource?.());
  const source = await readSource();
  assert.equal(source?.graph, snow ? 'fd1:ea34827bc9b99ae0' : 'fd1:5023b94cfabe1726');
  assert.deepEqual(source.socket, snow ? [434, -121, 124] : [-67, -149, 375]);
  const journal = page.locator('dialog.adventure-fixture-dialog');
  const open = () => page.getByRole('button', { name: 'Adventure Journal', exact: true }).click({ timeout });
  const close = () => journal.getByRole('button', { name: 'Close', exact: true }).click({ timeout });
  const readQuest = current => page.waitForFunction(revision => {
    const state = window.__mythwroughtTest?.forgottenDepthsDiscovery?.();
    if (state?.revision === revision) return state.quest;
  }, current, { timeout }).then(handle => handle.jsonValue());
  await open();
  await journal.getByRole('button', { name: 'Begin Forgotten Passages', exact: true }).click({ timeout });
  const quest = await readQuest(1);
  assert.equal(quest.status, 'active');
  await close();
  return async () => {
    assert.deepEqual(await readSource(), source);
    assert.deepEqual(await readQuest(1), quest);
    await open();
    await journal.getByRole('heading', { name: 'Forgotten Passages', exact: true }).waitFor({ timeout });
    await close();
    return { source, quest, revision: 1, coldReopenExact: true };
  };
}

async function readCity(page) {
  return page.evaluate(async ({ scope, includePack3, witness, refs }) => {
    const { readCombinedVillagePlacementReceipt } = await import('/src/civilization/service-placement.mjs');
    const { readVillagePlacementSave } = await import('/src/civilization/placement-save-repair.mjs');
    const { mountainV8Storage } = await import('/src/manual-biomes/mountain-v8-isolated-storage.mjs');
    const native = readVillagePlacementSave(mountainV8Storage(localStorage), scope.seed, { includePack3 });
    const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify(native)));
    const receipts = await Promise.all(refs.map(reference => readCombinedVillagePlacementReceipt({
      reference, indexedDB, isCurrent: () => true })));
    return { seed: window.__mythwroughtTest?.fourBiomeProfile()?.seed,
      generator: window.__mythwroughtTest?.fourBiomeProfile()?.generator,
      digest: [...new Uint8Array(bytes)].map(byte => byte.toString(16).padStart(2, '0')).join(''),
      receipts: receipts.map(row => row?.replayed ? row.receipt.revision : null),
      buildings: receipts.reduce((sum, row, index) => sum + (index % 2 === 0 && row?.receipt ?
        JSON.parse(row.receipt.outcome).placements?.length ?? 0 : 0), 0),
      witnessRetired: localStorage.getItem(witness) === null };
  }, expected);
}

async function readStockInstitutionMarker(page, id, wait = false) {
  await page.evaluate(async seed => {
    if (window.readStockInstitutionMarker) return;
    const { NAVIGATION_LANDMARK_STORAGE_PREFIX } = await import('/src/navigation00/navigation-observation-catalog.mjs');
    const { mountainV8Storage } = await import('/src/manual-biomes/mountain-v8-isolated-storage.mjs');
    const saved = mountainV8Storage(localStorage);
    window.readStockInstitutionMarker = id => {
      for (const prefix of [NAVIGATION_LANDMARK_STORAGE_PREFIX, 'mythwrought-navigation00-observations-v1-']) {
        const bytes = saved.getItem(prefix + seed);
        const marker = bytes && JSON.parse(bytes).marks.find(mark => mark.id === id);
        if (marker) return marker;
      }
      return null;
    };
  }, scope.seed);
  if (!wait) return page.evaluate(id => window.readStockInstitutionMarker(id), id);
  const handle = await page.waitForFunction(id => window.readStockInstitutionMarker(id), id,
    { timeout: 60000, polling: 200 });
  return handle.jsonValue();
}

async function discoverStockInstitution(page, marker, from) {
  assert.equal(await readStockInstitutionMarker(page, marker.id), null);
  await page.evaluate(({ marker, from: [x, y, z] }) => {
    const game = window.__mythwroughtTest;
    const originX = Math.floor(x), originZ = Math.floor(z);
    game.teleportCave(originX, y, originZ, { offsetX: x - originX, offsetZ: z - originZ });
    game.aimAtStagedPoint(x, marker.y + 1.55, marker.z);
  }, { marker, from });
  assert.equal(await readStockInstitutionMarker(page, marker.id), null);
  await page.waitForFunction(() => window.__mythwroughtTest.m5ObservedPose().onGround);
  let discovered;
  await page.keyboard.down('w');
  try { discovered = await readStockInstitutionMarker(page, marker.id, true); }
  catch (error) {
    const pose = await page.evaluate(() => window.__mythwroughtTest.m5ObservedPose());
    throw Error('The original approach did not discover ' + marker.id + ' at ' + JSON.stringify(pose), { cause: error });
  } finally { await page.keyboard.up('w'); }
  assert.deepEqual(discovered, marker);
  return discovered;
}

async function showStockInstitution(page, marker) {
  await page.locator('#miniMapButton').click();
  const list = page.locator('#navLandmarkList');
  await list.locator('option[value="' + marker.id + '"]').waitFor({ state: 'attached' });
  await list.selectOption(marker.id);
  await page.waitForFunction(label => document.querySelector('#navMarkerStatus').textContent.startsWith(label + ' · '), marker.label);
  await page.locator('#closeExploration').click();
}

async function prepareCloverbridgeReopen(page) {
  const { teacherId, visit, route } = cloverbridgeSchool;
  const [x, y, z] = visit.point, teacherPoint = route.at(-1);
  const workdayKey = V8_STORAGE_PREFIX + 'mythwrought-civ-' + teacherId + '-workday-v1:' + scope.seed;
  const marker = { id: visit.id, label: visit.label, kind: 'institution', x: x + .5, y, z: z + .5 };
  const readWorkday = () => page.evaluate(key => localStorage.getItem(key), workdayKey);
  const readRegistration = () => page.evaluate(({ database, store, key }) => new Promise((resolve, reject) => {
    const open = indexedDB.open(database);
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result, tx = db.transaction(store), get = tx.objectStore(store).get(key);
      tx.oncomplete = () => { db.close(); resolve(get.result); };
      tx.onabort = () => { db.close(); reject(tx.error); };
    };
  }), { database: V8_STORAGE_PREFIX + GAMEPLAY_DB, store: GAMEPLAY_STORE,
    key: JSON.stringify(['world:' + scope.seed, scope.generator, teacherId]) });
  const place = async point => {
    await page.evaluate(({ point, teacherPoint }) => {
      const game = window.__mythwroughtTest;
      game.teleportCave(...point, { offsetX: .5, offsetZ: .5 });
      game.aimAtStagedPoint(teacherPoint[0], teacherPoint[1] + 1.15, teacherPoint[2]);
    }, { point, teacherPoint });
    await page.waitForFunction(([x, y, z]) => {
      const pose = window.__mythwroughtTest.m5ObservedPose();
      return pose.onGround && Math.floor(pose.x) === x && Math.abs(pose.feet - y) < .025 && Math.floor(pose.z) === z;
    }, point, { timeout: workdayTimeout, polling: 100 });
  };
  const teacherIn = (intent, restored, withVisit = false) => page.waitForFunction(({ intent, restored, withVisit }) => {
    const game = window.__mythwroughtTest;
    const entry = game.stockCloverbridgeTeacher();
    const staff = entry?.workday;
    if (staff?.intent !== intent || staff.restored !== restored || staff.actor?.grounded !== true ||
        withVisit && entry.visit?.id !== 'cloverbridge-school-classroom') return null;
    const { tracked, drawn, glError, contextLost } = game.mobAcceptanceSnapshot(staff.actor.id);
    return tracked && drawn && glError === 0 && !contextLost ? entry : null;
  }, { intent, restored, withVisit }, { timeout: workdayTimeout, polling: 100 }).then(handle => handle.jsonValue());
  console.error('Observed entry and teacher movement on the original Cloverbridge floor');
  await place(visit.point);
  const moving = await teacherIn('walk-to-classroom', false);
  assert.equal(moving.visit, null);
  assert.equal(await readStockInstitutionMarker(page, visit.id), null);
  await place([x, y, z - 1]);
  const adjacent = await teacherIn('teach-in-classroom', false);
  assert.equal(adjacent.visit, null);
  const discovered = await discoverStockInstitution(page, marker, [x + .5, y, z - .5]);
  const teaching = await teacherIn('teach-in-classroom', false, true);
  assert.deepEqual(teaching.visit.point, visit.point);
  assert.equal(teaching.workday.id, teacherId);
  assert.equal(teaching.workday.registrationRevision, 1);
  assert.equal(teaching.workday.placementRevision, 1);
  await page.locator('#menu').click();
  if (await page.locator('#advancedMenu').getAttribute('open') === null) await page.locator('#advancedMenu summary').click();
  await page.locator('#save').click();
  assert.equal(await page.locator('#status').textContent(), 'World edits verified and saved');
  const workday = await readWorkday(), registration = await readRegistration();
  assert.ok(workday && registration);
  const saved = JSON.parse(JSON.parse(workday).payload);
  const registered = JSON.parse(registration);
  assert.equal(saved.id, teacherId);
  assert.equal(saved.placement, placementSha256);
  assert.equal(registered.revision, 1);
  assert.equal(registered.receipts[0].claim, teacherId);
  assert.equal(JSON.parse(registered.state).occupation, 'teacher');
  return async () => {
    assert.equal(await readWorkday(), workday);
    assert.equal(await readRegistration(), registration);
    assert.deepEqual(await readStockInstitutionMarker(page, visit.id), discovered);
    await place(visit.point);
    const restored = await teacherIn('teach-in-classroom', true, true);
    assert.equal(restored.workday.id, teacherId);
    assert.deepEqual(restored.workday.actor.position, saved.movement.position);
    return { marker: discovered, moving, teaching, restored, assignment: registered.receipts[0], saved,
      absenceRefused: true, adjacentRefused: true, exactOfflineRegistrationAndWorkday: true };
  };
}

async function prepareGardenCourtReopen(page) {
  const plan = readReviewedTemperateClinicPlan(scope.seed, scope.generator);
  assert.ok(plan);
  const readHealth = () => page.evaluate(({ database, store, scope }) => new Promise((resolve, reject) => {
    const request = indexedDB.open(database);
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db = request.result;
      const transaction = db.transaction(store);
      const record = transaction.objectStore(store).get(JSON.stringify([scope.worldId, scope.profileId, scope.generation]));
      transaction.oncomplete = () => { db.close(); resolve(record.result ? JSON.parse(record.result) : null); };
      transaction.onabort = () => { db.close(); reject(transaction.error); };
    };
  }), { database: V8_STORAGE_PREFIX + GAMEPLAY_DB, store: GAMEPLAY_STORE, scope: temperateCityHealthScope });
  const stageAt = async ([x, y, z]) => {
    await page.evaluate(([x, y, z]) => window.__mythwroughtTest.teleportCave(Math.floor(x), y, Math.floor(z),
      { offsetX: x - Math.floor(x), offsetZ: z - Math.floor(z) }), [x, y, z]);
    await page.waitForFunction(([x, y, z]) => {
      const game = window.__mythwroughtTest;
      const player = game.m5ObservedPose();
      return game.flightInfo().resident && player.onGround && !player.creative && Math.abs(player.feet - y) < .035 &&
        Math.hypot(player.x - x, player.z - z) < .18;
    }, [x, y, z], { timeout: 60000 });
  };
  const aid = page.getByRole('button', { name: 'Ask Garden-Court Healer for aid' });
  const patient = plan.patientPoint.map((cell, axis) => axis === 1 ? cell : cell + .5);
  const neighbor = plan.course.at(-3);
  const reachPatient = async () => {
    await stageAt(neighbor);
    assert.equal(await aid.isVisible(), false);
    await page.waitForFunction(({ healerId, treatment }) => {
      const game = window.__mythwroughtTest;
      const listed = game.mobRoster().find(actor => actor.species === healerId);
      const healer = listed && game.mobAcceptanceSnapshot(listed.id).tracked;
      return healer?.grounded && ['active', 'idle'].includes(healer.state) &&
        Math.hypot(...healer.position.map((value, axis) => value - treatment[axis])) <= .18;
    }, { healerId: plan.healerId, treatment: plan.course.at(-1) }, { timeout: workdayTimeout, polling: 100 });
    const closeHelp = page.locator('#closeHelp');
    if (await closeHelp.isVisible()) await closeHelp.click();
    await page.evaluate(([x, y, z]) => {
      document.activeElement?.blur();
      window.__mythwroughtTest.aimAtStagedPoint(x, y + 1.55, z);
    }, patient);
    await page.keyboard.down('w');
    try {
      await page.waitForFunction(({ healerId, patientPoint }) => {
        const witness = window.__mythwroughtTest.stockTemperateTownService().treatment;
        return witness?.healerId === healerId && witness.point.every((value, axis) => value === patientPoint[axis]);
      }, { healerId: plan.healerId, patientPoint: plan.patientPoint }, { timeout: workdayTimeout, polling: 100 });
    } finally { await page.keyboard.up('w'); }
    await aid.waitFor({ state: 'visible', timeout: workdayTimeout });
  };

  await page.waitForFunction(() => window.__mythwroughtTest?.mobStatus()?.healthAuthority === 'canonical',
    null, { timeout: 60000 });
  const initial = await readHealth();
  assert.ok(initial);
  await stageAt([2801.5, 9, 1502.5]);
  const hostile = await page.evaluate(() => {
    const game = window.__mythwroughtTest;
    game.setOrientation(-Math.PI / 2, 0);
    return game.mobAcceptanceFixture('goblin', { freeze: false, preserveCitizens: true });
  });
  assert.ok(hostile?.entityId, 'The original Goblin must be admitted at the library stance');
  await page.waitForFunction(() => {
    const health = window.__mythwroughtTest?.mobStatus()?.health;
    return health > 0 && health < 100;
  }, null, { timeout: 55000 });
  await reachPatient();
  const harmed = await readHealth();
  const hit = harmed.receipts.slice(initial.revision).find(row => row.request.source === 'health:event');
  assert.equal(JSON.parse(hit.request.evidence).source, hostile.entityId);
  assert.equal(JSON.parse(hit.outcome).healthAfter, 93);
  await aid.click();
  await page.waitForFunction(() => window.__mythwroughtTest?.mobStatus()?.health === 100);
  const healed = await readHealth();
  const receipts = healed.receipts.filter(row => row.request.source === 'civ:garden-court-aid');
  assert.equal(receipts.length, 1);
  assert.deepEqual(healed.receipts.slice(0, harmed.revision), harmed.receipts);
  const treatment = JSON.parse(receipts[0].outcome);
  assert.deepEqual([treatment.kind, treatment.healthBefore, treatment.healthAfter],
    ['heal', JSON.parse(harmed.state).health.health, 100]);
  assert.equal(treatment.cooldownUntilMs, JSON.parse(harmed.state).health.cooldownUntilMs);
  await aid.click();
  await page.waitForFunction(() => document.querySelector('#status')?.textContent.includes('already full'));
  assert.deepEqual(await readHealth(), healed);
  return async () => {
    assert.deepEqual(await readHealth(), healed);
    await reachPatient();
    const witness = await page.evaluate(() => window.__mythwroughtTest.stockTemperateTownService().treatment);
    assert.equal(witness.healerId, plan.healerId);
    return { patientPoint: plan.patientPoint, hit: JSON.parse(hit.outcome), treatment,
      receipt: receipts[0], witness, neighboringStanceRefused: true, duplicateAidRefused: true, exactOfflineHealth: true };
  };
}

async function prepareVillageVisits(page) {
  const visits = [{
    result: 'bathhouse',
    marker: { id: 'screeledge-switchback-stone-baths', label: 'Screeledge Switchback Stone Baths',
      kind: 'institution', x: 1866.5, y: 13, z: 2773.5 },
    from: [1866.5, 10, 2766.5],
  }];
  if (larkhollowVisit || brookmereVisit) visits.push({
    result: 'lanternHouse',
    marker: { id: 'larkhollow-house', label: 'Larkhollow Lantern House',
      kind: 'institution', x: -310.5, y: 10, z: 2688.5 },
    from: [-310.6, 9, 2695.5],
  });
  if (brookmereVisit) visits.push(
    {
      result: 'brookmereHouse',
      marker: { id: 'brookmere-house', label: 'Brookmere Forked Eave House',
        kind: 'institution', x: 3439.5, y: 8, z: -1054.5 },
      from: [3439.6, 7, -1061.5],
    },
    {
      result: 'pearvesperShrine',
      marker: { id: 'pearvesper-orchard-door-shrine', label: 'Pearvesper Orchard Door Shrine',
        kind: 'institution', x: 3441.5, y: 10, z: -1091.5 },
      from: [3441.4, 8, -1085.5],
    },
    {
      result: 'willowcuePlayhouse',
      marker: { id: 'brookmere-willowcue-theater', label: 'Willowcue Lantern Playhouse',
        kind: 'institution', x: 3405.5, y: 13, z: -1121.5 },
      from: [3405.4, 9, -1115.5],
    },
  );
  let readCovenantReopen;
  const visited = pearvesperCovenant ? visits.filter(visit => visit.result === 'pearvesperShrine') : visits;
  for (const { result, marker, from } of visited) {
    await discoverStockInstitution(page, marker, from);
    if (pearvesperCovenant && result === 'pearvesperShrine') readCovenantReopen = await preparePearvesperCovenant(page);
    await showStockInstitution(page, marker);
  }
  await page.locator('#menu').click();
  await page.locator('#advancedMenu summary').click();
  await page.locator('#save').click();
  assert.equal(await page.locator('#status').textContent(), 'World edits verified and saved');
  return async () => {
    const reopened = {};
    for (const { marker, result } of visited) {
      assert.deepEqual(await readStockInstitutionMarker(page, marker.id), marker);
      reopened[result] = { marker, discoveredThroughOriginalEntrance: true, selectedOnStockMap: true, savedMarkerExact: true };
    }
    if (readCovenantReopen) reopened.pearvesperCovenant = await readCovenantReopen();
    return reopened;
  };
}

async function preparePearvesperCovenant(page) {
  const c = 'divinity:covenant:verdant-covenant';
  const inscription = page.getByRole('button', { name: 'Read inscription', exact: true });
  const join = page.getByRole('button', { name: 'Join The Verdant Covenant', exact: true });
  const leave = page.getByRole('button', { name: 'Leave The Verdant Covenant', exact: true });
  const visit = x => page.evaluate(x => window.__mythwroughtTest.teleportCave(x, 10, -1092), x);
  const read = () => page.evaluate(async ({ prefix, generator }) => {
    const { GAMEPLAY_DB, GAMEPLAY_STORE } = await import('/src/age-of-integration/gameplay-transactions.mjs');
    const db = await new Promise((resolve, reject) => {
      const req = indexedDB.open(prefix + GAMEPLAY_DB, 1);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    try {
      return await new Promise((resolve, reject) => {
        const key = JSON.stringify(['world:180', generator, 'divinity-v1']);
        const req = db.transaction(GAMEPLAY_STORE, 'readonly').objectStore(GAMEPLAY_STORE).get(key);
        req.onsuccess = () => {
          try { resolve(JSON.parse(req.result)); }
          catch (error) { reject(error); }
        };
        req.onerror = () => reject(req.error);
      });
    } finally { db.close(); }
  }, { prefix: V8_STORAGE_PREFIX, generator: scope.generator });
  await visit(3441);
  console.error('At the original Pearvesper inscription');
  await inscription.click();
  await join.click();
  await leave.waitFor();
  const joined = await read();
  console.error('Read the committed Pearvesper affiliation');
  assert.deepEqual(joined.receipts.map(row => row.request.source), ['divinity-discovery', 'divinity-reserve', 'divinity', 'divinity-clear']);
  const state = JSON.parse(joined.state);
  assert.equal(state.divinity.core.active, c);
  assert.deepEqual(state.pearvesper, { known: true, revision: 1 });
  assert.equal(state.divinityPending, null);
  assert.ok(state.divinity.core.records.every(record => record.devotion === 0));
  const interior = pearvesperInteriorPath ? await observePearvesperInterior(page) : null;
  if (interior) assert.deepEqual(await read(), joined);
  return async () => {
    assert.deepEqual(await read(), joined);
    await visit(3441);
    await leave.click();
    await join.waitFor();
    const departed = await read();
    assert.equal(departed.revision, 7);
    assert.deepEqual(departed.receipts.slice(0, 4), joined.receipts);
    assert.equal(JSON.parse(departed.state).divinity.core.active, null);
    return { covenant: c, exactColdAffiliation: true, originalDiscoveryPreserved: true,
      leftThroughOriginalOwner: true, noDevotionGranted: true, revisions: [joined.revision, departed.revision],
      ...(interior ? { interior, pathLeftAffiliationExact: true } : {}) };
  };
}

async function observePearvesperInterior(page) {
  const draft = JSON.parse(await readFile(pearvesperInteriorPath, 'utf8'));
  const exactReview = await import('../../assets/civilization/seed180-brookmere/review.mjs');
  assert.equal(draft.pavedSha256, exactReview.review.pavedStageSha256);
  assert.equal(draft.result.length, 2);
  const across = async course => {
    const poses = [];
    for (let index = 1; index < course.length; index++) {
      const point = course[index], prior = course[index - 1], next = course[index + 1];
      if (next && point.feet === prior.feet && next.feet === point.feet &&
          ['x','z'].every(axis => point[axis] - prior[axis] === next[axis] - point[axis])) continue;
      await page.evaluate(({ x, z }) => {
        const game = window.__mythwroughtTest, pose = game.m5ObservedPose();
        document.activeElement?.blur();
        game.setOrientation(Math.atan2(x + .5 - pose.x, z + .5 - pose.z), 0);
      }, point);
      await page.keyboard.down('w');
      try {
        const grounded = await page.evaluate(({ x, feet, z }) => new Promise(resolve => {
          const game = window.__mythwroughtTest, started = performance.now();
          function sample() {
            const pose = game.m5ObservedPose(), dx = x + .5 - pose.x, dz = z + .5 - pose.z;
            const distance = Math.hypot(dx, dz);
            const arrived = distance < .12 && Math.abs(pose.feet - feet) < .05 && pose.onGround && !pose.creative;
            if (arrived || performance.now() - started > 18000) {
              document.dispatchEvent(new KeyboardEvent('keyup', { key: 'w', code: 'KeyW', bubbles: true }));
              resolve({ arrived, pose });
            } else {
              if (distance > .085) game.setOrientation(Math.atan2(dx, dz), 0);
              requestAnimationFrame(sample);
            }
          }
          requestAnimationFrame(sample);
        }), point);
        assert.ok(grounded.arrived, JSON.stringify({ point, pose: grounded.pose }));
        poses.push({ point, pose: grounded.pose });
      } finally { await page.keyboard.up('w'); }
    }
    return poses;
  };
  const results = [];
  for (const row of draft.result) {
    const { name, path, destination, fixture, fixtureRecord } = row;
    assert.ok(row.forward.ok && row.reverse.ok);
    assert.deepEqual(path[0], { x: 3441, feet: 10, z: -1092 });
    assert.deepEqual(path.at(-1), destination);
    const outward = await across(path);
    const observed = await page.evaluate(at => {
      const game = window.__mythwroughtTest;
      const snapshot = game.mobAcceptanceSnapshot();
      return { fixture: game.manual14Block(...at) ?? game.block(...at), glError: snapshot.glError,
        contextLost: snapshot.contextLost };
    }, fixture);
    assert.deepEqual(observed, { fixture: fixtureRecord, glError: 0, contextLost: false });
    const returnWalk = await across(path.toReversed());
    results.push({ name, destination, fixture, fixtureRecord, nativePositions: path.length, outward, returnWalk });
  }
  return results;
}

async function prepareCitizenReopen(page) {
  const workday = await page.evaluate(async ({ reference, frostmug, dunefluteInnkeeper, sunshale, cinnabar, courtWorkday,
    athenaeum, publican, scope, libraryOrigin }) => {
    const { readCombinedVillagePlacementReceipt } = await import('/src/civilization/service-placement.mjs');
    const result = await readCombinedVillagePlacementReceipt({ indexedDB, reference, isCurrent: () => true });
    let workday;
    if (frostmug) {
      const { readFrostmugWorkday } = await import('/src/civilization/frostmug-citizen.mjs');
      const original = readFrostmugWorkday(result?.receipt);
      if (original) workday = { ...original, point: original.landmark.point };
    } else if (dunefluteInnkeeper) {
      const { readCombinedDunefluteWorkday } = await import('/src/civilization/duneflute-citizen.mjs');
      const original = readCombinedDunefluteWorkday(result?.receipt);
      if (original) workday = { ...original, point: original.landmark.point };
    } else if (sunshale) {
      const { readSunshaleWorkday, readSunshaleCourt } = await import('/src/civilization/sunshale-citizen.mjs');
      const original = readSunshaleWorkday(result?.receipt);
      const landmark = readSunshaleCourt(result?.receipt);
      if (original && landmark) workday = { ...original, landmark, point: landmark.point };
    } else if (cinnabar) {
      const { readCinnabarWorkday, readCinnabarMarket } = await import('/src/civilization/cinnabar-citizen.mjs');
      const original = readCinnabarWorkday(result?.receipt);
      if (original) {
        const landmark = readCinnabarMarket(original);
        workday = { ...original, landmark, point: landmark.point };
      }
    } else if (athenaeum) {
      const [{ athenaeumLibrarianId, athenaeumLibrarianRoute }, { readTemperateCityInstitutions }] = await Promise.all([
        import('/src/civilization/athenaeum-librarian.mjs'), import('/src/civilization/temperate-city-institutions.mjs'),
      ]);
      const institutions = readTemperateCityInstitutions(result?.receipt);
      const landmark = institutions.find(({ id }) => id === 'twin-wing-athenaeum');
      if (landmark) workday = { citizenId: athenaeumLibrarianId, landmark, institutions, point: landmark.point,
        course: athenaeumLibrarianRoute.map(point => point.map((value, axis) => value + libraryOrigin[axis])) };
    } else if (publican) {
      const { readSaffroncupWorkday } = await import('/src/civilization/saffroncup-publican.mjs');
      const original = readSaffroncupWorkday(result?.receipt);
      if (original) workday = { ...original, point: original.landmark.point };
    } else {
      const { readRedwashWorkday } = await import('/src/civilization/redwash-citizen.mjs');
      const original = readRedwashWorkday(result?.receipt, { worldId: 'world:' + scope.seed, profileId: scope.generator });
      if (original) workday = { citizenId: original.id, course: original.shifts[0],
        point: original.placement.point, service: original.placement.service };
    }
    if (!workday) throw Error('Missing the reviewed citizen placement');
    const game = window.__mythwroughtTest;
    if (courtWorkday) {
      game.teleportCave(...workday.course.at(-2).map(Math.floor));
      const [x, y, z] = workday.point;
      game.aimAtStagedPoint(x + .5, y + 1.55, z + .5);
    } else if (!athenaeum && !publican && !dunefluteInnkeeper) game.teleportCave(...workday.point);
    return workday;
  }, { reference: dunefluteInnkeeper || snow && townCitizen ? duneflute.refs[0] : expected.refs[0],
    frostmug, dunefluteInnkeeper, sunshale, cinnabar, courtWorkday, athenaeum, publican, scope,
    libraryOrigin: first.city.plots.find(({ canonicalId }) => canonicalId === 'r4:library:temperate:medium:01')?.origin });
  const readMarker = () => readStockInstitutionMarker(page, workday.landmark.id, true);
  const readPublicCounter = async () => {
    const handle = await page.waitForFunction(() => window.__mythwroughtTest.stockRedwashCounter(), null,
      { timeout: 60000, polling: 200 });
    const { canonicalId, sourceVersion, point } = await handle.jsonValue();
    return { canonicalId, sourceVersion, point };
  };
  let marker, publicCounter, institutions;
  if (athenaeum) {
    institutions = [];
    for (const { id, label, point: [x, y, z], canonicalId } of workday.institutions) {
      const discovered = await discoverStockInstitution(page, { id, label, kind: 'institution', x: x + .5, y, z: z + .5 },
        institutionApproaches.get(canonicalId));
      await showStockInstitution(page, discovered);
      institutions.push(discovered);
    }
    marker = institutions.find(({ id }) => id === workday.landmark.id);
  } else if (publican || dunefluteInnkeeper) {
    const { id, label, point: [x, y, z] } = workday.landmark;
    marker = await discoverStockInstitution(page, { id, label, kind: 'institution', x: x + .5, y, z: z + .5 },
      dunefluteInnkeeper ? [2542.6, 11, 2698.5] : [x + .6, y - 1, z - 6.5]);
    await showStockInstitution(page, marker);
  } else if (workday.landmark) {
    const { id, label, point: [x, y, z] } = workday.landmark;
    if (courtWorkday) {
      await page.waitForFunction(() => window.__mythwroughtTest.m5ObservedPose().onGround, null, { timeout });
      if (cinnabar) assert.equal(await readStockInstitutionMarker(page, id), null);
      await page.keyboard.down('w');
    }
    try { marker = await readMarker(); }
    finally { if (courtWorkday) await page.keyboard.up('w'); }
    assert.deepEqual(marker, { id, label, kind: 'institution', x: x + .5, y, z: z + .5 });
    if (cinnabar) await showStockInstitution(page, marker);
  } else {
    publicCounter = await readPublicCounter();
    assert.equal(publicCounter.canonicalId, workday.service);
    assert.deepEqual(publicCounter.point, workday.point);
  }

  const counter = workday.course.at(-1);
  const viewpoint = frostmug || dunefluteInnkeeper ? [Math.floor(counter[0]), counter[1], Math.floor(counter[2]) + 2] :
    courtWorkday ? workday.course.at(-2).map(Math.floor) : (athenaeum || publican) ? workday.course.at(-4).map(Math.floor) : workday.point;
  const observeStaff = async restored => {
    const firstFrame = await page.evaluate(({ counter: [x, y, z], viewpoint }) => {
      const game = window.__mythwroughtTest;
      game.teleportCave(...viewpoint);
      game.aimAtStagedPoint(x, y + 1, z);
      return Number(document.querySelector('#scene').dataset.renderedFrames);
    }, { counter, viewpoint });
    const started = performance.now();
    const result = await page.waitForFunction(({ probe, serving, restored }) => {
      const game = window.__mythwroughtTest;
      const staff = game[probe]();
      if (staff?.intent !== serving || staff.actor?.grounded !== true || staff.restored !== restored) return null;
      const { tracked, drawn, glError, contextLost } = game.mobAcceptanceSnapshot(staff.actor.id);
      return tracked && drawn ? { staff, glError, contextLost } : null;
    }, { ...stockCitizen, restored }, { timeout: workdayTimeout, polling: 100 }).then(handle => handle.jsonValue()).catch(async error => {
      const actual = await page.evaluate(probe => {
        const game = window.__mythwroughtTest;
        const staff = game[probe]();
        const { tracked, drawn, glError, contextLost } = game.mobAcceptanceSnapshot(staff?.actor?.id);
        return { staff, pose: game.m5ObservedPose(), tracked: Boolean(tracked), drawn, glError, contextLost,
          renderedFrames: Number(document.querySelector('#scene').dataset.renderedFrames) };
      }, stockCitizen.probe);
      throw Error('The reviewed citizen did not staff the counter: ' + JSON.stringify(actual), { cause: error });
    });
    assert.equal(result.staff.id, workday.citizenId);
    assert.equal(result.staff.registrationRevision, 1);
    assert.equal(result.staff.placementRevision, 1);
    assert.equal(result.glError, 0);
    assert.equal(result.contextLost, false);
    if (workdayProbe !== undefined) workdayTimings.push({ restored, elapsedMs: Math.round(performance.now() - started),
      renderedFrames: Number(await page.locator('#scene').getAttribute('data-rendered-frames')) - firstFrame });
    return result;
  };
  const activeStaff = await observeStaff(false);
  await page.locator('#menu').click();
  const savedStaff = await page.evaluate(probe => window.__mythwroughtTest[probe](), stockCitizen.probe);
  assert.equal(savedStaff.intent, stockCitizen.serving);
  await page.locator('#advancedMenu summary').click();
  await page.locator('#save').click();
  assert.equal(await page.locator('#status').textContent(), 'World edits verified and saved');
  return async () => {
    const restored = await observeStaff(true);
    assert.deepEqual(restored.staff.actor.position, savedStaff.actor.position);
    if (marker) assert.deepEqual(await readMarker(), marker);
    if (institutions) for (const record of institutions)
      assert.deepEqual(await readStockInstitutionMarker(page, record.id), record);
    if (publicCounter) assert.deepEqual(await readPublicCounter(), publicCounter);
    return { ...(marker ? { marker } : { publicCounter }), ...(institutions ? { institutions } : {}), activeStaff, restored,
      sameColdRegistration: true, exactColdServingPosition: true };
  };
}

async function prepareCinnabarQuestReopen(page) {
  const { arrival, market, questId, name, course } = await page.evaluate(async reference => {
    const [{ readCombinedVillagePlacementReceipt }, { readCinnabarMarket, readCinnabarWorkday },
      { readCinnabarQuestStart }] = await Promise.all([
      import('/src/civilization/service-placement.mjs'), import('/src/civilization/cinnabar-citizen.mjs'),
      import('/src/age-of-integration/private-cinnabar-quest.mjs'),
    ]);
    const verified = await readCombinedVillagePlacementReceipt({ indexedDB, reference, isCurrent: () => true });
    const workday = readCinnabarWorkday(verified?.receipt);
    const start = workday && readCinnabarQuestStart(workday);
    if (!start) throw Error('The reviewed Cinnabar town quest is missing');
    return { arrival: start.landmark, market: readCinnabarMarket(workday), questId: start.id, name: start.name,
      course: workday.course };
  }, first.refs[0]);
  const journal = page.getByRole('region', { name: 'Adventure journal' });
  const journalButton = page.getByRole('button', { name: 'Adventure Journal', exact: true });
  const begin = page.getByRole('button', { name, exact: true });
  const readQuest = () => page.evaluate(async ({ seed, generator, arrivalId }) => {
    const { mountainV8DatabaseFactory } = await import('/src/manual-biomes/mountain-v8-isolated-storage.mjs');
    const { GAMEPLAY_DB, GAMEPLAY_STORE } = await import('/src/age-of-integration/gameplay-transactions.mjs');
    const key = JSON.stringify(['world:' + seed, generator, 'civ-adventure:' + arrivalId]);
    return new Promise((resolve, reject) => {
      const open = mountainV8DatabaseFactory(indexedDB).open(GAMEPLAY_DB);
      open.onerror = () => reject(open.error);
      open.onsuccess = () => {
        const database = open.result, transaction = database.transaction(GAMEPLAY_STORE);
        const record = transaction.objectStore(GAMEPLAY_STORE).get(key);
        transaction.oncomplete = () => { database.close(); resolve(record.result); };
        transaction.onabort = () => { database.close(); reject(transaction.error); };
      };
    });
  }, { ...scope, arrivalId: arrival.id });
  const stepOnto = async ({ point: [x, y, z] }, start, observe) => {
    await page.evaluate(({ start, aim }) => {
      const game = window.__mythwroughtTest;
      game.teleportCave(...start);
      game.aimAtStagedPoint(...aim);
    }, { start: start.map(Math.floor), aim: [x + .5, y + 1.55, z + .5] });
    await page.waitForFunction(() => window.__mythwroughtTest.m5ObservedPose().onGround, null, { timeout });
    await page.keyboard.down('w');
    try { await observe(); } finally { await page.keyboard.up('w'); }
  };
  const track = async id => {
    await journalButton.click();
    await journal.getByRole('button', { name: 'Track quest', exact: true }).click();
    assert.equal(await page.locator('#navLandmarkList').inputValue(), id);
    await page.locator('#closeExploration').click();
  };
  const showCompleted = async () => {
    await journal.getByRole('button', { name: 'Completed', exact: true }).click();
    await journal.getByRole('heading', { name, exact: true }).waitFor();
  };
  assert.equal(await begin.isVisible(), false);
  await stepOnto(arrival, course[1], () => begin.waitFor({ timeout: 45000 }));
  await begin.click();
  await track(arrival.id);
  await stepOnto(market, course.at(-2), () => page.waitForFunction(() =>
    document.querySelector('#status')?.textContent === 'Cinnabar market recorded in the Adventure Journal', null, { timeout: 45000 }));
  await track(market.id);
  await journalButton.click();
  await page.getByRole('button', { name: 'Complete ' + name, exact: true }).click();
  await showCompleted();
  const saved = await readQuest();
  const record = JSON.parse(saved);
  assert.equal(record.revision, 3);
  assert.deepEqual(record.receipts.map(receipt => receipt.claim), [questId, market.id, questId + ':complete']);
  assert.deepEqual(JSON.parse(record.receipts[0].request.evidence).point, arrival.point);
  assert.deepEqual(JSON.parse(record.receipts[1].outcome).point, market.point);
  await journal.getByRole('button', { name: 'Close', exact: true }).click();
  const markers = [];
  for (const { id } of [arrival, market]) markers.push(await readStockInstitutionMarker(page, id, true));
  await page.locator('#menu').click();
  await page.locator('#advancedMenu summary').click();
  await page.locator('#save').click();
  assert.equal(await page.locator('#status').textContent(), 'World edits verified and saved');
  return async () => {
    await journalButton.click();
    await showCompleted();
    assert.equal(await readQuest(), saved);
    await journal.getByRole('button', { name: 'Close', exact: true }).click();
    for (const marker of markers) assert.deepEqual(await readStockInstitutionMarker(page, marker.id), marker);
    return { receipts: record.receipts, markers, trackedArrival: arrival.id, trackedMarket: market.id,
      exactColdJournal: true, exactColdMap: true };
  };
}

try {
  if (useWebKit) webkitProfile = await mkdtemp(resolve(tmpdir(), 'mythwrought-webkit-settlement-'));
  else browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE_PATH || undefined,
    args: ['--enable-webgl', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const report = { browser: browser?.version(), scope, placementSha256, pavedStageSha256,
    ...(startupProbe === undefined ? {} : { startupProbe: { deadlineMs: startupTimeout, timings: startupTimings } }),
    ...(workdayProbe === undefined ? {} : { workdayProbe: { deadlineMs: workdayTimeout, timings: workdayTimings } }),
    ...(mountain ? { mountain: { scope: mountainReview.scope, placementSha256: mountainReview.placementSha256,
      pavedStageSha256: mountainReview.pavedStageSha256 },
      larkhollow: { scope: larkhollowReview.scope, placementSha256: larkhollowReview.placementSha256,
        pavedStageSha256: larkhollowReview.pavedStageSha256 },
      brookmere: { scope: brookmereReview.scope, placementSha256: brookmereReview.placementSha256,
        pavedStageSha256: brookmereReview.pavedStageSha256 },
      duneflute: { scope: dunefluteReview.scope, placementSha256: dunefluteReview.placementSha256,
        pavedStageSha256: dunefluteReview.pavedStageSha256 } } : {}), runs: {} };
  if (earlierSnow) {
    const context = await browser.newContext({ viewport: { width: 800, height: 460 }, serviceWorkers: 'block' });
    const page = await context.newPage();
    const launch = origin + '/?alpha-preview=1';
    await page.goto(launch, { waitUntil: 'domcontentloaded' });
    await enterSeed(page, scope.seed);
    const previousRelease = await page.locator('meta[data-mw-release]').getAttribute('data-mw-release');
    const before = await readCity(page);
    assert.equal(before.seed, scope.seed);
    const earlierCount = before.receipts.findIndex(revision => revision === null) / 2;
    assert.ok(Number.isInteger(earlierCount) && earlierCount >= 1 && earlierCount < regions.length);
    assert.equal(before.digest, regions[earlierCount].review.priorSaveSha256);
    assert.deepEqual(before.receipts, revisions.map((revision, index) => index < earlierCount * 2 ? revision : null));
    assert.equal(before.buildings, regions.slice(0, earlierCount).reduce((sum, { city }) => sum + city.plots.length, 0));
    assert.ok(before.witnessRetired);
    sourceRoot = root;
    await page.reload({ waitUntil: 'domcontentloaded' });
    await enterSeed(page, scope.seed);
    const release = await page.locator('meta[data-mw-release]').getAttribute('data-mw-release');
    assert.notEqual(release, previousRelease);
    assert.deepEqual(await readCity(page), before);
    // A release with a shorter reviewed region list can still finish its old reservation.
    const previousReservation = earlierCount === 1 ? scope.generator : scope.generator + ':settlements-v' + earlierCount;
    await page.evaluate(({ key, value }) => localStorage.setItem(key, value), { key: reservationKey, value: previousReservation });
    await page.reload({ waitUntil: 'domcontentloaded' });
    await enterSeed(page, scope.seed);
    assert.deepEqual(await readCity(page), before);
    assert.equal(await page.evaluate(key => localStorage.getItem(key), reservationKey), null);
    report.runs.historicalSnow = { previousRelease, release, ...before, earlierRegionCount: earlierCount,
      earlierReceiptsPreserved: true, noLaterRegionReceiptsCreated: true, originalReservationCompleted: true, exactColdPreviouslyPlayedSave: true };
    await context.close();
  } else if (historical) {
    const context = await browser.newContext({ viewport: { width: 800, height: 460 }, serviceWorkers: 'block' });
    const page = await context.newPage();
    await page.goto(origin + '/rehearse');
    const { saved, cell, material } = await page.evaluate(async ({ seed, generator }) => {
      const { createMountainV8IsolatedWorld } = await import('/src/manual-biomes/mountain-v8-new-world-admission.mjs');
      const { mountainV8Storage, setMountainV8Active } = await import('/src/manual-biomes/mountain-v8-isolated-storage.mjs');
      const { saveM2World } = await import('/src/manual-biomes/m2-runtime-bridge.mjs');
      const { BLOCK } = await import('/src/voxel.mjs');
      const { world } = await createMountainV8IsolatedWorld(String(seed), { confirmed: true, generator });
      const cell = [0, 64, 0], material = BLOCK.STONE;
      if (world.get(...cell) !== BLOCK.AIR || !world.set(...cell, material) || !saveM2World(mountainV8Storage(localStorage), world).ok)
        throw Error('Could not save the historical player edit');
      setMountainV8Active(localStorage, true);
      const saved = Object.fromEntries(Object.entries(localStorage));
      return { saved, cell, material };
    }, scope);
    await page.goto(origin + '/?alpha-preview=1', { waitUntil: 'domcontentloaded' });
    await enterSeed(page, scope.seed);
    const result = await readCity(page);
    assert.equal(result.seed, scope.seed);
    assert.equal(result.generator, scope.generator);
    assert.deepEqual(result.receipts, revisions.map(() => null));
    assert.equal(await page.evaluate(cell => window.__mythwroughtTest.block(...cell), cell), material);
    assert.ok(await page.evaluate(saved => Object.entries(saved).every(([key, value]) => localStorage.getItem(key) === value), saved));
    if (stockCitizen) {
      await page.waitForFunction(() => document.querySelector('#scene')?.dataset.mobWriter === 'active', null, { timeout });
      assert.equal(await page.evaluate(probe => window.__mythwroughtTest[probe](), stockCitizen.probe), null);
    }
    report.runs.historical = { seed: result.seed, generator: result.generator, existingSaveExact: true,
      playerEditPreserved: true, cityReceiptsCreated: 0, ...(stockCitizen ? { [stockCitizen.result + 'Absent']: true } : {}) };
    await context.close();
  }
  for (const interrupt of historical ? [] : offline || retrySetup || initialFallback || firstLaunch || reviewedArchive || athenaeum || publican ? [false] : [false, true]) {
    const options = { viewport: { width: 800, height: 460 }, serviceWorkers: offline ? 'allow' : 'block' };
    const context = useWebKit ? await webkit.launchPersistentContext(webkitProfile, {
      ...options, executablePath: process.env.WEBKIT_EXECUTABLE_PATH || undefined,
    }) : await browser.newContext(options);
    if (useWebKit) webkitContext = context;
    if (temperate) await context.addInitScript(({ key, legacy }) => {
      // Keep the v392 single-city startup rehearsal reproducible. The separate
      // stock-authored-cities audit uses the current untouched reservation.
      const write = Storage.prototype.setItem;
      Storage.prototype.setItem = function (name, value) {
        return write.call(this, name, this === localStorage && name === key &&
          value === legacy + ':authored-cities-v1' ? legacy : value);
      };
    }, { key: reservationKey, legacy: reservationValue });
    if (interrupt) await context.addInitScript(({ interruption, witness, multipleRegions }) => {
      const write = Storage.prototype.setItem;
      Storage.prototype.setItem = function (key, value) {
        if (this === localStorage && key === interruption && this.getItem(witness) && !sessionStorage.getItem('permit-recovery') &&
            (!multipleRegions || sessionStorage.getItem('interrupt-last-region'))) {
          sessionStorage.setItem('interrupted-placement', 'yes');
          throw new DOMException('Simulated storage interruption', 'QuotaExceededError');
        }
        return write.call(this, key, value);
      };
    }, { interruption, witness, multipleRegions: Boolean(mountain) });
    const page = await context.newPage();
    if (useWebKit) report.browser = context.browser()?.version() ?? await page.evaluate(() => navigator.userAgent);
    let startupProgress;
    if (retrySetup) await page.route(catalogRequest, async route => {
      startupProgress = await page.locator('#notice').evaluate(element => ({
        visible: !element.hidden, role: element.getAttribute('role'), message: element.textContent,
      }));
      await route.abort();
    });
    if (interrupt && mountain) await page.route(catalogRequest, async route => {
      await page.evaluate(() => sessionStorage.setItem('interrupt-last-region', 'yes'));
      await route.continue();
    });
    if (retrySetup || initialFallback || firstLaunch) {
      await page.addInitScript(({ selection, reservation, seed, reservationValue }) => {
        const write = Storage.prototype.setItem;
        Storage.prototype.setItem = function (key, value) {
          if (this === localStorage && key === selection && value === String(seed)) {
            if (this.getItem(reservation) === reservationValue) sessionStorage.setItem('reserved-before-select', 'yes');
          }
          return write.call(this, key, value);
        };
      }, { selection: V8_STORAGE_PREFIX + SELECTED_SEED_KEY,
        reservation: reservationKey, seed: scope.seed, reservationValue });
    }
    const warnings = [];
    const requestedGeometry = new Set();
    let geometryRequests = 0;
    page.on('pageerror', error => warnings.push(error.message));
    page.on('console', message => { if (message.type() === 'warning') warnings.push(message.text()); });
    page.on('request', request => {
      const path = new URL(request.url()).pathname;
      if (path.endsWith('.json.gz')) {
        requestedGeometry.add(path);
        geometryRequests++;
      }
    });
    page.on('dialog', dialog => dialog.accept());
    const launch = origin + '/?alpha-preview=1';
    const getPriorSave = () => page.evaluate(keys => keys.map(key => localStorage.getItem(key)), prior);
    let original;
    if (firstLaunch || reviewedArchive) {
      original = [];
      if (reviewedArchive) await recoverReviewedArchive(page);
      if (pearvesperCovenant) console.error('Recovered exact Brookmere placement and paving archive');
      await page.goto(launch, { waitUntil: 'domcontentloaded' });
      if (reviewedArchive && offline) {
        await enterSeed(page, scope.seed);
        await disconnectInstalledShell(page, context);
        if (pearvesperCovenant) console.error('Disconnected the installed Alpha shell');
        await page.reload({ waitUntil: 'domcontentloaded' });
      }
    } else if (initialFallback) {
      await page.goto(origin + '/rehearse');
      await page.evaluate(async ({ generator, priorSeeds }) => {
        const { createMountainV8IsolatedWorld } = await import('/src/manual-biomes/mountain-v8-new-world-admission.mjs');
        for (const seed of priorSeeds) await createMountainV8IsolatedWorld(String(seed), { confirmed: true, generator });
      }, { generator: scope.generator, priorSeeds });
      original = await getPriorSave();
      await page.goto(launch, { waitUntil: 'domcontentloaded' });
    } else {
      const [priorSeed] = priorSeeds;
      if (snow || athenaeum || publican) {
        await page.goto(origin + '/rehearse');
        await page.evaluate(async ({ seed, generator }) => {
          const { createMountainV8IsolatedWorld } = await import('/src/manual-biomes/mountain-v8-new-world-admission.mjs');
          const { mountainV8Storage, setMountainV8Active } = await import('/src/manual-biomes/mountain-v8-isolated-storage.mjs');
          const { saveM2World } = await import('/src/manual-biomes/m2-runtime-bridge.mjs');
          const { world } = await createMountainV8IsolatedWorld(String(seed), { confirmed: true, generator });
          if (!saveM2World(mountainV8Storage(localStorage), world).ok) throw Error('Could not select the prior test world');
          setMountainV8Active(localStorage, true);
        }, { seed: priorSeed, generator: scope.generator });
      }
      await page.goto(launch, { waitUntil: 'domcontentloaded' });
      await enterSeed(page, priorSeed);
      assert.equal(await page.evaluate(() => window.__mythwroughtTest?.fourBiomeProfile()?.seed), priorSeed, warnings.join('\n'));
      if (offline) await disconnectInstalledShell(page, context);
      original = await getPriorSave();
      await page.locator('#menu').click();
      await page.locator('#seedInput').fill(String(scope.seed));
      const navigation = page.waitForEvent('framenavigated', { predicate: frame => frame === page.mainFrame(), timeout }).catch(async error => {
        const message = await page.locator('#seedMessage').textContent();
        throw Error(message + '\nCatalog and geometry files requested ' + requestedGeometry.size + '\n' + warnings.join('\n'), { cause: error });
      });
      await Promise.all([navigation, page.locator('#switchWorld').click()]);
    }
    assert.ok(original.every(Boolean), 'A prior seed is missing');
    await enterSeed(page, scope.seed);
    if (retrySetup || initialFallback || firstLaunch)
      assert.equal(await page.evaluate(() => sessionStorage.getItem('reserved-before-select')), 'yes');
    if (retrySetup) {
      assert.deepEqual(startupProgress, { visible: true, role: 'status',
        message: 'Preparing settlement ' + regions.length + ' of ' + regions.length + '…' });
      assert.equal(await page.locator('#notice').getAttribute('role'), 'alert');
      assert.match(await page.locator('#notice').textContent(), /^World creation refused:/);
      const refused = await readCity(page);
      assert.equal(refused.seed, undefined);
      assert.equal(refused.digest, last.review.priorSaveSha256);
      assert.deepEqual(refused.receipts, receiptsBeforeLast);
      assert.ok(refused.witnessRetired);
      const held = await page.evaluate(async ({ seed, priorSeed }) => {
        const { openCombinedVillagePlayLease } = await import('/src/civilization/placement-owner.mjs');
        const unrelated = await openCombinedVillagePlayLease({ storage: localStorage, seed: priorSeed });
        unrelated.close();
        try {
          const premature = await openCombinedVillagePlayLease({ storage: localStorage, seed });
          premature.close();
          return false;
        } catch (error) { return error.message.includes('New settlement preparation is pending'); }
      }, { seed: scope.seed, priorSeed: priorSeeds[0] });
      assert.ok(held, 'The pending slot admitted a competing reader before placement');
      await page.unroute(catalogRequest);
      await page.reload({ waitUntil: 'domcontentloaded' });
      await enterSeed(page, scope.seed);
    }
    let foreignBytesPreserved;
    if (interrupt) {
      if (mountain) assert.deepEqual((await readCity(page)).receipts, receiptsBeforeLast);
      const torn = await page.evaluate(({ interruption, witness, base }) => {
        const previous = localStorage.getItem(interruption);
        sessionStorage.setItem('permit-recovery', 'yes');
        localStorage.setItem(interruption, 'foreign bytes');
        return { previous, base: localStorage.getItem(base), witness: localStorage.getItem(witness),
          interrupted: sessionStorage.getItem('interrupted-placement') === 'yes' };
      }, { interruption, witness, base });
      assert.ok(torn.interrupted && torn.witness && torn.base, warnings.join('\n'));
      await page.reload({ waitUntil: 'domcontentloaded' });
      await enterSeed(page, scope.seed);
      foreignBytesPreserved = await page.evaluate(({ interruption, witness, base, torn }) =>
        !window.__mythwroughtTest && localStorage.getItem(interruption) === 'foreign bytes' &&
        localStorage.getItem(witness) === torn.witness && localStorage.getItem(base) === torn.base,
      { interruption, witness, base, torn });
      assert.ok(foreignBytesPreserved, 'Stock startup modified a save with foreign bytes');
      await page.evaluate(({ interruption, previous }) => {
        if (previous === null) localStorage.removeItem(interruption);
        else localStorage.setItem(interruption, previous);
      }, { interruption, previous: torn.previous });
      await page.reload({ waitUntil: 'domcontentloaded' });
      await enterSeed(page, scope.seed);
    }
    const result = await readCity(page);
    assert.deepEqual(result, { seed: scope.seed, generator: scope.generator, digest: expected.exact,
      receipts: revisions, buildings: buildingCount, witnessRetired: true }, warnings.join('\n'));
    const readCitizenReopen = stockCitizen ? await prepareCitizenReopen(page) : null;
    const readClinicReopen = gardenCourt ? await prepareGardenCourtReopen(page) : null;
    const readSchoolReopen = cloverbridge ? await prepareCloverbridgeReopen(page) : null;
    const readQuestReopen = cinnabarQuest ? await prepareCinnabarQuestReopen(page) : null;
    const readDepthsReopen = forgottenDepths ? await prepareForgottenDepthsReopen(page) : null;
    const readVillageReopen = mountainVisit || larkhollowVisit || brookmereVisit ? await prepareVillageVisits(page) : null;
    const completedRequests = geometryRequests;
    if (retrySetup) await page.evaluate(({ key, value }) => {
      // Rehearse closing the document after all receipts committed, before reservation retirement.
      localStorage.setItem(key, value);
    }, { key: reservationKey, value: reservationValue });
    await page.reload({ waitUntil: 'domcontentloaded' });
    await enterSeed(page, scope.seed);
    assert.deepEqual(await readCity(page), result);
    if (readCitizenReopen) report[stockCitizen.result] = await readCitizenReopen();
    if (readClinicReopen) report.gardenCourt = await readClinicReopen();
    if (readSchoolReopen) report.cloverbridge = await readSchoolReopen();
    if (readQuestReopen) report.cinnabarQuest = await readQuestReopen();
    if (readDepthsReopen) report.forgottenDepths = await readDepthsReopen();
    if (readVillageReopen) Object.assign(report, await readVillageReopen());
    if (retrySetup) {
      assert.equal(geometryRequests, completedRequests, 'Receipt replay reopened geometry');
      assert.equal(await page.locator('#notice').isHidden(), true);
    }
    assert.deepEqual(await getPriorSave(), original);
    const name = reviewedArchive ? (offline ? 'recoveredInstalledArchive' : 'recoveredExactArchive') :
      interrupt ? 'tornWrite' : offline ? 'installedOffline' : retrySetup ? 'startupRetry' :
      initialFallback ? 'initialFallback' : firstLaunch ? 'firstLaunch' : 'normal';
    report.runs[name] = {
      ...result, ...(interrupt ? { foreignBytesPreserved, ...(mountain ? { dunefluteWriteRecoveredAfterEarlierSettlements: true } : {}) } : {}),
      ...(initialFallback || retrySetup || firstLaunch ? { reservedBeforeSelection: true } : {}),
      ...(reviewedArchive ? { reviewedPairsReplayed: regions.length, freshGeneration: false } : {}),
      ...(retrySetup ? { ...(mountain ? { earlierRegionsPreservedBeforeDunefluteRetry: true } : { unverifiedStartupKeptPristineSave: true }), pendingSlotReaderRefused: true,
        completedReceiptsRetiredReservationWithoutGeometry: true,
        startupProgress, failureAnnounced: true, progressHiddenAfterRecovery: true } : {}),
      coldReopenExact: true, ...(prior.length ? { priorSeedPreserved: true } : {}) };
    await context.close();
    if (useWebKit) webkitContext = null;
  }
  console.log(JSON.stringify(report, null, 2));
} finally {
  await browser?.close();
  await webkitContext?.close();
  if (webkitProfile) await rm(webkitProfile, { recursive: true, force: true });
  server.close();
}
