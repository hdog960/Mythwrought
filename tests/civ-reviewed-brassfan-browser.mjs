import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { gunzipSync } from 'node:zlib';
import { V8_STORAGE_PREFIX } from '../src/manual-biomes/mountain-v8-isolated-storage.mjs';

const seed = Number(process.env.BRASSFAN_SEED);
const output = process.env.BRASSFAN_STOCK_REPORT;
assert.ok(Number.isSafeInteger(seed) && output, 'Set BRASSFAN_SEED and BRASSFAN_STOCK_REPORT');
const root = new URL('../', import.meta.url);
const directory = new URL('assets/civilization/seed' + seed + '-v55-brassfan/', root);
const evidence = new URL('docs/developer-checkpoints/evidence/2026-12-12/', root);
const [
  { review }, roomsBySeed, { openVillagePlacementStage, villagePlacementReceiptReference },
  { SELECTED_SEED_KEY, worldSlotKey },
] = await Promise.all([
  import(new URL('review.mjs', directory)),
  readFile(new URL('v855-brassfan-room-stances.json', evidence), 'utf8').then(JSON.parse),
  import(new URL('src/civilization/placement-stage.mjs', root)), import(new URL('src/seeds.mjs', root)),
]);
const rooms = roomsBySeed.find(row => row.seed === seed).rooms;
const { scope, placementSha256, pavedStageSha256 } = review;
const record = gunzipSync(await readFile(new URL('paving.json.gz', directory))).toString('utf8');
assert.equal(createHash('sha256').update(record).digest('hex'), pavedStageSha256);
const { stage } = openVillagePlacementStage(record, scope);
let snow = null;
if (seed === 30231) {
  const [{ review: snowReview }, witness, views] = await Promise.all([
    import(new URL('assets/civilization/seed30231-v55-icehook/review.mjs', root)),
    readFile(new URL('v857-icehook/native-witness.json.gz', evidence)).then(gunzipSync).then(JSON.parse),
    readFile(new URL('v857-icehook/visual-positions.json', evidence), 'utf8').then(JSON.parse),
  ]);
  assert.equal(createHash('sha256').update(witness.paving).digest('hex'), snowReview.pavedStageSha256);
  snow = { review: snowReview, views, stage: openVillagePlacementStage(witness.paving, snowReview.scope).stage };
}
const finalStage = snow?.stage ?? stage;
const source = JSON.parse(await readFile(new URL('v855-native-brassfan-approaches.json', evidence), 'utf8')).results.find(row => row.scope.seed === seed);
const receptionPath = process.env.BRASSFAN_RECEPTION_PLAN;
const reception = receptionPath ? JSON.parse(await readFile(receptionPath,'utf8')).evidence
  .find(row => row.scope.seed===seed) : null;
if(receptionPath)assert.ok(reception,'Native Brassfan reception witness is required for this seed');
assert.equal(source.pavingSha256, pavedStageSha256);
const expectedPlacement = villagePlacementReceiptReference(scope, placementSha256);
const expectedPaving = villagePlacementReceiptReference(scope, pavedStageSha256, 'road');
const readWorkday = () => page.evaluate(key=>localStorage.getItem(key),
  V8_STORAGE_PREFIX+'mythwrought-civ-brassfan-innkeeper-workday-v1:'+seed);
const historical = { selection: SELECTED_SEED_KEY, key: worldSlotKey(179), save: JSON.stringify({
  schema: 1, seed: 179, edits: [[42, 64, -42, 3]],
}) };
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE_PATH });
const context = await browser.newContext({ viewport: { width: 720, height: 360 }, isMobile: true, hasTouch: true });
const page = await context.newPage();
const report = { scope, stage: 'install and cache exact Alpha candidate', errors: [], rooms: [] };
const wait = (predicate, values, timeout = 90000) => page.waitForFunction(predicate, values, { timeout, polling: 100 });
const active = async () => {
  const result = await wait(({ seed, generator }) => {
    const notice = document.querySelector('#notice');
    if (!notice.hidden && /refused|paused/.test(notice.textContent)) return notice.textContent;
    const session = window.__mythwroughtTest?.fourBiomeProfile();
    const scene = document.querySelector('#scene');
    return session?.seed === seed && session.generator === generator && notice.hidden &&
      scene.dataset.mobWriter === 'active';
  }, scope, 150000);
  assert.equal(await result.jsonValue(), true);
};
const readReceipts = (region = scope) => page.evaluate(async scope => {
  const { readReviewedSettlementReceipts } = await import('/src/civilization/reviewed-settlement-startup.mjs');
  return readReviewedSettlementReceipts({ ...scope, indexedDB, verifyCurrent: () => true });
}, region);
const readTerrain = () => page.evaluate(async ({ seed, includePack3 }) => {
  const [{ readVillagePlacementSave }, { mountainV8Storage }] = await Promise.all([
    import('/src/civilization/placement-save-repair.mjs'),
    import('/src/manual-biomes/mountain-v8-isolated-storage.mjs'),
  ]);
  return readVillagePlacementSave(mountainV8Storage(localStorage), seed, { includePack3 });
}, { seed, includePack3: Object.hasOwn(finalStage.staged, 'pack3') });

async function observeSnowBuildings(views) {
  const observed = [];
  for (const { canonicalId, title, views: [view] } of views) {
    await page.evaluate(({ stance: [x, feet, z], aim }) => {
      const game = window.__mythwroughtTest;
      game.teleportCave(Math.floor(x), Math.ceil(feet), Math.floor(z), { offsetX: x - Math.floor(x), offsetZ: z - Math.floor(z) });
      game.aimAtStagedPoint(...aim);
    }, view);
    await wait(({ stance: [x, feet, z], sight }) => {
      const game = window.__mythwroughtTest, pose = game.m5ObservedPose(), scene = document.querySelector('#scene');
      const [sx, sy, sz] = sight;
      return pose.onGround && !pose.creative && Math.hypot(pose.x - x, pose.feet - feet, pose.z - z) < .05 &&
        scene.dataset.pendingChunks === '0' && game.block(sx, sy, sz) !== 0;
    }, view);
    observed.push({ canonicalId, title, stance: view.stance, sight: view.sight });
  }
  return observed;
}

async function observeRoom(room) {
  const { standing, anchor, floor, variant, rotation } = room;
  await page.evaluate(({ standing, anchor }) => {
    window.__mythwroughtTest.teleportCave(...standing);
    window.__mythwroughtTest.aimAtStagedPoint(anchor[0] + .5, anchor[1] + .35, anchor[2] + .5);
  }, room);
  return (await wait(({ standing: [x, feet, z], anchor, floor, variant, rotation }) => {
    const game = window.__mythwroughtTest, current = game.m5ObservedPose(), scene = document.querySelector('#scene');
    const bed = game.pack5Block(...anchor);
    if (!current.onGround || current.creative || Math.abs(current.feet - feet) >= .04 ||
       Math.hypot(current.x - x - .5, current.z - z - .5) >= .09 || scene.dataset.pendingChunks !== '0' ||
       game.block(x, feet - 1, z) !== floor || bed?.symbolicId !== 'pack5:082' ||
       bed.variant !== variant || bed.rotation !== rotation) return null;
    return { pose: current, anchor: bed.anchor, variant: bed.variant, rotation: bed.rotation };
  }, { standing, anchor, floor, variant, rotation })).jsonValue();
}

async function enterReception(){
  const point=reception.plan.publicStance;
  const station=reception.plan.route.at(-1);
  await page.evaluate(({point,station})=>{
    const game=window.__mythwroughtTest;
    game.teleportCave(...point);
    game.aimAtStagedPoint(station[0],station[1]+1.05,station[2]);
  },{point,station});
  if(await page.locator('#closeHelp').isVisible())await page.locator('#closeHelp').tap();
  await wait(([x,y,z])=>{
    const game=window.__mythwroughtTest,pose=game.m5ObservedPose();
    return pose.onGround&&!pose.creative&&game.flightInfo().resident&&
      Math.hypot(pose.x-x-.5,pose.feet-y,pose.z-z-.5)<.08;
  },point);
}

async function observeReception(){
  report.stage='walk the original innkeeper workday and service the reception';
  await enterReception();
  const moving=await (await wait(()=>{
    const live=window.__mythwroughtTest.stockBrassfanReception();
    return live?.workday?.intent==='walk-to-brassfan-reception'&&live.workday.actor?.grounded&&live.workday;
  })).jsonValue();
  assert.equal(moving.id,reception.plan.id);
  assert.equal(moving.registrationRevision,1);
  assert.equal(moving.placementRevision,1);
  const serving=await (await wait(seed=>{
    const live=window.__mythwroughtTest.stockBrassfanReception();
    return live?.workday?.intent==='staff-brassfan-reception'&&live.workday.actor?.grounded&&
      live.access?.id==='brassfan-reception-'+seed&&live;
  },seed)).jsonValue();
  assert.deepEqual(serving.access.point,reception.plan.publicStance);
  assert.equal(serving.workday.id,moving.id);
  const capture=process.env.BRASSFAN_RECEPTION_CAPTURE;
  if(capture)await page.screenshot({path:capture});

  await page.locator('#menu').tap();
  if(!await page.locator('#advancedMenu').evaluate(node=>node.open))await page.locator('#advancedMenu summary').tap();
  await page.locator('#save').tap();
  const bytes=await readWorkday();
  assert.ok(bytes);
  const saved=JSON.parse(JSON.parse(bytes).payload);
  assert.equal(saved.id,reception.plan.id);
  assert.equal(saved.placement,placementSha256);
  report.reception={moving,serving,saved,samePlacementAndPaving:true};
  return bytes;
}

page.on('pageerror', error => report.errors.push(error.message));
page.on('dialog', dialog => dialog.accept());
try {
  await page.addInitScript(({ selection, key, save }) => {
    if (localStorage.getItem(selection) !== null) return;
    localStorage.setItem(selection, '179');
    localStorage.setItem(key, save);
  }, historical);
  await page.goto((process.env.VEILREACH_ORIGIN ?? 'http://127.0.0.1:4331/') + '?alpha-preview');
  await wait(() => Boolean(window.__mythwroughtTest));
  const supported = await page.evaluate(async () => {
    const { ensureM5OfflineCache } = await import('/src/manual-biomes/m5-offline-registration.mjs');
    return (await ensureM5OfflineCache()).supported;
  });
  assert.equal(supported, true);
  await wait(() => Boolean(navigator.serviceWorker.controller));
  report.build = await page.locator('meta[name="mythwrought-release"]').getAttribute('content');
  await context.setOffline(true);
  report.stage = 'start an ordinary new seed with the origin disconnected';
  await page.locator('#menu').tap();
  await page.locator('#seedInput').fill(String(seed));
  await page.locator('#switchWorld').tap();
  await active();
  assert.equal(await page.evaluate(() => navigator.onLine), false);
  const receipts = await readReceipts();
  assert.deepEqual(receipts.scope, scope);
  assert.deepEqual([receipts.placement.revision, receipts.paving.revision], [1, 2]);
  assert.equal(receipts.placement.request.evidence, expectedPlacement);
  assert.equal(receipts.paving.request.evidence, expectedPaving);
  assert.equal(receipts.paving.outcome, expectedPaving);
  assert.deepEqual(await readTerrain(), finalStage.staged);
  const paved = await page.evaluate(road => road.filter(row => window.__mythwroughtTest.block(...row.at) === row.state.id).length, stage.road);
  assert.equal(paved, stage.road.length);
  report.paved = paved;
  let snowReceipts;
  if (snow) {
    report.stage = 'verify the Snow village and retained Brassfan receipt';
    const { review: snowReview, views } = snow;
    snowReceipts = await readReceipts(snowReview.scope);
    assert.deepEqual(snowReceipts.scope, snowReview.scope);
    assert.deepEqual([snowReceipts.placement.revision, snowReceipts.paving.revision], [1, 2]);
    assert.equal(snowReceipts.placement.request.evidence,
      villagePlacementReceiptReference(snowReview.scope, snowReview.placementSha256));
    assert.equal(snowReceipts.paving.outcome, villagePlacementReceiptReference(snowReview.scope, snowReview.pavedStageSha256, 'road'));
    const cobbles = await page.evaluate(road => road.filter(row => window.__mythwroughtTest.block(...row.at) === row.state.id).length,
      finalStage.road);
    assert.equal(cobbles, finalStage.road.length);
    report.snow = { scope: snowReview.scope, cobbles, buildings: await observeSnowBuildings(views) };
  }

  report.stage = 'verify every original guest bed from grounded Survival';
  for (const room of rooms) report.rooms.push({ id: room.room, ...await observeRoom(room) });
  const workday = reception ? await observeReception() : null;

  report.stage = 'reopen exact construction, roads and rooms offline';
  assert.ok((await page.reload({ waitUntil: 'domcontentloaded' })).fromServiceWorker());
  await active();
  assert.deepEqual(await readReceipts(), receipts);
  assert.deepEqual(await readTerrain(), finalStage.staged);
  if (snow) assert.deepEqual(await readReceipts(snow.review.scope), snowReceipts);
  if(reception){
    assert.equal(await readWorkday(),workday);
    await enterReception();
    const restored=await (await wait(()=>{
      const live=window.__mythwroughtTest.stockBrassfanReception();
      return live?.workday?.restored&&live.workday.actor?.grounded&&live.workday;
    })).jsonValue();
    assert.equal(restored.id,reception.plan.id);
    report.reception.restored=restored;
    report.reception.exactColdWorkday=true;
  }
  for (const room of rooms) assert.equal((await observeRoom(room)).variant, room.variant);
  assert.equal(await page.evaluate(key => localStorage.getItem(key), historical.key), historical.save);
  assert.deepEqual(report.errors, []);
  Object.assign(report, { stage: 'complete', pass: true, exactOfflineRecovery: true,
    placementSha256, pavedStageSha256, nativeApproachPositions: source.road.length, oldSavePreserved: true });
} catch (error) {
  report.failure = error.message;
  report.observed = await page.evaluate(() => ({ notice: document.querySelector('#notice')?.textContent,
    status: document.querySelector('#status')?.textContent, pose: window.__mythwroughtTest?.m5ObservedPose() })).catch(() => null);
  throw error;
} finally {
  await writeFile(output, JSON.stringify(report, null, 2) + '\n');
  await browser.close();
}
