import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { gunzipSync } from 'node:zlib';
import { describeProceduralSettlement } from '../src/civilization/settlement-identity.mjs';
import { openVillagePlacementStage } from '../src/civilization/placement-stage.mjs';
import { walkStockStopBatch } from './helpers/aetherwilds-stock-walk.mjs';
import { recoverScopedSettlementFixture } from './helpers/civ-reviewed-offline-stage.mjs';

const [fixturePath, seedText, profile, output, ...extra] = process.argv.slice(2);
const { VEILREACH_ORIGIN: origin, CHROMIUM_EXECUTABLE_PATH: executablePath, SUNSPIRE_MANIFEST_SHA256: manifestSha256 } = process.env;
assert.ok(fixturePath && profile && output && !extra.length && /^http:\/\/(localhost|127\.0\.0\.1):\d+\/$/.test(origin) &&
  /^[a-f0-9]{64}$/.test(manifestSha256 ?? ''));
const release = '20261214-sunspire-private-rc1';
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const raw = await readFile(fixturePath);
const bytes = fixturePath.endsWith('.gz') ? gunzipSync(raw) : raw;
const fixture = JSON.parse(bytes);
const row = fixture.rows.find(({ identity }) => identity.seed === Number(seedText));
assert.ok(row?.course.forward.ok && row.course.reverse.ok && !fixture.productionQualified && !fixture.wholeSettlementQualified);
const { identity, placement, paving, placementSha256, pavingSha256 } = row;
assert.deepEqual([sha(placement), sha(paving)], [placementSha256, pavingSha256]);
const { stage: roads } = openVillagePlacementStage(paving, identity);
assert.deepEqual(roads.plots, [row.plot]);
const name = describeProceduralSettlement({ id: identity.site, biome: 'desert', classification: 'city' }).name;
const teacherId = identity.site + ':sunspire:teacher';
const start = row.course.points[0], classroom = row.courses.workday.route.at(-1), teacherArea = row.courses.workday.route[0];
const report = { release, manifestSha256, fixtureSha256: sha(bytes), identity, name, original: row.plot,
  scope: 'Scoped installed Survival with the original placed school and a verified local road, two explicitly staged starting poses',
  productionQualified: false, wholeSettlementQualified: false, errors: [], stops: [], node: process.versions.node };
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
report.playwright = require('playwright/package.json').version;
const launch = origin + '?alpha-preview';
let context, page;
const save = () => writeFile(output, JSON.stringify(report, null, 2) + '\n');
const began = performance.now();
async function open(offline) {
  context = await chromium.launchPersistentContext(profile, { executablePath, offline,
    viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true });
  report.browser = context.browser()?.version();
  page = context.pages()[0] ?? await context.newPage();
  page.on('pageerror', error => report.errors.push(error.message));
}
const wait = (fn, value, timeout = 135000) => page.waitForFunction(fn, value, { timeout, polling: 90 }).then(handle => handle.jsonValue());
async function ready() {
  assert.equal(await page.locator('meta[name="mythwrought-release"]').getAttribute('content'), release);
  return wait(({ seed, generator, site }) => {
    const game = window.__mythwroughtTest, profile = game?.fourBiomeProfile();
    const status = game?.ordinarySettlementStatus(), owner = game?.ordinaryVillageAcceptance(site);
    return profile?.seed === seed && profile.generator === generator && status?.saveLease &&
      owner?.site?.site === site && document.querySelector('#scene').dataset.mobWriter === 'active' && { status, owner };
  }, identity, 180000);
}
async function stand([x, feet, z]) {
  await page.evaluate(([x, feet, z]) => window.__mythwroughtTest.teleportCave(
    Math.floor(x), feet, Math.floor(z), { offsetX: x - Math.floor(x), offsetZ: z - Math.floor(z) }), [x, feet, z]);
  if (await page.locator('#closeHelp').isVisible()) await page.locator('#closeHelp').tap();
  return wait(({ point: [x, feet, z], seed }) => {
    const game = window.__mythwroughtTest, pose = game.m5ObservedPose();
    return pose.onGround && !pose.creative && pose.seed === seed && game.flightInfo().resident &&
      Math.hypot(pose.x - x, pose.feet - feet, pose.z - z) < .06 && pose;
  }, { point: [x, feet, z], seed: identity.seed });
}
async function readState() {
  return page.evaluate(async ({ identity, teacherId, includePack3 }) => {
    const [{ combinedVillagePlacementScope, inspectCombinedVillagePlacement }, { GAMEPLAY_DB, GAMEPLAY_STORE },
      { V8_STORAGE_PREFIX, mountainV8Storage }, { readVillagePlacementSave }] = await Promise.all([
      import('/src/civilization/service-placement.mjs'), import('/src/age-of-integration/gameplay-transactions.mjs'),
      import('/src/manual-biomes/mountain-v8-isolated-storage.mjs'), import('/src/civilization/placement-save-repair.mjs'),
    ]);
    const storage = mountainV8Storage(localStorage);
    const place = await inspectCombinedVillagePlacement({ indexedDB, identity, isCurrent: () => true, includePaving: true });
    const scope = combinedVillagePlacementScope(identity);
    const keys = [[scope.worldId, scope.profileId, scope.generation], [scope.worldId, scope.profileId, teacherId]].map(value => JSON.stringify(value));
    const [placementLedger, staffLedger] = await new Promise((resolve, reject) => {
      const open = indexedDB.open(V8_STORAGE_PREFIX + GAMEPLAY_DB);
      open.onerror = () => reject(open.error);
      open.onsuccess = () => {
        const db = open.result, tx = db.transaction(GAMEPLAY_STORE);
        const rows = keys.map(key => tx.objectStore(GAMEPLAY_STORE).get(key));
        tx.oncomplete = () => { db.close(); resolve(rows.map(row => row.result)); };
        tx.onabort = () => { db.close(); reject(tx.error); };
      };
    });
    return { placed: [place.placementSha256, place.pavedStageSha256], placementLedger, staffLedger,
      schedule: storage.getItem('mythwrought-civ-' + teacherId + '-workday-v1:' + identity.seed),
      world: readVillagePlacementSave(storage, identity.seed, { includePack3 }), offline: !navigator.onLine };
  }, { identity, teacherId, includePack3: Object.hasOwn(roads.staged, 'pack3') });
}
function verifiedVisit(site) {
  const game = window.__mythwroughtTest, workday = game?.ordinaryVillageWorkday('teacher', site);
  const visit = game?.ordinarySunspireVisit(site);
  return workday?.actor?.grounded && workday.intent === 'teach-in-classroom' && visit && { workday, visit, player: game.m5ObservedPose() };
}
try {
  report.stage = 'verify the isolated stage manifest before launching';
  await save();
  const response = await fetch(origin + 'nonblock-stage-assets.json');
  assert.equal(sha(Buffer.from(await response.arrayBuffer())), manifestSha256);
  await open(false);
  report.stage = 'install the private scope with the unchanged production catalog';
  await save();
  const bootstrap = origin + 'sunspire-scoped-start';
  await page.route(bootstrap, route => route.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html>' }));
  await page.goto(bootstrap);
  await page.unroute(bootstrap);
  await page.evaluate(async () => {
    const { ensureM5OfflineCache } = await import('/src/manual-biomes/m5-offline-registration.mjs');
    const { RENDER_PREF } = await import('/src/render-budget.mjs');
    localStorage.setItem(RENDER_PREF, 'battery');
    const result = await ensureM5OfflineCache();
    if (!result.supported) throw Error(result.reason);
  });
  await wait(() => Boolean(navigator.serviceWorker.controller));
  await context.setOffline(true);
  report.stage = 'recover the original placement and native City road in the installed profile';
  await save();
  assert.ok(await recoverScopedSettlementFixture(page, { identity, placement, paving, expected: [placementSha256, pavingSha256], name }));
  assert.ok((await page.goto(launch, { waitUntil: 'domcontentloaded' })).fromServiceWorker());
  report.live = await ready();
  report.catalog = await page.evaluate(async canonicalId => {
    const { openOrdinaryDesertProduction } = await import('/src/civilization/ordinary-desert-production.mjs');
    const { catalog, qualifiedVersions } = await openOrdinaryDesertProduction();
    return { qualifiedVersions, eligible: catalog.get(canonicalId).settlements.includes('city'), total: catalog.query({}).length };
  }, row.plot.canonicalId);
  assert.deepEqual(report.catalog, { qualifiedVersions: 196, eligible: false, total: 3030 });
  report.stage = 'walk the original Sunspire entrance and classroom course';
  report.stagedStart = await stand(start);
  assert.equal(await page.evaluate(site => window.__mythwroughtTest.ordinarySunspireVisit(site), identity.site), null);
  await save();
  const walk = await walkStockStopBatch(page, row.course.points.slice(1), -.6);
  report.stops = walk.completed;
  report.blocked = walk.blocked;
  await save();
  assert.equal(walk.blocked, undefined, JSON.stringify(walk.blocked));
  assert.equal(walk.completed.length, row.course.points.length - 1);
  report.stage = 'observe the original teacher at the grounded classroom';
  await save();
  report.groundedVisit = await wait(verifiedVisit, identity.site);
  assert.equal(report.groundedVisit.workday.id, teacherId);
  assert.deepEqual(report.groundedVisit.visit.point, classroom.map(Math.floor));
  report.teacherReturn = await wait(({ site, teacherArea }) => {
    const teacher = window.__mythwroughtTest.ordinaryVillageWorkday('teacher', site);
    return teacher?.intent === 'prepare-at-teacher-area' && teacher.actor?.grounded &&
      Math.hypot(...teacher.actor.position.map((x, axis) => x - teacherArea[axis])) < .18 && teacher;
  }, { site: identity.site, teacherArea });
  report.render = await page.evaluate(() => {
    const { glError, contextLost } = window.__mythwroughtTest.mobAcceptanceSnapshot();
    return { glError, contextLost, faults: window.__mythwroughtTest.gpuUploadFaults() };
  });
  assert.deepEqual(report.render, { glError: 0, contextLost: false, faults: [] });
  report.stage = 'save with the stock settings Save control';
  await save();
  await page.locator('#menu').tap();
  await page.locator('#advancedMenu summary').tap();
  await page.locator('#save').tap();
  await wait(() => document.querySelector('#status')?.textContent?.includes('World edits verified and saved'));
  const before = await readState();
  assert.deepEqual(before.placed, [placementSha256, pavingSha256]);
  assert.ok(before.offline && before.schedule && before.staffLedger && before.placementLedger);
  const registration = JSON.parse(before.staffLedger).receipts;
  assert.deepEqual(registration.map(value => value.request.source), ['civ:citizen:register']);
  assert.deepEqual(JSON.parse(registration[0].outcome), { id: teacherId, occupation: 'teacher',
    home: teacherArea, classroom, placement: placementSha256 });
  for (const [owner, image] of Object.entries(roads.staged)) assert.equal(before.world[owner][0], image[0]);
  report.saved = { registration, schedule: before.schedule, placementLedgerSha256: sha(before.placementLedger),
    staffLedgerSha256: sha(before.staffLedger), constructionSha256: sha(JSON.stringify(before.world)) };
  report.stage = 'close Chromium and reopen the same installed profile disconnected';
  await save();
  await context.close();
  context = null;
  await open(true);
  const cold = await page.goto(launch, { waitUntil: 'domcontentloaded' });
  assert.ok(cold.fromServiceWorker());
  report.cold = await ready();
  assert.deepEqual(await readState(), before);
  report.cold.exactReceiptsScheduleAndConstruction = true;
  report.cold.offline = true;
  report.cold.stagedClassroom = await stand(classroom);
  report.cold.groundedVisit = await wait(verifiedVisit, identity.site);
  assert.equal(report.cold.groundedVisit.workday.restored, true);
  assert.deepEqual(report.cold.groundedVisit.visit.point, classroom.map(Math.floor));
  assert.deepEqual(report.errors, []);
  report.stage = 'original Sunspire teacher and grounded classroom visit verified with exact offline cold readback';
  report.pass = true;
} catch (error) {
  report.failure = error.message;
  if (page && !page.isClosed()) {
    report.observed = await page.evaluate(site => {
      const game = window.__mythwroughtTest;
      return { offline: !navigator.onLine, pose: game?.m5ObservedPose(), status: document.querySelector('#status')?.textContent,
        site: game?.ordinaryVillageAcceptance(site), teacher: game?.ordinaryVillageWorkday('teacher', site) };
    }, identity.site).catch(() => null);
  }
  throw error;
} finally {
  report.milliseconds = Math.round(performance.now() - began);
  await save();
  await context?.close();
}
