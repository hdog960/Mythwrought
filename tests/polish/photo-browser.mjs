import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import { PNG } from 'pngjs';

const app = process.env.MYTHWROUGHT_PHOTO_URL ?? 'http://127.0.0.1:4173/?production-ui=1';
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_EXECUTABLE_PATH || undefined,
  args: ['--enable-webgl', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
try {
  const context = await browser.newContext({ viewport: { width: 932, height: 430 }, isMobile: true,
    hasTouch: true, acceptDownloads: true });
  const page = await context.newPage(), errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const seed = 179, key = 'mythwrought-v002-world-179';
  const save = JSON.stringify({ schema: 1, seed, edits: [[16, 18, 0, 5]] });
  await page.addInitScript(({ key, save, seed }) => {
    if (!localStorage.getItem(key)) {
      localStorage.setItem(key, save);
      localStorage.setItem('mythwrought-v002-selected-seed', String(seed));
    }
    const probe = window.photoProbe = { created: [], revoked: [], video: [], encodes: [] };
    const create = URL.createObjectURL, revoke = URL.revokeObjectURL;
    URL.createObjectURL = function (blob) {
      const url = create.call(this, blob);
      if (blob instanceof Blob) probe.created.push({ url, type: blob.type, bytes: blob.size });
      return url;
    };
    URL.revokeObjectURL = function (url) {
      probe.revoked.push(url);
      return revoke.call(this, url);
    };
    const capture = HTMLCanvasElement.prototype.captureStream, encode = HTMLCanvasElement.prototype.toBlob;
    HTMLCanvasElement.prototype.captureStream = function (fps) {
      const stream = capture.call(this, fps);
      if (this.id === 'scene') probe.video.push({ fps, audio: stream.getAudioTracks().length,
        video: stream.getVideoTracks().length });
      return stream;
    };
    HTMLCanvasElement.prototype.toBlob = function (callback, mime, ...args) {
      if (this.id === 'scene') probe.encodes.push({ mime, dimensions: [this.width, this.height],
        frame: document.querySelector('#scene').dataset.renderedFrames ?? null });
      return encode.call(this, callback, mime, ...args);
    };
  }, { key, save, seed });

  const ready = () => page.waitForFunction(() => Number(document.querySelector('#scene')?.dataset.loadedChunks) >= 20,
    null, { timeout: 120000 });
  const saved = () => page.evaluate(key => localStorage.getItem(key), key);
  const probe = () => page.evaluate(() => window.photoProbe);
  await page.goto(app, { waitUntil: 'domcontentloaded' });
  await ready();
  await page.evaluate(() => navigator.serviceWorker.register('./sw-m5.js', { scope: './', updateViaCache: 'none' }));
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller), null, { timeout: 120000 });
  await context.setOffline(true);
  assert.ok((await page.reload({ waitUntil: 'domcontentloaded' })).fromServiceWorker());
  await ready();
  assert.equal(await saved(), save);
  await page.evaluate(() => {
    const game = window.__mythwroughtTest;
    game.teleport(14.5, .5);
    game.aimAt(16, 10, 0);
  });

  const rec = page.getByRole('button', { name: /^Record 20 seconds of gameplay$/ });
  assert.equal(await rec.count(), 1);
  const openMenu = async () => {
    await page.locator('#menu').tap();
    await page.locator('#advancedMenu > summary').tap();
  };
  const root = page.locator('#worldPhotoControls');
  const enter = root.getByRole('button', { name: 'Photo mode', exact: true });
  const exit = root.getByRole('button', { name: 'Exit photo mode', exact: true });
  const snap = root.getByRole('button', { name: 'Capture photo', exact: true });
  const savePhoto = root.getByRole('button', { name: 'Save photo', exact: true });
  const preview = root.getByRole('img', { name: 'Captured game frame', exact: true });
  console.error('Verify actual installed Photo PNG and exact download');
  await openMenu();
  await enter.tap();
  await exit.waitFor();
  assert.equal(await root.locator('input[type=range]').isVisible(), false);
  await page.evaluate(() => document.querySelector('#captureToggle').click());
  assert.deepEqual((await probe()).video, []);
  await page.locator('#capturePanel').waitFor();
  await enter.waitFor();
  await page.locator('#captureClose').tap();
  await enter.tap();
  await exit.waitFor();
  const pose = () => page.evaluate(() => window.__mythwroughtTest.m5ObservedPose());
  const beforePhoto = await pose();
  await page.keyboard.down('w');
  await page.evaluate(async () => {
    for (let frame = 0; frame < 10; frame++) await new Promise(requestAnimationFrame);
  });
  await page.keyboard.up('w');
  assert.deepEqual(await pose(), beforePhoto);

  await snap.tap();
  await preview.waitFor();
  const dimensions = await preview.evaluate(async img => {
    await img.decode();
    return [img.naturalWidth, img.naturalHeight];
  });
  const first = await preview.getAttribute('src');
  assert.ok(first.startsWith('blob:'));
  const blobBytes = await page.evaluate(async url => [...new Uint8Array(await (await fetch(url)).arrayBuffer())], first);
  const downloadPromise = page.waitForEvent('download');
  await savePhoto.tap();
  const download = await downloadPromise;
  const downloaded = await readFile(await download.path());
  assert.equal(digest(downloaded), digest(Buffer.from(blobBytes)));
  assert.match(download.suggestedFilename(), /^mythwrought.*\.png$/i);
  const bitmap = PNG.sync.read(downloaded);
  assert.deepEqual([bitmap.width, bitmap.height], dimensions);
  const colors = new Set();
  for (let index = 0; index < bitmap.data.length; index += 4 * 17)
    colors.add(bitmap.data.readUInt32LE(index));
  assert.ok(colors.size >= 32);
  const firstCapture = (await probe()).encodes[0];
  assert.equal(firstCapture.mime, 'image/png');
  assert.deepEqual(firstCapture.dimensions, dimensions);

  await snap.tap();
  await page.waitForFunction(first => {
    const image = document.querySelector('#worldPhotoControls img');
    return image && !image.hidden && image.src && image.src !== first;
  }, first);
  const second = await preview.getAttribute('src');
  assert.ok((await probe()).revoked.includes(first));
  await page.setViewportSize({ width: 948, height: 430 });
  await enter.waitFor();
  assert.ok((await probe()).revoked.includes(second));
  assert.equal(await preview.count(), 0);

  console.error('Verify real context-loss release and subsequent video-only REC');
  await enter.tap();
  await exit.waitFor();
  await page.evaluate(async () => {
    const canvas = document.querySelector('#scene');
    const extension = canvas.getContext('webgl2').getExtension('WEBGL_lose_context');
    const lost = new Promise(resolve => canvas.addEventListener('webglcontextlost', resolve, { once: true }));
    extension.loseContext();
    await lost;
    const restored = new Promise(resolve => canvas.addEventListener('webglcontextrestored', resolve, { once: true }));
    setTimeout(() => extension.restoreContext(), 120);
    await restored;
  });
  await ready();
  await enter.waitFor();
  assert.ok((await page.evaluate(() => window.__mythwroughtTest.snapshot().graphics)).restoredCount >= 1);
  await page.locator('#closeHelp').tap();
  await rec.click();
  const stopping = page.getByRole('button', { name: /^Stop gameplay recording/ });
  await stopping.waitFor();
  await page.evaluate(async () => {
    for (let frame = 0; frame < 12; frame++) await new Promise(requestAnimationFrame);
  });
  await stopping.click();
  await page.waitForFunction(() => document.querySelector('#capturePreview')?.videoWidth > 0);
  assert.deepEqual((await probe()).video, [{ fps: 24, audio: 0, video: 1 }]);
  assert.equal(await saved(), save);
  assert.ok((await page.reload({ waitUntil: 'domcontentloaded' })).fromServiceWorker());
  await ready();
  assert.equal(await saved(), save);
  assert.equal(await rec.count(), 1);
  assert.deepEqual(errors, []);
  console.log(JSON.stringify({
    release: await page.locator('meta[data-mw-release]').getAttribute('data-mw-release'),
    chromium: browser.version(), png: { dimensions, bytes: downloaded.length, sampledColors: colors.size,
      sha256: digest(downloaded), verifiedDownload: true, sameFrameCanvas: firstCapture.dimensions },
    replacedUrlRevoked: true, resizeReleased: true, contextLossReleased: true,
    gameplayPosePreserved: true, recorderExcludedDuringPhoto: true,
    recorderAfterPhoto: { fps: 24, audio: 0, video: 1 }, saveSha256: digest(save),
    coldOfflineSaveExact: true,
  }, null, 2));
} finally {
  await browser.close();
}
