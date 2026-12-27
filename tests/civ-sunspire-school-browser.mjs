const __prestigeInstalledDependency=installedBrowserDependency({requireFromLauncher:createRequire(import.meta.url)});
import { installedBrowserDependency } from '../tools/civilization/ordinary-theater-browser-dependency.mjs';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { cp, mkdir, mkdtemp, readFile, readdir, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { basename, join, resolve } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { routePosition } from '../src/civilization/workplace-citizen.mjs';
import { saveFingerprint } from '../src/persistence.mjs';
import { describeProceduralSettlement } from '../src/civilization/settlement-identity.mjs';
import { openVillagePlacementStage } from '../src/civilization/placement-stage.mjs';
import { walkStockStopBatch } from './helpers/aetherwilds-stock-walk.mjs';
import { recoverScopedSettlementFixture } from './helpers/civ-reviewed-offline-stage.mjs';

const [fixturePath, seedText, profile, output, opticalPath, pictureDirectory, opticalSelection, ...extra] = process.argv.slice(2);
const { VEILREACH_ORIGIN: origin, CHROMIUM_EXECUTABLE_PATH: executablePath, SUNSPIRE_MANIFEST_SHA256: manifestSha256 } = process.env;
const optical = Boolean(opticalPath);
assert.ok(fixturePath && profile && output && !extra.length && optical === Boolean(pictureDirectory) && (!opticalSelection || optical) && /^http:\/\/(localhost|127\.0\.0\.1):\d+\/$/.test(origin) &&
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
const { chromium } = __prestigeInstalledDependency;
report.playwright = require('playwright/package.json').version;
const launch = origin + '?alpha-preview';
let context, page;
const save = () => writeFile(output, JSON.stringify(report, null, 2) + '\n');
const began = performance.now();
async function open(offline, layout = { width: 844, height: 390 }, directory = profile) {
  context = await chromium.launchPersistentContext(directory, { executablePath, offline,
    viewport: layout, isMobile: true, hasTouch: true });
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
async function stand([x, feet, z], teleportY = feet) {
  await page.evaluate(([x, teleportY, z]) => window.__mythwroughtTest.teleportCave(
    Math.floor(x), teleportY, Math.floor(z), { offsetX: x - Math.floor(x), offsetZ: z - Math.floor(z) }), [x, teleportY, z]);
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
async function profileStores(profileDirectory) {
  const files = [];
  async function visit(directory) {
    const entries = await readdir(join(profileDirectory, directory), { withFileTypes: true });
    for (const entry of entries.sort((a,b) => a.name.localeCompare(b.name))) {
      const path = join(directory, entry.name);
      if (entry.isDirectory()) await visit(path);
      else if (entry.isFile()) files.push([path, sha(await readFile(join(profileDirectory, path)))]);
    }
  }
  await visit(join('Default', 'Local Storage', 'leveldb'));
  await visit(join('Default', 'IndexedDB'));
  return sha(JSON.stringify(files));
}

function verifiedSchedule(raw) {
  const { payload, checksum } = JSON.parse(raw);
  assert.equal(saveFingerprint(payload), checksum);
  const { version, id, placement, movement } = JSON.parse(payload);
  assert.deepEqual([version, id, placement], [1, teacherId, placementSha256]);
  const { route } = row.courses.workday;
  assert.ok(routePosition(movement, route[0], [route.slice(1), route.slice(0,-1).reverse()]));
  return movement;
}

async function captureOptics() {
  const packed = await readFile(opticalPath);
  const planBytes = opticalPath.endsWith('.gz') ? gunzipSync(packed) : packed;
  const plan = JSON.parse(planBytes);
  assert.deepEqual([plan.original, plan.version, plan.pairSha256], [row.plot.canonicalId, row.plot.sourceVersion, sha(bytes)]);
  const views = plan.scopes.find(({ identity: scope }) => scope.site === identity.site);
  assert.deepEqual([views.identity, views.plot, views.placementSha256, views.pavingSha256], [identity, row.plot, placementSha256, pavingSha256]);
  const evidence = new URL('../docs/developer-checkpoints/evidence/2026-12-14/', import.meta.url);
  const facing = row.plot.turns === 0 ? 'north' : 'south';
  const priorBytes = gunzipSync(await readFile(new URL('original-sunspire-v125601-' + facing + '-stock-cold.json.gz', evidence)));
  const prior = JSON.parse(priorBytes);
  assert.deepEqual([sha(priorBytes), prior.identity, prior.original, prior.pass, prior.manifestSha256,
    prior.cold.exactReceiptsScheduleAndConstruction, prior.fixtureSha256], [views.installedProofSha256, identity, row.plot,
    true, manifestSha256, true, sha(bytes)]);
  const captureIds = ['front','rear','entrance-threshold','paved-access','classroom','teacher-area','shared-study','visitor-bench','work-table'];
  assert.deepEqual(views.captures.map(view => view.id), captureIds);
  const requested = opticalSelection ? opticalSelection.split(',') : captureIds;
  if (plan.southFrontSupplement) assert.deepEqual([row.plot.turns, requested], [2, ['front']]);
  assert.ok(new Set(requested).size === requested.length && requested.every(id => captureIds.includes(id)));
  const oldProfile = resolve(profile);
  const originalStores = await profileStores(oldProfile);
  report.stage = 'clone the closed authenticated profile for optical review';
  await save();
  const copy = join(await mkdtemp(join(tmpdir(), 'mw-sunspire-optics-')), 'profile');
  assert.notEqual(resolve(copy), oldProfile);
  await cp(oldProfile, copy, { recursive: true, force: false, errorOnExist: true,
    filter: path => !['SingletonLock', 'SingletonCookie', 'SingletonSocket', 'lockfile'].includes(basename(path)) });
  await mkdir(pictureDirectory);
  report.scope = 'Read-only optical observations from an isolated copy of the already qualified installed profile';
  report.visual = { pendingReview: true, priorProofSha256: sha(priorBytes), planSha256: sha(planBytes), viewport: plan.viewport,
    preset: 'balanced', requested, ...(plan.southFrontSupplement && { southFrontSupplement: true }), captures: [] };
  report.stage = 'reopen the exact installed profile copy disconnected';
  await save();
  await open(true, plan.viewport, copy);
  assert.ok((await page.goto(launch, { waitUntil: 'domcontentloaded' })).fromServiceWorker());
  report.live = await ready();
  const before = await readState();
  assert.deepEqual(before.placed, [placementSha256, pavingSha256]);
  assert.ok(before.offline);
  assert.deepEqual([sha(before.placementLedger), sha(before.staffLedger), sha(JSON.stringify(before.world))],
    [prior.saved.placementLedgerSha256, prior.saved.staffLedgerSha256, prior.saved.constructionSha256]);
  const beforeWorkday = verifiedSchedule(before.schedule);
  if (before.schedule !== prior.saved.schedule) {
    const observation = prior.cold.groundedVisit.workday;
    assert.deepEqual([observation.id, observation.intent, observation.restored, observation.actor.grounded],
      [teacherId, 'teach-in-classroom', true, true]);
    assert.deepEqual([beforeWorkday.shift, beforeWorkday.waypoint, beforeWorkday.position],
      [0, row.courses.workday.route.length - 2, observation.actor.position]);
    assert.ok(beforeWorkday.wait > 0);
  }
  report.visual.openedSchedule = { sha256: sha(before.schedule), checkpoint: beforeWorkday,
    matchesStockSave: before.schedule === prior.saved.schedule, matchesPriorTerminalClassroom: before.schedule !== prior.saved.schedule };
  const mounted = await page.evaluate(({ geometry, doors, road }) => {
    const game = window.__mythwroughtTest;
    const mismatch = geometry.filter(({ point, block, asset, variant, orientation }) => {
      if (game.block(...point) !== block) return true;
      if (!asset) return false;
      const fitting = game.manual14Block(...point);
      return fitting?.asset !== asset || fitting.orientation !== orientation || fitting.variant !== variant;
    }).slice(0, 10);
    const badDoors = doors.filter(({ point, block }) => game.block(...point) !== block);
    const badPaving = road.filter(({ point, block }) => game.block(...point) !== block);
    return { geometry: geometry.length, fittings: geometry.filter(cell => cell.asset).length, doors: doors.length, paving: road.length,
      mismatch, badDoors, badPaving };
  }, views);
  assert.deepEqual([mounted.mismatch, mounted.badDoors, mounted.badPaving], [[], [], []]);
  report.visual.mounted = mounted;
  const outdoors = () => {
    const { skyClockPhaseMs, skySunAltitude } = document.querySelector('#scene').dataset;
    return Number(skyClockPhaseMs) >= 720000 && Number(skyClockPhaseMs) < 750000 && Number(skySunAltitude) > .25;
  };
  async function daylight(force = false) {
    if (!force && await page.evaluate(outdoors)) return;
    if (!await page.locator('#closeHelp').isVisible()) await page.locator('#menu').tap();
    const advanced = page.locator('#advancedMenu');
    if (!await advanced.evaluate(menu => menu.open)) await advanced.locator('summary').tap();
    if (force) await page.locator('#renderPreset').selectOption('balanced');
    await page.locator('#skySetDay').tap();
    await page.locator('#closeHelp').tap();
    await wait(outdoors, undefined, 15000);
  }
  await daylight(true);
  for (const view of views.captures.filter(view => requested.includes(view.id))) {
    report.stage = 'capture exact Sunspire ' + view.id;
    report.visual.pending = { id: view.id, stance: view.stance, aim: view.aim };
    await save();
    await stand(view.stance, view.teleportY);
    if (view.id === 'teacher-area') {
      report.visual.pending.teacher = await wait(({ site, room }) => {
        const teacher = window.__mythwroughtTest.ordinaryVillageWorkday('teacher', site);
        const actor = teacher?.actor;
        return teacher?.restored && teacher.intent === 'prepare-at-teacher-area' && actor?.grounded &&
          Math.hypot(...actor.position.map((value, axis) => value-room[axis])) < .18 && teacher;
      }, { site: identity.site, room: teacherArea }, 80000);
    }
    await daylight();
    const frames = await page.evaluate(aim => {
      window.__mythwroughtTest.aimAtStagedPoint(...aim);
      return Number(document.querySelector('#scene').dataset.renderedFrames);
    }, view.aim);
    const observed = await wait(({ stance, frames, seed }) => {
      const game = window.__mythwroughtTest, scene = document.querySelector('#scene'), data = scene.dataset;
      const pose = game.m5ObservedPose(), phase = Number(data.skyClockPhaseMs), sun = Number(data.skySunAltitude);
      if (navigator.onLine || pose.seed !== seed || !pose.onGround || pose.creative || !game.flightInfo().resident ||
          Math.hypot(pose.x-stance[0],pose.feet-stance[1],pose.z-stance[2]) >= .06 || Number(data.renderedFrames) <= frames+4 ||
          Number(data.pendingChunks) !== 0 || !(Number(data.renderedMeshVertices)>0) || data.renderPreset !== 'balanced' ||
          phase < 720000 || phase >= 750000 || !(sun > .25) || !document.querySelector('#notice').hidden) return null;
      const { glError, contextLost } = game.mobAcceptanceSnapshot();
      return { pose, framebuffer:[scene.width,scene.height], phase, sun, pending:Number(data.pendingChunks),
        vertices:Number(data.renderedMeshVertices), glError, contextLost, faults:game.gpuUploadFaults(), offline:true };
    }, { stance:view.stance, frames, seed:identity.seed }, 20000);
    assert.deepEqual(observed.framebuffer, plan.framebuffer);
    assert.deepEqual([observed.glError, observed.contextLost, observed.faults], [0, false, []]);
    const filename = (plan.southFrontSupplement ? 'front-supplement' : view.id) + '.png';
    const image = await page.screenshot({ path: join(pictureDirectory, filename) });
    report.visual.captures.push({ ...view, observed, filename, sha256: sha(image),
      ...(report.visual.pending.teacher && { teacher: report.visual.pending.teacher }) });
    delete report.visual.pending;
    await save();
  }
  const after = await readState();
  assert.deepEqual({ ...after, schedule: null }, { ...before, schedule: null });
  const afterWorkday = verifiedSchedule(after.schedule);
  report.visual.closingSchedule = { sha256:sha(after.schedule), checkpoint:afterWorkday, cloneProgressed:after.schedule!==before.schedule };
  assert.equal(await profileStores(oldProfile), originalStores);
  assert.deepEqual(report.errors, []);
  report.visual.exactOriginalSaveAndReceiptStores = originalStores;
  report.visual.exactCloneTerrainAndReceiptReadback = true;
  report.stage = 'original Sunspire optical views captured for individual review';
  report.pass = true;
}

async function qualifyStock() {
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
}

try {
  report.stage = 'verify the isolated stage manifest before launching';
  await save();
  const response = await fetch(origin + 'nonblock-stage-assets.json');
  assert.equal(sha(Buffer.from(await response.arrayBuffer())), manifestSha256);
  if (optical) await captureOptics();
  else await qualifyStock();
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
