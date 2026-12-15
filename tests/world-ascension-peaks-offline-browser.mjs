import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { extname, resolve, sep } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { GAME_RELEASE } from '../src/app-update.mjs';
import { WORLD_ASCENSION_GENERATOR, WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR,
  WORLD_ASCENSION_FULL_UNDERWORLD_GENERATOR, WORLD_ASCENSION_GENERATED_DUNGEON_GENERATOR,
  WORLD_ASCENSION_EXTENDED_DUNGEON_GENERATOR, WORLD_ASCENSION_GENERATED_GATEWAY_GENERATOR,
  WORLD_ASCENSION_GENERATED_SPORE_GENERATOR, WORLD_ASCENSION_GENERATED_ROOT_MAZE_GENERATOR,
  WORLD_ASCENSION_LOWEST_STAIR_GENERATOR, WORLD_ASCENSION_GLEAMSTEP_ECOLOGY_GENERATOR,
  WORLD_ASCENSION_SURVEYED_FRONTIER_GENERATOR } from '../src/environment-ground.mjs';
import { V8_ACTIVE_KEY, V8_STORAGE_PREFIX } from '../src/manual-biomes/mountain-v8-isolated-storage.mjs';
import { BIOME_PROFILE_SUFFIX } from '../src/manual-biomes/profile-storage.mjs';
import { SELECTED_SEED_KEY, worldSlotKey } from '../src/seeds.mjs';
import { expandTerrainStorage } from '../src/terrain-save-runs.mjs';
import { openVillagePlacementStage, villagePlacementReceiptReference, readVillageExtensionPlacements } from '../src/civilization/placement-stage.mjs';
import { resolveManualFivePackAsset } from '../src/builder-assets/manual-five-pack.mjs';
import { VILLAGE_ROAD_PAVING_ID } from '../src/civilization/village-road.mjs';
import { BLOCK } from '../src/voxel.mjs';
import { GENERATED_AETHERWILDS_GATEWAY_SEED } from '../src/world-ascension/aetherwilds-gateway.mjs';
import { physicalRegionAt } from '../src/world-height.mjs';
import { DEFAULT_ACTIVE_MOBS } from '../src/mobs/engine.mjs';

const { chromium } = createRequire(import.meta.url)('playwright');
const root = process.cwd();
const scope = '/Mythwrought/';
const fixture = '/prepare-test-profiles';
const crest = [-528, 127, 0];
const approach = [-560, 12, 0];
const historicSeed = 2026, peaksSeed = 180;
const ordinaryReservedSeed = 10301;
const alphaRandomSurvey = process.argv.includes('--alpha-random-survey');
const alphaRandomQuest = alphaRandomSurvey || process.argv.includes('--alpha-random-quest');
const alphaRandomDungeonQuest = process.argv.includes('--alpha-random-dungeon-quest');
const alphaRandomDungeonStair = process.argv.includes('--alpha-random-dungeon-stair');
const alphaOracleLens = process.argv.includes('--alpha-oracle-lens-playthrough');
const alphaOracleCombat = alphaOracleLens || process.argv.includes('--alpha-generated-oracle-combat');
const alphaDrownedMonarch = process.argv.includes('--alpha-generated-drowned-monarch');
const alphaBossRelic = process.argv.find(arg => arg.startsWith('--alpha-boss-relic='))?.split('=')[1];
const alphaGeneratedAmbush = process.argv.includes('--alpha-generated-ambush');
const alphaGeneratedBridge = process.argv.find(arg => arg.startsWith('--alpha-generated-bridge='))?.split('=')[1];
const alphaReviewedBridge = process.argv.includes('--alpha-reviewed-bridge');
const alphaSurveyedBridgeCombat = process.argv.includes('--alpha-surveyed-original-bridge-combat');
const alphaSurveyedBridge = alphaSurveyedBridgeCombat || process.argv.includes('--alpha-surveyed-original-bridge');
assert.ok(!alphaSurveyedBridge || !alphaReviewedBridge && !alphaGeneratedBridge, 'Select one original Mimic bridge profile');
const alphaGeneratedCofferCombat = process.argv.includes('--alpha-generated-coffer-combat');
const alphaGeneratedCoffer = alphaGeneratedCofferCombat || process.argv.includes('--alpha-generated-coffer');
const alphaGeneratedExpedition = alphaOracleCombat || process.argv.includes('--alpha-generated-dungeon-expedition');
const alphaGeneratedVillageServices = process.argv.includes('--alpha-generated-village-services');
const westernStonebridle = process.argv.includes('--alpha-reviewed-stonebridle-west');
const alphaReviewedStonebridle = westernStonebridle || process.argv.includes('--alpha-reviewed-stonebridle');
const stonebridleAnimal = process.argv.find(arg => arg.startsWith('--stonebridle-animal='))?.slice('--stonebridle-animal='.length);
assert.ok(!stonebridleAnimal || alphaReviewedStonebridle && ['cow', 'horse'].includes(stonebridleAnimal),
  'Choose the original Stonebridle cow or horse shelter in the reviewed district test');
const alternateSnowStage = process.argv.find(arg => arg.startsWith('--alternate-snow-stage='))?.slice('--alternate-snow-stage='.length);
const snowbudBranch = process.argv.find(arg => arg.startsWith('--snowbud-branch='))?.slice('--snowbud-branch='.length);
assert.ok(!snowbudBranch || alternateSnowStage, 'Snowbud requires the original alternate Snow predecessor');
const alternateSnowViews = process.argv.find(arg => arg.startsWith('--alternate-snow-views='))?.slice('--alternate-snow-views='.length);
const alternateSnowPictures = process.argv.find(arg => arg.startsWith('--alternate-snow-pictures='))?.slice('--alternate-snow-pictures='.length);
assert.ok(!alternateSnowViews && !alternateSnowPictures || alternateSnowStage && alternateSnowViews && alternateSnowPictures,
  'Snow captures need the exact alternate stage, native camera survey and output directory');
const proceduralSnowStage = alternateSnowStage ??
  process.argv.find(arg => arg.startsWith('--procedural-snow-stage='))?.slice('--procedural-snow-stage='.length);
const alternateSnowServices = process.argv.includes('--alternate-snow-services');
assert.ok(!alternateSnowServices || alternateSnowStage, 'Snow services require the exact alternate Snow stage');
const proceduralSnowShelter = process.argv.includes('--procedural-snow-shelter');
assert.ok(!proceduralSnowShelter || proceduralSnowStage && !alternateSnowStage,
  'The animal shelter requires the exact seed 27193 procedural Snow stage');
const alphaReviewedV55Snow = Boolean(proceduralSnowStage) || process.argv.includes('--alpha-reviewed-v55-snow');
const alphaReviewedV55Residents = process.argv.includes('--alpha-reviewed-v55-residents');
const alphaReviewedV55Supply = process.argv.includes('--alpha-reviewed-v55-supply');
const alphaReviewedV55Trade = alphaReviewedV55Supply || process.argv.includes('--alpha-reviewed-v55-trade');
const alphaReviewedV55Village = alphaReviewedV55Trade || alphaReviewedV55Residents || process.argv.includes('--alpha-reviewed-v55-village');
const alphaExtendedVillageServices = process.argv.includes('--alpha-extended-village-services');
const alphaExtendedSnowServices = process.argv.includes('--alpha-extended-snow-services');
const alphaRootSnowServices = process.argv.includes('--alpha-v52-snow-services');
const alphaExtendedCreation = alphaExtendedVillageServices || alphaExtendedSnowServices || alphaRootSnowServices ||
  process.argv.includes('--alpha-extended-creation');
const alphaGeneratedSeedPlots = process.argv.includes('--alpha-generated-seed-plots');
const alphaGeneratedTimber = process.argv.includes('--alpha-generated-verdant-timber');
const alphaGeneratedStone = process.argv.includes('--alpha-generated-verdant-stone');
const alphaGeneratedWillow = process.argv.includes('--alpha-generated-silver-willow');
const alphaGeneratedWindReturn = process.argv.includes('--alpha-generated-wind-return');
const alphaGeneratedWindArchive = alphaGeneratedWindReturn || process.argv.includes('--alpha-generated-wind-archive');
const alphaGeneratedWindTrial = alphaGeneratedWindArchive || process.argv.includes('--alpha-generated-wind-reliquary');
const alphaGeneratedBloomSanctum = process.argv.includes('--alpha-generated-bloom-sanctum');
const alphaGeneratedMycelialGallery = alphaGeneratedBloomSanctum || process.argv.includes('--alpha-generated-mycelial-gallery');
const alphaGeneratedSporeTrial = alphaGeneratedMycelialGallery || process.argv.includes('--alpha-generated-spore-trial');
const alphaGeneratedHeartwood = process.argv.includes('--alpha-generated-heartwood-sanctum');
const alphaGeneratedRootMaze = alphaGeneratedHeartwood || process.argv.includes('--alpha-generated-root-maze');
const alphaSporeVillageServices = process.argv.includes('--alpha-spore-village-services');
const alphaGeneratedResource = alphaGeneratedSeedPlots || alphaGeneratedTimber || alphaGeneratedStone || alphaGeneratedWillow ||
  alphaGeneratedWindTrial || alphaGeneratedSporeTrial || alphaGeneratedRootMaze;
const alphaGeneratedGatewayExpedition = alphaGeneratedResource || process.argv.includes('--alpha-generated-gateway-expedition');
const alphaGeneratedGateway = alphaSporeVillageServices || alphaGeneratedGatewayExpedition || process.argv.includes('--alpha-generated-gateway');
assert.ok(!(alphaExtendedVillageServices && alphaExtendedSnowServices), 'Run one extended village workday scenario at a time');
assert.ok(!(alphaRandomDungeonQuest && alphaRandomDungeonStair), 'Run one generated dungeon scenario per world');
assert.ok(!alphaBossRelic || ['oracle', 'monarch'].includes(alphaBossRelic), 'Choose the Oracle or Monarch relic');
const alphaRandomDungeon = alphaRandomDungeonQuest || alphaRandomDungeonStair || alphaGeneratedExpedition || alphaGeneratedAmbush ||
  alphaReviewedBridge || alphaSurveyedBridge || Boolean(alphaGeneratedBridge) || alphaGeneratedCoffer || alphaDrownedMonarch || Boolean(alphaBossRelic);
const alphaReviewedCreation = alphaRandomQuest || alphaRandomDungeonQuest || alphaGeneratedVillageServices ||
  process.argv.includes('--alpha-reviewed-creation') || process.argv.includes('--alpha-random-creation');
const alphaPreview = alphaReviewedStonebridle || alphaReviewedV55Snow || alphaReviewedV55Village || alphaReviewedCreation || alphaExtendedCreation || alphaRandomDungeon || alphaGeneratedGateway ||
  process.argv.includes('--alpha-preview-creation');
const creationOnly = process.argv.includes('--creation-only') || alphaPreview;
const concurrentFirstLaunch = process.argv.includes('--concurrent-first-launch');
const delayFirstLaunchActivation = process.argv.includes('--delay-first-launch-activation');
const singleReviewedStartup = process.argv.includes('--single-reviewed-startup');
const reviewedStageFallback = process.argv.includes('--reviewed-stage-fallback');
assert.ok(!singleReviewedStartup || alphaPreview && !concurrentFirstLaunch);
assert.ok(!reviewedStageFallback || singleReviewedStartup);
assert.ok(!delayFirstLaunchActivation || concurrentFirstLaunch);
const createdSeed = alphaPreview ? -743 : peaksSeed;
const createdGenerator = alphaPreview ? WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR : WORLD_ASCENSION_LOWEST_STAIR_GENERATOR;
const startupTimeout = Number(process.env.MYTHWROUGHT_STARTUP_PROBE_MS || 120000);
assert.ok(Number.isSafeInteger(startupTimeout) && startupTimeout > 0, 'Invalid startup probe timeout');
const stairCell = [404, -177, 124];
const viewport = alphaReviewedStonebridle || alphaReviewedV55Snow || alphaReviewedV55Village || alphaRandomDungeon || alphaGeneratedVillageServices || alphaExtendedCreation || alphaGeneratedGateway ?
  { width: 720, height: 360 } : { width: 956, height: 440 };
const mime = { '.html': 'text/html', '.mjs': 'text/javascript', '.js': 'text/javascript',
  '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json',
  '.svg': 'image/svg+xml', '.png': 'image/png' };

const server = createServer(async (request, response) => {
  try {
    const path = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
    if (path === fixture) return response.writeHead(200, { 'Content-Type': 'text/html' }).end('<!doctype html>');
    if (!path.startsWith(scope)) return response.writeHead(404).end();
    const file = resolve(root, path.slice(scope.length) || 'index.html');
    if (!file.startsWith(root + sep)) return response.writeHead(404).end();
    const bytes = await readFile(file);
    response.writeHead(200, { 'Content-Type': mime[extname(file)] ?? 'application/octet-stream',
      'Cache-Control': 'no-store' }).end(bytes);
  } catch {
    response.writeHead(404).end();
  }
});
await new Promise(ready => server.listen(0, '127.0.0.1', ready));
const url = 'http://127.0.0.1:' + server.address().port;
let browser, page;
let phase = 'profile preparation';
const errors = [];
const startupTimings = [];
const startPhase = message => { phase = message; if (alphaPreview) console.error(message); };

function useFreshSeed(candidates) {
  const random = crypto.getRandomValues.bind(crypto);
  let index = 0;
  crypto.getRandomValues = values => {
    if (values instanceof Int32Array && values.length === 1) {
      values[0] = candidates[Math.min(index++, candidates.length - 1)];
      return values;
    }
    return random(values);
  };
}

async function settle(page, seed, generator) {
  const started = performance.now();
  try {
    await page.waitForFunction(({ seed, generator }) => {
      const profile = window.__mythwroughtTest?.fourBiomeProfile();
      return profile?.seed === seed && profile.generator === generator && document.querySelector('#notice')?.hidden &&
        Number(document.querySelector('#scene')?.dataset.loadedChunks) >= 18;
    }, { seed, generator }, { timeout: startupTimeout });
  } finally {
    startupTimings.push({ phase, seed, elapsedMs: Math.round(performance.now() - started) });
  }
}

async function installCandidateCache() {
  await page.evaluate(async scope => {
    const { ensureM5OfflineCache } = await import(scope + 'src/manual-biomes/m5-offline-registration.mjs');
    const installed = await ensureM5OfflineCache();
    if (!installed.supported) throw Error(installed.reason);
  }, scope);
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller), null, { timeout: startupTimeout });
}

const saveKeys = seed => [V8_STORAGE_PREFIX + worldSlotKey(seed), V8_STORAGE_PREFIX + worldSlotKey(seed) + BIOME_PROFILE_SUFFIX];
const save = seed => page.evaluate(keys => keys.map(key => localStorage.getItem(key)), saveKeys(seed));

const readGameplayScopeBytes = (seed, profile, generation, worldId = 'world:' + seed) => page.evaluate(async ({ scope, prefix, key }) => {
  const { GAMEPLAY_DB, GAMEPLAY_STORE } = await import(scope + 'src/age-of-integration/gameplay-transactions.mjs');
  return new Promise((resolve, reject) => {
    const open = indexedDB.open(prefix + GAMEPLAY_DB);
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result, transaction = db.transaction(GAMEPLAY_STORE);
      const read = transaction.objectStore(GAMEPLAY_STORE).get(key);
      transaction.oncomplete = () => { db.close(); resolve(read.result); };
      transaction.onabort = () => { db.close(); reject(transaction.error); };
    };
  });
}, { scope, prefix: V8_STORAGE_PREFIX, key: JSON.stringify([worldId, profile, generation]) });
const readGameplayBytes = (seed, generator, source) => readGameplayScopeBytes(seed, generator, source);

async function walkToDungeonPoint(point, timeout = 60000) {
  await page.evaluate(([x, feet, z]) => window.__mythwroughtTest.aimAtStagedPoint(x + .5, feet + 1.55, z + .5), point);
  await page.keyboard.down('w');
  try {
    await page.waitForFunction(([x, feet, z]) => {
      const pose = window.__mythwroughtTest.m5ObservedPose();
      return pose.onGround && Math.abs(pose.feet - feet) < .035 &&
        Math.hypot(pose.x - x - .5, pose.z - z - .5) < .28;
    }, point, { timeout });
  } finally { await page.keyboard.up('w'); }
}

const moveToDungeonStation = point => page.evaluate(cell => window.__mythwroughtTest.teleportCave(...cell), point);

const waitForDungeonRevision = revision => page.waitForFunction(expected =>
  window.__mythwroughtTest.forgottenDepthsDiscovery()?.revision === expected,
revision, { timeout: 30000 });

async function crossDungeonRooms(from, to) {
  // Stage inside the known room so the player still walks the entire corridor.
  const inset = to.map((coordinate, axis) => 7 * Math.sign(coordinate - from[axis]));
  const start = from.map((coordinate, axis) => coordinate + inset[axis]);
  const end = to.map((coordinate, axis) => coordinate - inset[axis]);
  await moveToDungeonStation(start);
  await page.waitForFunction(() => window.__mythwroughtTest.m5ObservedPose().onGround);
  await walkToDungeonPoint(end);
  return { start, end };
}

async function prepareGeneratedSlot(appUrl, seed, generator, prepare) {
  const context = await browser.newContext({ viewport, isMobile: true, hasTouch: true });
  page = await context.newPage();
  page.on('pageerror', error => errors.push(error.message));
  startPhase('prepare the exact native generated save');
  await page.goto(url + fixture);
  const created = await page.evaluate(async ({ scope, seed, generator }) => {
    const { initializeFirstMountainV8World } = await import(scope + 'src/manual-biomes/mountain-v8-new-world-admission.mjs');
    return initializeFirstMountainV8World({ chooseSeed: () => seed, generator });
  }, { scope, seed, generator });
  assert.deepEqual(created, { created: true, seed });
  const prepared = await prepare?.();
  await page.goto(appUrl, { waitUntil: 'domcontentloaded' });
  await settle(page, seed, generator);
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller), null, { timeout: startupTimeout });
  const fresh = await save(seed);
  await context.setOffline(true);
  return { context, fresh, prepared };
}

async function readGeneratedVillage(identity, includePack3 = false) {
  return page.evaluate(async ({ scope, identity, includePack3 }) => {
    const [{ readReviewedSettlementReceipts }, { readVillagePlacementSave }, { mountainV8Storage }] = await Promise.all([
      import(scope + 'src/civilization/reviewed-settlement-startup.mjs'),
      import(scope + 'src/civilization/placement-save-repair.mjs'),
      import(scope + 'src/manual-biomes/mountain-v8-isolated-storage.mjs'),
    ]);
    const bytes = readVillagePlacementSave(mountainV8Storage(localStorage), identity.seed, { includePack3 });
    const receipts = await readReviewedSettlementReceipts({ ...identity, indexedDB, verifyCurrent: () => true });
    return { bytes, receipts };
  }, { scope, identity, includePack3 });
}

async function observeWorker(worker, probe, intent, restored = false) {
  await moveToDungeonStation(worker.view);
  await page.evaluate(([x, y, z]) => window.__mythwroughtTest.aimAtStagedPoint(x, y + 1, z), worker.at);
  const staff = await page.waitForFunction(({ probe, intent, restored, id }) => {
    const game = window.__mythwroughtTest, current = game[probe](id);
    if (current?.intent !== intent || !current.actor?.grounded || current.restored !== restored) return null;
    const { tracked, drawn, glError, contextLost } = game.mobAcceptanceSnapshot(current.actor.id);
    return tracked && drawn && glError === 0 && !contextLost ? current : null;
  }, { probe, intent, restored, id: worker.id }, { timeout: 210000, polling: 125 }).then(handle => handle.jsonValue()).catch(async error => {
    const actual = await page.evaluate(({ probe, id }) => {
      const game = window.__mythwroughtTest, staff = game[probe](id);
      const { tracked, drawn, glError, contextLost, renderedFrames } = game.mobAcceptanceSnapshot(staff?.actor?.id);
      return { staff, pose: game.m5ObservedPose(), writer: document.querySelector('#scene').dataset.mobWriter,
        tracked: Boolean(tracked), drawn, glError, contextLost, renderedFrames };
    }, { probe, id: worker.id });
    throw Error(probe + ' did not reach its grounded serving pose: ' + JSON.stringify(actual), { cause: error });
  });
  assert.equal(staff.id, worker.id);
  assert.equal(staff.registrationRevision, 1);
  assert.equal(staff.placementRevision, 1);
  return staff;
}

async function saveServingWorker(probe, intent, id) {
  await page.locator('#menu').tap();
  const saved = await page.evaluate(({ probe, id }) => window.__mythwroughtTest[probe](id), { probe, id });
  assert.equal(saved.intent, intent);
  const advanced = page.locator('#advancedMenu');
  if (await advanced.getAttribute('open') === null) await advanced.locator('summary').tap();
  await page.locator('#save').tap();
  await page.getByText('World edits verified and saved', { exact: true }).waitFor();
  await page.locator('#closeHelp').tap();
  return saved.actor.position;
}

async function verifyGeneratedVillageServices({ identity, village, dungeonSource, graph, includePack3 = false }) {
  const { seed, generator } = identity;
  const service = await page.evaluate(async ({ scope, placement, seed, generator }) => {
    const [{ readSunshaleCourt, readSunshaleWorkday }, { readRedwashWorkday }] = await Promise.all([
      import(scope + 'src/civilization/sunshale-citizen.mjs'), import(scope + 'src/civilization/redwash-citizen.mjs'),
    ]);
    const sunshale = readSunshaleWorkday(placement), court = readSunshaleCourt(placement);
    const redwash = readRedwashWorkday(placement, { worldId: 'world:' + seed, profileId: generator });
    const key = workplace => 'mythwrought-civ-' + workplace + '-workday-v1:' + seed;
    return { court,
      attendant: { id: sunshale.citizenId, view: sunshale.course.at(-2).map(Math.floor),
        at: sunshale.course.at(-1), key: key(sunshale.workplace) },
      merchant: { id: redwash.id, view: redwash.placement.point, at: redwash.shifts[0].at(-1), key: key(redwash.workplace) },
      counter: { id: redwash.placement.service, point: redwash.placement.point } };
  }, { scope, placement: village.receipts.placement, seed, generator });

  async function observeCourtOnMap() {
    await page.locator('#miniMapButton').tap();
    const list = page.locator('#navLandmarkList');
    await list.locator(`option[value="${service.court.id}"]`).waitFor({ state: 'attached' });
    await list.selectOption(service.court.id);
    await page.waitForFunction(label => document.querySelector('#navMarkerStatus').textContent.startsWith(label + ' · '), service.court.label);
    await page.locator('#closeExploration').tap();
  }
  const workdayKeys = [service.attendant.key, service.merchant.key].map(key => V8_STORAGE_PREFIX + key);
  const readWorkdays = () => page.evaluate(keys => keys.map(key => localStorage.getItem(key)), workdayKeys);
  const readServingPositions = workdays => workdays.map(bytes => JSON.parse(JSON.parse(bytes).payload).movement.position);

  startPhase('follow the original temple approach and observe the serving attendant');
  await moveToDungeonStation(service.attendant.view);
  await page.waitForFunction(() => window.__mythwroughtTest.m5ObservedPose().onGround);
  await walkToDungeonPoint(service.court.point);
  await observeCourtOnMap();
  await observeWorker(service.attendant, 'stockSunshaleAttendant', 'attend-lamp-court');
  const savedAttendant = await saveServingWorker('stockSunshaleAttendant', 'attend-lamp-court');
  startPhase('observe the grounded butcher and save both generated workdays');
  await observeWorker(service.merchant, 'stockRedwashMerchant', 'staff-counter');
  const readCounter = () => page.evaluate(() => window.__mythwroughtTest.stockRedwashCounter());
  const counter = await page.waitForFunction(() => window.__mythwroughtTest.stockRedwashCounter(), null,
    { timeout: 20000, polling: 125 }).then(handle => handle.jsonValue());
  assert.equal(counter.canonicalId, service.counter.id);
  assert.deepEqual(counter.point, service.counter.point);
  const savedMerchant = await saveServingWorker('stockRedwashMerchant', 'staff-counter');
  assert.deepEqual(readServingPositions(await readWorkdays()), [savedAttendant, savedMerchant]);
  // The normal pagehide handler saves the final active workday. Observe its committed
  // bytes after that handler, so time spent at the counter may advance before closing.
  const closingSnapshot = 'mythwrought-test-closing-workdays';
  await page.evaluate(({ closingSnapshot, workdayKeys }) => {
    window.addEventListener('pagehide', () =>
      sessionStorage.setItem(closingSnapshot, JSON.stringify(workdayKeys.map(key => localStorage.getItem(key)))), { once: true });
  }, { closingSnapshot, workdayKeys });

  startPhase('restore both generated village workdays from the offline slot');
  assert.ok((await page.reload({ waitUntil: 'domcontentloaded' })).fromServiceWorker());
  await settle(page, seed, generator);
  const closingWorkdays = await page.evaluate(key => JSON.parse(sessionStorage.getItem(key)), closingSnapshot);
  assert.deepEqual(await readWorkdays(), closingWorkdays);
  assert.deepEqual(readServingPositions(closingWorkdays), [savedAttendant, savedMerchant]);
  startPhase('verify the exact restored Redwash workday');
  const merchant = await observeWorker(service.merchant, 'stockRedwashMerchant', 'staff-counter', true);
  assert.deepEqual(merchant.actor.position, savedMerchant);
  assert.deepEqual(await readCounter(), counter);
  if (identity.seed === 27206) {
    const [x, y, z] = service.counter.point;
    await moveToDungeonStation([x + 1, y, z]);
    await page.waitForFunction(() => window.__mythwroughtTest.m5ObservedPose().onGround);
    assert.equal(await readCounter(), null);
  }
  startPhase('verify the exact restored Sunshale workday');
  const attendant = await observeWorker(service.attendant, 'stockSunshaleAttendant', 'attend-lamp-court', true);
  assert.deepEqual(attendant.actor.position, savedAttendant);
  await observeCourtOnMap();
  assert.deepEqual(await readGeneratedVillage(identity, includePack3), village);
  assert.equal((await dungeonSource()).graph, graph);
  return { court: service.court, counter, attendant, merchant, exactOfflineWorkdays: true,
    ...(identity.seed === 27206 ? { neighboringCounterRefused: true } : {}) };
}


async function verifyGeneratedRedwashTrade(identity, village) {
  const { readRedwashWorkday } = await import('../src/civilization/redwash-citizen.mjs');
  const { combinedVillagePlacementScope } = await import('../src/civilization/service-placement.mjs');
  const workday = readRedwashWorkday(village.receipts.placement, {
    worldId: 'world:' + identity.seed, profileId: identity.generator,
  });
  assert.ok(workday);
  const owner = combinedVillagePlacementScope(identity);
  const read = () => readGameplayScopeBytes(identity.seed, owner.profileId, owner.generation, owner.worldId);
  const button = page.getByRole('button',{ name:'Trade',exact:true });
  const panel = page.getByRole('dialog',{ name:'Trade at Redwash' });
  const [x,y,z] = workday.placement.point;
  const move = async point => {
    await moveToDungeonStation(point);
    await page.waitForFunction(() => window.__mythwroughtTest.m5ObservedPose().onGround);
  };
  startPhase('refuse the neighboring tile and observe Redwash stock service');
  await move([x+1,y,z]);
  await button.waitFor({state:'hidden'});
  assert.equal(await page.evaluate(()=>window.__mythwroughtTest.stockRedwashCounter()),null);
  const before = JSON.parse(await read());
  assert.equal(before.revision,2);
  await move([x,y,z]);

  async function trade(name,coins) {
    await button.tap({timeout:90000});
    await panel.waitFor({state:'visible'});
    await panel.locator('article').filter({hasText:name}).getByRole('button',{name:'Review offer',exact:true}).tap();
    await panel.getByText(coins+' coins — confirm to trade.',{exact:true}).waitFor();
    await panel.getByRole('button',{name:'Confirm trade',exact:true}).tap();
    await panel.getByText('Trade confirmed.',{exact:true}).waitFor();
    await panel.getByRole('button',{name:'Close',exact:true}).tap();
    const raw = await read();
    return JSON.parse(raw);
  }
  startPhase('buy one Dry Twig at the stocked counter');
  const bought = await trade('Buy Dry Twig',120);
  const boughtState = JSON.parse(bought.state);
  assert.equal(boughtState.inventory.stock['artifice:material:dry-twig'],1);
  assert.deepEqual(boughtState.merchantAccount,{wallet:880,funds:1120,stock:7,revision:1});
  assert.equal(boughtState.merchantOffer.terms.currencyRef,'adventure:coin');
  assert.deepEqual(bought.receipts.slice(0,2),before.receipts);

  startPhase('sell the same Dry Twig through the original Adventure panel');
  const sold = await trade('Sell Dry Twig',80), soldState = JSON.parse(sold.state);
  assert.deepEqual(soldState.inventory.stock,{});
  const {wallet,funds,stock}=soldState.merchantAccount;
  assert.deepEqual([wallet,funds,stock],[960,1040,8]);
  assert.deepEqual(sold.receipts.slice(0,bought.revision),bought.receipts);
  const committed = sold.receipts.filter(row=>row.request.source==='civ:commerce:action');
  assert.equal(committed.length,2);
  const closing=await read();

  startPhase('reopen the exact Redwash purse, inventory and trade receipts offline');
  assert.ok((await page.reload({waitUntil:'domcontentloaded'})).fromServiceWorker());
  await settle(page,identity.seed,identity.generator);
  await page.locator('#scene[data-mob-writer=active]').waitFor({timeout:startupTimeout});
  assert.equal(await read(),closing);
  assert.deepEqual(await readGeneratedVillage(identity),village);
  let supply=null;
  if(alphaReviewedV55Supply){
    startPhase('buy again and wait for an original Redwash workday to complete');
    await move([x,y,z]);
    await trade('Buy Dry Twig',120);
    const effective=JSON.parse(await read()),effectiveState=JSON.parse(effective.state);
    const cycle=await page.evaluate(()=>window.__mythwroughtTest.stockRedwashMerchant().completedCycles);
    const staffed=await page.waitForFunction(previous=>{
      const probe=window.__mythwroughtTest;
      const observed=probe.stockRedwashMerchant()?.completedCycles;
      return observed>previous&&probe.stockRedwashCounter()?observed:null;
    },cycle,{timeout:150000,polling:100}).then(handle=>handle.jsonValue());
    await button.tap();
    await panel.waitFor({state:'visible'});
    const receiptBytes=await read(),restocked=JSON.parse(receiptBytes);
    const state=JSON.parse(restocked.state),receipt=restocked.receipts.at(-1);
    assert.equal(restocked.revision,effective.revision+1);
    assert.equal(receipt.request.source,'civ:commerce:restock');
    assert.equal(Number(receipt.request.evidence),staffed);
    assert.equal(state.merchantAccount.lastSupplyCycle,staffed);
    assert.equal(state.merchantAccount.stock,Math.min(8,effectiveState.merchantAccount.stock+2));
    assert.deepEqual([state.merchantAccount.wallet,state.merchantAccount.funds],
      [effectiveState.merchantAccount.wallet,effectiveState.merchantAccount.funds]);
    assert.deepEqual(state.inventory,effectiveState.inventory);
    await panel.getByRole('button',{name:'Close',exact:true}).tap();
    assert.ok((await page.reload({waitUntil:'domcontentloaded'})).fromServiceWorker());
    await settle(page,identity.seed,identity.generator);
    assert.equal(await read(),receiptBytes);
    supply={staffed,receipt,exactOfflineRecovery:true};
  }
  return {counter:workday.placement.point,wallet,funds,stock,receiptCount:sold.revision,
    buy:boughtState.merchantAccount,committed,neighborRefused:true,exactOfflineRecovery:true,...(supply?{supply}:{})};
}

async function verifyGeneratedFrostmug(identity, receipt) {
  const worker = await page.evaluate(async ({ scope, receipt, seed, prefix }) => {
    const { readFrostmugWorkday } = await import(scope + 'src/civilization/frostmug-citizen.mjs');
    const workday = readFrostmugWorkday(receipt);
    if (!workday || readFrostmugWorkday({ ...receipt, claim: receipt.claim + ':foreign' })) throw Error('Unverified Frostmug placement');
    return { id: workday.citizenId, view: workday.landmark.point, at: workday.course.at(-1),
      landmark: workday.landmark, key: prefix + 'mythwrought-civ-' + workday.workplace + '-workday-v1:' + seed };
  }, { scope, receipt, seed: identity.seed, prefix: V8_STORAGE_PREFIX });
  const probe = 'stockFrostmugInnkeeper', intent = 'serve-at-counter';
  startPhase('observe the grounded Frostmug innkeeper and save the workday');
  await observeWorker(worker, probe, intent);
  await saveServingWorker(probe, intent);
  const closingSnapshot = 'mythwrought-test-closing-frostmug';
  await page.evaluate(({ closingSnapshot, key }) => {
    window.addEventListener('pagehide', () => sessionStorage.setItem(closingSnapshot, localStorage.getItem(key)), { once: true });
  }, { closingSnapshot, key: worker.key });
  startPhase('restore the original Frostmug workday offline');
  assert.ok((await page.reload({ waitUntil: 'domcontentloaded' })).fromServiceWorker());
  await settle(page, identity.seed, identity.generator);
  const [closing, reopened] = await page.evaluate(({ closingSnapshot, key }) =>
    [sessionStorage.getItem(closingSnapshot), localStorage.getItem(key)], { closingSnapshot, key: worker.key });
  assert.ok(closing);
  assert.equal(reopened, closing);
  const innkeeper = await observeWorker(worker, probe, intent, true);
  assert.deepEqual(innkeeper.actor.position, JSON.parse(JSON.parse(closing).payload).movement.position);
  return { landmark: worker.landmark, innkeeper, exactOfflineWorkday: true };
}

async function verifyProceduralSnowResident(identity) {
  const { proceduralSnowHomes: [home] } = await (alternateSnowStage
    ? import('../assets/civilization/seed38612-v55-snow/residents.mjs')
    : import('../assets/civilization/seed27193-v55-snow/procedural-residents.mjs'));
  const [x, y, z] = home.route[0];
  const worker = { id: home.id, view: [Math.floor(x), y, Math.floor(z) - 6], at: home.route[0] };
  const probe = 'stockRimepineResident', intent = 'pause-at-home-door';
  const key = V8_STORAGE_PREFIX + 'mythwrought-civ-' + home.id + '-workday-v1:' + identity.seed;
  startPhase('observe the Rimepine Shelter resident reach the original front door');
  const previous = alternateSnowStage ? await page.waitForFunction(() => window.__mythwroughtTest.stockRimepineResident(),
    null, { timeout: startupTimeout }).then(handle => handle.jsonValue()) : null;
  const first = await observeWorker(worker, probe, intent, previous?.restored ?? false);
  const saved = await saveServingWorker(probe, intent);
  assert.ok(Math.hypot(saved[0] - x, saved[2] - z) < .15);
  const closingSnapshot = 'mythwrought-test-closing-rimepine';
  await page.evaluate(({ closingSnapshot, key }) => {
    window.addEventListener('pagehide', () => sessionStorage.setItem(closingSnapshot, localStorage.getItem(key)), { once: true });
  }, { closingSnapshot, key });
  startPhase('recover the same Rimepine Shelter resident workday from the installed cache');
  assert.ok((await page.reload({ waitUntil: 'domcontentloaded' })).fromServiceWorker());
  await settle(page, identity.seed, identity.generator);
  const [closing, reopened] = await page.evaluate(({ closingSnapshot, key }) =>
    [sessionStorage.getItem(closingSnapshot), localStorage.getItem(key)], { closingSnapshot, key });
  assert.ok(closing);
  assert.equal(reopened, closing);
  const resident = await observeWorker(worker, probe, intent, true);
  assert.equal(resident.id, first.id);
  assert.deepEqual(resident.actor.position, JSON.parse(JSON.parse(closing).payload).movement.position);
  return { bed: home.bed, originalRoutePositions: home.route.length, resident, exactOfflineWorkday: true };
}

async function verifyBrumewickResidents(identity) {
  const { proceduralSnowHomes } = await import('../assets/civilization/seed38612-v55-snow/residents.mjs');
  const residents = [];
  const probe = 'stockSnowVillageResident', intent = 'rest-at-bedside';
  for (const home of proceduralSnowHomes.filter(row => row.house === 'r1:house:snow:small:011')) {
    const worker = { id: home.id, view: home.route.at(-4).map(Math.floor), at: home.route.at(-1) };
    const key = V8_STORAGE_PREFIX + 'mythwrought-civ-' + home.id + '-workday-v1:' + identity.seed;
    startPhase('observe the grounded Brumewick resident of the ' + home.room);
    const previous = await page.waitForFunction(id => window.__mythwroughtTest.stockSnowVillageResident(id),
      home.id, { timeout: startupTimeout }).then(handle => handle.jsonValue());
    const arrived = await observeWorker(worker, probe, intent, previous.restored);
    assert.ok(Math.hypot(...arrived.actor.position.map((value, axis) => value - worker.at[axis])) < .14);
    await saveServingWorker(probe, intent, home.id);
    const closingSnapshot = 'mythwrought-test-snow-workday:' + home.id;
    await page.evaluate(({ closingSnapshot, key }) => {
      window.addEventListener('pagehide', () => sessionStorage.setItem(closingSnapshot, localStorage.getItem(key)), { once: true });
    }, { closingSnapshot, key });
    assert.ok((await page.reload({ waitUntil: 'domcontentloaded' })).fromServiceWorker());
    await settle(page, identity.seed, identity.generator);
    const [closing, reopened] = await page.evaluate(({ closingSnapshot, key }) =>
      [sessionStorage.getItem(closingSnapshot), localStorage.getItem(key)], { closingSnapshot, key });
    assert.ok(closing);
    assert.equal(reopened, closing);
    const resident = await observeWorker(worker, probe, intent, true);
    assert.deepEqual(resident.actor.position, JSON.parse(JSON.parse(closing).payload).movement.position);
    residents.push({ bed: home.bed, room: home.room, resident, exactOfflineWorkday: true });
  }
  assert.equal(residents.length, 2);
  return residents;
}

async function verifyProceduralSnowShelter(identity) {
  const [{ review }, { mobSaveKey }] = await Promise.all([
    alternateSnowStage ? import('../assets/civilization/seed38612-v55-snow/review.mjs')
      : import('../assets/civilization/seed27193-v55-snow/procedural-review.mjs'),
    import('../src/mobs/live-game.mjs'),
  ]);
  const stable = review.selection.find(plot => plot.canonicalId === 'r1:stable:snow:small:004');
  const [x, y, z] = stable.origin;
  const stance = [x + 15, y + 1, z + 7];
  const key = V8_STORAGE_PREFIX + mobSaveKey(identity.seed);
  const menu = page.locator('#menu');
  const advanced = page.locator('#advancedMenu');
  const openMenu = async () => {
    await menu.tap();
    if (!await advanced.evaluate(node => node.open)) await advanced.locator('summary').tap();
  };
  const status = async () => {
    await page.locator('#mobStatus').tap();
    return page.locator('#mobInfo').textContent();
  };
  const reachPen = async () => {
    await moveToDungeonStation(stance);
    await page.waitForFunction(() => {
      const game = window.__mythwroughtTest;
      return game.m5ObservedPose().onGround && game.flightInfo().resident;
    });
  };
  const sheltered = /Cow sheltered at Icetrail Hollow Windbreak Stable/;
  startPhase('verify ordinary shelter recognition in the original Icetrail pen');
  await reachPen();
  await openMenu();
  const cow = await page.evaluate(() => {
    window.__mythwroughtTest.setOrientation(Math.PI, 0);
    return window.__mythwroughtTest.mobAcceptanceFixture('cow', { freeze: false, preserveCitizens: true });
  });
  assert.equal(cow.position[1], y + 1);
  assert.ok(cow.position[0] >= x + 12 && cow.position[0] < x + 17 &&
    cow.position[2] >= z + 3 && cow.position[2] < z + 9);
  assert.doesNotMatch(await status(), sheltered);
  await page.locator('#mobInteract').tap();
  assert.match(await page.locator('#mobInfo').textContent(), /Cow tamed/);
  await page.locator('#mobStay').tap();
  assert.match(await page.locator('#mobInfo').textContent(), /Cow ordered to stay/);
  assert.match(await status(), sheltered);
  const record = await page.evaluate(key => JSON.parse(JSON.parse(localStorage.getItem(key)).payload), key);
  assert.ok(record.stayingTames.includes(cow.entityId));

  startPhase('recover the same owned cow and shelter acknowledgement offline');
  assert.ok((await page.reload({ waitUntil: 'domcontentloaded' })).fromServiceWorker());
  await settle(page, identity.seed, identity.generator);
  await page.locator('#scene[data-mob-writer=active]').waitFor({ timeout: startupTimeout });
  await reachPen();
  const actor = await page.waitForFunction(id => window.__mythwroughtTest.mobAcceptanceSnapshot(id).tracked,
    cow.entityId).then(handle => handle.jsonValue());
  assert.equal(actor.id, cow.entityId);
  await page.evaluate(([x, feet, z]) => window.__mythwroughtTest.aimAtStagedPoint(x, feet + .65, z), actor.position);
  await openMenu();
  assert.match(await status(), sheltered);
  const reopened = await page.evaluate(key => JSON.parse(JSON.parse(localStorage.getItem(key)).payload), key);
  assert.deepEqual(reopened.stayingTames, record.stayingTames);
  assert.deepEqual(reopened.tamed, record.tamed);
  await page.locator('#closeHelp').tap();
  return { stable, cow, recoveredId: actor.id, untamedRefused: true, exactOfflineOwnership: true };
}

async function verifyFirstPreview(page) {
  const galleryThreshold = [405, -181, 128];
  assert.equal(await page.evaluate(point => window.__mythwroughtTest.block(...point), galleryThreshold), 0);
  const dungeon = await page.evaluate(() => window.__mythwroughtTest.forgottenDepthsSource?.());
  assert.equal(dungeon?.graph, 'fd1:ea34827bc9b99ae0');
  const entry = page.getByRole('button', { name: 'Adventure Journal', exact: true });
  await entry.tap({ timeout: 60000 });
  const journal = page.locator('dialog.adventure-fixture-dialog');
  await journal.getByRole('button', { name: 'Begin First Descent', exact: true }).tap({ timeout: 60000 });
  await journal.getByRole('button', { name: 'Begin Forgotten Passages', exact: true }).tap({ timeout: 60000 });
  await journal.getByRole('heading', { name: 'First Descent', exact: true }).waitFor();
  await journal.getByRole('heading', { name: 'Forgotten Passages', exact: true }).waitFor();
  await journal.getByRole('button', { name: 'Close', exact: true }).tap();
  return { galleryThreshold, dungeon, firstDescent: true, forgottenPassages: true };
}

async function walkSecondGallery(page, readCell, reload) {
  const { results } = JSON.parse(await readFile(new URL(
    '../docs/developer-checkpoints/evidence/2026-12-04/v45-connected-galleries-native.json', import.meta.url)));
  const { stairJunction, bridge, threshold, wall, material, support, floorMaterial, exactOfflineSavePayload } =
    results.find(row => row.seed === createdSeed && row.galleryMounted);
  const before = await save(createdSeed);
  const native = JSON.parse(expandTerrainStorage(before[0]));
  assert.deepEqual(exactOfflineSavePayload.edits, [[...wall, 0]]);
  assert.ok(native.edits.every(edit => !wall.every((coordinate, axis) => edit[axis] === coordinate)));
  await page.evaluate(point => window.__mythwroughtTest.teleportCave(...point), stairJunction);
  await page.waitForFunction(() => window.__mythwroughtTest.m5ObservedPose().onGround);
  const elbow = bridge.findLast(point => point[0] === stairJunction[0]);
  for (const point of [elbow, threshold]) {
    await page.evaluate(([x, y, z]) => window.__mythwroughtTest.aimAtStagedPoint(x + .5, y + 1.55, z + .5), point);
    await page.keyboard.down('w');
    try {
      await page.waitForFunction(([x, y, z]) => {
        const pose = window.__mythwroughtTest.m5ObservedPose();
        return pose.onGround && Math.abs(pose.feet - y) < .035 && Math.hypot(pose.x - x - .5, pose.z - z - .5) < .34;
      }, point, { timeout: 40000 });
    } finally { await page.keyboard.up('w'); }
  }
  assert.equal(await readCell(wall), material);
  assert.equal(await readCell(support), floorMaterial);
  await page.evaluate(point => window.__mythwroughtTest.aimAt(...point), wall);
  await page.waitForFunction(target => document.querySelector('#scene').dataset.targetBlock === target, wall.join(','));
  await page.locator('#dig').tap();
  assert.equal(await readCell(wall), 0);
  await page.locator('#menu').tap();
  const advanced = page.locator('#advancedMenu');
  if (await advanced.getAttribute('open') === null) await advanced.locator('summary').tap();
  await page.locator('#save').tap();
  const mined = await save(createdSeed);
  const edits = [...native.edits, ...exactOfflineSavePayload.edits]
    .sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]);
  assert.deepEqual(JSON.parse(expandTerrainStorage(mined[0])), { ...native, edits });
  assert.equal(mined[1], before[1]);
  await reload(createdSeed, createdGenerator);
  assert.equal(await readCell(wall), 0);
  assert.equal(await readCell(support), floorMaterial);
  assert.deepEqual(await save(createdSeed), mined);
  return { stairJunction, elbow, threshold, wall, support, nativeMine: true, exactColdRecovery: true };
}

async function verifyFirstLaunch(appUrl) {
  const context = await browser.newContext({ viewport, isMobile: true, hasTouch: true });
  const primary = await context.newPage();
  const competing = concurrentFirstLaunch ? await context.newPage() : null;
  const tabs = competing ? [primary, competing] : [primary];
  const archiveWarnings = [];
  page = primary;
  for (const tab of tabs) {
    tab.on('pageerror', error => errors.push(error.message));
    if (alphaPreview) tab.on('console', message => {
      if (message.text().startsWith('Alpha startup: ')) console.error(message.text());
      if (message.text().startsWith('Reviewed settlement archive could not be verified.')) archiveWarnings.push(message.text());
    });
    await tab.addInitScript(({ includeProgress, keys }) => {
      const stages = [];
      window.observedSettlementStages = stages;
      new MutationObserver(() => {
        const stage = document.querySelector('#notice')?.textContent;
        if (stage?.startsWith('Preparing settlement ') && !stages.includes(stage)) {
          stages.push(stage);
          if (includeProgress) console.info('Alpha startup: ' + stage);
        }
        const status = document.querySelector('#status')?.textContent;
        if (status?.startsWith('SAVE PROTECTION:') && status !== window.startupSaveProtection) {
          window.startupSaveProtection = status;
          window.startupSaveProtectionSelection = Object.fromEntries(keys.map(key => [key, localStorage.getItem(key)]));
        }
      }).observe(document, { subtree: true, childList: true });
    }, { includeProgress: alphaPreview, keys: [SELECTED_SEED_KEY, V8_STORAGE_PREFIX + SELECTED_SEED_KEY, V8_ACTIVE_KEY] });
  }
  if (reviewedStageFallback) await primary.addInitScript(() => {
    const fetchOriginal = globalThis.fetch;
    globalThis.fetch = async (resource, options) => {
      if (!String(resource).endsWith('/v397-snow.stage.json.gz')) return fetchOriginal(resource, options);
      window.malformedReviewedArchive = true;
      return new Response(new Uint8Array([1, 2, 3]));
    };
  });
  await primary.addInitScript(useFreshSeed, [peaksSeed]);
  await competing?.addInitScript(useFreshSeed, [-743]);
  if (competing) await primary.addInitScript(() => {
    const enumerate = indexedDB.databases.bind(indexedDB);
    const initialAudit = new Promise(resolve => { window.releaseInitialAudit = resolve; });
    indexedDB.databases = async () => {
      window.initialAuditWaiting = true;
      await initialAudit;
      return enumerate();
    };
  });
  await competing?.addInitScript(() => {
    const request = navigator.locks.request.bind(navigator.locks);
    navigator.locks.request = (name, ...args) => {
      if (name === 'mythwrought-v8-first-launch-v1') window.initialSelectionQueued = true;
      return request(name, ...args);
    };
  });
  if (delayFirstLaunchActivation) await competing.addInitScript(({ active, scopedSelection }) => {
    const read = Storage.prototype.getItem;
    let delayed = false;
    let delivered = false;
    Storage.prototype.getItem = function (key) {
      const value = read.call(this, key);
      if (this !== localStorage || key !== active || value !== '1' || delivered ||
          read.call(this, scopedSelection) === null) return value;
      if (!delayed) {
        delayed = true;
        window.observedActivationDelay = true;
        setTimeout(() => {
          delivered = true;
          window.dispatchEvent(new StorageEvent('storage', { storageArea: localStorage, key: active, newValue: value }));
        }, 250);
      }
      return null;
    };
  }, { active: V8_ACTIVE_KEY, scopedSelection: V8_STORAGE_PREFIX + SELECTED_SEED_KEY });
  let started;
  await primary.goto(appUrl, { waitUntil: 'domcontentloaded' });
  if (competing) {
    await primary.waitForFunction(() => window.initialAuditWaiting === true);
    await competing.goto(appUrl, { waitUntil: 'domcontentloaded' });
    await competing.waitForFunction(() => window.initialSelectionQueued === true);
    assert.equal(await primary.evaluate(key => localStorage.getItem(key), V8_STORAGE_PREFIX + SELECTED_SEED_KEY), null);
    started = performance.now();
    await primary.evaluate(() => window.releaseInitialAudit());
  } else started = performance.now();
  try {
    await Promise.all(tabs.map(async tab => {
      await tab.waitForFunction(() => {
        const writer = document.querySelector('#scene')?.dataset.mobWriter;
        const notice = document.querySelector('#notice')?.textContent;
        return notice?.startsWith('World creation refused:') || Boolean(window.startupSaveProtection) ||
          Boolean(window.__mythwroughtTest?.fourBiomeProfile()) && ['active', 'busy'].includes(writer);
      }, undefined, { polling: 100, timeout: alphaPreview ? startupTimeout : 45000 });
      const notice = await tab.locator('#notice').textContent();
      assert.ok(!notice?.startsWith('World creation refused:'), notice);
      assert.equal(await tab.evaluate(() => window.startupSaveProtection), undefined);
    }));
  } catch (error) {
    const states = await Promise.all(tabs.map(tab => tab.evaluate(() => ({
      profile: window.__mythwroughtTest?.fourBiomeProfile(), writer: document.querySelector('#scene')?.dataset.mobWriter,
      notice: document.querySelector('#notice')?.textContent,
      saveProtection: window.startupSaveProtection, selection: window.startupSaveProtectionSelection,
      preparation: window.observedSettlementStages,
    }))));
    throw Error('Game startup state ' + JSON.stringify(states), { cause: error });
  }
  if (singleReviewedStartup) await settle(primary, peaksSeed, createdGenerator);
  const startupMs = Math.round(performance.now() - started);
  const profiles = await Promise.all(tabs.map(tab =>
    tab.evaluate(() => window.__mythwroughtTest.fourBiomeProfile())));
  assert.deepEqual(profiles.map(({ seed, generator }) => ({ seed, generator })),
    Array.from({ length: tabs.length }, () => ({ seed: peaksSeed, generator: createdGenerator })));
  const writers = await Promise.all(tabs.map(tab => tab.locator('#scene').getAttribute('data-mob-writer')));
  assert.deepEqual(writers.toSorted(), competing ? ['active', 'busy'] : ['active']);
  if (delayFirstLaunchActivation) assert.equal(await competing.evaluate(() => window.observedActivationDelay), true);
  assert.deepEqual(await (competing ?? primary).evaluate(keys => keys.map(key => localStorage.getItem(key)), saveKeys(-743)), [null, null]);
  const initial = await save(peaksSeed);
  const initialTerrain = JSON.parse(expandTerrainStorage(initial[0]));
  let reviewedSettlement;
  let settlementPreparingTabs;
  let coldOfflineSaveExact;
  if (alphaPreview) {
    reviewedSettlement = await primary.evaluate(async ({ scope, seed, generator }) => {
      const { mountainV8Storage } = await import(scope + 'src/manual-biomes/mountain-v8-isolated-storage.mjs');
      const { readVillagePlacementSave } = await import(scope + 'src/civilization/placement-save-repair.mjs');
      const { reviewedSettlementReservationKey, villagePlacementWitnessKey } = await import(scope + 'src/civilization/placement-owner.mjs');
      const { readReviewedSettlementReceipts } = await import(scope + 'src/civilization/reviewed-settlement-startup.mjs');
      const storage = mountainV8Storage(localStorage);
      const snapshot = readVillagePlacementSave(storage, seed, { includePack3: true });
      const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify(snapshot)));
      const regions = [[-3, 0], [2, 3], [-1, 3], [4, -2], [3, 3]];
      const receipts = await Promise.all(regions.map(([x, z]) => readReviewedSettlementReceipts({
        indexedDB, seed, generator, site: ['civ:surface-v1', seed, x, z].join(':'), verifyCurrent: () => true,
      })));
      return { digest: Array.from(new Uint8Array(bytes), byte => byte.toString(16).padStart(2, '0')).join(''),
        buildings: receipts.reduce((count, entry) => count + (entry ? JSON.parse(entry.placement.outcome).placements.length : 0), 0),
        receiptRevisions: receipts.map(entry => entry && [entry.placement.revision, entry.paving.revision]),
        reservation: storage.getItem(reviewedSettlementReservationKey(seed)),
        witness: storage.getItem(villagePlacementWitnessKey(seed)) };
    }, { scope, seed: peaksSeed, generator: createdGenerator });
    assert.deepEqual(reviewedSettlement, {
      digest: '7098025faf47683d9713fbd410cdc50f6a358d533285ec1ca930b610ebce5272',
      buildings: 36, receiptRevisions: Array.from({ length: 5 }, () => [1, 2]), reservation: null, witness: null,
    });
    const stages = await Promise.all(tabs.map(tab => tab.evaluate(() => window.observedSettlementStages)));
    assert.deepEqual(stages.map(entries => entries.length).toSorted(), competing ? [0, 5] : [5]);
    assert.deepEqual(archiveWarnings, reviewedStageFallback ?
      ['Reviewed settlement archive could not be verified. Rebuilding civ:surface-v1:180:-3:0 from its original sources.'] : []);
    if (reviewedStageFallback) assert.equal(await primary.evaluate(() => window.malformedReviewedArchive), true);
    settlementPreparingTabs = 1;
  } else assert.deepEqual(initialTerrain, { schema: 1, seed: peaksSeed, edits: [] });
  assert.equal(await (competing ?? primary).evaluate(key => localStorage.getItem(key), V8_STORAGE_PREFIX + SELECTED_SEED_KEY), String(peaksSeed));
  if (alphaPreview) {
    await primary.waitForFunction(() => Boolean(navigator.serviceWorker.controller), undefined, { timeout: 120000 });
    await primary.close();
    await competing?.close();
    await context.setOffline(true);
    page = await context.newPage();
    page.on('pageerror', error => errors.push(error.message));
    assert.ok((await page.goto(appUrl, { waitUntil: 'domcontentloaded' })).fromServiceWorker());
    await settle(page, peaksSeed, createdGenerator);
    assert.equal(await page.locator('#scene').getAttribute('data-mob-writer'), 'active');
    assert.deepEqual(await save(peaksSeed), initial);
    coldOfflineSaveExact = true;
  }
  assert.deepEqual(errors, []);
  console.log(JSON.stringify({ release: GAME_RELEASE, chromium: browser.version(), generator: createdGenerator,
    simultaneousFirstLaunches: tabs.length, selectedSeed: peaksSeed, competingSeedUnclaimed: true, writers, startupMs,
    exactInitialSave: alphaPreview ? undefined : initialTerrain,
    initialTerrainEdits: alphaPreview ? initialTerrain.edits.length : undefined,
    reviewedSettlement, settlementPreparingTabs, coldOfflineSaveExact, archiveWarnings,
    delayedActivationReplayed: delayFirstLaunchActivation || undefined, firstLaunchErrors: errors }, null, 2));
  await context.close();
}

async function verifyWorldCreationAndRoute(appUrl) {
  startPhase('first-run fresh World Ascension creation');
  const firstRun = await browser.newContext({ viewport, isMobile: true, hasTouch: true });
  page = await firstRun.newPage();
  page.on('pageerror', error => errors.push(error.message));
  await page.addInitScript(useFreshSeed, [peaksSeed]);
  await page.goto(appUrl, { waitUntil: 'domcontentloaded' });
  await settle(page, peaksSeed, createdGenerator);
  assert.equal(await page.locator('#scene').getAttribute('data-mob-writer'), 'active');
  assert.equal(await page.evaluate(position => window.__mythwroughtTest.block(...position), stairCell), 0);
  const firstJournal = alphaPreview ? await verifyFirstPreview(page) : null;
  const firstPreview = alphaPreview ? await save(peaksSeed) : null;
  if (alphaPreview) await page.close();
  else await firstRun.close();

  startPhase('historical profile preparation');
  const context = alphaPreview ? firstRun : await browser.newContext({ viewport, isMobile: true, hasTouch: true });
  page = await context.newPage();
  page.on('pageerror', error => errors.push(error.message));
  const confirmations = [];
  page.on('dialog', dialog => { confirmations.push(dialog.message()); return dialog.accept(); });
  await page.addInitScript(useFreshSeed, alphaPreview ? [peaksSeed] : [ordinaryReservedSeed, peaksSeed]);
  await page.goto(url + fixture);
  const ordinaryReserved = await page.evaluate(async ({ scope, historicSeed, historicGenerator, ordinaryReservedSeed }) => {
    const { createMountainV8IsolatedWorld } = await import(scope + 'src/manual-biomes/mountain-v8-new-world-admission.mjs');
    const { mountainV8Storage, setMountainV8Active } = await import(scope + 'src/manual-biomes/mountain-v8-isolated-storage.mjs');
    const { saveM2World } = await import(scope + 'src/manual-biomes/m2-runtime-bridge.mjs');
    const { SELECTED_SEED_KEY } = await import(scope + 'src/seeds.mjs');
    const storage = mountainV8Storage(localStorage);
    const { world } = await createMountainV8IsolatedWorld(String(historicSeed), {
      confirmed: true, generator: historicGenerator,
    });
    if (!world.set(450, 256, 450, 3)) throw Error('Could not record historical edit');
    const result = saveM2World(storage, world);
    if (!result.ok) throw Error(result.reason);
    storage.setItem(SELECTED_SEED_KEY, String(historicSeed));
    setMountainV8Active(localStorage, true);
    if (ordinaryReservedSeed === null) return null;
    const { VoxelWorld } = await import(scope + 'src/voxel.mjs');
    const { saveWorldSafe, SAVE_JOURNAL_SUFFIX } = await import(scope + 'src/persistence.mjs');
    const { worldSlotKey } = await import(scope + 'src/seeds.mjs');
    const ordinary = new VoxelWorld(ordinaryReservedSeed);
    if (!ordinary.set(451, 200, 449, 3) || !saveWorldSafe(localStorage, ordinary, { select: false }).ok)
      throw Error('Could not save the ordinary reserved world');
    const key = worldSlotKey(ordinaryReservedSeed);
    return [key, key + SAVE_JOURNAL_SUFFIX].map(key => [key, localStorage.getItem(key)]);
  }, { scope, historicSeed, historicGenerator: WORLD_ASCENSION_GENERATOR,
    ordinaryReservedSeed: alphaPreview ? null : ordinaryReservedSeed });

  const originalV1 = await save(historicSeed);
  assert.ok(originalV1.every(Boolean));
  const reload = async (seed, generator) => {
    const response = await page.reload({ waitUntil: 'domcontentloaded' });
    assert.ok(response.fromServiceWorker());
    await settle(page, seed, generator);
  };
  const cell = position => page.evaluate(position => window.__mythwroughtTest.block(...position), position);

  startPhase('ordinary New World and shell installation');
  await page.goto(appUrl, { waitUntil: 'domcontentloaded' });
  await settle(page, historicSeed, WORLD_ASCENSION_GENERATOR);
  assert.equal(await page.locator('#createFourBiomeWorld').count(), 0);
  assert.equal(await page.locator('#newWorld').count(), 1);
  await page.locator('#menu').click();
  await page.locator('#newWorld').click();
  await settle(page, createdSeed, createdGenerator);
  if (!alphaPreview) {
    assert.equal(await cell(stairCell), 0);
    assert.deepEqual(confirmations, ['CREATE NEW WORLD with all current released systems for unused seed 180? Existing worlds stay intact.']);
    assert.ok(ordinaryReserved[0][1]);
    assert.deepEqual(await page.evaluate(keys => keys.map(key => localStorage.getItem(key)),
      ordinaryReserved.map(([key]) => key)), ordinaryReserved.map(([, bytes]) => bytes));
    assert.deepEqual(await save(ordinaryReservedSeed), [null, null]);
  }
  assert.equal(await page.locator('#scene').getAttribute('data-mob-writer'), 'active');
  assert.deepEqual(await save(historicSeed), originalV1);
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller), undefined, { timeout: 120000 });
  const manifest = JSON.parse(await readFile('nonblock-stage-assets.json', 'utf8'));
  const assets = Object.entries(manifest.assets).filter(([name]) =>
    !['./src/nonblock/stage-offline.mjs', './sw-nonblock-stage.js'].includes(name));
  startPhase('verify the exact public shell inventory');
  await page.evaluate(async ({ assets, release }) => {
    const cache = await caches.open('mythwrought-m5-shell-' + release);
    if ((await cache.keys()).length !== assets.length) throw Error('Cached asset inventory differs from manifest');
    const verify = async ([name, digest]) => {
      const hit = await cache.match(new URL(name, location.href));
      if (!hit) throw Error('Missing cached ' + name);
      const bytes = await crypto.subtle.digest('SHA-256', await hit.arrayBuffer());
      if (Array.from(new Uint8Array(bytes), b => b.toString(16).padStart(2, '0')).join('') !== digest)
        throw Error('Cached asset mismatch ' + name);
    };
    for (let offset = 0; offset < assets.length; offset += 12) await Promise.all(assets.slice(offset, offset + 12).map(verify));
  }, { assets, release: GAME_RELEASE });

  if (creationOnly) {
    startPhase('offline new world and historical profile reopening');
    const newWorld = await save(createdSeed);
    assert.ok(newWorld.every(Boolean));
    await context.setOffline(true);
    await reload(createdSeed, createdGenerator);
    if (!alphaPreview) assert.equal(await cell(stairCell), 0);
    assert.deepEqual(await save(createdSeed), newWorld);
    let previewEvidence;
    if (alphaPreview) {
      startPhase('signed Alpha preview mounts the original dungeon offline');
      assert.deepEqual(confirmations, ['CREATE NEW ALPHA PREVIEW WORLD for unused seed -743? Existing worlds stay intact.']);
      assert.ok(firstPreview.every(Boolean));
      assert.deepEqual(await save(peaksSeed), firstPreview);
      const dungeon = await page.evaluate(() => window.__mythwroughtTest.forgottenDepthsSource());
      assert.equal(dungeon.graph, 'fd1:5023b94cfabe1726');
      assert.deepEqual(dungeon.socket, [-67, -149, 375]);
      await page.waitForFunction(() => window.__mythwroughtTest.forgottenDepthsDiscovery()?.revision === 0);

      const mushroom = 'nb1:scene48%3Abutton-mushroom:-743:-37,6,-14:1';
      startPhase('collect an original mushroom through the stock Mine input');
      await page.evaluate(() => {
        const game = window.__mythwroughtTest;
        game.teleportCave(-35, 6, -14);
        game.aimAtStagedPoint(-36.5, 6.2045, -13.5);
      });
      await page.waitForFunction(key => document.querySelector('#scene').dataset.nonblockTarget === key, mushroom);
      await page.locator('#dig').tap();
      await page.waitForFunction(() => document.querySelector('#status').textContent === 'Button Mushroom collected · 1');

      startPhase('collect the original Aetherheart through the native pedestal');
      await page.evaluate(() => {
        const game = window.__mythwroughtTest;
        game.teleportCave(143, -26, 126);
        game.aimAt(143, -24, 128);
      });
      const pedestal = page.getByRole('button', { name: 'Claim Aetherheart', exact: true });
      await pedestal.tap({ timeout: 60000 });
      await page.waitForFunction(() => document.querySelector('#status').textContent === 'Collected Aetherheart');
      assert.deepEqual(await save(createdSeed), newWorld);

      startPhase('walk and mine the original north gallery in the newly created offline world');
      const gallery = await walkSecondGallery(page, cell, reload);
      const minedSecond = await save(createdSeed);

      startPhase('create the original Aetherwilds expedition world offline through New World');
      const expeditionSeed = 19;
      assert.deepEqual(await save(expeditionSeed), [null, null]);
      await page.locator('#menu').tap();
      await page.locator('#newWorld').tap();
      await settle(page, expeditionSeed, createdGenerator);
      assert.equal(confirmations.at(-1), 'CREATE NEW ALPHA PREVIEW WORLD for unused seed 19? Existing worlds stay intact.');
      const expedition = await save(expeditionSeed);
      assert.ok(expedition.every(Boolean));
      await page.evaluate(() => {
        const game = window.__mythwroughtTest;
        game.teleportCave(122, -26, 143);
        game.aimAt(122, -24, 146);
      });
      await pedestal.tap({ timeout: 60000 });
      await page.waitForFunction(() => document.querySelector('#status').textContent === 'Collected Aetherheart');
      await reload(expeditionSeed, createdGenerator);
      await page.evaluate(() => {
        const game = window.__mythwroughtTest;
        game.teleportCave(122, -26, 143);
        game.aimAt(122, -24, 146);
      });
      await page.getByRole('button', { name: 'Inspect pedestal', exact: true }).tap();
      await page.waitForFunction(() => document.querySelector('#status').textContent === 'Aetherheart already collected');

      startPhase('verify that the three signed Alpha saves remain exact');
      assert.deepEqual(await save(peaksSeed), firstPreview);
      assert.deepEqual(await save(createdSeed), minedSecond);
      assert.deepEqual(await save(expeditionSeed), expedition);
      previewEvidence = { firstSeed: peaksSeed, secondSeed: createdSeed, dungeon, mushroom, firstJournal,
        gallery, expeditionSeed, expeditionRelicReopened: true, aetherheartCollected: true,
        firstSignedWorldPreserved: true };
    }
    await page.evaluate(({ seed, key }) => localStorage.setItem(key, String(seed)), {
      seed: historicSeed, key: V8_STORAGE_PREFIX + SELECTED_SEED_KEY,
    });
    await reload(historicSeed, WORLD_ASCENSION_GENERATOR);
    assert.equal(await cell([450, 256, 450]), 3);
    if (alphaPreview) assert.equal(await page.evaluate(() => typeof window.__mythwroughtTest.forgottenDepthsSource), 'undefined');
    assert.deepEqual(await save(historicSeed), originalV1);
    assert.deepEqual(errors, []);
    console.log(JSON.stringify({ release: GAME_RELEASE, chromium: browser.version(), offlineAssets: assets.length,
      historicSeed, peaksSeed: createdSeed, generator: createdGenerator,
      firstRunCreatedCurrent: true, normalNewWorldCreatedCurrent: true, stairCell, creatureWriterLeaseActive: true,
      offlineCreatedWorldBytesPreserved: true, historicalV1BytesPreserved: true,
      ...(process.env.MYTHWROUGHT_STARTUP_PROBE_MS ? { startupTimeout, startupTimings } : {}),
      ...(previewEvidence ? { previewEvidence } : { ordinaryReservedSeed, ordinarySavePreserved: true }), }, null, 2));
  } else {
    phase = 'offline foothill streaming';
    await context.setOffline(true);
    await reload(peaksSeed, WORLD_ASCENSION_LOWEST_STAIR_GENERATOR);
    assert.equal(await cell(crest), 505);
    const readUpperView = () => page.locator('#scene').evaluate(scene => ({
      owners: Number(scene.dataset.loadedChunks), upperGpuOwners: Number(scene.dataset.upperGpuOwners),
      upperGpuBytes: Number(scene.dataset.upperGpuBytes),
    }));
    function checkUpperView(view) {
      assert.equal(view.owners, 25);
      assert.ok(view.upperGpuOwners > 0 && view.upperGpuOwners <= 8);
      assert.ok(view.upperGpuBytes > 0 && view.upperGpuBytes <= 7077888);
    }
    await page.evaluate(({ approach, crest }) => {
      const game = window.__mythwroughtTest;
      game.teleportCave(...approach);
      game.aimAt(...crest);
    }, { approach, crest });
    await page.waitForFunction(([x, y, z]) => {
      const pose = window.__mythwroughtTest.m5ObservedPose();
      const { dataset } = document.querySelector('#scene');
      return Math.floor(pose.x) === x && Math.abs(pose.feet - y) < .1 && Math.floor(pose.z) === z &&
        Number(dataset.upperMeshVertices) > 0 && Number(dataset.loadedChunks) === 25;
    }, approach, { timeout: 120000 });
    const approachView = await readUpperView();
    checkUpperView(approachView);
    phase = 'offline summit streaming';
    await page.evaluate(([x, y, z]) => {
      const game = window.__mythwroughtTest;
      game.teleportCave(x, y + 1, z);
      game.aimAt(x, y, z);
    }, crest);
    await page.waitForFunction(target => {
      const { dataset: data } = document.querySelector('#scene');
      return data.targetBlock === target && Number(data.upperMeshVertices) > 0 && Number(data.loadedChunks) === 25;
    }, crest.join(','), { timeout: 120000 });
    const crestView = await readUpperView();
    checkUpperView(crestView);
    phase = 'offline crest mining and replay';
    await page.locator('#dig').tap();
    await page.waitForFunction(position => window.__mythwroughtTest.block(...position) === 0, crest);
    await page.locator('#menu').click();
    await page.locator('#advancedMenu > summary').click();
    await page.locator('#save').click();
    const current = await save(peaksSeed);
    assert.deepEqual(JSON.parse(current[0]).edits, [[...crest, 0]]);
    await reload(peaksSeed, WORLD_ASCENSION_LOWEST_STAIR_GENERATOR);
    assert.equal(await cell(crest), 0);
    assert.deepEqual(await save(peaksSeed), current);

    phase = 'historical v1 offline reopening';
    await page.evaluate(({ seed, key }) => localStorage.setItem(key, String(seed)), {
      seed: historicSeed, key: V8_STORAGE_PREFIX + SELECTED_SEED_KEY,
    });
    await reload(historicSeed, WORLD_ASCENSION_GENERATOR);
    assert.equal(await cell([450, 256, 450]), 3);
    assert.deepEqual(await save(historicSeed), originalV1);
    assert.deepEqual(errors, []);
    console.log(JSON.stringify({ release: GAME_RELEASE, chromium: browser.version(), offlineAssets: assets.length,
      historicSeed, peaksSeed, generator: WORLD_ASCENSION_LOWEST_STAIR_GENERATOR, firstRunCreatedCurrent: true, normalNewWorldCreatedCurrent: true,
      approach, approachView, crest, crestView,
      offlineMiningReplay: true, historicalV1BytesPreserved: true }, null, 2));
  }
}

async function occupyOriginalSeeds(seeds) {
  await page.goto(url + fixture);
  return page.evaluate(async ({ scope, seeds }) => {
    const { VoxelWorld } = await import(scope + 'src/voxel.mjs');
    const { saveWorldSafe, SAVE_JOURNAL_SUFFIX } = await import(scope + 'src/persistence.mjs');
    const { SELECTED_SEED_KEY, worldSlotKey } = await import(scope + 'src/seeds.mjs');
    const keys = [];
    for (const seed of seeds) {
      const prior = new VoxelWorld(seed);
      if (!prior.set(27, 100, 12, 3) || !saveWorldSafe(localStorage, prior, { select: false }).ok)
        throw Error('Could not prepare the historical seed');
      const key = worldSlotKey(seed);
      keys.push(key, key + SAVE_JOURNAL_SUFFIX);
    }
    localStorage.setItem(SELECTED_SEED_KEY, String(seeds[0]));
    return keys.map(key => [key, localStorage.getItem(key)]);
  }, { scope, seeds });
}

async function verifyReviewedVillageResidents(seed, generator) {
  const { desertVillageHomes } = await import('../assets/civilization/seed27206-v55-desert-village/residents.mjs');
  const ids = desertVillageHomes.map(({ id }) => id).sort();
  const { id, route } = desertVillageHomes[0];
  const home = route.at(-1);
  const visit = () => page.evaluate(([x, feet, z]) => {
    window.__mythwroughtTest.teleportCave(Math.floor(x), feet, Math.floor(z),
      { offsetX: x - Math.floor(x), offsetZ: z - Math.floor(z) });
  }, route[0]);
  const read = () => page.evaluate(() => window.__mythwroughtTest.stockDesertVillageResidents());
  const key = V8_STORAGE_PREFIX + 'mythwrought-civ-' + id + '-workday-v1:' + seed;
  const readWorkday = () => page.evaluate(key => localStorage.getItem(key), key);
  startPhase('verify eight stock resident registrations and observe an original home route');
  await visit();
  const moving = await page.waitForFunction(({ id, home }) => {
    const citizen = window.__mythwroughtTest.stockDesertVillageResidents().find(row => row.id === id);
    const position = citizen?.actor?.position;
    return citizen?.actor?.grounded && citizen.intent === 'walk-to-home-door' &&
      Math.hypot(position[0] - home[0], position[2] - home[2]) > 1 ? citizen : null;
  }, { id, home }, { timeout: 90000, polling: 125 }).then(handle => handle.jsonValue());
  const registered = (await read()).map(({ id, registrationRevision, placementRevision }) =>
    ({ id, registrationRevision, placementRevision }));
  assert.deepEqual(registered.map(row => row.id).sort(), ids);
  assert.ok(registered.every(row => row.registrationRevision === 1 && row.placementRevision === 1));
  const awake = await page.evaluate(() => window.__mythwroughtTest.mobStatus().counts.awake);
  assert.ok(awake > 0 && awake <= DEFAULT_ACTIVE_MOBS);

  await page.locator('#menu').tap();
  const saved = (await read()).find(row => row.id === id);
  assert.ok(saved?.actor?.grounded);
  const advanced = page.locator('#advancedMenu');
  if (await advanced.getAttribute('open') === null) await advanced.locator('summary').tap();
  await page.locator('#save').tap();
  await page.getByText('World edits verified and saved', { exact: true }).waitFor();
  const savedWorkday = await readWorkday();
  assert.deepEqual(JSON.parse(JSON.parse(savedWorkday).payload).movement.position, saved.actor.position);
  startPhase('restore the exact resident workday from the same cold offline world');
  assert.ok((await page.reload({ waitUntil: 'domcontentloaded' })).fromServiceWorker());
  await settle(page, seed, generator);
  await visit();
  const restored = await page.waitForFunction(id => {
    const row = window.__mythwroughtTest.stockDesertVillageResidents().find(row => row.id === id);
    return row?.restored && row.actor?.grounded ? row : null;
  }, id, { timeout: 90000, polling: 125 }).then(handle => handle.jsonValue());
  assert.equal(restored.registrationRevision, saved.registrationRevision);
  assert.equal(restored.placementRevision, saved.placementRevision);
  assert.ok(Math.hypot(...restored.actor.position.map((value, axis) => value - saved.actor.position[axis])) < 1.5);
  assert.equal(await readWorkday(), savedWorkday);
  assert.deepEqual((await read()).map(row => row.id).sort(), ids);
  return { registered, awake, moving, saved, restored, exactColdWorkday: true };
}

async function verifyAlphaReviewedV55Village(appUrl) {
  const seed = 27206, generator = WORLD_ASCENSION_GLEAMSTEP_ECOLOGY_GENERATOR;
  const identity = { site: 'civ:surface-v1:27206:-1:-3', seed, generator };
  const selectedUrl = appUrl + '&civ-qualification=reviewed-v55';
  const context = await browser.newContext({ viewport, isMobile: true, hasTouch: true });
  page = await context.newPage();
  page.on('pageerror', error => errors.push(error.message));
  const historical = await occupyOriginalSeeds([179]);
  const confirmations = [];
  page.on('dialog', dialog => { confirmations.push(dialog.message()); return dialog.accept(); });

  startPhase('create the exact reviewed v55 village through New World');
  await page.goto(selectedUrl,{waitUntil:'domcontentloaded',timeout:startupTimeout});
  await page.waitForFunction(() => window.__mythwroughtTest?.block(27, 100, 12) === 3);
  assert.equal(await page.locator('#newWorld').count(), 1);
  await page.locator('#menu').tap();
  await page.locator('#newWorld').tap();
  await settle(page, seed, generator);
  await page.locator('#scene[data-mob-writer=active]').waitFor({ timeout: startupTimeout });
  assert.deepEqual(confirmations, ['CREATE NEW ALPHA PREVIEW WORLD for unused seed 27206? Existing worlds stay intact.']);
  const village = await readGeneratedVillage(identity);
  assert.deepEqual(village.receipts?.scope, identity);
  assert.deepEqual([village.receipts.placement.revision, village.receipts.paving.revision], [1, 2]);
  const paving = [-470, 10, -1838];
  assert.equal(await page.evaluate(cell => window.__mythwroughtTest.block(...cell), paving), 71);
  const dungeonSource = () => page.evaluate(() => window.__mythwroughtTest.forgottenDepthsSource());
  const dungeon = await dungeonSource();
  assert.deepEqual(dungeon.socket, [556, -182, 390]);
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller), null, { timeout: startupTimeout });
  await context.setOffline(true);
  const services = alphaReviewedV55Residents || alphaReviewedV55Trade ? null :
    await verifyGeneratedVillageServices({ identity, village, dungeonSource, graph: dungeon.graph });
  const trade = alphaReviewedV55Trade ? await verifyGeneratedRedwashTrade(identity, village) : null;
  const residents = alphaReviewedV55Residents ? await verifyReviewedVillageResidents(seed, generator) : null;
  assert.deepEqual(await page.evaluate(keys => keys.map(key => localStorage.getItem(key)), historical.map(([key]) => key)),
    historical.map(([, bytes]) => bytes));
  await context.close();

  startPhase('open pre-existing v55 and v56 saves without a settlement reservation');
  const existing = await browser.newContext({ viewport, isMobile: true, hasTouch: true });
  page = await existing.newPage();
  page.on('pageerror', error => errors.push(error.message));
  const previous = [
    { seed, generator },
    { seed: 27070, generator: WORLD_ASCENSION_SURVEYED_FRONTIER_GENERATOR },
  ];
  await page.goto(url + fixture);
  const originalSlots = await page.evaluate(async ({ scope, previous }) => {
    const { createMountainV8IsolatedWorld } = await import(scope + 'src/manual-biomes/mountain-v8-new-world-admission.mjs');
    const { saveM2World } = await import(scope + 'src/manual-biomes/m2-runtime-bridge.mjs');
    const { mountainV8Storage, setMountainV8Active } = await import(scope + 'src/manual-biomes/mountain-v8-isolated-storage.mjs');
    const { worldSlotKey, SELECTED_SEED_KEY } = await import(scope + 'src/seeds.mjs');
    const { BIOME_PROFILE_SUFFIX } = await import(scope + 'src/manual-biomes/profile-storage.mjs');
    const storage = mountainV8Storage(localStorage), snapshots = [];
    for (const { seed, generator } of previous) {
      const { world } = await createMountainV8IsolatedWorld(String(seed), { confirmed: true, generator, storage: localStorage });
      if (!saveM2World(storage, world, { select: false }).ok) throw Error('Historical world could not be staged');
      const key = worldSlotKey(seed);
      snapshots.push([storage.getItem(key), storage.getItem(key + BIOME_PROFILE_SUFFIX)]);
    }
    storage.setItem(SELECTED_SEED_KEY, String(previous[0].seed));
    setMountainV8Active(localStorage, true);
    return snapshots;
  }, { scope, previous });
  await page.goto(selectedUrl,{waitUntil:'domcontentloaded',timeout:startupTimeout});
  await settle(page, seed, generator);
  await page.locator('#scene[data-mob-writer=active]').waitFor({ timeout: startupTimeout });
  assert.equal((await readGeneratedVillage(identity)).receipts, null);
  await page.locator('#menu').tap();
  await page.locator('#seedInput').fill(String(previous[1].seed));
  await page.locator('#switchWorld').tap();
  await settle(page, previous[1].seed, previous[1].generator);
  assert.deepEqual(await Promise.all(previous.map(row => save(row.seed))), originalSlots);
  assert.deepEqual(errors, []);
  await existing.close();
  console.log(JSON.stringify({ release: GAME_RELEASE, chromium: browser.version(), identity, receiptRevisions: [1, 2],
    paving, dungeon, services, residents, trade, existingSlotsByteExact: true, stockNewWorld: true, startupTimings }, null, 2));
}


async function verifyReviewedStonebridle(appUrl) {
  const directory = westernStonebridle ? 'negative757-v55-stonebridle' : 'seed28473-v55-stonebridle';
  const assets = new URL('../assets/civilization/' + directory + '/', import.meta.url);
  const { review } = await import(new URL('review.mjs', assets));
  const identity = review.scope;
  const { seed, generator } = identity;
  const stageAsset = new URL('paving.json.gz', assets);
  const paved = gunzipSync(await readFile(stageAsset)).toString();
  assert.equal(createHash('sha256').update(paved).digest('hex'), review.pavedStageSha256);
  const { stage } = openVillagePlacementStage(paved, identity);
  const context = await browser.newContext({ viewport, isMobile: true, hasTouch: true });
  page = await context.newPage();
  page.on('pageerror', error => errors.push(error.message));
  const historical = await occupyOriginalSeeds([179]);
  const confirmations = [];
  page.on('dialog', dialog => { confirmations.push(dialog.message()); return dialog.accept(); });
  const qualification = westernStonebridle ? 'reviewed-stonebridle-west-housing' : 'reviewed-stonebridle-housing';
  await page.goto(appUrl + '&civ-qualification=' + qualification);
  await page.waitForFunction(() => window.__mythwroughtTest?.block(27, 100, 12) === 3, null, { timeout: startupTimeout });
  await installCandidateCache();
  await context.setOffline(true);

  startPhase('create the original Stonebridle Mountain district with the origin disconnected');
  await page.locator('#menu').tap();
  await page.locator('#newWorld').tap();
  await settle(page, seed, generator);
  await page.locator('#scene[data-mob-writer=active]').waitFor({ timeout: startupTimeout });
  assert.deepEqual(confirmations, [`CREATE NEW ALPHA PREVIEW WORLD for unused seed ${seed}? Existing worlds stay intact.`]);
  const district = await readGeneratedVillage(identity);
  assert.deepEqual(district.bytes, stage.staged);
  assert.deepEqual(district.receipts.scope, identity);
  assert.deepEqual([district.receipts.placement.revision, district.receipts.paving.revision], [1, 2]);
  assert.equal(stage.plots.length, 3);
  assert.equal(stage.road.length, westernStonebridle ? 172 : 333);
  const roadCells = stage.road.map(({ at }) => at);
  const readRoad = () => page.evaluate(cells => cells.map(cell => window.__mythwroughtTest.block(...cell)), roadCells);
  assert.ok((await readRoad()).every(id => id === 71));

  startPhase('recover the exact three-building Mountain stage in the ordinary installed preview');
  const reopened = await page.goto(appUrl, { waitUntil: 'domcontentloaded' });
  assert.ok(reopened.fromServiceWorker());
  await settle(page, seed, generator);
  await page.locator('#scene[data-mob-writer=active]').waitFor({ timeout: startupTimeout });
  assert.deepEqual(await readGeneratedVillage(identity), district);
  assert.ok((await readRoad()).every(id => id === 71));
  const services = stonebridleAnimal ? {
    residents: stonebridleAnimal === 'cow' ? await verifyStonebridleResidents(identity, assets) : null,
    shelter: await verifyStonebridleShelter(review),
  } : null;
  assert.deepEqual(await readGeneratedVillage(identity), district);
  assert.deepEqual(await page.evaluate(keys => keys.map(key => localStorage.getItem(key)), historical.map(([key]) => key)),
    historical.map(([, bytes]) => bytes));
  assert.deepEqual(errors, []);
  console.log(JSON.stringify({ release: GAME_RELEASE, chromium: browser.version(), identity,
    buildings: review.selection, pavingCells: stage.road.length, receiptRevisions: [1, 2],
    exactColdOffline: true, reviewedStageBytes: true, historicalSaveExact: true,
    createdOfflineThroughStockNewWorld: true, services, startupTimings }, null, 2));
  await context.close();
}

async function verifyStonebridleResidents(identity, assets) {
  const { stonebridleHomes } = await import(new URL('residents.mjs', assets));
  const views = westernStonebridle
    ? [[1129,11,-255],[1129,11,-240],[1245,11,-232],[1251,11,-229]]
    : [[-320,19,287],[-320,19,302],[-262,10,244],[-256,10,243]];
  const probe = 'stockStonebridleResident', intent = 'rest-at-bedside';
  const residents = [];
  for (const [index, home] of stonebridleHomes.entries()) {
    startPhase('observe Stonebridle ' + home.house + ' ' + home.room + ' on its original bedside route');
    const worker = { id: home.id, view: views[index], at: home.route.at(-1) };
    await moveToDungeonStation(worker.view);
    const mounted = await page.waitForFunction(id => window.__mythwroughtTest.stockStonebridleResident(id),
      home.id, { timeout: startupTimeout }).then(handle => handle.jsonValue());
    const rested = await observeWorker(worker, probe, intent, mounted.restored);
    assert.ok(Math.hypot(...rested.actor.position.map((value, axis) => value - worker.at[axis])) < .14);
    await saveServingWorker(probe, intent, home.id);
    residents.push({ room: home.room, bed: home.bed, originalRoutePositions: home.route.length,
      id: home.id, groundedRest: rested.actor.position, registrationRevision: rested.registrationRevision });
  }
  const keys = stonebridleHomes.map(({ id }) => V8_STORAGE_PREFIX + 'mythwrought-civ-' + id + '-workday-v1:' + identity.seed);
  const snapshot = 'mythwrought-test-stonebridle-workdays';
  await page.evaluate(({ keys, snapshot }) => {
    window.addEventListener('pagehide', () => sessionStorage.setItem(snapshot,
      JSON.stringify(keys.map(key => localStorage.getItem(key)))), { once: true });
  }, { keys, snapshot });
  assert.ok((await page.reload({ waitUntil: 'domcontentloaded' })).fromServiceWorker());
  await settle(page, identity.seed, identity.generator);
  const [closing, reopened] = await page.evaluate(({ keys, snapshot }) => [
    JSON.parse(sessionStorage.getItem(snapshot)), keys.map(key => localStorage.getItem(key)),
  ], { keys, snapshot });
  assert.ok(closing.every(Boolean));
  assert.deepEqual(reopened, closing);
  for (const [index, home] of stonebridleHomes.entries()) {
    await moveToDungeonStation(views[index]);
    const recovered = await page.waitForFunction(id => {
      const citizen = window.__mythwroughtTest.stockStonebridleResident(id);
      return citizen?.restored && citizen.actor?.grounded ? citizen : null;
    }, home.id, { timeout: startupTimeout }).then(handle => handle.jsonValue());
    assert.equal(recovered.id, home.id);
    assert.equal(recovered.placementRevision, 1);
    residents[index].exactOfflineWorkday = true;
  }
  return residents;
}

async function verifyStonebridleShelter(review) {
  const identity = review.scope;
  const { mobSaveKey } = await import('../src/mobs/live-game.mjs');
  const cow = stonebridleAnimal === 'cow';
  const animal = cow ? 'Cow' : 'Horse', room = cow ? 'short-stall' : 'long-stall';
  const [x, y, z] = review.selection.find(({ canonicalId }) => canonicalId === 'r1:stable:mountain:small:003').origin;
  const stance = [x + (cow ? 4 : 11), y + 1, z + 15];
  const key = V8_STORAGE_PREFIX + mobSaveKey(identity.seed);
  const sheltered = new RegExp(animal + ' sheltered at Stonebridle Switch Yard Stable');
  async function reachPen() {
    await moveToDungeonStation(stance);
    await page.waitForFunction(() => {
      const game = window.__mythwroughtTest;
      return game.m5ObservedPose().onGround && game.flightInfo().resident;
    });
  }
  async function openMenu() {
    await page.locator('#menu').tap();
    const advanced = page.locator('#advancedMenu');
    if (!await advanced.evaluate(node => node.open)) await advanced.locator('summary').tap();
  }
  async function status() {
    await page.locator('#mobStatus').tap();
    return page.locator('#mobInfo').textContent();
  }
  startPhase('authenticate an owned ' + animal + ' in the original Stonebridle ' + room);
  await reachPen();
  await openMenu();
  const placed = await page.evaluate(species => {
    window.__mythwroughtTest.setOrientation(0, 0);
    return window.__mythwroughtTest.mobAcceptanceFixture(species, { freeze: false, preserveCitizens: true });
  }, stonebridleAnimal);
  assert.deepEqual(placed.position, [stance[0] + .5, stance[1], stance[2] + 1.5]);
  assert.doesNotMatch(await status(), sheltered);
  await page.locator('#mobInteract').tap();
  assert.match(await page.locator('#mobInfo').textContent(), new RegExp(animal + ' tamed'));
  await page.locator('#mobStay').tap();
  assert.match(await page.locator('#mobInfo').textContent(), new RegExp(animal + ' ordered to stay'));
  assert.match(await status(), sheltered);
  const saved = () => page.evaluate(key => JSON.parse(JSON.parse(localStorage.getItem(key)).payload), key);
  const before = await saved();
  assert.ok(before.stayingTames.includes(placed.entityId));
  assert.ok((await page.reload({ waitUntil: 'domcontentloaded' })).fromServiceWorker());
  await settle(page, identity.seed, identity.generator);
  await page.locator('#scene[data-mob-writer=active]').waitFor({ timeout: startupTimeout });
  await reachPen();
  const recovered = await page.waitForFunction(id => window.__mythwroughtTest.mobAcceptanceSnapshot(id).tracked,
    placed.entityId).then(handle => handle.jsonValue());
  assert.equal(recovered.id, placed.entityId);
  await page.evaluate(([x, feet, z]) => window.__mythwroughtTest.aimAtStagedPoint(x, feet + .65, z), recovered.position);
  await openMenu();
  assert.match(await status(), sheltered);
  const after = await saved();
  assert.deepEqual(after.stayingTames, before.stayingTames);
  assert.deepEqual(after.tamed, before.tamed);
  await page.locator('#closeHelp').tap();
  return { room, placed, recoveredId: recovered.id, untamedRefused: true, exactOfflineOwnership: true };
}

async function verifyAlphaReviewedV55Snow(appUrl) {
  const seed = alternateSnowStage ? 38612 : 27193;
  const generator = WORLD_ASCENSION_GLEAMSTEP_ECOLOGY_GENERATOR;
  const site = alternateSnowStage ? 'civ:surface-v1:38612:-4:2' : 'civ:surface-v1:27193:-8:-5';
  const identity = { site, seed, generator };
  const stagePath = proceduralSnowStage ?? new URL(
    '../docs/developer-checkpoints/evidence/2026-12-11/v535-v55-reviewed-snow-stage.json.gz', import.meta.url);
  const stageBytes = await readFile(stagePath);
  const { paved } = JSON.parse(String(stagePath).endsWith('.gz') ? gunzipSync(stageBytes) : stageBytes);
  const { stage } = openVillagePlacementStage(paved, identity);
  const context = await browser.newContext({ viewport, isMobile: true, hasTouch: true });
  page = await context.newPage();
  page.on('pageerror', error => errors.push(error.message));
  const historical = await occupyOriginalSeeds([179]);
  const confirmations = [];
  page.on('dialog', dialog => { confirmations.push(dialog.message()); return dialog.accept(); });
  const qualification = alternateSnowStage ? 'reviewed-procedural-snow-38612' :
    proceduralSnowStage ? 'reviewed-procedural-snow' : 'reviewed-v55';
  const reviewedUrl = appUrl + '&civ-qualification=' + qualification;
  await page.goto(reviewedUrl);
  await page.waitForFunction(() => window.__mythwroughtTest?.block(27, 100, 12) === 3, null, { timeout: startupTimeout });
  await installCandidateCache();
  const setup = snowbudBranch ? await prepareSnowbudExtensionPage(context) : null;
  await context.setOffline(true);

  startPhase('create the exact reviewed Snow village with the origin disconnected');
  await page.locator('#menu').tap();
  await page.locator('#seedInput').fill(String(seed));
  await page.locator('#switchWorld').tap();
  await settle(page, seed, generator);
  await page.locator('#scene[data-mob-writer=active]').waitFor({ timeout: startupTimeout });
  const snow = await readGeneratedVillage(identity, true);
  assert.deepEqual(snow.bytes, stage.staged);
  assert.deepEqual(snow.receipts.scope, identity);
  assert.deepEqual([snow.receipts.placement.revision, snow.receipts.paving.revision], [1, 2]);
  assert.equal(stage.plots.length, 6);
  assert.equal(stage.road.length, alternateSnowStage ? 233 : proceduralSnowStage ? 457 : 552);
  const sample = stage.road[0].at;
  const block = cell => page.evaluate(cell => window.__mythwroughtTest.block(...cell), cell);
  assert.equal(await block(sample), 71);
  const dungeonSource = () => page.evaluate(() => window.__mythwroughtTest.forgottenDepthsSource());
  const dungeon = await dungeonSource();

  const views = alternateSnowViews ? await captureAlternateSnowViews(stage.plots) : null;
  const qualifyServices = !alternateSnowStage || alternateSnowServices;
  const services = qualifyServices ? await verifyGeneratedFrostmug(identity, snow.receipts.placement) : null;
  const residence = proceduralSnowStage && qualifyServices ? await verifyProceduralSnowResident(identity) : null;
  const brumewick = alternateSnowServices ? await verifyBrumewickResidents(identity) : null;
  const shelter = proceduralSnowShelter || alternateSnowServices ? await verifyProceduralSnowShelter(identity) : null;
  if (proceduralSnowStage && !snowbudBranch) {
    startPhase('reopen the procedural Snow layout without an active placement reservation');
    const response = await page.goto(appUrl + '&civ-qualification=reviewed-v55', { waitUntil: 'domcontentloaded' });
    assert.ok(response.fromServiceWorker());
    await settle(page, seed, generator);
    await page.locator('#scene[data-mob-writer=active]').waitFor({ timeout: startupTimeout });
  }
  assert.deepEqual(await readGeneratedVillage(identity, true), snow);
  assert.equal(await block(sample), 71);
  assert.deepEqual(await dungeonSource(), dungeon);
  assert.deepEqual(await page.evaluate(keys => keys.map(key => localStorage.getItem(key)), historical.map(([key]) => key)),
    historical.map(([, bytes]) => bytes));
  const snowbud = setup ? await verifySnowbudBranch({ appUrl, context, setup, identity, stage, snow, historical }) : null;
  assert.deepEqual(errors, []);
  console.log(JSON.stringify({ release: GAME_RELEASE, chromium: browser.version(), identity, confirmations,
    reviewedStageBytes: true, buildings: stage.plots.length, pavingCells: stage.road.length,
    pavingSample: sample, receiptRevisions: [1, 2], dungeon, services, historicalSaveExact: true,
    createdOfflineThroughStockSeedControl: true, ...(proceduralSnowStage ? { exactColdOffline: true } : {}),
    ...(views ? { views } : {}),
    ...(residence ? { residence } : {}),
    ...(brumewick ? { brumewick } : {}),
    ...(shelter ? { shelter } : {}),
    ...(snowbud ? { snowbud } : {}),
    startupTimings }, null, 2));
  await context.close();
}

async function prepareSnowbudExtensionPage(context) {
  const setup = await context.newPage();
  await setup.goto(url + fixture);
  await setup.evaluate(async scope => {
    window.snowbudPlacementOwner = await import(scope + 'src/civilization/service-placement.mjs');
  }, scope);
  return setup;
}

async function verifySnowbudBranch({ appUrl, context, setup, identity, stage, snow, historical }) {
  const fixtureBytes = await readFile(snowbudBranch);
  const evidence = JSON.parse(snowbudBranch.endsWith('.gz') ? gunzipSync(fixtureBytes) : fixtureBytes);
  assert.deepEqual(evidence.scope, identity);
  assert.equal(evidence.productionAdmitted, false);
  const record = evidence.extensionRecord;
  const { stage: extension } = openVillagePlacementStage(record, identity);
  assert.equal(extension.extension, 'snowbud-01');
  assert.deepEqual(extension.before, stage.staged);
  assert.deepEqual(extension.plots.slice(0, -1), stage.plots);
  assert.equal(extension.plots.at(-1).sourceVersion, evidence.sourceVersion);
  const extensionReference = villagePlacementReceiptReference(identity,
    createHash('sha256').update(record).digest('hex'), 'extension', extension.extension);
  const inputs = { identity, record, extensionReference,
    placementReference: snow.receipts.placement.request.evidence,
    pavingReference: snow.receipts.paving.request.evidence };
  startPhase('extend the exact six-plot Snow save within the disposable offline profile');
  await page.close();
  const first = await setup.evaluate(({ identity, ...inputs }) => {
    const { placeCombinedReviewedExtension } = window.snowbudPlacementOwner;
    return placeCombinedReviewedExtension({ ...inputs, scope: identity, storage: localStorage, indexedDB,
      verifyWriteAuthority: candidate => candidate.seed === identity.seed && candidate.site === identity.site &&
        candidate.generator === identity.generator });
  }, inputs);
  assert.ok(first.ok, JSON.stringify(first));
  assert.equal(first.receipt.revision, 3);
  assert.deepEqual(readVillageExtensionPlacements(extensionReference, first.receipt.outcome), extension.plots);
  await setup.close();
  page = await context.newPage();
  page.on('pageerror', error => errors.push(error.message));
  const opened = await page.goto(appUrl, { waitUntil: 'domcontentloaded' });
  assert.ok(opened.fromServiceWorker());
  await settle(page, identity.seed, identity.generator);
  await page.locator('#scene[data-mob-writer=active]').waitFor({ timeout: startupTimeout });
  const readExtension = () => page.evaluate(async ({ scope, extensionReference }) => {
    const { readCombinedVillagePlacementReceipt } = await import(scope + 'src/civilization/service-placement.mjs');
    return readCombinedVillagePlacementReceipt({ indexedDB, reference: extensionReference, isCurrent: () => true });
  }, { scope, extensionReference });
  const verifySave = async () => {
    assert.deepEqual(await readGeneratedVillage(identity, true), { bytes: extension.staged, receipts: snow.receipts });
    const receipt = await readExtension();
    assert.ok(receipt.ok && receipt.replayed);
    assert.deepEqual(receipt.receipt, first.receipt);
    assert.deepEqual(await page.evaluate(keys => keys.map(key => localStorage.getItem(key)), historical.map(([key]) => key)),
      historical.map(([, bytes]) => bytes));
  };
  await verifySave();
  const originals = evidence.authoredCells.map(({ at, asset, orientation }) => {
    if (asset === 'live:stone' || asset === 'live:wood') return { at, id: asset === 'live:stone' ? BLOCK.STONE : BLOCK.WOOD };
    const shape = resolveManualFivePackAsset(asset, { orientation: orientation === 'none' ? 'north' : orientation });
    return { at, id: shape.numericId, orientation: shape.orientation };
  });
  startPhase('check the original cells and walk both the new branch and north entrance');
  const route = [...evidence.road.branch, ...evidence.road.approach.slice(1)];
  const start = route[0];
  await page.evaluate(([x, feet, z]) =>
    window.__mythwroughtTest.teleportCave(Math.floor(x), Math.ceil(feet), Math.floor(z)), start);
  await page.waitForFunction(([x, feet, z]) => {
    const pose = window.__mythwroughtTest.m5ObservedPose();
    return pose.onGround && Math.hypot(pose.x - x, pose.feet - feet, pose.z - z) < .05;
  }, start, { timeout: 15000 });
  const visit = ([x, feet, z]) => walkToDungeonPoint([x - .5, feet, z - .5], 18000);
  const equalDirection = ([x,,z], [a,,b], [c,,d]) => x - a === a - c && z - b === b - d;
  for (let index = 1; index < route.length; index++) {
    if (route[index + 1] && equalDirection(route[index - 1], route[index], route[index + 1])) continue;
    await visit(route[index]);
  }
  const capture = async (file, point) => {
    const frames = await page.evaluate(point => {
      window.__mythwroughtTest.aimAtStagedPoint(...point);
      return Number(document.querySelector('#scene').dataset.renderedFrames);
    }, point);
    await page.waitForFunction(frames => Number(document.querySelector('#scene').dataset.renderedFrames) > frames + 4, frames);
    const { glError, contextLost } = await page.evaluate(() => window.__mythwroughtTest.mobAcceptanceSnapshot());
    assert.equal(glError, 0);
    assert.equal(contextLost, false);
    if (!process.env.SNOWBUD_PICTURES) return null;
    await mkdir(process.env.SNOWBUD_PICTURES, { recursive: true });
    const photo = await page.screenshot({ path: resolve(process.env.SNOWBUD_PICTURES, file) });
    return { file, sha256: createHash('sha256').update(photo).digest('hex'), bytes: photo.length };
  };
  const exterior = await capture('snowbud-north-entrance.png', [-2819.5, 16, 1802.5]);
  await visit([-2819.5, 12, 1796.5]);
  const inside = await page.evaluate(() => window.__mythwroughtTest.m5ObservedPose());
  assert.ok(inside.onGround && !inside.creative && inside.z > 1796);
  const interior = await capture('snowbud-interior-glazing.png', [-2819.5, 17, 1807.5]);
  const checked = await page.evaluate(({ rows, roads, roadId }) => {
    const game = window.__mythwroughtTest;
    return {
      originalCells: rows.filter(row => game.block(...row.at) === row.id &&
        (row.orientation === undefined || game.manual14Block(...row.at)?.orientation === row.orientation)).length,
      cobbles: roads.filter(({ at }) => game.block(...at) === roadId).length,
    };
  }, { rows: originals, roads: [...stage.road, ...evidence.cobbles], roadId: VILLAGE_ROAD_PAVING_ID });
  assert.deepEqual(checked, { originalCells: originals.length, cobbles: stage.road.length + evidence.cobbles.length });
  assert.ok((await page.reload({ waitUntil: 'domcontentloaded' })).fromServiceWorker());
  await settle(page, identity.seed, identity.generator);
  await page.locator('#scene[data-mob-writer=active]').waitFor({ timeout: startupTimeout });
  await verifySave();
  return { ...checked, inside, views: [exterior, interior], roadPositions: route.length, originalReceiptsExact: true,
    extensionReceipt: first.receipt, exactColdReadback: true, productionAdmitted: false };
}

async function captureAlternateSnowViews(plots) {
  const views = JSON.parse(await readFile(alternateSnowViews, 'utf8'));
  await mkdir(alternateSnowPictures, { recursive: true });
  assert.deepEqual(views.map(({ canonicalId, sourceVersion }) => ({ canonicalId, sourceVersion })),
    plots.map(({ canonicalId, sourceVersion }) => ({ canonicalId, sourceVersion })));
  startPhase('capture all six buildings in the installed game from surveyed ground');
  const captures = [];
  for (const { canonicalId, sourceVersion, views: [view] } of views) {
    const lastFrame = await page.evaluate(({ stance: [x, feet, z], aim }) => {
      const game = window.__mythwroughtTest;
      game.teleportCave(Math.floor(x), feet, Math.floor(z), { offsetX: x - Math.floor(x), offsetZ: z - Math.floor(z) });
      game.aimAtStagedPoint(...aim);
      return Number(document.querySelector('#scene').dataset.renderedFrames);
    }, view);
    const center = [view.stance[0], view.stance[2]].map(value => Math.floor(value / 16)).join(',');
    const target = physicalRegionAt(...view.aim).key;
    const render = await page.waitForFunction(({ stance: [x, feet, z], center, target, lastFrame }) => {
      const game = window.__mythwroughtTest, stance = game.m5ObservedPose();
      const { loadedChunks, pendingChunks, skyDrawn, chunkCenter, renderedFrames } = document.querySelector('#scene').dataset;
      if (!stance.onGround || stance.creative || Math.hypot(stance.x - x, stance.feet - feet, stance.z - z) >= .06 ||
          chunkCenter?.split('|')[0] !== center || Number(renderedFrames) < lastFrame + 3 ||
          Number(loadedChunks) < 18 || pendingChunks !== '0' || skyDrawn !== 'true' ||
          !game.snapshot().chunks.includes(target)) return null;
      const { glError, contextLost } = game.mobAcceptanceSnapshot();
      return { stance, loadedChunks: Number(loadedChunks), target, glError, contextLost };
    }, { stance: view.stance, center, target, lastFrame }, { timeout: startupTimeout }).then(handle => handle.jsonValue());
    assert.equal(render.glError, 0);
    assert.equal(render.contextLost, false);
    const photo = await page.screenshot();
    const file = canonicalId.split(':').slice(1).join('-') + '.png';
    await writeFile(resolve(alternateSnowPictures, file), photo, { flag: 'wx' });
    captures.push({ canonicalId, sourceVersion, file, sha256: createHash('sha256').update(photo).digest('hex'),
      bytes: photo.length, view, render });
  }
  return captures;
}

async function verifyAlphaReviewedCreation(appUrl) {
  const context = await browser.newContext({ viewport, isMobile: true, hasTouch: true });
  page = await context.newPage();
  page.on('pageerror', error => errors.push(error.message));
  const randomSeed = 27051;
  const randomGenerator = WORLD_ASCENSION_GENERATED_DUNGEON_GENERATOR;
  const generatedStep = [364, -174, 135];
  const signed = [180, -743, 19, -88];
  const confirmations = [];
  page.on('dialog', dialog => { confirmations.push(dialog.message()); return dialog.accept(); });
  const historical = await occupyOriginalSeeds(signed);
  startPhase('open a historical save with all four signed seeds occupied');
  await page.goto(appUrl, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.__mythwroughtTest?.block(27, 100, 12) === 3 &&
    Number(document.querySelector('#scene')?.dataset.loadedChunks) >= 18, null, { timeout: startupTimeout });
  assert.equal(await page.locator('#newWorld').count(), 1);
  assert.equal(await page.locator('#createFourBiomeWorld').count(), 0);
  for (const seed of signed) assert.deepEqual(await save(seed), [null, null]);
  startPhase('create the unused reviewed generated world through stock New World');
  await page.locator('#menu').tap();
  await page.locator('#newWorld').tap();
  await settle(page, randomSeed, randomGenerator);
  const block = position => page.evaluate(cell => window.__mythwroughtTest.block(...cell), position);
  assert.equal(await block(generatedStep), 0);
  assert.deepEqual(confirmations, [`CREATE NEW ALPHA PREVIEW WORLD for unused seed ${randomSeed}? Existing worlds stay intact.`]);
  await page.locator('#scene[data-mob-writer=active]').waitFor({ timeout: startupTimeout });
  const fresh = await save(randomSeed);
  assert.ok(fresh.every(Boolean));
  const villageScope = { site: `civ:surface-v1:${randomSeed}:-2:2`, seed: randomSeed, generator: randomGenerator };
  const archive = await readFile(new URL(
    '../docs/developer-checkpoints/evidence/2026-12-11/v462-generated-village-stage.json.gz', import.meta.url));
  const { paved } = JSON.parse(gunzipSync(archive));
  const { stage } = openVillagePlacementStage(paved, villageScope);
  const village = await readGeneratedVillage(villageScope);
  assert.deepEqual(village.bytes, stage.staged);
  assert.deepEqual(village.receipts.scope, villageScope);
  assert.deepEqual([village.receipts.placement.revision, village.receipts.paving.revision], [1, 2]);
  const pavingCell = stage.road[0].at;
  assert.equal(await block(pavingCell), 71);
  const dungeonSource = () => page.evaluate(() => window.__mythwroughtTest.forgottenDepthsSource?.());
  const dungeon = await dungeonSource();
  assert.equal(dungeon.graph, 'fd1:45e73d4cd889a3fc');
  assert.deepEqual(dungeon.socket, [424, -136, 139]);
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller), null, { timeout: startupTimeout });
  await context.setOffline(true);
  if (!alphaGeneratedVillageServices) {
    startPhase('cold-open the reviewed generated world offline');
    const response = await page.reload({ waitUntil: 'domcontentloaded' });
    assert.ok(response.fromServiceWorker());
    await settle(page, randomSeed, randomGenerator);
    assert.equal(await block(generatedStep), 0);
    assert.deepEqual(await dungeonSource(), dungeon);
    assert.deepEqual(await readGeneratedVillage(villageScope), village);
    assert.equal(await block(pavingCell), 71);
  }
  startPhase('walk into the mounted generated dungeon connector offline');
  await page.evaluate(() => {
    window.__mythwroughtTest.teleportCave(379, -136, 139);
    window.__mythwroughtTest.aimAtStagedPoint(424.5, -134.45, 139.5);
  });
  await page.keyboard.down('w');
  try {
    await page.waitForFunction(() => {
      const pose = window.__mythwroughtTest.m5ObservedPose();
      return pose.onGround && pose.x > 382 && Math.abs(pose.feet + 136) < .025 && Math.abs(pose.z - 139.5) < .3;
    }, null, { timeout: 40000 });
  } finally { await page.keyboard.up('w'); }
  assert.equal(await block(dungeon.socket), 0);
  const options = { seed: randomSeed, generator: randomGenerator, source: dungeon, fresh };
  const dungeonQuest = alphaRandomDungeonQuest ? await verifyGeneratedDungeonQuest(options) : null;
  const villageServices = alphaGeneratedVillageServices ? await verifyGeneratedVillageServices({
    identity: villageScope, village, dungeonSource, graph: dungeon.graph,
  }) : null;
  assert.deepEqual(await save(randomSeed), fresh);
  const historicalKeys = historical.map(([key]) => key);
  assert.deepEqual(await page.evaluate(keys => keys.map(key => localStorage.getItem(key)), historicalKeys),
    historical.map(([, bytes]) => bytes));
  for (const seed of signed) assert.deepEqual(await save(seed), [null, null]);
  assert.deepEqual(errors, []);
  console.log(JSON.stringify({ release: GAME_RELEASE, chromium: browser.version(), generator: randomGenerator,
    reviewedSeed: randomSeed, generatedStep, nativeSeedSelection: true, occupiedSignedSeeds: signed,
    ordinaryButton: true, historicalWorldBytesPreserved: true,
    exactOfflineColdReopen: true, dungeon, nativeConnectorWalk: true, dungeonQuest,
    village: { scope: villageScope, authoredPlots: stage.plots.length, pavingCells: stage.road.length, sample: pavingCell,
      receiptRevisions: [1, 2], exactOfflineColdReopen: true },
    ...(villageServices ? { villageServices } : {}), startupTimings }, null, 2));
  await context.close();
}

async function verifyGeneratedGateway(appUrl) {
  const seed = GENERATED_AETHERWILDS_GATEWAY_SEED;
  const generator = WORLD_ASCENSION_GENERATED_ROOT_MAZE_GENERATOR;
  const occupied = [180, -743, 19, -88, 27051];
  const context = await browser.newContext({ viewport, isMobile: true, hasTouch: true });
  page = await context.newPage();
  page.on('pageerror', error => errors.push(error.message));
  const confirmations = [];
  page.on('dialog', dialog => { confirmations.push(dialog.message()); return dialog.accept(); });
  const historical = await occupyOriginalSeeds(occupied);
  await page.goto(appUrl, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.__mythwroughtTest?.block(27, 100, 12) === 3 &&
    Number(document.querySelector('#scene')?.dataset.loadedChunks) >= 18, null, { timeout: startupTimeout });
  startPhase('install the candidate cache alongside the historical worlds');
  await installCandidateCache();
  await context.setOffline(true);

  startPhase('create the verified v52 gateway seed with stock New World while offline');
  await page.locator('#menu').tap();
  await page.locator('#newWorld').tap();
  await settle(page, seed, generator);
  assert.deepEqual(confirmations, [`CREATE NEW ALPHA PREVIEW WORLD for unused seed ${seed}? Existing worlds stay intact.`]);
  const writer = () => page.locator('#scene[data-mob-writer=active]').waitFor({ timeout: startupTimeout });
  await writer();
  const fresh = await save(seed);
  assert.ok(fresh.every(Boolean));
  const dungeon = await page.evaluate(() => window.__mythwroughtTest.forgottenDepthsSource());
  assert.equal(dungeon.graph, 'fd1:f264a80017c0f541');
  assert.deepEqual(dungeon.socket, [496, -158, 127]);
  const checkHistoricalSaves = async () => {
    assert.deepEqual(await page.evaluate(keys => keys.map(key => localStorage.getItem(key)), historical.map(([key]) => key)),
      historical.map(([, value]) => value));
    assert.deepEqual(errors, []);
  };
  if (alphaSporeVillageServices) {
    const village = await verifySporeWorldVillage(seed, generator, dungeon);
    assert.deepEqual(await save(seed), fresh);
    await checkHistoricalSaves();
    await context.close();
    await verifyExistingSporeWorld(appUrl, seed, village.site);
    console.log(JSON.stringify({ release: GAME_RELEASE, chromium: browser.version(), seed, generator, dungeon, village,
      ordinaryNewWorldOffline: true, historicalWorldsPreserved: occupied, existingV51SaveUnchanged: true, startupTimings }, null, 2));
    return;
  }

  const pedestal = page.getByRole('button', { name: /^(Claim Aetherheart|Inspect pedestal)$/ });
  async function approachPedestal() {
    await moveToDungeonStation([139, -30, 114]);
    await page.waitForFunction(() => window.__mythwroughtTest.m5ObservedPose().onGround);
    await walkToDungeonPoint([139, -30, 119]);
    await page.evaluate(() => window.__mythwroughtTest.aimAtStagedPoint(139.5, -27.5, 123.5));
    await pedestal.waitFor({ timeout: 60000 });
  }
  const readRelic = () => readGameplayScopeBytes(seed, 'private-aetherwilds', generator);
  const status = label => page.waitForFunction(expected =>
    document.querySelector('#status').textContent === expected, label, { timeout: 60000 });

  startPhase('walk through the native threshold and claim the original relic');
  await approachPedestal();
  const pose = await page.evaluate(() => window.__mythwroughtTest.m5ObservedPose());
  await pedestal.tap();
  await status('Collected Aetherheart');
  const bytes = await readRelic();
  const record = JSON.parse(bytes), site = 'aw:gateway:v2:27193:139:-31:123';
  assert.equal(record.revision, 1);
  assert.equal(record.receipts[0].claim, site);
  assert.deepEqual(JSON.parse(record.state).inventory, { aetherheart: 1 });

  if (!alphaGeneratedResource) {
    startPhase('cold-open the generated gateway and replay the relic claim offline');
    assert.ok((await page.reload({ waitUntil: 'domcontentloaded' })).fromServiceWorker());
    await settle(page, seed, generator);
    await writer();
    await approachPedestal();
    await pedestal.tap();
    await status('Aetherheart already collected');
    assert.equal(await readRelic(), bytes);
    assert.deepEqual(await save(seed), fresh);
    startPhase('verified the identical offline relic receipt after the stock retry');
  }
  const expedition = alphaGeneratedGatewayExpedition
    ? await verifyGeneratedGatewayExpedition({ seed, generator, fresh, readRelic, status, approachPedestal }) : null;
  await checkHistoricalSaves();
  console.log(JSON.stringify({ release: GAME_RELEASE, chromium: browser.version(), seed, generator, site, dungeon, pose,
    ordinaryNewWorldOffline: true,
    originalRelicReceipt: record.receipts[0], exactOfflineRelicReplay: !alphaGeneratedResource,
    historicalWorldsPreserved: occupied,
    ...(expedition ? { expedition } : {}), startupTimings }, null, 2));
  await context.close();
}

async function verifySporeWorldVillage(seed, generator, dungeon) {
  const identity = { seed, generator, site: `civ:surface-v1:${seed}:0:0` };
  const archive = await readFile(new URL(
    '../docs/developer-checkpoints/evidence/2026-12-11/v491-v52-desert-village-stage.json.gz', import.meta.url));
  const { paved } = JSON.parse(gunzipSync(archive));
  const { stage } = openVillagePlacementStage(paved, identity);
  const snow = await readFile(new URL(
    '../docs/developer-checkpoints/evidence/2026-12-11/v503-v52-snow-village-stage.json.gz', import.meta.url));
  const snowScope = { seed, generator, site: `civ:surface-v1:${seed}:-8:-5` };
  const { stage: final } = openVillagePlacementStage(JSON.parse(gunzipSync(snow)).paved, snowScope);
  const village = await readGeneratedVillage(identity, true);
  assert.deepEqual(village.bytes, final.staged);
  assert.deepEqual(village.receipts.scope, identity);
  assert.deepEqual([village.receipts.placement.revision, village.receipts.paving.revision], [1, 2]);
  const pavingCell = stage.road[0].at;
  assert.equal(await page.evaluate(cell => window.__mythwroughtTest.block(...cell), pavingCell), 71);
  const dungeonSource = () => page.evaluate(() => window.__mythwroughtTest.forgottenDepthsSource());
  const services = await verifyGeneratedVillageServices({ identity, village, dungeonSource, graph: dungeon.graph, includePack3: true });
  return { site: identity.site, plots: stage.plots.length, pavingCells: stage.road.length,
    placementRevision: village.receipts.placement.revision, pavingRevision: village.receipts.paving.revision, services };
}

async function verifyExistingSporeWorld(appUrl, seed, site) {
  const generator = WORLD_ASCENSION_GENERATED_SPORE_GENERATOR;
  startPhase('cold-open an existing v51 slot without new construction');
  const context = await browser.newContext({ viewport, isMobile: true, hasTouch: true });
  page = await context.newPage();
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(url + fixture);
  const created = await page.evaluate(async ({ scope, seed, generator }) => {
    const { initializeFirstMountainV8World } = await import(scope + 'src/manual-biomes/mountain-v8-new-world-admission.mjs');
    return initializeFirstMountainV8World({ chooseSeed: () => seed, generator });
  }, { scope, seed, generator });
  assert.deepEqual(created, { created: true, seed });
  const before = await save(seed);
  await page.goto(appUrl, { waitUntil: 'domcontentloaded' });
  await settle(page, seed, generator);
  assert.deepEqual(await save(seed), before);
  assert.equal((await readGeneratedVillage({ seed, generator, site })).receipts, null);
  assert.deepEqual(errors, []);
  await context.close();
}

async function verifyGeneratedGatewayExpedition({ seed, generator, fresh, readRelic, status, approachPedestal }) {
  const ore = [
    { material: 'Veil Metal', cell: [137, -24, 120], from: [137, -30, 120] },
    { material: 'Veil Metal', cell: [137, -24, 126], from: [137, -30, 126] },
    { material: 'Veil Metal', cell: [136, -24, 126], from: [139, -30, 127] },
    { material: 'Luminal Stone', cell: [135, -30, 122], from: [136, -30, 123] },
    { material: 'Luminal Stone', cell: [135, -30, 123], from: [137, -30, 123] },
  ];
  startPhase('mine all five original recipe cells through stock Mine');
  for (const [index, { material, cell, from }] of ore.entries()) {
    await page.evaluate(({ cell, from }) => {
      const game = window.__mythwroughtTest;
      game.teleportCave(...from);
      game.aimAt(...cell);
    }, { cell, from });
    await page.waitForFunction(cell => document.querySelector('#scene').dataset.targetBlock === cell.join(','),
      cell, { timeout: 30000 });
    await page.locator('#dig').tap();
    await page.waitForFunction(({ material, cell }) => document.querySelector('#status').textContent === 'Collected ' + material &&
      window.__mythwroughtTest.block(...cell) === 0, { material, cell }, { timeout: 60000 });
    const receipt = JSON.parse(await readRelic());
    const expectedRevision = 3 + index * 2;
    const outcome = JSON.parse(receipt.receipts.at(-1).outcome);
    assert.equal(receipt.revision, expectedRevision);
    assert.deepEqual(outcome.cell, cell);
    assert.equal(outcome.quantity, 1);
  }
  const mined = JSON.parse(await readRelic());
  assert.equal(mined.revision, 11);
  assert.deepEqual(JSON.parse(mined.state).inventory, { aetherheart: 1, 'veil-metal': 3, 'luminal-stone': 2 });
  const afterMining = await save(seed);
  const beforeTerrain = JSON.parse(expandTerrainStorage(fresh[0]));
  const edits = ore.map(({ cell }) => [...cell, 0]).sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]);
  assert.deepEqual(JSON.parse(expandTerrainStorage(afterMining[0])), { ...beforeTerrain, edits });
  assert.equal(afterMining[1], fresh[1]);

  const tap = label => page.getByRole('button', { name: label, exact: true }).tap({ timeout: 60000 });
  const ready = () => page.waitForFunction(() => {
    const { dataset } = document.querySelector('#scene');
    return dataset.activeDimension === 'aetherwilds_v1' && Number(dataset.aetherwildsRenderedVertices) > 0;
  }, null, { timeout: 90000 });
  const expected = await page.evaluate(async ({ scope, seed, generator }) => {
    const { createAetherwildsArrival } = await import(scope + 'src/world-ascension/aetherwilds-arrival.mjs');
    return createAetherwildsArrival(seed, { generator }).arrival;
  }, { scope, seed, generator });
  startPhase('craft, install and pair the original rod, then enter Aetherwilds offline');
  await approachPedestal();
  await tap('Craft Lightning Rod');
  await status('Crafted Lightning Rod');
  await moveToDungeonStation([141, -30, 124]);
  await page.evaluate(() => window.__mythwroughtTest.aimAtStagedPoint(140.5, -29.28, 122.5));
  await tap('Place Lightning Rod');
  await status('Placed Lightning Rod');
  await tap('Pair Lightning Rod');
  await status('Paired Lightning Rod');
  await tap('Enter Aetherwilds');
  await ready();
  const arrival = await page.evaluate(() => {
    const scene = document.querySelector('#scene');
    return { pose: window.__mythwroughtTest.m5ObservedPose(), owners: JSON.parse(scene.dataset.aetherwildsOwners),
      error: scene.getContext('webgl2').getError() };
  });
  assert.deepEqual([arrival.pose.x, arrival.pose.z], [expected.x, expected.z]);
  assert.ok(Math.abs(arrival.pose.feet - expected.feet) < .03 && arrival.pose.onGround);
  assert.equal(arrival.owners.owners, 4);
  assert.equal(arrival.error, 0);
  if (alphaGeneratedResource) {
    const ports = { readRelic, status, ready };
    let result;
    if (alphaGeneratedSeedPlots) result = { crops: await verifyGeneratedSeedPlots(ports) };
    else if (alphaGeneratedWillow) result = { willow: await verifyGeneratedSilverWillow(ports) };
    else if (alphaGeneratedWindTrial) result = { reliquary: await verifyGeneratedWindReliquary(ports) };
    else if (alphaGeneratedSporeTrial) result = { sporeTrial: await verifyGeneratedSporeTrial(ports) };
    else if (alphaGeneratedRootMaze) result = { rootMaze: await verifyGeneratedRootMaze(ports) };
    else {
      const { id, name, material, item } = alphaGeneratedStone
        ? { id: 'stone', name: 'Verdant Stone', material: 'aw:verdant-stone', item: 'verdant-stone' }
        : { id: 'timber', name: 'Dreamwood Log', material: 'aw:dreamwood-trunk', item: 'dreamwood-log' };
      result = { [id]: await verifyGeneratedVerdantDeposit(ports, { id, name, material, item }) };
    }
    assert.deepEqual(await save(seed), afterMining);
    return { edits, arrival, ...result, mainSaveExact: true };
  }
  await saveGeneratedAetherwildsPosition(status);
  const savedPosition = await readRelic();

  startPhase('cold-open the exact offline landing and return through the original rod');
  await reopenGeneratedAetherwilds(ready, status);
  assert.equal(await readRelic(), savedPosition);
  await page.evaluate(({ x, y, z }) => window.__mythwroughtTest.aimAtStagedPoint(x + .5, y + .72, z + .5), expected.rod);
  await tap('Return through the rod');
  await page.waitForFunction(() => document.querySelector('#scene').dataset.activeDimension === 'main');
  const returned = JSON.parse(await readRelic());
  assert.deepEqual(JSON.parse(returned.state).crossing.player, { dimension: 'main', x: 139, y: -30, z: 121 });
  const beforeReturn = JSON.parse(savedPosition);
  assert.deepEqual(returned.receipts.slice(0, beforeReturn.revision), beforeReturn.receipts);
  assert.deepEqual(await save(seed), afterMining);
  return { edits, arrival, recoveredRevision: beforeReturn.revision, returnReceipt: returned.receipts.at(-1),
    offlinePositionExact: true, mainSaveExact: true };
}

async function saveGeneratedAetherwildsPosition(status) {
  await page.locator('#menu').click();
  const advanced = page.locator('#advancedMenu');
  if (await advanced.getAttribute('open') === null) await advanced.locator('summary').click();
  await page.locator('#save').click();
  await status('Aetherwilds position saved');
}

async function reopenGeneratedAetherwilds(ready, status) {
  assert.ok((await page.reload({ waitUntil: 'domcontentloaded' })).fromServiceWorker());
  await ready();
  await status('Restored your Aetherwilds position');
}

async function verifyGeneratedRootMaze({ readRelic, status, ready }) {
  const { site, anchor, gate, route } = JSON.parse(await readFile(new URL(
    '../docs/developer-checkpoints/evidence/2026-12-11/v489-generated-root-maze-native.json', import.meta.url)));
  const tap = name => page.getByRole('button', { name, exact: true }).tap({ timeout: 60000 });
  const aim = point => page.evaluate(cell => window.__mythwroughtTest.aimAt(...cell), point);
  const [x, feet] = anchor;
  const origin = JSON.parse(await readRelic());
  startPhase('walk the supported Elderwood approach and open the original Root Maze gate');
  await moveToDungeonStation(route[0]);
  await page.waitForFunction(() => window.__mythwroughtTest.m5ObservedPose().onGround);
  await walkAetherwildsGrade(route.map(([x, feet, z]) => [x, feet - 1, z]), { allowJumps: true });
  await walkToDungeonPoint([x, feet, gate[0][2] - 1]);
  await aim(gate[1]);
  await tap('Open Root Maze gate');
  await status('Root Maze gate opened');

  startPhase('read Root Memory and recall the three original runes through stock controls');
  await walkToDungeonPoint([x, feet, -728]);
  await tap('Read Root Memory');
  await status('Middle root · Far root · Near root');
  for (const [index, [name, z]] of [['middle root', -702], ['far root', -697], ['near root', -707]].entries()) {
    await walkToDungeonPoint([x, feet, z]);
    await aim([x + 1, feet + 1, z]);
    await tap('Recall ' + name);
    await status(index === 2 ? 'Root Memory complete' : `Root Memory · ${index + 1}/3`);
  }
  const earned = JSON.parse(await readRelic());
  assert.equal(earned.revision, origin.revision + 5);
  assert.deepEqual(earned.receipts.slice(0, origin.revision), origin.receipts);
  const { rootMaze } = JSON.parse(earned.state);
  assert.equal(rootMaze.site, site);
  assert.equal(rootMaze.memory.complete, true);

  let chapter = earned;
  if (alphaGeneratedHeartwood) {
    const areaRoot = '../docs/developer-checkpoints/evidence/2026-12-11/';
    const [{ route: eastRoute }, { canopy, heartwood }] = await Promise.all([
      readFile(new URL(areaRoot + 'v491-root-to-canopy-native.json', import.meta.url)).then(JSON.parse),
      readFile(new URL(areaRoot + 'v491-generated-heartwood-native.json', import.meta.url)).then(JSON.parse),
    ]);
    startPhase('open and walk the original Canopy Gallery through the earned east wall');
    await walkAetherwildsGrade(eastRoute.map(([x, feet, z]) => [x, feet - 1, z]));
    await aim(canopy.portal[1]);
    await tap('Open Canopy Gallery');
    await status('Canopy Gallery opened');
    const gallery = JSON.parse(await readRelic());
    assert.equal(gallery.revision, earned.revision + 1);
    assert.deepEqual(gallery.receipts.slice(0, earned.revision), earned.receipts);
    await walkAetherwildsGrade(canopy.galleryRoute.map(([x, feet, z]) => [x, feet - 1, z]), { allowJumps: true });
    startPhase('inspect Canopy Gallery and cross into the original Heartwood Sanctum');
    await tap('Inspect Canopy Gallery');
    await status('Heartwood Sanctum opened');
    chapter = JSON.parse(await readRelic());
    assert.equal(chapter.revision, gallery.revision + 1);
    assert.deepEqual(chapter.receipts.slice(0, gallery.revision), gallery.receipts);
    await walkToDungeonPoint(heartwood.sanctumRoute[0]);
    await walkAetherwildsGrade(heartwood.sanctumRoute.map(([x, feet, z]) => [x, feet - 1, z]));
  }

  startPhase(alphaGeneratedHeartwood ? 'save Heartwood Sanctum and restore its exact position offline' :
    'save the completed Root Maze and restore its exact position offline');
  await saveGeneratedAetherwildsPosition(status);
  const bytes = await readRelic(), saved = JSON.parse(bytes);
  assert.equal(saved.revision, chapter.revision + 1);
  const { pose } = JSON.parse(saved.state).aetherwildsPosition;
  await reopenGeneratedAetherwilds(ready, status);
  assert.equal(await readRelic(), bytes);
  const restored = await page.evaluate(() => window.__mythwroughtTest.m5ObservedPose());
  assert.ok(Math.hypot(restored.x - pose.x, restored.z - pose.z) < .015);
  assert.ok(Math.abs(restored.feet - pose.feet) < .035 && restored.onGround);
  assert.equal(await page.locator('#scene').evaluate(scene => scene.getContext('webgl2').getError()), 0);
  return { site, rootMaze: JSON.parse(chapter.state).rootMaze, pose, restored, receipts: saved.receipts };
}

async function verifyGeneratedVerdantDeposit({ readRelic, status, ready }, { id, name, material, item }) {
  const witness = JSON.parse(await readFile(new URL(
    '../docs/developer-checkpoints/evidence/2026-12-11/' + (id === 'stone'
      ? 'v478-generated-verdant-stone-route.json' : 'v477-generated-verdant-timber-route.json'), import.meta.url)));
  const expected = { cell: witness.target, material, resource: 'verdant-' + id, item };
  const hint = page.locator('#targetInfo'), label = name + ' · Mine';
  const prior = JSON.parse(await readRelic());
  const owners = () => page.locator('#scene').evaluate(scene => JSON.parse(scene.dataset.aetherwildsOwners));
  startPhase('mine the original ' + name + ' deposit through stock Mine');
  await moveToDungeonStation(witness.pose);
  const beforeOwners = await owners();
  await page.evaluate(aim => window.__mythwroughtTest.aimAtStagedPoint(...aim), witness.aim);
  await page.waitForFunction(expected => document.querySelector('#targetInfo').textContent === expected, label, { timeout: 60000 });
  const afterOwners = await owners(), depositOwner = physicalRegionAt(...expected.cell).key;
  assert.ok(afterOwners.keys.includes(depositOwner));
  await page.locator('#dig').tap();
  await status('Mined ' + name);
  const mined = JSON.parse(await readRelic()), state = JSON.parse(mined.state);
  assert.equal(mined.revision, prior.revision + 1);
  assert.deepEqual(mined.receipts.slice(0, prior.revision), prior.receipts);
  assert.deepEqual(state.minedResources, [expected]);
  assert.equal(state.inventory[expected.item], 1);
  assert.deepEqual(JSON.parse(mined.receipts.at(-1).outcome), { ...expected, quantity: 1 });
  assert.notEqual(await hint.textContent(), label);
  await saveGeneratedAetherwildsPosition(status);
  const saved = await readRelic();

  startPhase('cold-open the depleted deposit and recover its exact receipt offline');
  await reopenGeneratedAetherwilds(ready, status);
  assert.equal(await readRelic(), saved);
  assert.notEqual(await hint.textContent(), label);
  assert.equal(await page.locator('#scene').evaluate(scene => scene.getContext('webgl2').getError()), 0);
  return { deposit: expected, receipt: mined.receipts.at(-1), exactOfflineRecovery: true,
    nativeCoursePositions: witness.route.length, noSecondMiningTarget: true,
    depositOwner, ownerPresentBeforeAim: beforeOwners.keys.includes(depositOwner), ownerCountAtAim: afterOwners.owners };
}

async function verifyGeneratedSilverWillow({ readRelic, status, ready }) {
  const witness = JSON.parse(await readFile(new URL(
    '../docs/developer-checkpoints/evidence/2026-12-11/v480-generated-verdant-willow-route.json', import.meta.url)));
  const { target: cell, pose, aim } = witness;
  const plant = 'aw:silver-willow-leaves', item = 'silver-willow-cutting';
  const label = 'Silver Willow Leaves · Cut with Mine';
  const visible = expected => page.waitForFunction(({ label, expected }) =>
    (document.querySelector('#targetInfo').textContent === label) === expected, { label, expected }, { timeout: 60000 });
  async function cut(previous, count) {
    await visible(true);
    await page.locator('#dig').tap();
    await status('Cut Silver Willow Cutting');
    await visible(false);
    const saved = JSON.parse(await readRelic()), state = JSON.parse(saved.state);
    const receipt = saved.receipts.at(-1);
    const { time } = JSON.parse(receipt.request.evidence);
    const readyAt = time + 24 * 60 * 1000;
    assert.equal(saved.revision, previous.revision + 1);
    assert.deepEqual(saved.receipts.slice(0, previous.revision), previous.receipts);
    assert.deepEqual(state.willowCuttings, { cell, plant, item, count, readyAt });
    assert.equal(state.inventory[item], count);
    assert.deepEqual(JSON.parse(receipt.outcome), { cell, plant, item, quantity: 1, readyAt });
    return { saved, receipt, readyAt };
  }
  startPhase('cut the original generated Silver Willow through stock Mine');
  await moveToDungeonStation(pose);
  await page.evaluate(aim => window.__mythwroughtTest.aimAtStagedPoint(...aim), aim);
  const first = await cut(JSON.parse(await readRelic()), 1);
  await saveGeneratedAetherwildsPosition(status);
  const persisted = await readRelic();
  startPhase('cold-open the exact cut and its unexpired growth time offline');
  await reopenGeneratedAetherwilds(ready, status);
  await visible(false);
  assert.equal(await readRelic(), persisted);

  startPhase('advance one original world day and cut the same native leaf again');
  await page.clock.setFixedTime(new Date(first.readyAt + 1000));
  await reopenGeneratedAetherwilds(ready, status);
  const second = await cut(JSON.parse(persisted), 2);
  assert.notEqual(second.receipt.claim, first.receipt.claim);
  assert.equal(await page.locator('#scene').evaluate(scene => scene.getContext('webgl2').getError()), 0);
  return { cell, nativeCoursePositions: witness.route.length, first: first.receipt, second: second.receipt,
    exactOfflineRecovery: true, originalGrowthMs: second.readyAt - JSON.parse(second.receipt.request.evidence).time };
}

async function verifyGeneratedWindReliquary({ readRelic, status, ready }) {
  const witness = JSON.parse(await readFile(new URL(
    '../docs/developer-checkpoints/evidence/2026-12-11/v481-generated-wind-reliquary-route.json', import.meta.url)));
  const { gate, devices, gallery, site } = witness;
  const origin = JSON.parse(await readRelic());
  const tap = name => page.getByRole('button', { name, exact: true }).tap({ timeout: 60000 });
  const aim = ({ x, y, z }) => page.evaluate(cell => window.__mythwroughtTest.aimAt(...cell), [x, y, z]);
  const [threshold] = gate;
  startPhase('walk to the original Wind Reliquary gate and open it offline');
  await moveToDungeonStation([threshold.x - 4, threshold.y, threshold.z]);
  await walkToDungeonPoint([threshold.x - 1, threshold.y, threshold.z]);
  await aim(gate[1]);
  await tap('Open trial gate');
  await status('Trial open · High bell · Low bell · Middle bell');
  const opened = JSON.parse(await readRelic());
  assert.equal(opened.revision, origin.revision + 1);
  assert.equal(JSON.parse(opened.state).windReliquary.site, site);

  async function ring(ordinal, name, feedback) {
    const { approach, interaction } = devices[ordinal];
    await walkToDungeonPoint([approach.x, approach.y, approach.z]);
    await aim(interaction);
    try {
      await tap(name);
    } catch (error) {
      const observation = await page.evaluate(() => ({ pose: window.__mythwroughtTest.m5ObservedPose(),
        owners: JSON.parse(document.querySelector('#scene').dataset.aetherwildsOwners),
        status: document.querySelector('#status').textContent, target: document.querySelector('#targetInfo').textContent }));
      throw Error(name + ' was unavailable at ' + JSON.stringify(observation), { cause: error });
    }
    await status(feedback);
  }
  startPhase('ring the high bell and recover the exact trial during a cold offline reopen');
  await ring(2, 'Ring high bell', 'Wind bells · 1/3');
  await saveGeneratedAetherwildsPosition(status);
  const persisted = await readRelic();
  await reopenGeneratedAetherwilds(ready, status);
  assert.equal(await readRelic(), persisted);

  startPhase('complete the original melody and walk into Cloud Gallery');
  await ring(0, 'Ring low bell', 'Wind bells · 2/3');
  await ring(1, 'Ring middle bell', 'Wind-bell trial complete');
  const final = JSON.parse(await readRelic()), saved = JSON.parse(persisted);
  const trial = JSON.parse(final.state).windReliquary;
  assert.equal(trial.site, site);
  assert.equal(trial.bells.complete, true);
  assert.equal(trial.bells.progress, 3);
  assert.equal(final.revision, saved.revision + 2);
  assert.deepEqual(final.receipts.slice(0, saved.revision), saved.receipts);
  assert.deepEqual(final.receipts.filter(row => row.request.source === 'aetherwilds:wind-reliquary')
    .map(row => JSON.parse(row.outcome).action), ['entry', 'bell', 'bell', 'bell']);
  await walkToDungeonPoint([gallery.x, gallery.y, gallery.z], 120000);
  await page.waitForFunction(() => document.querySelector('#targetInfo').textContent === 'Cloud gallery',
    null, { timeout: 60000 });
  const galleryPose = await page.evaluate(() => window.__mythwroughtTest.m5ObservedPose());

  startPhase('inspect Cloud Gallery and walk the original north passage into Gale Sanctum');
  const { sanctumCorners } = JSON.parse(await readFile(new URL(
    '../docs/developer-checkpoints/evidence/2026-12-11/v482-generated-gale-sanctum-native.json', import.meta.url)));
  const stations = sanctumCorners.map(({ x, feet, z }) => [x, feet, z]);
  const label = text => page.waitForFunction(expected => document.querySelector('#targetInfo').textContent === expected,
    text, { timeout: 60000 });
  await tap('Inspect Cloud Gallery');
  await status('Gale sanctum opened');
  const admitted = JSON.parse(await readRelic());
  assert.equal(admitted.revision, final.revision + 1);
  assert.deepEqual(admitted.receipts.slice(0, final.revision), final.receipts);
  const sanctumTrial = JSON.parse(admitted.state).windReliquary;
  assert.deepEqual(sanctumTrial.bells, trial.bells);
  assert.equal(sanctumTrial.site, site);
  assert.equal(sanctumTrial.sanctum, 'gallery-verified');
  assert.equal(JSON.parse(admitted.receipts.at(-1).outcome).action, 'gallery');
  for (const corner of stations.slice(1)) await walkToDungeonPoint(corner);
  await label('Gale sanctum');
  const sanctumPose = await page.evaluate(() => window.__mythwroughtTest.m5ObservedPose());
  if (alphaGeneratedWindArchive) {
    for (const corner of stations.toReversed().slice(1)) await walkToDungeonPoint(corner);
    const archive = await verifyGeneratedWindArchive({ readRelic, status, ready }, { tap, aim, label });
    return { site, trial: archive.trial, galleryPose, sanctumPose, archive, exactOfflineRecovery: true,
      receipts: archive.receipts.slice(origin.revision) };
  }
  await saveGeneratedAetherwildsPosition(status);
  const sanctumBytes = await readRelic();
  startPhase('cold-open the exact Gale Sanctum receipt and walk back through Cloud Gallery offline');
  await reopenGeneratedAetherwilds(ready, status);
  await label('Gale sanctum');
  assert.equal(await readRelic(), sanctumBytes);
  const restoredPose = await page.evaluate(() => window.__mythwroughtTest.m5ObservedPose());
  assert.ok(Math.hypot(restoredPose.x - sanctumPose.x, restoredPose.z - sanctumPose.z) < .01);
  for (const corner of stations.toReversed().slice(1)) await walkToDungeonPoint(corner);
  await label('Cloud gallery');
  assert.equal(await page.locator('#scene').evaluate(scene => scene.getContext('webgl2').getError()), 0);
  return { site, trial: sanctumTrial, galleryPose, sanctumPose, exactOfflineRecovery: true,
    receipts: JSON.parse(sanctumBytes).receipts.slice(origin.revision) };
}

async function verifyGeneratedWindArchive({ readRelic, status, ready }, { tap, aim, label }) {
  const { bridgeCorners, bridgeGate, bridge, archiveMark, archiveGate, archive } = JSON.parse(await readFile(new URL(
    '../docs/developer-checkpoints/evidence/2026-12-11/v483-generated-wind-archive-native.json', import.meta.url)));
  const at = ({ x, y, z }) => [x, y, z];
  const before = JSON.parse(await readRelic());
  async function open(gate, name, feedback, field, token, previous) {
    await aim(gate);
    await tap(name);
    await status(feedback);
    const result = JSON.parse(await readRelic());
    assert.equal(result.revision, previous.revision + 1);
    assert.deepEqual(result.receipts.slice(0, previous.revision), previous.receipts);
    assert.equal(JSON.parse(result.state).windReliquary[field], token);
    assert.equal(JSON.parse(result.receipts.at(-1).outcome).action, field);
    return result;
  }
  startPhase('open the original Whisper Bridge and enter its protected south passage');
  for (const corner of bridgeCorners.slice(1)) await walkToDungeonPoint(at(corner));
  const bridged = await open(bridgeGate, 'Open Whisper Bridge', 'Whisper Bridge opened', 'bridge', 'crossing-admission', before);
  await walkToDungeonPoint(at(bridge), 120000);
  await label('Whisper bridge chamber');

  startPhase('open Wind Archive, save inside and cold-open the exact stock receipts');
  await walkToDungeonPoint(at(archiveMark));
  const archived = await open(archiveGate, 'Open Wind Archive', 'Wind Archive opened', 'archive', 'archive-admission', bridged);
  await walkToDungeonPoint(at(archive));
  await label('Wind archive');
  if (alphaGeneratedWindReturn) {
    return verifyGeneratedWindReturn({ readRelic, status, ready, tap, aim, label }, archived);
  }
  await saveGeneratedAetherwildsPosition(status);
  const bytes = await readRelic(), saved = JSON.parse(bytes);
  assert.deepEqual(saved.receipts.slice(0, archived.revision), archived.receipts);
  await reopenGeneratedAetherwilds(ready, status);
  await label('Wind archive');
  assert.equal(await readRelic(), bytes);
  const archivePose = await page.evaluate(() => window.__mythwroughtTest.m5ObservedPose());

  startPhase('return to Cloud Gallery over the original bridge with stock controls');
  await walkToDungeonPoint(at(bridgeCorners.at(-1)), 180000);
  for (const corner of bridgeCorners.toReversed().slice(1)) await walkToDungeonPoint(at(corner));
  await label('Cloud gallery');
  assert.equal(await page.locator('#scene').evaluate(scene => scene.getContext('webgl2').getError()), 0);
  return { trial: JSON.parse(saved.state).windReliquary, archivePose, receipts: saved.receipts };
}

async function verifyGeneratedWindReturn({ readRelic, status, ready, tap, aim, label }, archived) {
  const { start: [x, z], turns } = JSON.parse(await readFile(new URL(
    '../docs/developer-checkpoints/evidence/2026-12-11/v484-generated-wind-return-route.json', import.meta.url)));
  const { y } = JSON.parse(await readFile(new URL(
    '../docs/developer-checkpoints/evidence/2026-12-11/v483-generated-wind-archive-native.json', import.meta.url))).archive;
  const archivePose = await page.evaluate(() => window.__mythwroughtTest.m5ObservedPose());
  startPhase('open the original Cloud Gallery return from the protected Archive exit');
  await walkToDungeonPoint([x, y, z - 1]);
  await aim({ x, y: y + 1, z });
  await tap('Open Cloud Gallery return');
  await status('Cloud Gallery return opened');
  const opened = JSON.parse(await readRelic());
  assert.equal(opened.revision, archived.revision + 1);
  assert.deepEqual(opened.receipts.slice(0, archived.revision), archived.receipts);
  assert.equal(JSON.parse(opened.state).windReliquary.returnGate, 'return-verified');
  assert.equal(JSON.parse(opened.receipts.at(-1).outcome).action, 'return');
  startPhase('walk the protected Wind Archive return and save in Cloud Gallery');
  for (const [X, Z] of turns) await walkToDungeonPoint([X, y, Z], 180000);
  await label('Cloud Gallery return passage');
  const [exitX, exitZ] = turns.at(-1);
  await walkToDungeonPoint([exitX - 2, y, exitZ]);
  await label('Cloud gallery');
  await saveGeneratedAetherwildsPosition(status);
  const bytes = await readRelic(), saved = JSON.parse(bytes);
  const { pose } = JSON.parse(saved.state).aetherwildsPosition;
  await reopenGeneratedAetherwilds(ready, status);
  await label('Cloud gallery');
  assert.equal(await readRelic(), bytes);
  const returned = await page.evaluate(() => window.__mythwroughtTest.m5ObservedPose());
  assert.ok(Math.hypot(returned.x - pose.x, returned.z - pose.z) < .01);
  assert.equal(await page.locator('#scene').evaluate(scene => scene.getContext('webgl2').getError()), 0);
  return { trial: JSON.parse(saved.state).windReliquary, archivePose, returned, receipts: saved.receipts };
}

async function verifyGeneratedSporeTrial({ readRelic, status, ready }) {
  const { site, gate, devices } = JSON.parse(await readFile(new URL(
    '../docs/developer-checkpoints/evidence/2026-12-11/v485-generated-spore-trial-route.json', import.meta.url)));
  const tap = name => page.getByRole('button', { name, exact: true }).tap({ timeout: 60000 });
  const aim = ({ x, y, z }) => page.evaluate(cell => window.__mythwroughtTest.aimAt(...cell), [x, y, z]);
  const prior = JSON.parse(await readRelic());
  const [door] = gate;
  startPhase('open the original Spore Lantern gate from its supported cave threshold');
  await moveToDungeonStation([door.x - 4, door.y, door.z]);
  await walkToDungeonPoint([door.x - 1, door.y, door.z]);
  await aim(gate[1]);
  await tap('Open Spore Lantern gate');
  await status('Spore Lantern gate opened');
  const opened = JSON.parse(await readRelic());
  const first = JSON.parse(opened.state).sporeTrial;
  assert.equal(first.site, site);
  assert.deepEqual(first.relays.values, [0, 0, 0]);
  assert.equal(opened.revision, prior.revision + 1);

  startPhase('align the two coupled original relays with stock controls');
  for (const [ordinal, button, feedback, values] of [
    [0, 'Toggle first spore relay', 'Spore relays · 1 1 0', [1, 1, 0]],
    [1, 'Toggle second spore relay', 'Spore relays aligned', [1, 0, 1]],
  ]) {
    const { approach, interaction } = devices[ordinal];
    await walkToDungeonPoint([approach.x, approach.y, approach.z]);
    await aim(interaction);
    await tap(button);
    await status(feedback);
    const action = JSON.parse(await readRelic());
    assert.equal(action.revision, opened.revision + ordinal + 1);
    assert.deepEqual(JSON.parse(action.state).sporeTrial.relays.values, values);
  }
  const relays = JSON.parse(await readRelic());
  assert.equal(JSON.parse(relays.state).sporeTrial.relays.complete, true);
  assert.deepEqual(relays.receipts.slice(0, prior.revision), prior.receipts);
  assert.deepEqual(relays.receipts.filter(row => row.request.source === 'aetherwilds:spore-lantern')
    .map(row => JSON.parse(row.outcome).action), ['spore-entry', 'spore-toggle', 'spore-toggle']);
  if (alphaGeneratedMycelialGallery) {
    return verifyGeneratedMycelialGallery({ readRelic, status, ready, tap, aim }, relays, prior.revision);
  }
  await saveGeneratedAetherwildsPosition(status);
  const bytes = await readRelic(), saved = JSON.parse(bytes), trial = JSON.parse(saved.state).sporeTrial;
  startPhase('cold-open the exact Fungal trial and both relay receipts offline');
  await reopenGeneratedAetherwilds(ready, status);
  assert.equal(await readRelic(), bytes);
  assert.equal(await page.getByRole('button', { name: 'Open Mycelial Gallery', exact: true }).isVisible(), false);
  assert.equal(await page.locator('#scene').evaluate(scene => scene.getContext('webgl2').getError()), 0);
  return { site, trial, exactOfflineRecovery: true, receipts: saved.receipts.slice(prior.revision) };
}

async function verifyGeneratedMycelialGallery({ readRelic, status, ready, tap, aim }, relays, originRevision) {
  const { entrance, route, center } = JSON.parse(await readFile(new URL(
    '../docs/developer-checkpoints/evidence/2026-12-11/v486-generated-mycelial-gallery-route.json', import.meta.url)));
  const { approach: [x, feet, z] } = entrance;
  startPhase('open the original Mycelial Gallery from the earned Fungal relay trial');
  await walkToDungeonPoint([x, feet, 57]);
  await walkToDungeonPoint([x, feet, z]);
  await aim({ x, y: feet + 1, z: z + 1 });
  await tap('Open Mycelial Gallery');
  await status('Mycelial Gallery opened');
  const opened = JSON.parse(await readRelic());
  const trial = JSON.parse(opened.state).sporeTrial;
  assert.equal(trial.gallery, 'trial-verified');
  assert.equal(opened.revision, relays.revision + 1);
  assert.deepEqual(opened.receipts.slice(0, relays.revision), relays.receipts);

  startPhase('walk the protected graded passage and cold-open the original Mycelial Gallery');
  await walkFungalPassage(route);
  await walkToDungeonPoint([center.x, center.floor + 1, center.z]);
  const named = () => page.waitForFunction(() => document.querySelector('#targetInfo').textContent === 'Mycelial gallery', null, { timeout: 60000 });
  await named();
  if (alphaGeneratedBloomSanctum) return verifyGeneratedBloomSanctum({ readRelic, status, ready, tap }, opened, originRevision);
  await saveGeneratedAetherwildsPosition(status);
  const bytes = await readRelic(), saved = JSON.parse(bytes);
  await reopenGeneratedAetherwilds(ready, status);
  await named();
  assert.equal(await readRelic(), bytes);
  const pose = await page.evaluate(() => window.__mythwroughtTest.m5ObservedPose());
  assert.ok(pose.onGround && Math.abs(pose.feet - center.floor - 1) < .03);
  assert.equal(await page.locator('#scene').evaluate(scene => scene.getContext('webgl2').getError()), 0);
  return { site: trial.site, trial, pose, exactOfflineRecovery: true, receipts: saved.receipts.slice(originRevision) };
}

async function walkAetherwildsGrade(route, { allowJumps = false } = {}) {
  const turns = route.filter((point, index) => index === 0 || index === route.length - 1 ||
    allowJumps && (point[1] !== route[index - 1][1] || point[1] !== route[index + 1][1]) ||
    point.some((value, axis) => value - route[index - 1][axis] !== route[index + 1][axis] - value));
  for (const [x, floor, z] of turns) {
    const point = [x + .5, floor + 1, z + .5];
    const rises = await page.evaluate(([x, feet, z]) => {
      const test = window.__mythwroughtTest;
      test.aimAtStagedPoint(x, feet + 1.55, z);
      return feet - test.m5ObservedPose().feet > .08;
    }, point);
    await page.keyboard.down('w');
    try {
      if (allowJumps && rises) await page.keyboard.press('Space');
      await page.waitForFunction(([x, feet, z]) => {
        const test = window.__mythwroughtTest, pose = test.m5ObservedPose();
        if (pose.onGround && Math.abs(pose.feet - feet) < .035 &&
            Math.floor(pose.x) === Math.floor(x) && Math.floor(pose.z) === Math.floor(z)) return true;
        // Correct the heading as the original controller carries velocity between turns on the grade.
        test.aimAtStagedPoint(x, feet + 1.55, z);
        return false;
      }, point, { timeout: 60000 });
    } finally { await page.keyboard.up('w'); }
  }
}

async function verifyGeneratedBloomSanctum({ readRelic, status, ready, tap }, gallery, originRevision) {
  const { route, center } = JSON.parse(await readFile(new URL(
    '../docs/developer-checkpoints/evidence/2026-12-11/v487-generated-bloom-sanctum-route.json', import.meta.url)));
  startPhase('inspect the original Mycelial Gallery and open Bloom Sanctum');
  await tap('Inspect Mycelial Gallery');
  await status('Bloom Sanctum opened');
  const opened = JSON.parse(await readRelic());
  const trial = JSON.parse(opened.state).sporeTrial;
  assert.equal(trial.sanctum, 'gallery-verified');
  assert.equal(opened.revision, gallery.revision + 1);
  assert.deepEqual(opened.receipts.slice(0, gallery.revision), gallery.receipts);

  startPhase('descend into the original Bloom Sanctum and restore it offline');
  await walkAetherwildsGrade(route);
  await walkToDungeonPoint([center.x, center.floor + 1, center.z]);
  const named = () => page.waitForFunction(() => document.querySelector('#targetInfo').textContent === 'Bloom sanctum', null, { timeout: 60000 });
  await named();
  await saveGeneratedAetherwildsPosition(status);
  const bytes = await readRelic(), saved = JSON.parse(bytes);
  await reopenGeneratedAetherwilds(ready, status);
  await named();
  assert.equal(await readRelic(), bytes);
  const pose = await page.evaluate(() => window.__mythwroughtTest.m5ObservedPose());
  assert.ok(pose.onGround && Math.abs(pose.feet - center.floor - 1) < .03);
  assert.equal(await page.locator('#scene').evaluate(scene => scene.getContext('webgl2').getError()), 0);
  return { site: trial.site, trial, pose, exactOfflineRecovery: true, receipts: saved.receipts.slice(originRevision) };
}

async function verifyGeneratedSeedPlots({ readRelic, status, ready }) {
  const witness = JSON.parse(await readFile(new URL(
    '../docs/developer-checkpoints/evidence/2026-12-11/v476-generated-seed-plots-native.json', import.meta.url)));
  const crops = witness.sites.map((site, index) => ({ ...site, ...[
    { name: 'Cloud Clover', itemName: 'Clover Seed' }, { name: 'Sun Grass', itemName: 'Sun Grass Grain' },
  ][index] }));
  const priorBytes = await readRelic(), prior = JSON.parse(priorBytes);
  const label = text => page.waitForFunction(expected => document.querySelector('#targetInfo').textContent === expected,
    text, { timeout: 60000 });
  async function target(site, aim = site.aim) {
    await moveToDungeonStation(site.route.at(-1));
    await page.evaluate(aim => window.__mythwroughtTest.aimAtStagedPoint(...aim), aim);
  }
  const first = crops[0];
  startPhase('refuse planting before the player gathers an original seed');
  await target(first.plot);
  await label(first.name + ' · Needs ' + first.itemName);
  await page.locator('#place').tap();
  await status('Needs ' + first.itemName);
  assert.equal(await readRelic(), priorBytes);

  startPhase('gather and plant both original Verdant crops');
  for (const crop of crops) {
    await target(crop.original);
    await label(crop.name + ' · Gather with Mine');
    await page.locator('#dig').tap();
    await status('Gathered ' + crop.itemName);
    await target(crop.plot);
    await label(crop.name + ' · Sow with Place');
    await page.locator('#place').tap();
    await status('Sowed ' + crop.name);
    await label(crop.name + ' · Growing');
  }
  const planted = JSON.parse(await readRelic()), state = JSON.parse(planted.state);
  assert.equal(planted.revision, prior.revision + 4);
  for (const [index, crop] of crops.entries()) {
    assert.equal(state.inventory[crop.item], 0);
    assert.deepEqual(state.seedPropagation[index].cell, crop.plot.cell);
  }
  await saveGeneratedAetherwildsPosition(status);
  const saved = await readRelic();
  startPhase('cold-open the two growing crops with their exact inventory debits');
  await reopenGeneratedAetherwilds(ready, status);
  await label(crops.at(-1).name + ' · Growing');
  assert.equal(await readRelic(), saved);

  startPhase('advance one original world day and harvest both crops offline');
  await page.clock.setFixedTime(new Date(Math.max(...state.seedPropagation.map(crop => crop.readyAt)) + 1000));
  await reopenGeneratedAetherwilds(ready, status);
  for (const crop of crops) {
    await target(crop.plot, crop.matureAim);
    await label(crop.name + ' · Reap with Mine');
    await page.locator('#dig').tap();
    await status('Reaped ' + crop.itemName);
  }
  const final = JSON.parse(await readRelic()), finalState = JSON.parse(final.state);
  const savedRecord = JSON.parse(saved);
  assert.equal(final.revision, savedRecord.revision + 2);
  assert.deepEqual(final.receipts.slice(0, savedRecord.revision), savedRecord.receipts);
  assert.deepEqual(finalState.seedPropagation, crops.map(crop => ({
    cell: crop.plot.cell, plant: crop.plant, item: crop.item, cycles: 1, readyAt: null,
  })));
  for (const crop of crops) assert.equal(finalState.inventory[crop.item], 1);
  assert.equal(await page.locator('#scene').evaluate(scene => scene.getContext('webgl2').getError()), 0);
  return { growingRecords: state.seedPropagation, recoveredRevision: savedRecord.revision,
    finalRecords: finalState.seedPropagation, actions: final.receipts.filter(row => row.request.source === 'aetherwilds:seed-propagation'),
    exactOfflineRecovery: true };
}

async function verifyAlphaExtendedCreation(appUrl) {
  const context = await browser.newContext({ viewport, isMobile: true, hasTouch: true });
  page = await context.newPage();
  page.on('pageerror', error => errors.push(error.message));
  const seed = alphaRootSnowServices ? GENERATED_AETHERWILDS_GATEWAY_SEED : 27070;
  const generator = alphaRootSnowServices ? WORLD_ASCENSION_GENERATED_ROOT_MAZE_GENERATOR : WORLD_ASCENSION_EXTENDED_DUNGEON_GENERATOR;
  const occupied = [180, -743, 19, -88, 27051, alphaRootSnowServices ? 27070 : GENERATED_AETHERWILDS_GATEWAY_SEED];
  const confirm = [];
  page.on('dialog', dialog => { confirm.push(dialog.message()); return dialog.accept(); });
  await page.addInitScript(useFreshSeed, [27051, seed]);
  const historical = await occupyOriginalSeeds(occupied);
  await page.goto(appUrl, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.__mythwroughtTest?.block(27, 100, 12) === 3 &&
    Number(document.querySelector('#scene')?.dataset.loadedChunks) >= 18, null, { timeout: startupTimeout });

  startPhase('install the candidate worker alongside the historical worlds');
  await installCandidateCache();
  await context.setOffline(true);
  startPhase('create the extended reviewed world with the origin disconnected');
  await page.locator('#menu').tap();
  await page.locator('#newWorld').tap();
  await settle(page, seed, generator);
  assert.deepEqual(confirm, ['CREATE NEW ALPHA PREVIEW WORLD for unused seed ' + seed + '? Existing worlds stay intact.']);
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller), null, { timeout: startupTimeout });
  const source = () => page.evaluate(() => window.__mythwroughtTest.forgottenDepthsSource());
  const dungeon = await source(), fresh = await save(seed);
  assert.equal(dungeon.graph, alphaRootSnowServices ? 'fd1:f264a80017c0f541' : 'fd1:0701de8335bcb132');
  assert.deepEqual(dungeon.socket, alphaRootSnowServices ? [496, -158, 127] : [771, -149, 124]);
  assert.ok(fresh.every(Boolean));
  for (const reserved of occupied) assert.deepEqual(await save(reserved), [null, null]);
  const villageScope = { site: alphaRootSnowServices ? 'civ:surface-v1:27193:0:0' : 'civ:surface-v1:27070:-2:-3', seed, generator };
  const stageArchive = await readFile(new URL(
    '../docs/developer-checkpoints/evidence/2026-12-11/' + (alphaRootSnowServices ?
      'v491-v52-desert-village-stage.json.gz' : 'v468-v48-desert-village-stage.json.gz'), import.meta.url));
  const { paved } = JSON.parse(gunzipSync(stageArchive));
  const { stage } = openVillagePlacementStage(paved, villageScope);
  const snowScope = { site: alphaRootSnowServices ? 'civ:surface-v1:27193:-8:-5' : 'civ:surface-v1:27070:1:-2', seed, generator };
  const snowArchive = await readFile(new URL(
    '../docs/developer-checkpoints/evidence/2026-12-11/' + (alphaRootSnowServices ?
      'v503-v52-snow-village-stage.json.gz' : 'v470-v48-snow-east-stage.json.gz'), import.meta.url));
  const snowRecords = JSON.parse(gunzipSync(snowArchive));
  const snowPlacement = openVillagePlacementStage(snowRecords.placement, snowScope).stage;
  const snowRoad = openVillagePlacementStage(snowRecords.paved, snowScope).stage;
  assert.deepEqual(snowPlacement.before, { ...stage.staged, pack3: [null, null] });
  const village = await readGeneratedVillage(villageScope, true);
  assert.deepEqual(village.bytes, snowRoad.staged);
  assert.deepEqual(village.receipts.scope, villageScope);
  assert.deepEqual([village.receipts.placement.revision, village.receipts.paving.revision], [1, 2]);
  const snow = await readGeneratedVillage(snowScope, true);
  assert.deepEqual(snow.bytes, snowRoad.staged);
  assert.deepEqual(snow.receipts.scope, snowScope);
  assert.deepEqual([snow.receipts.placement.revision, snow.receipts.paving.revision], [1, 2]);
  const pavingCell = stage.road[0].at;
  const snowPavingCell = snowRoad.road[0].at;
  const block = at => page.evaluate(cell => window.__mythwroughtTest.block(...cell), at);
  assert.equal(await block(pavingCell), 71);
  assert.equal(await block(snowPavingCell), 71);

  if (!alphaExtendedVillageServices && !alphaExtendedSnowServices && !alphaRootSnowServices) {
    startPhase('cold-open the extended world and village offline');
    assert.ok((await page.reload({ waitUntil: 'domcontentloaded' })).fromServiceWorker());
    await settle(page, seed, generator);
  }
  if (!alphaRootSnowServices) {
    startPhase('walk the original geometry connector in the extended world offline');
    await moveToDungeonStation([646, -149, 124]);
    await walkToDungeonPoint([651, -149, 124]);
  }
  const villageServices = alphaExtendedVillageServices ? await verifyGeneratedVillageServices({
    identity: villageScope, village, dungeonSource: source, graph: dungeon.graph, includePack3: true,
  }) : null;
  const snowServices = alphaExtendedSnowServices || alphaRootSnowServices ?
    await verifyGeneratedFrostmug(snowScope, snow.receipts.placement) : null;
  assert.deepEqual(await source(), dungeon);
  assert.deepEqual(await readGeneratedVillage(villageScope, true), village);
  assert.deepEqual(await readGeneratedVillage(snowScope, true), snow);
  assert.equal(await block(pavingCell), 71);
  assert.equal(await block(snowPavingCell), 71);
  assert.deepEqual(await save(seed), fresh);
  assert.deepEqual(await page.evaluate(keys => keys.map(key => localStorage.getItem(key)), historical.map(([key]) => key)),
    historical.map(([, bytes]) => bytes));
  assert.deepEqual(errors, []);
  console.log(JSON.stringify({ release: GAME_RELEASE, chromium: browser.version(), seed, generator, occupied,
    dungeon, village: { scope: villageScope, buildings: stage.plots.length, pavingCells: stage.road.length,
      receiptRevisions: [1, 2], exactOfflineColdReopen: true },
    snow: { scope: snowScope, buildings: snowRoad.plots.length, pavingCells: snowRoad.road.length,
      receiptRevisions: [1, 2], exactOfflineColdReopen: true },
    ...(villageServices ? { villageServices } : {}),
    ...(snowServices ? { snowServices } : {}),
    exactOfflineColdReopen: true, fiveHistoricalSavesExact: true,
    ...(!alphaRootSnowServices ? { nativeConnectorWalk: true } : {}), startupTimings }, null, 2));
  await context.close();
}

async function verifyGeneratedDungeonQuest({ seed, generator, source, fresh }) {
  const generation = 'fd-v47-generated-site-r1';
  const readBytes = () => readGameplayBytes(seed, generator, generation);
  const journal = page.locator('dialog.adventure-fixture-dialog');
  const open = () => page.getByRole('button', { name: 'Adventure Journal', exact: true }).tap();
  const close = () => journal.getByRole('button', { name: 'Close', exact: true }).tap();
  const begin = journal.getByRole('button', { name: 'Begin Forgotten Passages', exact: true });
  const complete = journal.getByRole('button', { name: 'Complete Forgotten Passages', exact: true });
  const progress = count => journal.getByText(`Discover previously unrecorded rooms — ${count}/5`, { exact: true }).waitFor();

  startPhase('walk the original entrance and accept Forgotten Passages offline');
  await moveToDungeonStation([423, -136, 139]);
  await walkToDungeonPoint(source.entrance);
  await waitForDungeonRevision(1);
  await open();
  await begin.tap();
  await progress(0);
  assert.equal(await complete.count(), 0);
  await close();
  await waitForDungeonRevision(2);

  const keeper = `${source.id}/${source.graph}/encounter:r0.5:member:0`;
  assert.equal(await page.evaluate(id => window.__mythwroughtTest.forgottenDepthsLiveEncounter(id).actor, keeper), null);
  const route = [source.hub, [495, -136, 139], source.hub, [465, -136, 169], [435, -136, 169],
    source.entrance, [435, -136, 109]];
  const crossings = [];
  for (const [index, point] of route.entries()) {
    startPhase('walk generated dungeon station ' + point.join(','));
    const previous = index === 0 ? source.entrance : route[index - 1];
    crossings.push(await crossDungeonRooms(previous, point));
    await waitForDungeonRevision([3, 4, 4, 5, 6, 6, 7][index]);
  }
  const encounter = await page.waitForFunction(id => {
    const observed = window.__mythwroughtTest.forgottenDepthsLiveEncounter(id);
    return observed?.actor && observed.visible ? observed : null;
  }, keeper, { timeout: 25000 }).then(handle => handle.jsonValue());
  assert.equal(encounter.encounterId, 'encounter:r0.5');
  startPhase('complete Forgotten Passages and recover exact receipts after an offline reload');
  const ready = JSON.parse(await readBytes());
  const rooms = ['r0.1', 'r0.10', 'r0.2', 'r0.3', 'r0.5'];
  assert.deepEqual(JSON.parse(ready.state).quest.seen, rooms.map(id => `${source.id}/${source.graph}/${id}`));
  assert.equal(ready.receipts[0].request.attemptId, 'r0.0');
  await open();
  await progress(5);
  await complete.tap();
  await journal.getByText('completed', { exact: true }).waitFor();
  await close();
  const committed = await readBytes();
  const record = JSON.parse(committed);
  assert.equal(record.revision, 8);
  assert.deepEqual(record.receipts.slice(0, 7), ready.receipts);
  assert.equal(JSON.parse(record.state).quest.status, 'completed');
  assert.ok((await page.reload({ waitUntil: 'domcontentloaded' })).fromServiceWorker());
  await settle(page, seed, generator);
  await waitForDungeonRevision(8);
  await open();
  await progress(5);
  assert.equal(await complete.count(), 0);
  await close();
  assert.equal(await readBytes(), committed);
  assert.equal(await readGameplayBytes(seed, generator, 'fd-v41-relocated-candidate-r2'), undefined);
  assert.deepEqual(await save(seed), fresh);
  assert.deepEqual(errors, []);
  return { generation, route, rooms, encounter, crossings, revision: record.revision,
    exactOfflineColdRecovery: true, terrainSaveExact: true };
}

async function verifyGeneratedDungeonStair(appUrl) {
  const seed = 27051, generator = WORLD_ASCENSION_GENERATED_DUNGEON_GENERATOR;
  const { context, fresh } = await prepareGeneratedSlot(appUrl, seed, generator);
  const source = await page.evaluate(() => window.__mythwroughtTest.forgottenDepthsSource());
  assert.equal(source.graph, 'fd1:45e73d4cd889a3fc');
  const generation = 'fd-v47-generated-site-r1';
  const readBytes = () => readGameplayBytes(seed, generator, generation);
  const keyStation = [465, -136, 199], hatchStation = [471, -136, 174], descentRoom = [465, -136, 169];
  const hatchCells = [467, 468, 469].flatMap(x => [173, 174, 175].map(z => [x, -137, z]));
  const readHatch = () => page.evaluate(cells => cells.map(cell => window.__mythwroughtTest.block(...cell)), hatchCells);
  const openHatch = page.getByRole('button', { name: 'Open stair hatch', exact: true });
  startPhase('discover the generated entrance and first stair without its key');
  await moveToDungeonStation([423, -136, 139]);
  await walkToDungeonPoint(source.entrance);
  await waitForDungeonRevision(1);
  const crossings = [await crossDungeonRooms(source.entrance, source.hub)];
  await waitForDungeonRevision(2);
  crossings.push(await crossDungeonRooms(source.hub, descentRoom));
  await waitForDungeonRevision(3);
  await moveToDungeonStation(hatchStation);
  const locked = await readBytes();
  assert.deepEqual(new Set(await readHatch()), new Set([3]));
  await openHatch.tap();
  await page.getByText('Take this floor’s dungeon key to unlock the stair hatch', { exact: true }).waitFor();
  assert.equal(await readBytes(), locked);

  startPhase('claim the actual generated key and open its stair hatch');
  crossings.push(await crossDungeonRooms(descentRoom, keyStation));
  await waitForDungeonRevision(4);
  await moveToDungeonStation(keyStation);
  await page.getByRole('button', { name: 'Take dungeon key', exact: true }).tap();
  await waitForDungeonRevision(5);
  assert.deepEqual(new Set(await readHatch()), new Set([3]));
  await moveToDungeonStation(hatchStation);
  await openHatch.tap();
  await waitForDungeonRevision(6);
  assert.deepEqual(new Set(await readHatch()), new Set([0]));

  startPhase('descend the original stair and cold reopen its committed receipts');
  await walkToDungeonPoint([457, -148, 174]);
  await walkToDungeonPoint([457, -148, 169]);
  await walkToDungeonPoint([465, -148, 169]);
  await waitForDungeonRevision(7);
  const committed = await readBytes(), record = JSON.parse(committed);
  const { dungeon, keyReceipts } = JSON.parse(record.state);
  assert.deepEqual(dungeon.discovered, ['r0.0', 'r0.1', 'r0.2', 'r0.8', 'r1.0']);
  assert.deepEqual(dungeon.openDoors, ['e30']);
  const [pickup, hatch] = record.receipts.slice(4, 6).map(row => JSON.parse(row.outcome));
  assert.equal(pickup.kind, 'dungeon-key-claimed');
  assert.equal(hatch.kind, 'dungeon-stair-hatch-opened');
  assert.deepEqual(keyReceipts, [pickup.receipt, hatch.receipt]);
  assert.equal(pickup.receipt.keyId, 'k0');
  assert.equal(hatch.receipt.keyReceiptId, pickup.receipt.receiptId);
  assert.equal(hatch.receipt.settledRevision, source.graph);
  assert.ok((await page.reload({ waitUntil: 'domcontentloaded' })).fromServiceWorker());
  await settle(page, seed, generator);
  await waitForDungeonRevision(7);
  assert.deepEqual(new Set(await readHatch()), new Set([0]));
  assert.equal(await readBytes(), committed);
  assert.deepEqual(await save(seed), fresh);
  assert.deepEqual(errors, []);
  console.log(JSON.stringify({ release: GAME_RELEASE, chromium: browser.version(), seed, generator, source,
    generation, crossings, hatchCells, pickup, hatch, discovered: dungeon.discovered, receipts: record.revision,
    exactOfflineColdRecovery: true, terrainSaveExact: true, startupTimings }, null, 2));
  await context.close();
}

async function fightGeneratedBoss({ name, phases, approach, strike }) {
  await moveToDungeonStation(approach);
  const admission = await page.waitForFunction(() => {
    const current = window.__mythwroughtTest.forgottenDepthsLiveEncounter(true);
    return current?.visible && current.actor?.health === 74 ? current : null;
  }, null, { timeout: 80000 }).then(handle => handle.jsonValue());
  const warningOf = ability => page.waitForFunction(ability => {
    const current = window.__mythwroughtTest.forgottenDepthsLiveEncounter(true);
    const vertices = Number(document.querySelector('#scene').dataset.dungeonBossVertices);
    return current?.battle?.ability === ability && current.battle.mode === 'warning' && vertices > 0 ?
      { ...current.battle, vertices } : null;
  }, ability, { timeout: 60000 }).then(handle => handle.jsonValue());
  const warnings = [await warningOf(phases[0])];
  await walkToDungeonPoint(strike);
  const hits = [];
  for (const remaining of [66, 58, 50, 42, 34, 26, 18, 10, 2, 0]) {
    await page.evaluate(() => {
      const game = window.__mythwroughtTest;
      const { position: [x, y, z], height } = game.forgottenDepthsLiveEncounter(true).actor;
      game.aimAtStagedPoint(x, y + height * .58, z);
    });
    await page.locator('#dig').tap();
    const status = 'Hit ' + name + ' · ' + (remaining ? remaining + ' health' : 'downed');
    await page.getByText(status, { exact: true }).waitFor({ timeout: 35000 });
    hits.push(remaining);
    if (remaining === 42) warnings.push(await warningOf(phases[1]));
    if (remaining === 18) warnings.push(await warningOf(phases[2]));
  }
  return { id: admission.id, encounterId: admission.encounterId, hits, warnings };
}

async function verifyGeneratedAmbush(appUrl) {
  const seed = 27070, generator = WORLD_ASCENSION_EXTENDED_DUNGEON_GENERATOR;
  const generation = 'fd-v48-generated-site-r1';
  const { context, fresh, prepared } = await prepareGeneratedSlot(appUrl, seed, generator, () => {
    startPhase('walk the native route to the original alcove');
    return page.evaluate(async ({ scope, seed }) => {
      const { prepareBrowserExpedition } = await import(scope + 'tools/forgotten-depths/prepare-browser-expedition.mjs');
      return prepareBrowserExpedition(seed, null, { selectAmbush: true });
    }, { scope, seed });
  });
  const readBytes = () => readGameplayBytes(seed, generator, generation);
  const dungeon = await page.evaluate(() => window.__mythwroughtTest.forgottenDepthsSource());
  const { ambush } = prepared;
  const encounterId = 'encounter:' + ambush.id;
  const actorId = `${dungeon.id}/${dungeon.graph}/${encounterId}:member:0`;
  const visibleActor = () => page.waitForFunction(id => {
    const actor = window.__mythwroughtTest.forgottenDepthsLiveEncounter(id);
    return actor?.visible && actor.actor?.grounded ? actor : null;
  }, actorId, { timeout: startupTimeout }).then(handle => handle.jsonValue());
  const readDoor = () => page.evaluate(cells => cells.map(cell => window.__mythwroughtTest.block(...cell)), ambush.door);
  await waitForDungeonRevision(prepared.revision);
  assert.ok((await readDoor()).every(type => [3, 4, 5, 6, 8].includes(type)));
  startPhase('inspect the original sealed alcove using the stock control');
  await moveToDungeonStation(ambush.approach);
  await page.waitForFunction(() => window.__mythwroughtTest.m5ObservedPose().onGround);
  const doorCenter = ambush.door.reduce((sum, cell) => sum.map((value, axis) => value + cell[axis] / ambush.door.length), [0, 0, 0]);
  await page.evaluate(center => window.__mythwroughtTest.aimAtStagedPoint(...center.map(coordinate => coordinate + .5)), doorCenter);
  const inspect = page.getByRole('button', { name: 'Inspect stone alcove', exact: true });
  await inspect.waitFor({ timeout: 45000 });
  assert.equal(await page.evaluate(id => window.__mythwroughtTest.forgottenDepthsLiveEncounter(id)?.actor, actorId), null);
  await inspect.tap();
  const revision = prepared.revision + 2;
  await waitForDungeonRevision(revision);
  const actor = await visibleActor();
  assert.equal(actor.encounterId, encounterId);
  assert.deepEqual(await readDoor(), ambush.door.map(() => 0));
  const committed = await readBytes();
  const [door, admission] = JSON.parse(committed).receipts.slice(-2).map(row => JSON.parse(row.outcome));
  assert.equal(door.kind, 'dungeon-ambush-alcove-opened');
  assert.equal(door.record.id, ambush.id);
  assert.equal(admission.kind, 'dungeon-ambush-actor-admitted');
  assert.equal(admission.record.id, ambush.id);
  assert.equal(admission.record.receipt.speciesId, 'fd-species:crypt-stalker');
  assert.equal(JSON.parse(admission.record.checkpoint).state.phase, 'spent');

  startPhase('reopen the admitted Crypt Stalker from the exact offline receipt');
  assert.ok((await page.reload({ waitUntil: 'domcontentloaded' })).fromServiceWorker());
  await settle(page, seed, generator);
  await waitForDungeonRevision(revision);
  await moveToDungeonStation(ambush.approach);
  const restored = await visibleActor();
  assert.equal(restored.id, actorId);
  assert.equal(await readBytes(), committed);
  assert.deepEqual(await readDoor(), ambush.door.map(() => 0));
  assert.deepEqual(await save(seed), fresh);
  assert.deepEqual(errors, []);
  console.log(JSON.stringify({ release: GAME_RELEASE, chromium: browser.version(), seed, generator, dungeon, prepared,
    actor, restored, door, admission, exactOfflineAdmission: true, unchangedTerrain: true, startupTimings }, null, 2));
  await context.close();
}

async function defeatOriginalMimic(actor, readBytes, priorRevision) {
  const hits = [];
  for (let remaining = actor.actor.health; remaining > 0;) {
    await page.evaluate(id => {
      const game = window.__mythwroughtTest;
      const { position: [x, y, z], height } = game.forgottenDepthsLiveEncounter(id).actor;
      game.aimAtStagedPoint(x, y + height * .58, z);
    }, actor.id);
    await page.locator('#dig').tap();
    remaining = Math.max(0, remaining - 8);
    await page.getByText('Hit Dungeon Mimic · ' + (remaining ? remaining + ' health' : 'downed'), { exact: true })
      .waitFor({ timeout: 35000 });
    hits.push(remaining);
  }
  const revision = priorRevision + 1;
  await waitForDungeonRevision(revision);
  const committed = await readBytes(), ledger = JSON.parse(committed), last = ledger.receipts.at(-1);
  const defeat = JSON.parse(last.outcome);
  assert.equal(last.request.source, 'fd:defeat');
  assert.equal(defeat.kind, 'dungeon-defeat');
  assert.deepEqual(defeat.receipt.actorIds, [actor.id]);
  return { revision, committed, combat: { hits, defeat } };
}

async function assertTerminalMimic(id, encounter) {
  assert.equal(await page.evaluate(({ id, encounter }) => window.__mythwroughtTest.forgottenDepthsEncounterTerminal(id, encounter),
    { id, encounter }), true);
  assert.equal(await page.evaluate(id => window.__mythwroughtTest.forgottenDepthsLiveEncounter(id)?.actor, id), null);
}

async function verifyGeneratedBridge(appUrl) {
  const seed = alphaReviewedBridge ? -743 : alphaSurveyedBridge ? 30248 : Number(alphaGeneratedBridge);
  const generator = alphaReviewedBridge ? WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR :
    alphaSurveyedBridge ? WORLD_ASCENSION_SURVEYED_FRONTIER_GENERATOR : WORLD_ASCENSION_EXTENDED_DUNGEON_GENERATOR;
  assert.equal(seed, seed | 0);
  const generation = alphaReviewedBridge ? 'fd-v41-relocated-candidate-r2' : 'fd-v48-generated-site-r1';
  const { context, fresh, prepared } = await prepareGeneratedSlot(appUrl, seed, generator, () => {
    startPhase('walk the native route to the original mimic bridge');
    return page.evaluate(async ({ scope, seed }) => {
      const { prepareBrowserExpedition } = await import(scope + 'tools/forgotten-depths/prepare-browser-expedition.mjs');
      return prepareBrowserExpedition(seed, null, { selectBridge: true });
    }, { scope, seed });
  });
  const readBytes = () => readGameplayBytes(seed, generator, generation);
  const dungeon = await page.evaluate(() => window.__mythwroughtTest.forgottenDepthsSource());
  const { bridge } = prepared;
  const { x, y, z, deck } = bridge.walkway;
  if (alphaSurveyedBridge) {
    assert.deepEqual([dungeon.graph, dungeon.hub, bridge.roomId, bridge.socket, deck.length],
      ['fd1:3108ee8d7a856891', [813, -146, 129], 'r1.15', [818.5, -158, 123.5], 6]);
    assert.ok(prepared.openDoors.includes('e54'));
  }
  const readDeck = () => page.evaluate(cells => cells.map(cell => window.__mythwroughtTest.block(...cell)), deck);
  const encounterId = 'encounter:' + bridge.id;
  const actorId = `${dungeon.id}/${dungeon.graph}/${encounterId}:member:0`;
  const visibleActor = () => page.waitForFunction(id => {
    const actor = window.__mythwroughtTest.forgottenDepthsLiveEncounter(id);
    return actor?.visible && actor.actor?.grounded ? actor : null;
  }, actorId, { timeout: 80000 }).then(handle => handle.jsonValue());
  await waitForDungeonRevision(prepared.revision);
  assert.ok((await readDeck()).every(type => [3, 4, 5, 6, 8].includes(type)));
  assert.equal(await page.evaluate(id => window.__mythwroughtTest.forgottenDepthsLiveEncounter(id)?.actor, actorId), null);
  startPhase('step onto the original mimic deck and land beneath it');
  await moveToDungeonStation([x, y + 1, z - 6]);
  await page.waitForFunction(() => window.__mythwroughtTest.m5ObservedPose().onGround);
  await walkToDungeonPoint([x + 3, y + 3, z - 6]);
  const warning = page.getByText('The stone walkway is twitching', { exact: true });
  await Promise.all([warning.waitFor({ timeout: 35000 }), walkToDungeonPoint([x + 5, y + 3, z - 6])]);
  await page.waitForFunction(revision => window.__mythwroughtTest.forgottenDepthsDiscovery()?.revision >= revision,
    prepared.revision + 1, { timeout: 30000 });
  assert.deepEqual(await readDeck(), deck.map(() => 0));
  const landed = await page.waitForFunction(y => {
    const pose = window.__mythwroughtTest.m5ObservedPose();
    return pose.onGround && Math.abs(pose.feet - y) < .035 ? pose : null;
  }, y + 1, { timeout: 30000 }).then(handle => handle.jsonValue());
  const stand = [x + 5, y + 1, z - 3];
  startPhase('step clear and observe the original Dungeon Mimic');
  await walkToDungeonPoint(stand);
  let revision = prepared.revision + 2;
  await waitForDungeonRevision(revision);
  const actor = await visibleActor();
  let committed = await readBytes();
  const [collapse, admission] = JSON.parse(committed).receipts.slice(-2).map(row => JSON.parse(row.outcome));
  assert.equal(collapse.kind, 'dungeon-mimic-bridge-collapsed');
  assert.deepEqual(collapse.cells, deck);
  assert.equal(admission.kind, 'dungeon-bridge-mimic-admitted');
  assert.equal(admission.record.id, bridge.id);
  assert.equal(admission.record.receipt.speciesId, 'fd-species:dungeon-mimic');

  let combat;
  if (alphaSurveyedBridgeCombat) {
    const readHealth = () => page.evaluate(() => window.__mythwroughtTest.mobStatus().health);
    const healthBefore = await readHealth();
    assert.equal(healthBefore, 100);
    startPhase('survive the original snap-lunge and defeat the same bridge Mimic');
    await walkToDungeonPoint([818, -158, 124.3]);
    const damageHealth = await page.waitForFunction(health => {
      const current = window.__mythwroughtTest.mobStatus().health;
      return current > 0 && current < health ? current : null;
    }, healthBefore, { timeout: 30000 }).then(handle => handle.jsonValue());
    assert.equal(healthBefore - damageHealth, 10);
    const beforeDefeat = JSON.parse(committed).receipts;
    ({ revision, committed, combat } = await defeatOriginalMimic(await visibleActor(), readBytes, revision));
    assert.equal(combat.hits.length, 6);
    assert.deepEqual(JSON.parse(committed).receipts.slice(0, beforeDefeat.length), beforeDefeat);
    combat.damage = { before: healthBefore, afterFirstLunge: damageHealth, afterDefeat: await readHealth() };
    assert.ok(combat.damage.afterDefeat > 0 && combat.damage.afterDefeat <= damageHealth);
  }
  startPhase(combat ? 'recover the exact deck and terminal bridge Mimic receipt offline' :
    'recover the exact collapsed deck and bridge mimic offline');
  assert.ok((await page.reload({ waitUntil: 'domcontentloaded' })).fromServiceWorker());
  await settle(page, seed, generator);
  await waitForDungeonRevision(revision);
  await moveToDungeonStation(stand);
  if (combat) await assertTerminalMimic(actorId, encounterId);
  else assert.equal((await visibleActor()).id, actorId);
  assert.deepEqual(await readDeck(), deck.map(() => 0));
  assert.equal(await readBytes(), committed);
  assert.deepEqual(await save(seed), fresh);
  assert.deepEqual(errors, []);
  console.log(JSON.stringify({ release: GAME_RELEASE, chromium: browser.version(), seed, generator, dungeon, prepared,
    landed, actor, collapse, admission, ...(combat ? { combat } : {}), exactOfflineMimicBridge: true, unchangedTerrain: true,
    startupTimings }, null, 2));
  await context.close();
}

async function verifyGeneratedCoffer(appUrl) {
  const seed = 27070, generator = WORLD_ASCENSION_EXTENDED_DUNGEON_GENERATOR;
  const generation = 'fd-v48-generated-site-r1';
  const { context, fresh, prepared } = await prepareGeneratedSlot(appUrl, seed, generator, () => {
    startPhase('walk the native route to the original coffer');
    return page.evaluate(async ({ scope, seed }) => {
      const { prepareBrowserExpedition } = await import(scope + 'tools/forgotten-depths/prepare-browser-expedition.mjs');
      return prepareBrowserExpedition(seed, 'r0.6', { selectCoffer: true });
    }, { scope, seed });
  });
  const readBytes = () => readGameplayBytes(seed, generator, generation);
  const dungeon = await page.evaluate(() => window.__mythwroughtTest.forgottenDepthsSource());
  const { coffer } = prepared;
  const encounterId = 'encounter:' + coffer.id;
  const actorId = `${dungeon.id}/${dungeon.graph}/${encounterId}:member:0`;
  const visibleActor = () => page.waitForFunction(id => {
    const actor = window.__mythwroughtTest.forgottenDepthsLiveEncounter(id);
    return actor?.visible && actor.actor?.grounded ? actor : null;
  }, actorId, { timeout: 80000 }).then(handle => handle.jsonValue());
  const readCoffers = () => page.evaluate(() => window.__mythwroughtTest.forgottenDepthsMimicCoffers());
  await waitForDungeonRevision(prepared.revision);
  startPhase('inspect the original coffer and observe its warning');
  await moveToDungeonStation(coffer.approach);
  await page.waitForFunction(() => window.__mythwroughtTest.m5ObservedPose().onGround);
  const disguise = await page.waitForFunction(id => window.__mythwroughtTest.forgottenDepthsMimicCoffers()
    .find(coffer => coffer.id === id), coffer.id, { timeout: 45000 }).then(handle => handle.jsonValue());
  assert.deepEqual(disguise.position, coffer.socket);
  assert.equal(disguise.visual, '');
  await page.evaluate(({ socket: [x, y, z], height }) => window.__mythwroughtTest.aimAtStagedPoint(x, y + height * .58, z),
    { socket: coffer.socket, height: disguise.species.body.height });
  const inspect = page.getByRole('button', { name: 'Inspect old coffer', exact: true });
  await inspect.waitFor({ timeout: 45000 });
  assert.equal(await page.evaluate(id => window.__mythwroughtTest.forgottenDepthsLiveEncounter(id)?.actor, actorId), null);
  const warning = page.getByText('The coffer twitches', { exact: true });
  await Promise.all([warning.waitFor({ timeout: 35000 }), inspect.tap()]);
  let revision = prepared.revision + 1;
  await waitForDungeonRevision(revision);
  const actor = await visibleActor();
  assert.equal(actor.encounterId, encounterId);
  assert.equal((await readCoffers()).some(candidate => candidate.id === coffer.id), false);
  let committed = await readBytes();
  const admission = JSON.parse(JSON.parse(committed).receipts.at(-1).outcome);
  assert.equal(admission.kind, 'dungeon-mimic-chest-admitted');
  assert.equal(admission.record.id, coffer.id);
  assert.equal(admission.record.receipt.speciesId, 'fd-species:dungeon-mimic');

  let combat;
  if (alphaGeneratedCofferCombat) {
    startPhase('defeat the original Dungeon Mimic with stock Mine controls');
    const [x, feet, z] = coffer.approach;
    await walkToDungeonPoint([x, feet, z - 1]);
    ({ revision, committed, combat } = await defeatOriginalMimic(actor, readBytes, revision));
  }
  startPhase(combat ? 'reopen the exact terminal Dungeon Mimic receipt offline' : 'reopen the same Dungeon Mimic and consumed coffer offline');
  assert.ok((await page.reload({ waitUntil: 'domcontentloaded' })).fromServiceWorker());
  await settle(page, seed, generator);
  await waitForDungeonRevision(revision);
  await moveToDungeonStation(coffer.approach);
  if (combat) await assertTerminalMimic(actorId, encounterId);
  else assert.equal((await visibleActor()).id, actorId);
  assert.equal((await readCoffers()).some(candidate => candidate.id === coffer.id), false);
  assert.equal(await readBytes(), committed);
  assert.deepEqual(await save(seed), fresh);
  assert.deepEqual(errors, []);
  console.log(JSON.stringify({ release: GAME_RELEASE, chromium: browser.version(), seed, generator, dungeon, prepared,
    disguise, actor, admission, ...(combat ? { combat } : {}), exactOfflineMimicCoffer: true, unchangedTerrain: true, startupTimings }, null, 2));
  await context.close();
}

async function verifyGeneratedDungeonExpedition(appUrl) {
  const seed = 27051, generator = WORLD_ASCENSION_GENERATED_DUNGEON_GENERATOR;
  const generation = 'fd-v47-generated-site-r1', roomId = 'r6.7';
  const { context, fresh, prepared } = await prepareGeneratedSlot(appUrl, seed, generator, () => {
    startPhase(alphaOracleCombat ? 'walk the complete seven-floor route with the native controller' :
      'walk the complete seven-floor dungeon and commit the original boss defeat');
    return page.evaluate(async ({ scope, seed, roomId, qualifyDefeat }) => {
      const { prepareBrowserExpedition } = await import(scope + 'tools/forgotten-depths/prepare-browser-expedition.mjs');
      return prepareBrowserExpedition(seed, roomId, { qualifyDefeat });
    }, { scope, seed, roomId, qualifyDefeat: !alphaOracleCombat });
  });
  const readBytes = () => readGameplayBytes(seed, generator, generation);
  await waitForDungeonRevision(prepared.revision);
  let combat, reward, actorId, encounterId, revision = prepared.revision;
  if (alphaOracleCombat) {
    const earlier = JSON.parse(await readFile(new URL(
      '../docs/developer-checkpoints/evidence/2026-12-11/v468-generated-dungeon-expedition.json', import.meta.url)));
    reward = earlier.rewardSiteReopened;
    startPhase('fight Shattered Oracle with normal touch Mine through all three original phases');
    combat = await fightGeneratedBoss({ name: 'Shattered Oracle', phases: ['fracture-field', 'prophetic-grid', 'shattered-ray'],
      approach: [472, -208, 169], strike: [467, -208, 169] });
    ({ id: actorId, encounterId } = combat);
    assert.deepEqual([actorId], earlier.terminal.receipt.actorIds);
    revision++;
  } else {
    const { defeat } = prepared;
    assert.equal(defeat.proposal.modelId, 'shattered-oracle');
    assert.equal(defeat.lockedBeforeDefeat, true);
    assert.equal(revision, defeat.priorRevision + 1);
    ({ reward, encounterId } = defeat);
    actorId = defeat.proposal.id;
  }
  await waitForDungeonRevision(revision);
  const committed = await readBytes(), ledger = JSON.parse(committed);
  const progress = JSON.parse(ledger.state);
  const gates = ['e30', 'e45', 'e59', 'e74', 'e89', 'e102'];
  assert.deepEqual(new Set(prepared.openDoors), new Set(gates));
  assert.equal(progress.keyReceipts.length, 12);
  for (const [floor, gate] of gates.entries()) {
    const pickup = progress.keyReceipts.find(receipt => receipt.keyId === 'k' + floor && receipt.kind === 'key');
    assert.ok(pickup);
    const hatch = progress.keyReceipts.find(receipt => receipt.keyReceiptId === pickup.receiptId);
    assert.equal(hatch?.gateId, gate);
  }
  assert.deepEqual(progress.dungeon.defeatedBosses, [encounterId]);
  const terminal = JSON.parse(ledger.receipts.at(-1).outcome);
  assert.equal(terminal.kind, 'dungeon-defeat');
  assert.deepEqual(terminal.receipt.actorIds, [actorId]);

  let lens;
  if (alphaOracleLens) {
    startPhase('walk from the actual Oracle fight to the original Lens reward');
    const pose = () => page.evaluate(() => window.__mythwroughtTest.m5ObservedPose());
    const from = await pose();
    assert.ok(from.onGround);
    assert.equal(await page.evaluate(() => window.__mythwroughtTest.forgottenDepthsReward()), null);
    await walkToDungeonPoint(reward.cell);
    const to = await pose();
    assert.ok(to.onGround && Math.hypot(to.x - from.x, to.z - from.z) > 1);
    assert.equal(await readBytes(), committed);
    const loot = await takeGeneratedBossRelic({ readBytes, previous: ledger, reward, encounterId,
      itemId: 'artifice:material:oracle-lens', name: 'Oracle Lens' });
    lens = { ...loot, approach: { from, to } };
  }

  startPhase(alphaOracleLens ? 'recover the claimed Oracle Lens and terminal actor offline' :
    'reenter the generated arena offline and verify the terminal actor and reward site');
  assert.ok((await page.reload({ waitUntil: 'domcontentloaded' })).fromServiceWorker());
  await settle(page, seed, generator);
  await waitForDungeonRevision(revision + Number(Boolean(lens)));
  await page.locator('#scene[data-mob-writer=active]').waitFor({ timeout: startupTimeout });
  await moveToDungeonStation(reward.cell);
  const result = await page.waitForFunction(({ id, encounterId, claimed }) => {
    const game = window.__mythwroughtTest, proposal = game.forgottenDepthsReward();
    const actor = game.forgottenDepthsLiveEncounter(true);
    if (Boolean(proposal) === claimed || !actor ||
        game.forgottenDepthsEncounterTerminal(id, encounterId) !== true) return null;
    return { proposal, actor };
  }, { id: actorId, encounterId, claimed: Boolean(lens) }).then(handle => handle.jsonValue());
  assert.equal(result.actor.actor, null);
  assert.equal(result.actor.visible, false);
  if (lens) await readInstalledDungeonRelic('Oracle Lens');
  else assert.equal(result.proposal.site.claimId, reward.claimId);
  assert.deepEqual(await save(seed), fresh);
  assert.equal(await readBytes(), lens?.committed ?? committed);
  assert.deepEqual(errors, []);
  console.log(JSON.stringify({ release: GAME_RELEASE, chromium: browser.version(), seed, generator, generation,
    prepared, keyReceipts: progress.keyReceipts, terminal,
    ...(lens ? { reward, oracleLens: { approach: lens.approach, claim: lens.claim, exactOfflineInventory: true,
      duplicateRefused: true, decodedInventoryIcon: true, claimStillClosedOffline: true } } :
      { rewardSiteReopened: result.proposal.site }),
    ...(combat ? { combat } : {}),
    exactOfflineColdRecovery: true, noRespawn: true, terrainSaveExact: true, startupTimings }, null, 2));
  await context.close();
}

async function verifyGeneratedDrownedMonarch(appUrl) {
  const seed = GENERATED_AETHERWILDS_GATEWAY_SEED, generator = WORLD_ASCENSION_GENERATED_GATEWAY_GENERATOR;
  const generation = 'fd-v48-generated-site-r1', roomId = 'r4.9';
  const { context, fresh, prepared } = await prepareGeneratedSlot(appUrl, seed, generator, () => {
    startPhase('walk the original Drowned Monarch route and open its four native hatches');
    return page.evaluate(async ({ scope, seed, roomId }) => {
      const { prepareBrowserExpedition } = await import(scope + 'tools/forgotten-depths/prepare-browser-expedition.mjs');
      return prepareBrowserExpedition(seed, roomId);
    }, { scope, seed, roomId });
  });
  const readDungeon = () => readGameplayBytes(seed, generator, generation);
  const readRelic = () => readGameplayScopeBytes(seed, 'private-aetherwilds', generator);
  await waitForDungeonRevision(prepared.revision);
  assert.equal(await readRelic(), undefined);
  startPhase('fight Drowned Monarch with stock Mine through all three original phases');
  const combat = await fightGeneratedBoss({ name: 'Drowned Monarch', phases: ['tidal-lane', 'undertow', 'royal-deluge'],
    approach: [567, -206, 149], strike: [567, -206, 155] });
  assert.equal(combat.encounterId, 'encounter:' + roomId);
  const revision = prepared.revision + 1;
  await waitForDungeonRevision(revision);
  const committed = await readDungeon(), ledger = JSON.parse(committed);
  const progress = JSON.parse(ledger.state);
  const gates = ['e47', 'e70', 'e95', 'e119'];
  assert.deepEqual(new Set(progress.dungeon.openDoors), new Set(gates));
  assert.equal(progress.keyReceipts.length, 8);
  for (const [floor, gate] of gates.entries()) {
    const pickup = progress.keyReceipts.find(receipt => receipt.keyId === 'k' + floor && receipt.kind === 'key');
    assert.ok(pickup);
    assert.equal(progress.keyReceipts.find(receipt => receipt.keyReceiptId === pickup.receiptId)?.gateId, gate);
  }
  assert.deepEqual(progress.dungeon.defeatedBosses, [combat.encounterId]);
  const terminal = JSON.parse(ledger.receipts.at(-1).outcome);
  assert.equal(terminal.kind, 'dungeon-defeat');
  assert.deepEqual(terminal.receipt.actorIds, [combat.id]);

  startPhase('recover the defeat offline and verify the independent gateway on the same save');
  assert.ok((await page.reload({ waitUntil: 'domcontentloaded' })).fromServiceWorker());
  await settle(page, seed, generator);
  await waitForDungeonRevision(revision);
  await page.locator('#scene[data-mob-writer=active]').waitFor({ timeout: startupTimeout });
  await moveToDungeonStation([569, -206, 159]);
  const reward = await page.waitForFunction(({ id, encounterId }) => {
    const game = window.__mythwroughtTest, proposal = game.forgottenDepthsReward();
    const actor = game.forgottenDepthsLiveEncounter(true);
    return proposal && actor?.actor === null && !actor.visible &&
      game.forgottenDepthsEncounterTerminal(id, encounterId) ? proposal.site : null;
  }, combat, { timeout: 60000 }).then(handle => handle.jsonValue());
  assert.equal(reward.claimId, 'fd-claim:75907e43b4bfc866d8bbb82f2157cd03');
  await moveToDungeonStation([139, -30, 119]);
  await page.evaluate(() => window.__mythwroughtTest.aimAtStagedPoint(139.5, -27.5, 123.5));
  await page.getByRole('button', { name: 'Claim Aetherheart', exact: true }).tap({ timeout: 60000 });
  await page.waitForFunction(() => document.querySelector('#status').textContent === 'Collected Aetherheart',
    null, { timeout: 60000 });
  const relic = JSON.parse(await readRelic());
  assert.equal(relic.revision, 1);
  assert.equal(relic.receipts[0].claim, 'aw:gateway:v2:27193:139:-31:123');
  assert.deepEqual(JSON.parse(relic.state).inventory, { aetherheart: 1 });
  assert.equal(await readDungeon(), committed);
  assert.deepEqual(await save(seed), fresh);
  assert.deepEqual(errors, []);
  console.log(JSON.stringify({ release: GAME_RELEASE, chromium: browser.version(), seed, generator, generation,
    prepared, combat, terminal, reward, gatewayReceipt: relic.receipts[0], exactColdRecovery: true,
    terrainSaveExact: true, startupTimings }, null, 2));
  await context.close();
}

async function takeGeneratedBossRelic({ readBytes, previous, reward, encounterId, itemId, name }) {
  assert.equal(JSON.parse(previous.state).inventory, undefined);
  await page.waitForFunction(claim => window.__mythwroughtTest.forgottenDepthsReward()?.site.claimId === claim,
    reward.claimId, { timeout: 60000 });
  startPhase('take ' + name + ' with stock Place after the original defeat receipt');
  await page.locator('#place').tap();
  await waitForDungeonRevision(previous.revision + 1);
  const committed = await readBytes(), ledger = JSON.parse(committed), state = JSON.parse(ledger.state);
  assert.deepEqual(ledger.receipts.slice(0, -1), previous.receipts);
  assert.deepEqual(state.dungeon.defeatedBosses, [encounterId]);
  assert.deepEqual(state.inventory.stock, { [itemId]: 1 });
  assert.equal(state.inventory.capacity[itemId], 1);
  const claim = ledger.receipts.at(-1);
  assert.equal(claim.claim, reward.claimId);
  assert.deepEqual(JSON.parse(claim.outcome).awards, [{ itemId, quantity: 1 }]);
  await page.locator('#place').tap();
  assert.equal(await page.evaluate(() => window.__mythwroughtTest.forgottenDepthsReward()), null);
  assert.equal(await readBytes(), committed);
  return { committed, claim };
}

async function readInstalledDungeonRelic(name) {
  await page.locator('#menu').tap();
  await page.locator('#advancedMenu > summary').tap();
  const row = page.locator('[aria-label="Dungeon inventory"] li').filter({ hasText: '1 × ' + name });
  await row.waitFor();
  await row.locator('img').evaluate(image => image.decode());
  assert.equal(await row.locator('button').count(), 0);
}

async function verifyGeneratedBossRelic(appUrl) {
  const { seed, generator, generation, roomId, itemId, name } = alphaBossRelic === 'oracle' ? {
    seed: 27051, generator: WORLD_ASCENSION_GENERATED_DUNGEON_GENERATOR, generation: 'fd-v47-generated-site-r1',
    roomId: 'r6.7', itemId: 'artifice:material:oracle-lens', name: 'Oracle Lens',
  } : {
    seed: GENERATED_AETHERWILDS_GATEWAY_SEED, generator: WORLD_ASCENSION_GENERATED_GATEWAY_GENERATOR,
    generation: 'fd-v48-generated-site-r1', roomId: 'r4.9', itemId: 'artifice:material:undertow-crown', name: 'Undertow Crown',
  };
  const { context, fresh, prepared } = await prepareGeneratedSlot(appUrl, seed, generator, () =>
    page.evaluate(async ({ scope, seed, roomId }) => {
      const { prepareBrowserExpedition } = await import(scope + 'tools/forgotten-depths/prepare-browser-expedition.mjs');
      return prepareBrowserExpedition(seed, roomId, { qualifyDefeat: true });
    }, { scope, seed, roomId }));
  const readBytes = () => readGameplayBytes(seed, generator, generation);
  const { reward, encounterId, lockedBeforeDefeat } = prepared.defeat;
  assert.equal(lockedBeforeDefeat, true);
  assert.equal(reward.tier, 'legendary');
  await waitForDungeonRevision(prepared.revision);
  const previous = JSON.parse(await readBytes());
  await moveToDungeonStation(reward.cell);
  const { claim, committed } = await takeGeneratedBossRelic({ readBytes, previous, reward, encounterId, itemId, name });

  startPhase('reopen ' + name + ' from the exact offline dungeon save');
  assert.ok((await page.reload({ waitUntil: 'domcontentloaded' })).fromServiceWorker());
  await settle(page, seed, generator);
  await waitForDungeonRevision(prepared.revision + 1);
  await readInstalledDungeonRelic(name);
  assert.equal(await readBytes(), committed);
  assert.deepEqual(await save(seed), fresh);
  assert.deepEqual(errors, []);
  console.log(JSON.stringify({ release: GAME_RELEASE, chromium: browser.version(), seed, generator, generation,
    controlledDefeatSetup: true, originalKeyGates: prepared.openDoors, lockedBeforeDefeat, reward, itemId,
    claim, exactOfflineColdRecovery: true, decodedInventoryIcon: true,
    unchangedTerrain: true, startupTimings }, null, 2));
  await context.close();
}

async function verifyGeneratedFirstDescent(appUrl) {
  const seed = 27051, generator = WORLD_ASCENSION_FULL_UNDERWORLD_GENERATOR;
  const { context, fresh } = await prepareGeneratedSlot(appUrl, seed, generator);
  const readJournal = () => readGameplayBytes(seed, generator, 'alpha-first-descent');
  async function waitForJournal(label, matches) {
    const deadline = Date.now() + 20000;
    let bytes;
    while (Date.now() < deadline) {
      bytes = await readJournal();
      if (bytes && matches(JSON.parse(JSON.parse(bytes).state))) return bytes;
      await page.waitForTimeout(250);
    }
    assert.fail('Journal did not reach ' + label + '. Last journal: ' + bytes);
  }
  const waitForQuestState = expected => waitForJournal(expected, state => state.run?.status === expected);
  startPhase('accept and complete First Descent in the generated cave offline');
  const questButton = page.getByRole('button', { name: 'Adventure Journal', exact: true });
  const journal = page.locator('dialog.adventure-fixture-dialog');
  await questButton.tap();
  await journal.getByRole('button', { name: 'Begin First Descent', exact: true }).tap();
  await waitForQuestState('active');
  await journal.getByRole('button', { name: 'Close', exact: true }).tap();
  const site = [396, -29, 110];
  await page.evaluate(cell => window.__mythwroughtTest.teleportCave(...cell), site);
  await waitForQuestState('ready');
  await questButton.tap();
  await journal.getByRole('button', { name: 'Complete First Descent', exact: true }).tap();
  const firstDescentBytes = await waitForQuestState('completed');
  const firstDescentReceipts = JSON.parse(firstDescentBytes).receipts;
  assert.deepEqual(firstDescentReceipts.map(row => row.claim), [
    'discovery:quest:first-descent', 'cave:underworld:v46:27051:descent', 'discovery:quest:first-descent:complete',
  ]);
  let receiptBytes = firstDescentBytes, surveyEvidence;
  if (alphaRandomSurvey) {
    startPhase('complete the two original Cave Surveyor attempts offline');
    const caves = [
      [-29, -1, -6], [183, 1, 162], [-270, -1, -162],
      [-134, 2, -150], [42, 2, 360], [321, -1, -243],
    ];
    const enter = cell => page.evaluate(point => window.__mythwroughtTest.teleportCave(...point), cell);
    const close = () => journal.getByRole('button', { name: 'Close', exact: true }).tap();
    const begin = () => journal.getByRole('button', { name: 'Begin Cave Surveyor', exact: true }).tap();
    const complete = () => journal.getByRole('button', { name: 'Complete Cave Surveyor', exact: true }).tap();
    const waitSurvey = (attempt, status, count) => waitForJournal('Cave Surveyor ' + attempt + ' ' + status, state => {
      const current = attempt === 1 ? { run: state.survey, observations: state.surveyObservations } : state.moreSurveys?.[0];
      return current?.run?.status === status && (current?.observations?.length ?? 0) === count;
    });
    const verifyUnchangedAt = async (cell, expected) => {
      await enter(cell);
      await page.waitForFunction(() => window.__mythwroughtTest?.m5ObservedPose().onGround &&
        Number(document.querySelector('#scene')?.dataset.loadedChunks) >= 18, null, { timeout: startupTimeout });
      await page.waitForTimeout(800);
      assert.equal(await readJournal(), expected);
    };

    await begin();
    await waitSurvey(1, 'active', 0);
    await close();
    await enter(caves[0]);
    const firstCave = await waitSurvey(1, 'active', 1);
    await verifyUnchangedAt([-28, -1, -6], firstCave);
    await enter(caves[1]);
    await waitSurvey(1, 'active', 2);
    await enter(caves[2]);
    await waitSurvey(1, 'ready', 3);
    await questButton.tap();
    await complete();
    await waitSurvey(1, 'completed', 3);
    await begin();
    const secondAttempt = await waitSurvey(2, 'active', 0);
    await close();
    await verifyUnchangedAt(caves[0], secondAttempt);
    await enter(caves[3]);
    await waitSurvey(2, 'active', 1);
    await enter(caves[4]);
    await waitSurvey(2, 'active', 2);
    await enter(caves[5]);
    await waitSurvey(2, 'ready', 3);
    await questButton.tap();
    await complete();
    receiptBytes = await waitSurvey(2, 'completed', 3);
    const { receipts, state } = JSON.parse(receiptBytes);
    const { surveyObservations, moreSurveys } = JSON.parse(state);
    const caveIds = [...surveyObservations, ...moreSurveys[0].observations].map(item => item.id);
    assert.equal(new Set(caveIds).size, 6);
    assert.deepEqual(receipts.slice(0, firstDescentReceipts.length), firstDescentReceipts);
    surveyEvidence = { caves, caveIds, repeated: true, sameCaveAndPriorAttemptRefused: true, priorFirstDescentReceiptsExact: true };
  }
  startPhase('recover the generated Adventure receipts offline');
  const response = await page.reload({ waitUntil: 'domcontentloaded' });
  assert.ok(response.fromServiceWorker());
  await settle(page, seed, generator);
  await questButton.tap();
  await journal.getByRole('heading', { name: 'First Descent', exact: true }).waitFor();
  if (alphaRandomSurvey) await journal.getByRole('heading', { name: 'Cave Surveyor (attempt 2)', exact: true }).waitFor();
  assert.equal(await journal.getByRole('button', { name: 'Complete First Descent', exact: true }).count(), 0);
  assert.equal(await readJournal(), receiptBytes);
  assert.deepEqual(await save(seed), fresh);
  assert.deepEqual(errors, []);
  console.log(JSON.stringify({ release: GAME_RELEASE, chromium: browser.version(), generator, seed, site,
    receiptCount: JSON.parse(receiptBytes).receipts.length, offlineCompletionAndExactColdRecovery: true,
    terrainSaveExact: true, startupTimings, ...(surveyEvidence ? { surveyEvidence } : {}) }, null, 2));
  await context.close();
}

try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE_PATH || undefined,
    args: alphaReviewedStonebridle ? [] :
      ['--enable-webgl', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-dev-shm-usage'] });
  const appUrl = url + scope + (alphaPreview ? '?alpha-preview=1' : '?production-ui=1');
  if (alphaReviewedStonebridle) await verifyReviewedStonebridle(appUrl);
  else if (alphaReviewedV55Snow) await verifyAlphaReviewedV55Snow(appUrl);
  else if (alphaReviewedV55Village) await verifyAlphaReviewedV55Village(appUrl);
  else if (alphaRandomQuest) await verifyGeneratedFirstDescent(appUrl);
  else if (alphaExtendedCreation) await verifyAlphaExtendedCreation(appUrl);
  else if (alphaGeneratedGateway) await verifyGeneratedGateway(appUrl);
  else if (alphaGeneratedAmbush) await verifyGeneratedAmbush(appUrl);
  else if (alphaReviewedBridge || alphaSurveyedBridge || alphaGeneratedBridge) await verifyGeneratedBridge(appUrl);
  else if (alphaGeneratedCoffer) await verifyGeneratedCoffer(appUrl);
  else if (alphaBossRelic) await verifyGeneratedBossRelic(appUrl);
  else if (alphaGeneratedExpedition) await verifyGeneratedDungeonExpedition(appUrl);
  else if (alphaDrownedMonarch) await verifyGeneratedDrownedMonarch(appUrl);
  else if (alphaRandomDungeonStair) await verifyGeneratedDungeonStair(appUrl);
  else if (alphaReviewedCreation) await verifyAlphaReviewedCreation(appUrl);
  else if (concurrentFirstLaunch || singleReviewedStartup) {
    startPhase(concurrentFirstLaunch ? 'concurrent first launch selection' : 'single reviewed first launch');
    await verifyFirstLaunch(appUrl);
  } else await verifyWorldCreationAndRoute(appUrl);
} catch (error) {
  const state = await page?.evaluate(() => {
    const { dataset } = document.querySelector('#scene') ?? {};
    return { notice: document.querySelector('#notice')?.textContent,
      profile: window.__mythwroughtTest?.fourBiomeProfile(), status: document.querySelector('#status')?.textContent,
      journal: document.querySelector('dialog.adventure-fixture-dialog')?.getAttribute('aria-label'),
      dungeon: window.__mythwroughtTest?.forgottenDepthsSource?.(), mobWriter: dataset?.mobWriter,
      discovery: window.__mythwroughtTest?.forgottenDepthsDiscovery?.()?.dungeon?.discovered,
      dungeonRevision: window.__mythwroughtTest?.forgottenDepthsDiscovery?.()?.revision,
      boss: window.__mythwroughtTest?.forgottenDepthsLiveEncounter?.(true),
      bossWarningVertices: dataset?.dungeonBossVertices,
      pose: window.__mythwroughtTest?.m5ObservedPose(),
      loadedChunks: dataset?.loadedChunks, upperGpuBytes: dataset?.upperGpuBytes, targetBlock: dataset?.targetBlock };
  }).catch(() => undefined);
  console.error(JSON.stringify({ phase, state, startupTimings, errors }));
  throw error;
} finally {
  await browser?.close();
  await new Promise(closed => server.close(closed));
}
