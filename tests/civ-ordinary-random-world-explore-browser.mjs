import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, realpath, rename, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { overlandStops, walkStockStop, walkStockStopBatch } from './helpers/aetherwilds-stock-walk.mjs';

const { VEILREACH_ORIGIN: origin, CIV_ORDINARY_CHROMIUM_PROFILE: directory, CHROMIUM_EXECUTABLE_PATH: executablePath,
  CIV_ORDINARY_STOCK_APPROACH: input, CIV_ORDINARY_EXPLORATION_REPORT: output, CIV_ORDINARY_RANDOM_REPORT: creationReport,
  CIV_ORDINARY_NATIVE_DRAFT: nativeDraft, CIV_ORDINARY_BATCH_WALK: batchWalk,
  CIV_ORDINARY_TOWN_SERVICES: townServices, CIV_ORDINARY_CITY_SERVICES: cityServices,
  CIV_ORDINARY_VERIFIED_TOWN_WALK: verifiedTownWalk, CIV_ORDINARY_VERIFIED_CITY_WALK: verifiedCityWalk } = process.env;
assert.ok(directory && input && output && creationReport && nativeDraft && /^http:\/\/(localhost|127\.0\.0\.1):\d+\/$/.test(origin));
const [route, creation, native] = await Promise.all([input, creationReport, nativeDraft].map(async filename => JSON.parse(await readFile(filename))));
const { seed, generator } = route;
assert.deepEqual([creation.created.seed, creation.created.generator], [seed, generator]);
const naturalDraw = creation.stage === 'stock random Survival world created offline';
const replayedDraw = creation.stage === 'stock Survival world created offline after a controlled random draw' && creation.replayedDraws === 1;
assert.ok(naturalDraw || replayedDraw);
assert.equal(createHash('sha256').update(JSON.stringify(route.route)).digest('hex'), route.routeSha256);
assert.ok(route.forward.ok && route.reverse.ok && route.terrainAndPack2Exact);
if (route.stockWalk) {
  const { stops, sha256, forward, reverse } = route.stockWalk;
  assert.ok(forward.ok && reverse.ok && stops.length > 1);
  assert.equal(createHash('sha256').update(JSON.stringify(stops)).digest('hex'), sha256);
  assert.deepEqual([stops[0], stops.at(-1)], [route.route[0], route.route.at(-1)]);
}
const draft = native.rows.find(row => row.seed === seed && row.generator === generator && row.state === 'native-draft' &&
  (!route.approach.site || row.site.id === route.approach.site));
assert.ok(draft);
if (route.surveyedCenter) assert.deepEqual(route.surveyedCenter, draft.site.center);
const identity = { seed, generator, site: draft.site.id };
const town = draft.site.classification === 'town';
const city = draft.site.classification === 'city';
assert.ok(!townServices || town);
assert.ok(!cityServices || city);
assert.ok(!verifiedTownWalk || (town && townServices && verifiedTownWalk !== output));
assert.ok(!verifiedCityWalk || (city && cityServices && !verifiedTownWalk));
const standardStops = overlandStops(route.route, []);
const points = route.stockWalk && route.stockWalk.stops.length - 1 < standardStops.length ?
  route.stockWalk.stops.slice(1).map(([x, feet, z]) => [x + .5, feet, z + .5]) : standardStops;
const cityFixture = cityServices ? JSON.parse(await readFile(cityServices, 'utf8')) : null;
let cityResume;
if (verifiedCityWalk) {
  const outputPath = await realpath(output).catch(error => {
    if (error.code !== 'ENOENT') throw error;
    return null;
  });
  assert.notEqual(outputPath, await realpath(verifiedCityWalk), 'City resume must preserve the origin report');
  const raw = await readFile(verifiedCityWalk);
  const prior = JSON.parse(raw);
  assert.deepEqual(prior.scope, identity);
  assert.equal(prior.release, creation.release);
  assert.equal(prior.naturalDraw, naturalDraw);
  assert.deepEqual(prior.errors, []);
  assert.deepEqual(prior.live.site, identity);
  assert.deepEqual([prior.placementSha256, prior.pavingSha256], [draft.placementSha256, draft.pavingSha256]);
  assert.equal(prior.groundStops.length, points.length, 'Prior City approach is incomplete');
  const verifiedStop = ({ point: [x, feet, z], reached }) => reached.seed === seed &&
    reached.onGround === true && reached.creative === false && Number.isFinite(reached.yaw) && Math.abs(reached.feet - feet) < .045 &&
    Math.hypot(reached.x - x, reached.z - z) < .14;
  prior.groundStops.forEach((stop, index) => {
    assert.deepEqual(stop.point, points[index], `Prior City approach diverged at stock stop ${index + 1}`);
    assert.ok(verifiedStop(stop), `Prior City approach contains an unverified stock stop at ${index + 1}`);
  });
  const last = prior.serviceStops?.at(-1);
  assert.ok(last && verifiedStop(last), 'Prior City report lacks a grounded service position');
  assert.deepEqual(cityFixture.scope, identity);
  assert.deepEqual(cityFixture.stages, { placement: draft.placementSha256, paving: draft.pavingSha256 });
  assert.deepEqual(cityFixture.originalStart, route.route.at(-1));
  cityResume = { prior, priorExplorationSha256: createHash('sha256').update(raw).digest('hex'), last };
}
const verifyPopulation = town || city || native.requirePopulation === true;
const residentIds = verifyPopulation ? draft.verifiedHomes.map(home => home.id) : [];
const minimumResidents = verifyPopulation ? draft.verifiedServices.minimumResidents : 8;
if (verifyPopulation)
  assert.ok(draft.verifiedServices.ok && new Set(residentIds).size === residentIds.length && residentIds.length >= minimumResidents);
const { chromium } = createRequire(import.meta.url)('playwright');
const context = await chromium.launchPersistentContext(directory, { executablePath,
  viewport: { width: 668, height: 375 }, isMobile: true, hasTouch: true });
const old = context.pages();
const page = await context.newPage();
await Promise.all(old.map(tab => tab.close()));
const report = { stage: 'cold ordinary random world', scope: identity, release: creation.release, naturalDraw,
  errors: [], groundStops: [] };
const save = async () => {
  await writeFile(output + '.writing', JSON.stringify(report, null, 2) + '\n');
  await rename(output + '.writing', output);
};
const wait = (callback, argument, timeout = 180000) => page.waitForFunction(callback, argument, { timeout, polling: 90 });
const phase = () => page.locator('#scene').getAttribute('data-ordinary-village-phase', { timeout: 480000 });
const started = performance.now();
page.on('pageerror', error => report.errors.push(error.message));
page.on('crash', () => report.errors.push('Browser renderer crashed'));
page.on('dialog', dialog => dialog.accept());

async function followStop(point) {
  try { return await walkStockStop(page, point, -1.15); }
  catch (error) {
    if (!['building', 'placed'].includes(await phase())) throw error;
    await wait(() => document.querySelector('#scene').dataset.ordinaryVillagePhase === 'placed');
    return walkStockStop(page, point, -1.15);
  }
}

async function readPlacementReceipt() {
  const receipt = await page.evaluate(async identity => {
    const { inspectCombinedVillagePlacement } = await import('/src/civilization/service-placement.mjs');
    return inspectCombinedVillagePlacement({ indexedDB, identity, isCurrent: () => true, includePaving: true });
  }, identity);
  if (receipt.placementSha256 !== draft.placementSha256 || receipt.pavedStageSha256 !== draft.pavingSha256) {
    report.observedPlacement = { placement: receipt.placementSha256, paving: receipt.pavedStageSha256,
      live: await page.evaluate(site => window.__mythwroughtTest.ordinaryVillageAcceptance(site), identity.site) };
  }
  assert.deepEqual([receipt.placementSha256, receipt.pavedStageSha256], [draft.placementSha256, draft.pavingSha256]);
  return receipt;
}

async function readPlacedSettlement({ reopened = false } = {}) {
  await wait(({ site, minimumResidents, residentIds }) => {
    const live = window.__mythwroughtTest?.ordinaryVillageAcceptance(site);
    return live?.site?.site === site && live.citizens.length >= minimumResidents && residentIds.every(id => live.citizens.includes(id));
  }, { site: identity.site, minimumResidents, residentIds }, city ? 900000 : town ? 480000 : undefined);
  const live = await page.evaluate(site => window.__mythwroughtTest.ordinaryVillageAcceptance(site), identity.site);
  if (reopened) assert.equal(live.phase, 'reopened', 'The cold check requires the already verified settlement');
  return { live, receipt: await readPlacementReceipt() };
}

async function verifyInstalledDocument(navigation, field) {
  const document = await page.evaluate(() => ({ title: window.document.title, offline: !navigator.onLine,
    worker: navigator.serviceWorker.controller?.scriptURL,
    release: window.document.querySelector('meta[name="mythwrought-release"]')?.content ?? null }));
  report[field] = { status: navigation?.status(), fromWorker: navigation?.fromServiceWorker(),
    url: page.url(), ...document };
  assert.ok(navigation?.ok() && report[field].fromWorker && document.offline);
  assert.equal(document.release, creation.release);
}

try {
  await context.setOffline(true);
  await verifyInstalledDocument(await page.goto(origin + '?alpha-preview', { waitUntil: 'domcontentloaded' }), 'navigation');
  report.stage = 'load the ordinary production owner offline';
  assert.ok(await page.evaluate(async () => {
    const { openOrdinaryDesertProduction } = await import('/src/civilization/ordinary-desert-production.mjs');
    return typeof openOrdinaryDesertProduction === 'function';
  }));
  const spawn = await wait(({ seed, generator }) => {
    const game = window.__mythwroughtTest, profile = game?.fourBiomeProfile();
    const status = game?.ordinarySettlementStatus();
    return profile?.seed === seed && profile.generator === generator && status?.saveLease && game.m5ObservedPose();
  }, identity).then(result => result.jsonValue());
  assert.ok(spawn.onGround && !spawn.creative && !await page.evaluate(() => navigator.onLine));
  assert.ok(Math.hypot(spawn.x - route.spawn.x, spawn.z - route.spawn.z, spawn.feet - route.spawn.feet) < .1);
  report.spawn = spawn;
  if (!await page.locator('#closeHelp').isVisible()) await page.locator('#menu').tap();
  const advanced = page.locator('#advancedMenu');
  if (await advanced.getAttribute('open') === null) await advanced.locator('summary').tap();
  await page.locator('#renderPreset').selectOption('battery');
  await page.locator('#closeHelp').tap();
  await wait(() => document.querySelector('#scene').dataset.renderPreset === 'battery');
  report.stage = cityResume ? 'verify the reopened City before resuming its stock service journey' : 'stock Survival walk to generated region';
  await save();
  let reopened;
  if (cityResume) {
    const { prior, priorExplorationSha256, last } = cityResume;
    assert.deepEqual(prior.spawn, spawn);
    await readPlacementReceipt();

    const { x, feet, z, yaw } = last.reached;
    const [, height] = last.point;
    const y = Math.abs(height - Math.round(height)) < .025 ? Math.round(height) : Math.ceil(height);
    await page.locator('#menu').tap();
    await page.evaluate(({ x, y, z, yaw }) => {
      const game = window.__mythwroughtTest;
      game.teleportCave(Math.floor(x), y, Math.floor(z), { offsetX: x - Math.floor(x), offsetZ: z - Math.floor(z) });
      game.setOrientation(yaw, -1.15);
    }, { x, y, z, yaw });
    await page.locator('#closeHelp').tap();
    const frames = Number(await page.locator('#scene').getAttribute('data-rendered-frames'));
    const reached = await wait(({ x, feet, z, seed, frames }) => {
      const game = window.__mythwroughtTest, pose = game.m5ObservedPose();
      return Number(document.querySelector('#scene').dataset.renderedFrames) >= frames + 2 &&
        game.flightInfo().resident && pose.seed === seed && pose.onGround && !pose.creative &&
        Math.abs(pose.feet - feet) < .045 && Math.hypot(pose.x - x, pose.z - z) < .125 && pose;
    }, { x, feet, z, seed, frames }).then(handle => handle.jsonValue());
    reopened = await readPlacedSettlement({ reopened: true });
    assert.deepEqual(reopened.live.site, identity);
    assert.equal(reopened.live.name, prior.live.name);
    assert.deepEqual(reopened.live.citizens.toSorted(), prior.live.citizens.toSorted());
    report.groundStops = prior.groundStops;
    report.serviceResume = { priorExplorationSha256, priorServiceStops: prior.serviceStops.length, reached };
  } else if (verifiedTownWalk) {
    const raw = await readFile(verifiedTownWalk);
    const prior = JSON.parse(raw);
    assert.deepEqual(prior.scope, identity);
    assert.equal(prior.release, creation.release);
    assert.deepEqual(prior.errors, []);
    assert.deepEqual(prior.spawn, spawn);
    assert.deepEqual(prior.groundStops.map(stop => stop.point), points);
    assert.ok(prior.groundStops.every(({ reached }) => reached.onGround && !reached.creative && reached.seed === seed));
    assert.deepEqual([prior.placementSha256, prior.pavingSha256], [draft.placementSha256, draft.pavingSha256]);
    report.groundStops = prior.groundStops;
    const { x, feet, z } = prior.groundStops.at(-1).reached;
    const y = Math.round(feet);
    assert.ok(Math.abs(feet - y) < .025);
    await page.locator('#menu').tap();
    await page.evaluate(({ x, y, z }) => window.__mythwroughtTest.teleportCave(Math.floor(x), y, Math.floor(z),
      { offsetX: x - Math.floor(x), offsetZ: z - Math.floor(z) }), { x, y, z });
    await page.locator('#closeHelp').tap();
    const reached = await wait(({ x, feet, z }) => {
      const pose = window.__mythwroughtTest.m5ObservedPose();
      return pose.onGround && !pose.creative && Math.hypot(pose.x - x, pose.feet - feet, pose.z - z) < .125 && pose;
    }, { x, feet, z }).then(handle => handle.jsonValue());
    report.serviceResume = { priorExplorationSha256: createHash('sha256').update(raw).digest('hex'), reached };
  } else if (batchWalk === '1') {
    for (let offset = 0; offset < points.length;) {
      const result = await walkStockStopBatch(page, points.slice(offset, offset + 32), -1.15);
      report.groundStops.push(...result.completed);
      offset += result.completed.length;
      if (result.blocked) {
        const point = points[offset++];
        assert.deepEqual(result.blocked.point, point);
        report.groundStops.push({ point, reached: await followStop(point) });
      }
      await save();
    }
  } else {
    for (const point of points) {
      report.groundStops.push({ point, reached: await followStop(point) });
      if (report.groundStops.length % 20 === 0) await save();
    }
  }
  assert.deepEqual(report.groundStops.map(stop => stop.point), points);

  report.stage = 'read original generated settlement and save';
  await save();
  const { live, receipt } = reopened ?? await readPlacedSettlement();
  if (verifiedTownWalk) assert.equal(live.phase, 'reopened');
  await page.locator('#menu').tap();
  if (await advanced.getAttribute('open') === null) await advanced.locator('summary').tap();
  await page.locator('#save').tap();
  await page.getByText('World edits verified and saved', { exact: true }).waitFor();
  assert.deepEqual(report.errors, []);
  Object.assign(report, { stage: 'stock exploration and exact production placement verified', live,
    placementSha256: receipt.placementSha256, pavingSha256: receipt.pavedStageSha256,
    milliseconds: Math.round(performance.now() - started) });
  if (!town && !city && verifyPopulation) {
    report.stage = 'cold readback of the exact ordinary Village and its residents';
    await save();
    await verifyInstalledDocument(await page.reload({ waitUntil: 'domcontentloaded' }), 'coldNavigation');
    const restored = await readPlacedSettlement({ reopened: true });
    assert.deepEqual(restored.live.site, identity);
    assert.equal(restored.live.name, live.name);
    assert.deepEqual(restored.live.citizens.toSorted(), live.citizens.toSorted());
    assert.deepEqual([restored.receipt.placementSha256, restored.receipt.pavedStageSha256],
      [receipt.placementSha256, receipt.pavedStageSha256]);
    assert.deepEqual(report.errors, []);
    report.cold = { live: restored.live, offline: true, placement: restored.receipt.placementSha256,
      paving: restored.receipt.pavedStageSha256 };
    report.stage = 'stock exploration and exact production placement verified';
  }
  if (townServices) {
    await save();
    const { verifyOrdinaryDesertTownServices } = await import('./helpers/civ-ordinary-desert-town-services.mjs');
    await verifyOrdinaryDesertTownServices({ page, identity, report, save, residentIds,
      fixture: JSON.parse(await readFile(townServices, 'utf8')), resume: Boolean(verifiedTownWalk) });
  }
  if (cityServices) {
    await save();
    const { verifyOrdinaryDesertCityServices } = await import('./helpers/civ-ordinary-desert-city-services.mjs');
    await verifyOrdinaryDesertCityServices({ page, identity, draft, arrival: route.route.at(-1), report, save,
      fixture: cityFixture, prior: cityResume?.prior });
  }
} catch (error) {
  report.failure = error.message;
  throw error;
} finally {
  await save();
  await context.close();
}
