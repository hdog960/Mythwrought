import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { chromium } from 'playwright';
import { buildAmbienceLoop } from '../../src/polish/ambience/loops.mjs';

function pcmFingerprint(samples) {
  const words = new Uint32Array(samples.buffer, samples.byteOffset, samples.length);
  let hash = 2166136261;
  for (const word of words) hash = Math.imul(hash ^ word, 16777619);
  return hash >>> 0;
}

const loop = Object.fromEntries(['plains', 'desert', 'cave'].map(kind => [kind, pcmFingerprint(buildAmbienceLoop(kind))]));
const app = process.env.MYTHWROUGHT_AMBIENCE_URL ?? 'http://127.0.0.1:4173/?production-ui=1';
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_EXECUTABLE_PATH || undefined,
  args: ['--enable-webgl', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
try {
  const context = await browser.newContext({ viewport: { width: 932, height: 430 }, isMobile: true, hasTouch: true });
  const page = await context.newPage(), errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.addInitScript(({ fingerprint }) => {
    const hashPcm = Function('return (' + fingerprint + ')')();
    const random = crypto.getRandomValues.bind(crypto);
    crypto.getRandomValues = array => {
      if (array instanceof Int32Array && array.length === 1) {
        array[0] = 180;
        return array;
      }
      return random(array);
    };
    const probe = window.ambienceProbe = { contexts: [], starts: [], active: new Map(), peak: 0 };
    const NativeContext = window.AudioContext;
    window.AudioContext = class extends NativeContext {
      constructor(...args) {
        super(...args);
        probe.contexts.push(this);
      }
    };
    const start = AudioBufferSourceNode.prototype.start, stop = AudioBufferSourceNode.prototype.stop;
    AudioBufferSourceNode.prototype.start = function (...args) {
      const result = start.apply(this, args);
      if (this.loop) {
        const pcm = hashPcm(this.buffer.getChannelData(0));
        probe.starts.push(pcm);
        probe.active.set(this, pcm);
        probe.peak = Math.max(probe.peak, probe.active.size);
      }
      return result;
    };
    AudioBufferSourceNode.prototype.stop = function (...args) {
      const result = stop.apply(this, args);
      probe.active.delete(this);
      return result;
    };
  }, { fingerprint: pcmFingerprint.toString() });

  const ready = () => page.waitForFunction(() => Number(document.querySelector('#scene')?.dataset.loadedChunks) >= 20,
    null, { timeout: 120000 });
  const status = () => page.evaluate(() => {
    const { contexts, starts, active, peak } = window.ambienceProbe;
    return { contexts: contexts.map(audio => audio.state), starts, active: [...active.values()], peak };
  });
  const only = kind => page.waitForFunction(value => {
    const active = [...window.ambienceProbe.active.values()];
    return active.length === 1 && active[0] === value;
  }, loop[kind], { timeout: 120000 });
  const arm = async () => {
    await page.locator('#scene').focus();
    await page.keyboard.press('ArrowLeft');
    await page.waitForFunction(() => window.ambienceProbe.contexts[0]?.state === 'running');
  };
  const openMenu = async () => {
    await page.locator('#menu').tap();
    await page.locator('#advancedMenu > summary').tap();
  };
  const closeMenu = () => page.locator('#closeHelp').tap();
  const savedWorld = () => page.evaluate(async () => {
    const { mountainV8Storage } = await import(new URL('./src/manual-biomes/mountain-v8-isolated-storage.mjs', location.href));
    const storage = mountainV8Storage(localStorage), key = 'mythwrought-v002-world-180';
    return [storage.getItem(key), storage.getItem(key + '-four-biomes-profile-v1')];
  });

  await page.goto(app, { waitUntil: 'domcontentloaded' });
  await ready();
  await openMenu();
  await page.locator('#save').tap();
  await closeMenu();
  const saved = await savedWorld();
  assert.ok(saved.every(Boolean));
  assert.equal(await page.evaluate(() => window.__mythwroughtTest.fourBiomeProfile().seed), 180);
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller), null, { timeout: 120000 });
  await context.setOffline(true);
  assert.ok((await page.reload({ waitUntil: 'domcontentloaded' })).fromServiceWorker());
  await ready();
  assert.deepEqual(await status(), { contexts: [], starts: [], active: [], peak: 0 });

  console.error('Verify original plains, desert and cave loops on the installed native audio route');
  await arm();
  await only('plains');
  await page.evaluate(() => window.__mythwroughtTest.teleport(512.5, .5));
  await only('desert');
  const cavePose = await page.evaluate(() => window.__mythwroughtTest.teleportCave(150, -31, 128));
  assert.deepEqual(cavePose, { x: 150.5, feet: -30.99, z: 128.5 });
  await only('cave');
  const journey = await status();
  assert.equal(journey.contexts.length, 1);
  assert.ok(journey.peak <= 2);
  assert.ok(Object.values(loop).every(pcm => journey.starts.includes(pcm)));

  console.error('Verify menu suspension, independent mute and trusted rearming');
  await openMenu();
  await page.waitForFunction(() => window.ambienceProbe.contexts[0]?.state === 'suspended');
  assert.deepEqual((await status()).active, []);
  const ambient = page.getByRole('checkbox', { name: 'Ambient sound' });
  const effects = page.getByRole('checkbox', { name: 'Sound effects' });
  await ambient.uncheck();
  assert.ok(await effects.isChecked());
  await closeMenu();
  assert.deepEqual((await status()).contexts, ['suspended']);
  await arm();
  await page.evaluate(() => new Promise(resolve => {
    let frames = 30;
    const tick = () => --frames ? requestAnimationFrame(tick) : resolve();
    requestAnimationFrame(tick);
  }));
  assert.deepEqual((await status()).starts, journey.starts);
  await openMenu();
  await effects.uncheck();
  await ambient.check();
  await closeMenu();
  assert.deepEqual((await status()).active, []);
  await arm();
  await only('cave');
  assert.equal((await status()).contexts.length, 1);
  assert.equal(await page.getByRole('button', { name: /^Record 30 seconds of gameplay$/ }).count(), 1);
  assert.deepEqual(await savedWorld(), saved);
  assert.deepEqual(errors, []);
  console.log(JSON.stringify({
    release: await page.locator('meta[data-mw-release]').getAttribute('data-mw-release'),
    chromium: browser.version(), loopFingerprints: loop, initialJourney: journey,
    cavePose, menuSuspended: true, ambientMuteSilentWithEffectsEnabled: true,
    ambientRearmedWithEffectsMuted: true, saveBytesPreserved: true,
    saveSha256: createHash('sha256').update(saved[0]).digest('hex'),
  }, null, 2));
} finally {
  await browser.close();
}
