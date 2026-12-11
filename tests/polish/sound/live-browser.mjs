import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { chromium } from 'playwright';

const app = process.env.MYTHWROUGHT_SOUND_URL ?? 'http://127.0.0.1:4173/?production-ui=1';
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

  await page.addInitScript(({ key, initial }) => {
    if (!localStorage.getItem(key)) {
      localStorage.setItem(key, JSON.stringify(initial));
      localStorage.setItem('mythwrought-v002-selected-seed', '179');
    }
    const NativeContext = window.AudioContext;
    window.soundProbe = { contexts: [], events: [], capture: [] };
    window.AudioContext = class extends NativeContext {
      constructor(...args) {
        super(...args);
        window.soundProbe.contexts.push(this);
      }
    };
    const audioStart = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...args) {
      const result = audioStart.apply(this, args);
      window.soundProbe.events.push({ raw: localStorage.getItem(key), duration: this.buffer.duration });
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
  }, { key, initial });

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
    contextStates: window.soundProbe.contexts.map(audio => audio.state) }));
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
  const rec = page.getByRole('button', { name: /^Record 30 seconds of gameplay$/ });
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

  await page.evaluate(() => window.__mythwroughtTest.aimAt(16, 128, 0));
  await page.waitForFunction(() => !document.querySelector('#scene').dataset.targetBlock);
  await page.locator('#dig').tap();
  assert.deepEqual((await saved()).edits, mined);
  assert.equal((await probe()).events.length, 1);

  console.error('Verify mute leaves the accepted Mine edit silent');
  await openSettings();
  await mute.uncheck();
  await closeSettings();
  await aim([16, 18, 1]);
  await page.locator('#dig').tap();
  const mutedMine = [[17, 18, 0, 4]];
  await waitEdits(mutedMine);
  assert.equal((await probe()).events.length, 1);

  console.error('Verify persisted Place sound during actual gameplay capture');
  await openSettings();
  await mute.check();
  await closeSettings();
  await armAudio();
  await aim([17, 18, 0], 15.5);
  await rec.click();
  await page.getByRole('button', { name: /^Stop gameplay recording/ }).waitFor();
  await page.locator('#place').tap();
  await page.waitForFunction(() => window.soundProbe.events.length === 2);
  const after = await saved();
  assert.deepEqual(after.edits, [[17, 17, 0, 3], ...mutedMine]);
  const playing = await probe();
  assert.deepEqual(JSON.parse(playing.events[1].raw), after);
  assert.deepEqual(playing.contextStates, ['running']);
  assert.equal(playing.capture.length, 1);
  assert.equal(playing.capture[0].fps, 24);
  assert.equal(playing.capture[0].audioTracks, 0);
  assert.equal(playing.capture[0].videoTracks, 1);

  await page.evaluate(async () => {
    for (let frame = 0; frame < 4; frame++) await new Promise(requestAnimationFrame);
  });
  await page.getByRole('button', { name: /^Stop gameplay recording/ }).click();
  await page.waitForFunction(() => document.querySelector('#capturePreview')?.videoWidth > 0);
  assert.ok(await page.locator('#captureSave').getAttribute('href'));
  assert.ok((await page.reload({ waitUntil: 'domcontentloaded' })).fromServiceWorker());
  await ready();
  assert.deepEqual(await saved(), after);
  assert.equal(await rec.count(), 1);
  assert.equal((await probe()).contextStates.length, 0);
  assert.deepEqual(errors, []);
  console.log(JSON.stringify({
    release: await page.locator('meta[data-mw-release]').getAttribute('data-mw-release'),
    chromium: browser.version(), persistedEvents: playing.events.map(entry => entry.duration),
    storedWorldSha256: createHash('sha256').update(JSON.stringify(after)).digest('hex'),
    saveAfterReloadExact: true, trustedAudioContexts: playing.contextStates.length,
    rejectedEditSilent: true, mutedEditSilent: true, recorder: playing.capture[0],
  }, null, 2));
} finally {
  await browser.close();
}
