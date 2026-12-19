import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { createSkylands, VEILREACH_SOURCE_V2 } from '../src/veilreach/generation.mjs';
import { WORLD_ASCENSION_LOWEST_STAIR_GENERATOR as generator } from '../src/environment-ground.mjs';
import { SAVE_JOURNAL_SUFFIX } from '../src/persistence.mjs';
import { SELECTED_SEED_KEY, worldSlotKey } from '../src/seeds.mjs';
import { UPPER_GPU_OWNERS, UPPER_RESIDENT_BYTES } from '../src/world-height-budget.mjs';
import { runtimeMeshKey } from '../src/world-height.mjs';
import { coverageViews, coverageWorld, sampleUpperCoverage } from './helpers/veilreach-native-coverage.mjs';

const origin = process.env.VEILREACH_ORIGIN ?? 'http://127.0.0.1:4211/';
const output = process.env.VEILREACH_EVIDENCE ?? '/tmp/mythwrought-veilreach-nearby';
const saveOnly = process.argv.includes('--save-only');
const widerRange = process.argv.includes('--wider-range');
const nativeCoverage = process.argv.includes('--native-coverage');
const seed = 180, oldKey = worldSlotKey(179);
const oldSave = JSON.stringify({ schema: 1, seed: 179, edits: [[42, 64, -42, 3]] });
const sky = createSkylands(seed, VEILREACH_SOURCE_V2);
const crown = sky.region(0, 0)[0], top = sky.topAt(crown.x, crown.z);
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE_PATH,
  args: ['--enable-webgl', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const context = await browser.newContext({ viewport: { width: 640, height: 300 }, hasTouch: true, isMobile: true });
const page = await context.newPage();
const cdp = await context.newCDPSession(page);
const report = { seed, generator, browser: browser.version(), saveOnly, errors: [] };
const wait = (test, arg, timeout = 90000) => page.waitForFunction(test, arg, { timeout, polling: 120 });
const menu = () => page.locator('#menu').click();
const back = () => page.locator('#closeHelp').click();
const advanced = async () => {
  if (!await page.locator('#advancedMenu').evaluate(details => details.open))
    await page.locator('#advancedMenu summary').click();
};
const shot = async file => {
  const { data } = await cdp.send('Page.captureScreenshot', { format: 'png', fromSurface: true });
  await writeFile(join(output, file), Buffer.from(data, 'base64'));
};
const pose = () => page.evaluate(() => window.__mythwroughtTest.m5ObservedPose());
const terrain = () => page.evaluate(() => {
  const scene = document.querySelector('#scene');
  const d = scene.dataset;
  return { upperDrawnVertices: Number(d.upperDrawnVertices), upperOwners: Number(d.upperGpuOwners),
    upperBytes: Number(d.upperGpuBytes), chunks: Number(d.loadedChunks), farRendererPresent: Boolean(d.veilreachMounted || d.veilreachDistanceVertices),
    graphicsError: scene.getContext('webgl2').getError() };
});
const sample = async (name, visible) => {
  const observed = await terrain();
  assert.equal(observed.upperDrawnVertices > 0, visible);
  assert.equal(observed.farRendererPresent, false);
  assert.ok(observed.upperOwners <= UPPER_GPU_OWNERS && observed.upperBytes <= UPPER_RESIDENT_BYTES && observed.chunks <= 25);
  assert.equal(observed.graphicsError, 0);
  report[name] = { ...observed, pose: await pose() };
  console.log(name, JSON.stringify(report[name]));
};
const aim = (x, y, z) => page.evaluate(point => window.__mythwroughtTest.aimAt(...point), [x, y, z]);
const checkpoint = async (x, y, z) => {
  await page.evaluate(point => window.__mythwroughtTest.teleportCave(...point), [x, y, z]);
  await wait(() => window.__mythwroughtTest.flightInfo().resident);
};
const drawnCoverage = () => page.evaluate(() => {
  const { dataset } = document.querySelector('#scene');
  return (dataset.veilreachVisibleOwners ?? '').split(';').filter(Boolean);
});
const observeNativeCoverage = async () => {
  const source = coverageWorld();
  const results = [];
  await menu();
  for (const view of coverageViews) {
    await checkpoint(view.x ?? 57, view.feet ?? 126, view.z ?? 39);
    const aspect = await page.locator('#scene').evaluate(canvas => canvas.width / canvas.height);
    const viewPose = { ...await pose(), yaw: view.yaw, pitch: view.pitch };
    const expected = sampleUpperCoverage(source, viewPose, aspect);
    assert.ok(expected.near.length > 0, `No source witness for ${view.name}`);
    const nearKeys = expected.near.map(owner => owner.key);
    const startFrame = Number(await page.locator('#scene').getAttribute('data-rendered-frames'));
    await page.evaluate(({ yaw, pitch }) => window.__mythwroughtTest.setOrientation(yaw, pitch), view);
    try {
      await wait(({ expectedOwners, yaw, pitch, afterFrame }) => {
        const { dataset } = document.querySelector('#scene');
        if (Number(dataset.renderedFrames) <= afterFrame ||
            Math.abs(Number(dataset.cameraYaw) - yaw) > 1e-6 ||
            Math.abs(Number(dataset.cameraPitch) - pitch) > 1e-6) return false;
        const visible = new Set((dataset.veilreachVisibleOwners ?? '').split(';'));
        return expectedOwners.every(key => visible.has(key));
      }, { expectedOwners: nearKeys, yaw: view.yaw, pitch: view.pitch, afterFrame: startFrame }, 100000);
    } catch (error) {
      const visible = new Set(await drawnCoverage());
      const uncovered = expected.near.filter(owner => !visible.has(owner.key));
      const state = await page.evaluate(() => ({ ...window.__mythwroughtTest.nearbyIslandStatus(),
        physical: window.__mythwroughtTest.snapshot().chunks }));
      throw Error(`${view.name} omitted nearby original geometry: ${JSON.stringify({ uncovered, state })}`, { cause: error });
    }
    const settledFrames = Number(await page.locator('#scene').getAttribute('data-rendered-frames')) - startFrame;
    const visible = new Set(await drawnCoverage());
    const wideMissing = expected.wide.filter(owner => !visible.has(owner.key));
    await sample(`native-${view.name}`, true);
    const nearby = await page.evaluate(() => window.__mythwroughtTest.nearbyIslandStatus());
    assert.ok(nearby.peakCombinedBytes <= UPPER_RESIDENT_BYTES);
    assert.equal(nearby.failures, 0);

    const result = {
      name: view.name, pose: viewPose, aspect, rays: expected.rays, upperHits: expected.upperHits,
      combinedPeakBytes: nearby.peakCombinedBytes, settledFrames,
      near: expected.near, wide: expected.wide, wideMissing, visibleOwners: [...visible],
    };
    results.push(result);
    console.log('native upper coverage', view.name, JSON.stringify({
      near: expected.near.length, wide: expected.wide.length, wideMissing: wideMissing.length,
      combinedPeakBytes: nearby.peakCombinedBytes, settledFrames,
    }));
    if (view.screenshot) {
      await back();
      await shot(`native-${view.name}.png`);
      await menu();
    }
  }
  await back();
  return results;
};
const hold = async (key, condition, arg) => {
  await page.keyboard.down(key);
  try { await wait(condition, arg); } finally { await page.keyboard.up(key); }
};
const flightToggle = async () => {
  const b = await page.locator('#jump').boundingBox(), time = Date.now() / 1000;
  for (let i = 0; i < 2; i++) {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart',
      touchPoints: [{ x: b.x + b.width / 2, y: b.y + b.height / 2, id: i + 1 }], timestamp: time + i * .3 });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [], timestamp: time + i * .3 + .075 });
  }
};
page.on('pageerror', error => report.errors.push(error.message));
page.on('dialog', dialog => dialog.accept());
await mkdir(output, { recursive: true });
try {
  await page.addInitScript(({ oldKey, oldSave, selection }) => {
    if (localStorage.getItem(oldKey) !== null) return;
    localStorage.setItem(oldKey, oldSave);
    localStorage.setItem(selection, '179');
  }, { oldKey, oldSave, selection: SELECTED_SEED_KEY });
  await page.goto(new URL('?production-ui=1', origin).href, { waitUntil: 'domcontentloaded' });
  await wait(() => window.__mythwroughtTest && Number(document.querySelector('#scene').dataset.loadedChunks) >= 15);
  await menu();
  await page.locator('#seedInput').fill(String(seed));
  await page.locator('#switchWorld').click();
  await wait(expected => window.__mythwroughtTest?.fourBiomeProfile()?.generator === expected, generator);
  await wait(() => Boolean(navigator.serviceWorker.controller));
  await menu();
  await page.locator('#skySetDay').click();
  await advanced();
  await page.locator('#startRendererCapture').click();
  await back();
  if (saveOnly) {
    // This is the already-witnessed landing from the full flight test.
    await checkpoint(56, 114, 38);
    await wait(() => window.__mythwroughtTest.m5ObservedPose().onGround);
  } else {
    await aim(crown.x, crown.y, crown.z);
    await wait(() => Number(document.querySelector('#scene').dataset.loadedChunks) >= 15);
    await sample('ground', false);
    await shot('01-ground.png');

    // Stage the original clear approach, then use the game controls for ascent,
    // horizontal streaming, and an ordinary double-tap landing.
    await checkpoint(42, 46, 28);
    await aim(crown.x, 80, crown.z);
    await wait(() => {
      const d = document.querySelector('#scene').dataset;
      return Number(d.upperDrawnVertices) > 0 && (Number(d.upperGpuOwners) >= 3 || Number(d.pendingChunks) === 0);
    });
    await sample('underside', true);
    await shot('02-near-underside.png');

    if (widerRange) {
      await menu();
      await checkpoint(-80, 109, crown.z);
      await aim(-8, 93, crown.z);
      const owner = runtimeMeshKey(-1, 2, 5);
      try {
        await wait(runtimeOwner => Number(document.querySelector('#scene').dataset.upperDrawnVertices) > 0 &&
          window.__mythwroughtTest.snapshot().chunks.includes(runtimeOwner), owner, 30000);
      } catch (error) {
        const stream = await page.evaluate(() => ({ pose: window.__mythwroughtTest.m5ObservedPose(),
          stream: document.querySelector('#scene').dataset.veilreachPhysicalStream,
          ...window.__mythwroughtTest.snapshot() }));
        throw Error('The extended island owner did not become visible: ' + JSON.stringify(stream), { cause: error });
      }
      await sample('extendedRange', true);
      report.extendedRange.owner = owner;
      report.extendedRange.minimumHorizontalBlocks = -16 - report.extendedRange.pose.x;
      assert.ok(report.extendedRange.minimumHorizontalBlocks >= 63);
      await back();
      await shot('04-extended-airborne.png');
    }
    if (nativeCoverage) report.nativeCoverage = await observeNativeCoverage();
    await checkpoint(0, top + 12, 0);
    await page.locator('#g2bFlightEnable').check();
    await flightToggle();
    await wait(() => window.__mythwroughtTest.flightInfo().active);
    await page.locator('#scene').focus();
    await aim(crown.x, top + 9, crown.z);
    await hold('w', ({ x, z }) => {
      const position = window.__mythwroughtTest.flightInfo().position;
      return Math.hypot(x + .5 - position.x, z + .5 - position.z) < 2.2;
    }, { x: crown.x, z: crown.z });
    await aim(crown.x + 4, top - 4, crown.z + 3);
    await wait(() => Number(document.querySelector('#scene').dataset.upperDrawnVertices) > 0);
    await sample('crownApproach', true);
    await shot('03-near-crown.png');
    await flightToggle();
    await wait(() => !window.__mythwroughtTest.flightInfo().active && window.__mythwroughtTest.m5ObservedPose().onGround);
  }
  report.landing = await pose();
  assert.ok(report.landing.feet >= 100);
  console.log('landing', JSON.stringify(report.landing));

  const edit = await page.evaluate(() => {
    const game = window.__mythwroughtTest;
    const { x, feet, z } = game.m5ObservedPose();
    for (const [dx, dz] of [[2, 0], [0, 2], [-2, 0], [0, -2]]) {
      const cell = [Math.floor(x) + dx, Math.floor(feet) - 1, Math.floor(z) + dz];
      const block = game.block(...cell);
      if (!block || game.block(cell[0], cell[1] + 1, cell[2])) continue;
      game.aimAt(...cell);
      const hit = game.heightTarget().hit;
      if (hit && (hit[0] !== Math.floor(x) || hit[2] !== Math.floor(z))) return { cell: hit, block: game.block(...hit) };
    }
    return null;
  });
  assert.ok(edit, 'No safe crown edit target was found');
  await wait(cell => document.querySelector('#scene').dataset.targetBlock === cell.join(','), edit.cell);
  await page.locator('#dig').click();
  await wait(cell => window.__mythwroughtTest.block(...cell) === 0, edit.cell);
  console.log('mined', JSON.stringify(edit));
  await menu();
  await advanced();
  await page.locator('#save').click();
  await page.locator('#runAudit').click();
  await wait(() => document.querySelector('#auditReport').value.includes('VEILREACH FLIGHT CAPTURE'));
  const audit = await page.locator('#auditReport').inputValue();
  report.build = await page.locator('meta[name="mythwrought-release"]').getAttribute('content');
  report.flightCapture = JSON.parse(audit.split('\nVEILREACH FLIGHT CAPTURE · FOREGROUND SUBMITTED FRAMES\n').at(-1));
  assert.equal(report.flightCapture.renderer, 'resident-chunks');
  assert.ok(report.flightCapture.framesWithVisibleUpper > 0 && report.flightCapture.uploadedUpperBytes > 0);
  assert.equal(report.flightCapture.contextLosses, 0);
  const readSaves = () => page.evaluate(async ({ oldKey, key, journal }) => {
    const { mountainV8Storage } = await import('/src/manual-biomes/mountain-v8-isolated-storage.mjs');
    const isolated = mountainV8Storage(localStorage);
    const active = isolated.getItem(key) !== null ? isolated : localStorage;
    return [localStorage.getItem(oldKey), active.getItem(key), active.getItem(journal)];
  }, { oldKey, key: worldSlotKey(seed), journal: worldSlotKey(seed) + SAVE_JOURNAL_SUFFIX });
  const prior = await readSaves();
  assert.equal(prior[0], oldSave);
  assert.ok(prior[1]?.includes(JSON.stringify([...edit.cell, 0])));
  assert.equal(JSON.parse(prior[2]).raw, prior[1]);
  await context.setOffline(true);
  const response = await page.reload({ waitUntil: 'domcontentloaded' });
  assert.ok(response.fromServiceWorker());
  await wait(expected => window.__mythwroughtTest?.fourBiomeProfile()?.generator === expected, generator);
  assert.deepEqual(await readSaves(), prior);
  assert.equal(await page.evaluate(cell => window.__mythwroughtTest.block(...cell), edit.cell), 0);
  console.log('offline reopen recovered primary, journal and historical save');
  assert.deepEqual(report.errors, []);
  report.offline = { edit, exactPrimaryAndJournal: true, historicalSlotExact: true };
  report.pass = true;
} finally {
  await writeFile(join(output, 'report.json'), JSON.stringify(report, null, 2) + '\n');
  await browser.close();
}
