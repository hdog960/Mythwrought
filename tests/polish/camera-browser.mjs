import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { chromium } from 'playwright';
import { forwardVector } from '../../src/camera.mjs';
import { VoxelWorld, raycast } from '../../src/voxel.mjs';

const app = process.env.MYTHWROUGHT_CAMERA_URL ?? 'http://127.0.0.1:4173/?production-ui=1';
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_EXECUTABLE_PATH || undefined,
  args: ['--enable-webgl', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
try {
  const context = await browser.newContext({ viewport: { width: 932, height: 430 }, isMobile: true,
    hasTouch: true, reducedMotion: 'no-preference' });
  const page = await context.newPage(), errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const seed = 179, key = 'mythwrought-v002-world-179';
  const save = JSON.stringify({ schema: 1, seed, edits: [[16, 18, 0, 5]] });
  await page.addInitScript(({ key, save, seed }) => {
    if (!localStorage.getItem(key)) {
      localStorage.setItem(key, save);
      localStorage.setItem('mythwrought-v002-selected-seed', String(seed));
    }
    const probe = window.cameraProbe = { enabled: false, frames: [] };
    const locations = new WeakMap(), terrain = new WeakSet();
    const api = WebGL2RenderingContext.prototype;
    const locate = api.getUniformLocation, writeScalar = api.uniform1f, writeVector = api.uniform3fv;
    api.getUniformLocation = function (program, name) {
      const location = locate.call(this, program, name);
      if (location) locations.set(location, { program, name });
      if (name === 'uArtQuality') terrain.add(program);
      return location;
    };
    api.uniform1f = function (location, value) {
      const result = writeScalar.call(this, location, value);
      if (!probe.enabled) return result;
      const definition = locations.get(location);
      if (definition?.name === 'uPitch') {
        const pose = window.__mythwroughtTest.m5ObservedPose();
        probe.current = { skyPitch: value, pose, view: [], terrainTan: null };
        probe.frames.push(probe.current);
      }
      if (definition?.name === 'uTan' && probe.current && terrain.has(definition.program))
        probe.current.terrainTan = value;
      return result;
    };
    api.uniform3fv = function (location, values, ...args) {
      const result = writeVector.call(this, location, values, ...args);
      const definition = locations.get(location);
      if (probe.enabled && probe.current && definition?.name === 'uForward')
        probe.current.view.push({ terrain: terrain.has(definition.program), forward: Array.from(values) });
      return result;
    };
  }, { key, save, seed });

  const ready = () => page.waitForFunction(() => Number(document.querySelector('#scene')?.dataset.loadedChunks) >= 20,
    null, { timeout: 120000 });
  await page.goto(app, { waitUntil: 'domcontentloaded' });
  await ready();
  await page.evaluate(() => navigator.serviceWorker.register('./sw-m5.js', { scope: './', updateViaCache: 'none' }));
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller), null, { timeout: 120000 });
  await context.setOffline(true);
  assert.ok((await page.reload({ waitUntil: 'domcontentloaded' })).fromServiceWorker());
  await ready();

  const openMenu = async () => {
    await page.locator('#menu').tap();
    await page.locator('#advancedMenu > summary').tap();
  };
  const closeMenu = () => page.locator('#closeHelp').tap();
  const mode = page.getByRole('checkbox', { name: 'Camera motion', exact: true });
  await openMenu();
  assert.equal(await mode.isChecked(), false);
  await closeMenu();
  const pad = await page.locator('#movePad').boundingBox();
  assert.ok(pad);
  const thumb = { id: 1, x: pad.x + pad.width / 2, y: pad.y + pad.height / 2 };
  const cdp = await context.newCDPSession(page);
  const originalTan = await page.evaluate(() => Math.tan(72 * Math.PI / 360));

  const walk = async () => {
    await page.evaluate(() => {
      const game = window.__mythwroughtTest;
      game.teleport(.5, .5);
      game.aimAt(15, 12, 0);
    });
    const pitch = Math.atan2(12.5 - (12 + 1.55), 15);
    await page.waitForFunction(expected =>
      Math.abs(Number(document.querySelector('#scene').dataset.cameraPitch) - expected) < 1e-8, pitch);
    await page.evaluate(() => { window.cameraProbe.frames = []; window.cameraProbe.enabled = true; });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [thumb] });
    try {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove',
        touchPoints: [{ ...thumb, y: thumb.y - pad.height * .4 }] });
      await page.waitForFunction(() => window.__mythwroughtTest.m5ObservedPose().x >= 2.4);
    } finally {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    }
    const frames = await page.evaluate(() => {
      window.cameraProbe.enabled = false;
      return window.cameraProbe.frames;
    });
    assert.ok(frames.length >= 8);
    const world = new VoxelWorld(seed);
    for (const edit of JSON.parse(save).edits) world.set(...edit);
    const targetCells = hit => [hit?.hit ?? null, hit?.adjacent ?? null];
    for (const frame of frames) {
      assert.equal(frame.terrainTan, originalTan);
      assert.ok(frame.view.some(row => row.terrain));
      for (const row of frame.view)
        assert.ok(Math.abs(row.forward[1] - Math.sin(frame.skyPitch)) < 1e-7);
      const { pose } = frame, origin = [pose.x, pose.feet + 1.55, pose.z];
      assert.deepEqual(targetCells(raycast(world, origin, forwardVector(pose.yaw, pitch), 6)),
        targetCells(raycast(world, origin, forwardVector(pose.yaw, frame.skyPitch), 6)));
    }
    const canonicalPitch = Number(await page.locator('#scene').getAttribute('data-camera-pitch'));
    assert.ok(Math.abs(canonicalPitch - pitch) < 1e-8);
    return { comparedFrames: frames.length, uniforms: frames.reduce((sum, frame) => sum + frame.view.length, 0),
      maxOffset: Math.max(...frames.map(frame => Math.abs(frame.skyPitch - pitch))) };
  };

  console.error('Verify default, opted-in and reduced-motion views on the actual WebGL2 programs');
  const disabled = await walk();
  assert.ok(disabled.maxOffset < 1e-8);
  await openMenu();
  await mode.check();
  await closeMenu();
  const enabled = await walk();
  assert.ok(enabled.maxOffset >= .0001 && enabled.maxOffset <= Math.PI / 360);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const reduced = await walk();
  assert.ok(reduced.maxOffset < 1e-8);
  assert.equal(await page.evaluate(key => localStorage.getItem(key), key), save);
  assert.equal(await page.getByRole('button', { name: /^Record 30 seconds of gameplay$/ }).count(), 1);
  assert.deepEqual(errors, []);
  console.log(JSON.stringify({
    release: await page.locator('meta[data-mw-release]').getAttribute('data-mw-release'),
    chromium: browser.version(), touchMovement: true, disabled, enabled, reduced,
    authoritativeRayParity: true, fieldOfView: 72, saveSha256: createHash('sha256').update(save).digest('hex'),
  }, null, 2));
} finally {
  await browser.close();
}
