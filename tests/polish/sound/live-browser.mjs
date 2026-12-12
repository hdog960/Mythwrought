import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { chromium } from 'playwright';

const app = process.env.MYTHWROUGHT_SOUND_URL ?? 'http://127.0.0.1:4173/?production-ui=1';
const particles = process.argv.includes('--particles');
const landings = process.argv.includes('--landings');
const gait = process.argv.includes('--gait');
assert.ok(!landings || particles, 'Landing rehearsal requires the native particle probe');
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_EXECUTABLE_PATH || undefined,
  args: ['--enable-webgl', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
try {
  const context = await browser.newContext({ viewport: { width: 932, height: 430 }, isMobile: true, hasTouch: true });
  const page = await context.newPage(), errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const key = 'mythwrought-v002-world-179';
  const initial = { schema: 1, seed: 179, edits: [[16, 18, 0, 5], [16, 18, 1, 4], [17, 18, 0, 4]] };

  await page.addInitScript(({ key, initial, particles, gait }) => {
    if (!localStorage.getItem(key)) {
      localStorage.setItem(key, JSON.stringify(initial));
      localStorage.setItem('mythwrought-v002-selected-seed', '179');
    }
    const NativeContext = window.AudioContext;
    window.soundProbe = { contexts: [], events: [], capture: [], particleDraws: [] };
    window.AudioContext = class extends NativeContext {
      constructor(...args) {
        super(...args);
        window.soundProbe.contexts.push(this);
      }
    };
    const audioStart = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...args) {
      const result = audioStart.apply(this, args);
      window.soundProbe.events.push({ raw: localStorage.getItem(key), duration: this.buffer.duration,
        ...(gait ? { pose: window.__mythwroughtTest.m5ObservedPose() } : {}) });
      return result;
    };
    const capture = HTMLCanvasElement.prototype.captureStream;
    HTMLCanvasElement.prototype.captureStream = function (fps) {
      const stream = capture.call(this, fps);
      if (this.id === 'scene') window.soundProbe.capture.push({
        fps, audioTracks: stream.getAudioTracks().length, videoTracks: stream.getVideoTracks().length,
        dimensions: [this.width, this.height],
      });
      return stream;
    };
    if (particles) {
      const programTypes = new WeakMap();
      const draw = WebGL2RenderingContext.prototype.drawArraysInstanced;
      WebGL2RenderingContext.prototype.drawArraysInstanced = function (mode, first, count, instances) {
        const result = draw.call(this, mode, first, count, instances);
        if (count !== 6) return result;
        const program = this.getParameter(this.CURRENT_PROGRAM);
        if (!program) return result;
        if (!programTypes.has(program)) {
          const shaders = this.getAttachedShaders(program);
          programTypes.set(program, shaders.some(shader => this.getShaderSource(shader).includes('aDiameter')));
        }
        if (programTypes.get(program))
          window.soundProbe.particleDraws.push({ instances, raw: localStorage.getItem(key) });
        return result;
      };
    }
  }, { key, initial, particles, gait });

  const ready = () => page.waitForFunction(() => Number(document.querySelector('#scene')?.dataset.loadedChunks) >= 20,
    null, { timeout: 120000 });
  await page.goto(app, { waitUntil: 'domcontentloaded' });
  await ready();
  // This legacy seed uses an existing installation. Set up the same worker
  // explicitly because legacy worlds do not auto-register it on first visit.
  await page.evaluate(() => navigator.serviceWorker.register('./sw-m5.js', { scope: './', updateViaCache: 'none' }));
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller), null, { timeout: 120000 });
  await context.setOffline(true);
  assert.ok((await page.reload({ waitUntil: 'domcontentloaded' })).fromServiceWorker());
  await ready();
  const saved = () => page.evaluate(key => JSON.parse(localStorage.getItem(key)), key);
  const probe = () => page.evaluate(() => ({ events: window.soundProbe.events, capture: window.soundProbe.capture,
    particleDraws: window.soundProbe.particleDraws,
    contextStates: window.soundProbe.contexts.map(audio => audio.state) }));
  const waitFrames = count => page.evaluate(async count => {
    for (let frame = 0; frame < count; frame++) await new Promise(requestAnimationFrame);
  }, count);
  const waitParticle = (instances, edits) => page.waitForFunction(({ instances, edits }) =>
    window.soundProbe.particleDraws.some(row => row.instances === instances &&
      JSON.stringify(JSON.parse(row.raw).edits) === JSON.stringify(edits)), { instances, edits });
  const aim = async (cell, playerX = 14.5) => {
    await page.evaluate(({ cell, playerX }) => {
      window.__mythwroughtTest.teleport(playerX, .5);
      window.__mythwroughtTest.aimAt(...cell);
    }, { cell, playerX });
    await page.waitForFunction(key => document.querySelector('#scene').dataset.targetBlock === key, cell.join(','));
  };
  const waitEdits = rows => page.waitForFunction(({ key, rows }) =>
    JSON.stringify(JSON.parse(localStorage.getItem(key)).edits) === JSON.stringify(rows), { key, rows });
  const openSettings = async () => {
    await page.locator('#menu').tap();
    await page.locator('#advancedMenu > summary').tap();
  };
  const closeSettings = () => page.locator('#closeHelp').tap();
  const armAudio = async () => {
    await page.locator('#scene').focus();
    await page.keyboard.press('ArrowLeft');
    await page.waitForFunction(() => window.soundProbe.contexts[0]?.state === 'running');
  };
  const mute = page.getByRole('checkbox', { name: 'Sound effects' });
  const rec = page.getByRole('button', { name: /^Record 20 seconds of gameplay$/ });
  assert.equal(await rec.count(), 1);
  assert.equal((await probe()).contextStates.length, 0);
  assert.deepEqual(await saved(), initial);
  console.error('Verify trusted audio and the first stored Mine edit');
  await armAudio();
  await aim([16, 18, 0]);
  await page.locator('#dig').tap();
  const mined = [[16, 18, 1, 4], [17, 18, 0, 4]];
  await waitEdits(mined);
  await page.waitForFunction(() => window.soundProbe.events.length === 1);
  assert.deepEqual(JSON.parse((await probe()).events[0].raw).edits, mined);
  if (particles) {
    await waitParticle(12, mined);
    await waitFrames(70);
  }

  const drawCountBeforeDenial = (await probe()).particleDraws.length;
  await page.evaluate(() => window.__mythwroughtTest.aimAt(16, 128, 0));
  await page.waitForFunction(() => !document.querySelector('#scene').dataset.targetBlock);
  await page.locator('#dig').tap();
  assert.deepEqual((await saved()).edits, mined);
  assert.equal((await probe()).events.length, 1);
  if (particles) {
    await waitFrames(4);
    assert.equal((await probe()).particleDraws.length, drawCountBeforeDenial);
  }

  console.error('Verify mute leaves the accepted Mine edit silent');
  await openSettings();
  await mute.uncheck();
  if (particles) {
    assert.ok(await page.getByRole('checkbox', { name: 'Particles', exact: true }).isChecked());
    await page.emulateMedia({ reducedMotion: 'reduce' });
  }
  await closeSettings();
  await aim([16, 18, 1]);
  await page.locator('#dig').tap();
  const mutedMine = [[17, 18, 0, 4]];
  await waitEdits(mutedMine);
  assert.equal((await probe()).events.length, 1);
  if (particles) {
    await waitFrames(4);
    assert.equal((await probe()).particleDraws.length, drawCountBeforeDenial);
  }

  console.error('Verify persisted Place sound during actual gameplay capture');
  await openSettings();
  await mute.check();
  if (particles) await page.emulateMedia({ reducedMotion: 'no-preference' });
  await closeSettings();
  await armAudio();
  await aim([17, 18, 0], 15.5);
  await rec.click();
  await page.getByRole('button', { name: /^Stop gameplay recording/ }).waitFor();
  await page.locator('#place').tap();
  await page.waitForFunction(() => window.soundProbe.events.length === 2);
  const after = await saved();
  assert.deepEqual(after.edits, [[17, 17, 0, 3], ...mutedMine]);
  if (particles) await waitParticle(5, after.edits);
  const playing = await probe();
  assert.deepEqual(JSON.parse(playing.events[1].raw), after);
  assert.deepEqual(playing.contextStates, ['running']);
  assert.equal(playing.capture.length, 1);
  assert.equal(playing.capture[0].fps, 24);
  assert.equal(playing.capture[0].audioTracks, 0);
  assert.equal(playing.capture[0].videoTracks, 1);

  await waitFrames(4);
  await page.getByRole('button', { name: /^Stop gameplay recording/ }).click();
  await page.waitForFunction(() => document.querySelector('#capturePreview')?.videoWidth > 0);
  assert.ok(await page.locator('#captureSave').getAttribute('href'));
  assert.ok((await page.reload({ waitUntil: 'domcontentloaded' })).fromServiceWorker());
  await ready();
  assert.deepEqual(await saved(), after);
  assert.equal(await rec.count(), 1);
  assert.equal((await probe()).contextStates.length, 0);
  let particleRecovery;
  let landingReplay;
  let gaitReplay;
  if (particles) {
    console.error('Verify the native particle renderer after real WebGL context recovery');
    await page.evaluate(async () => {
      const canvas = document.querySelector('#scene');
      const gl = canvas.getContext('webgl2');
      const extension = gl.getExtension('WEBGL_lose_context');
      const lost = new Promise(resolve => canvas.addEventListener('webglcontextlost', resolve, { once: true }));
      extension.loseContext();
      await lost;
      const restored = new Promise(resolve => canvas.addEventListener('webglcontextrestored', resolve, { once: true }));
      setTimeout(() => extension.restoreContext(), 120);
      await restored;
    });
    await ready();
    particleRecovery = await page.evaluate(() => window.__mythwroughtTest.snapshot().graphics);
    assert.deepEqual(particleRecovery, { lost: false, lossCount: 1, restoredCount: 1, shaderReady: true });
    assert.deepEqual(await saved(), after);
    assert.deepEqual((await probe()).particleDraws, []);
    await aim([17, 17, 0], 15.5);
    await page.locator('#dig').tap();
    await waitEdits(mutedMine);
    await waitParticle(12, mutedMine);
    if (landings) {
      console.error('Verify touch jumps and resident landings use the original particle pool');
      await page.evaluate(() => window.__mythwroughtTest.teleport(14.5, .5));
      await waitFrames(70);
      const jump = async () => {
        const prior = await page.locator('#scene').getAttribute('data-landings');
        await page.locator('#jump').tap();
        await page.waitForFunction(() => document.querySelector('#scene').dataset.playerGrounded === 'false');
        await page.waitForFunction(prior => {
          const state = document.querySelector('#scene').dataset;
          return state.playerGrounded === 'true' && Number(state.landings) === Number(prior ?? 0) + 1;
        }, prior);
      };
      const before = (await probe()).particleDraws.length;
      await jump();
      await waitParticle(8, mutedMine);
      assert.ok((await probe()).particleDraws.slice(before).some(row => row.instances === 8));
      await waitFrames(70);

      await openSettings();
      const control = page.getByRole('checkbox', { name: 'Particles', exact: true });
      await control.uncheck();
      await closeSettings();
      const disabledDraws = (await probe()).particleDraws.length;
      await jump();
      await waitFrames(4);
      assert.equal((await probe()).particleDraws.length, disabledDraws);
      assert.deepEqual((await saved()).edits, mutedMine);
      landingReplay = { touchJumps: 2, activeInstances: 8, disabledDraws: 0, editBytesPreserved: true };
    }
  }
  if (gait) {
    console.error('Verify native footsteps at the original grounded cadence and silent muted movement');
    const cdp = await context.newCDPSession(page);
    const pad = await page.locator('#movePad').boundingBox();
    assert.ok(pad, 'The native movement pad must be visible');
    const thumb = { id: 1, x: pad.x + pad.width / 2, y: pad.y + pad.height / 2 };
    const walkStart = () => page.evaluate(() => {
      const game = window.__mythwroughtTest;
      game.teleport(.5, .5);
      game.aimAt(15, 12, 0);
      return game.m5ObservedPose();
    });
    const walk = async () => {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [thumb] });
      try {
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove',
          touchPoints: [{ ...thumb, y: thumb.y - pad.height * .4 }] });
        await page.waitForFunction(() => window.__mythwroughtTest.m5ObservedPose().x >= 2.22);
      } finally {
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      }
      await waitFrames(20);
      return page.evaluate(() => window.__mythwroughtTest.m5ObservedPose());
    };
    await armAudio();
    const before = (await probe()).events.length;
    const beforeGait = await saved();
    const start = await walkStart();
    const activePose = await walk();
    const steps = (await probe()).events.slice(before);
    assert.equal(steps.length, 2);
    assert.ok(steps.every(step => step.pose.onGround && JSON.stringify(JSON.parse(step.raw)) === JSON.stringify(beforeGait)));
    const intervals = [steps[0].pose.x - start.x, steps[1].pose.x - steps[0].pose.x];
    assert.ok(intervals.every(distance => distance >= .66 && distance <= .98));
    await openSettings();
    await mute.uncheck();
    await closeSettings();
    await walkStart();
    const mutedPose = await walk();
    assert.equal((await probe()).events.length, before + steps.length);
    assert.deepEqual(await saved(), beforeGait);
    gaitReplay = { touchMovement: true, intervals, durations: steps.map(step => step.duration), activeDistance: activePose.x - start.x,
      mutedDistance: mutedPose.x - start.x, mutedFootsteps: 0, saveBytesPreserved: true };
  }
  assert.deepEqual(errors, []);
  console.log(JSON.stringify({
    release: await page.locator('meta[data-mw-release]').getAttribute('data-mw-release'),
    chromium: browser.version(), persistedEvents: playing.events.map(entry => entry.duration),
    storedWorldSha256: createHash('sha256').update(JSON.stringify(after)).digest('hex'),
    saveAfterReloadExact: true, trustedAudioContexts: playing.contextStates.length,
    rejectedEditSilent: true, mutedEditSilent: true, recorder: playing.capture[0],
    ...(particles ? {
      particleInstances: [...new Set(playing.particleDraws.map(entry => entry.instances))],
      rejectedEditNoParticles: true, reducedMotionSuppressesParticles: true, particleRecovery,
    } : {}),
    ...(landings ? { landingReplay } : {}),
    ...(gait ? { gaitReplay } : {}),
  }, null, 2));
} finally {
  await browser.close();
}
