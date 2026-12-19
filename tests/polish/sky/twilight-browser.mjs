import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { sampleSkyAtmosphere } from '../../../src/sky-atmosphere.mjs';
import { sampleS4Sky } from '../../../src/sky-stars.mjs';
import { composeTwilightStars } from '../../../src/polish/sky/twilight-stars.mjs';
import { SKY_DAY_MS } from '../../../src/world-clock.mjs';

const { chromium } = createRequire(import.meta.url)('playwright');
const app = process.env.MYTHWROUGHT_TWILIGHT_URL ?? 'http://127.0.0.1:4173/?production-ui=1';
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_EXECUTABLE_PATH || undefined,
  args: ['--enable-webgl', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
});
const seed = 179, key = 'mythwrought-v002-world-179';
const save = JSON.stringify({ schema: 1, seed, edits: [[16, 18, 0, 5]] });
const near = (actual, expected) => Array.isArray(expected)
  ? expected.forEach((value, index) => near(actual[index], value))
  : assert.ok(Math.abs(actual - expected) < .00001, `${actual} differs from ${expected}`);

try {
  const context = await browser.newContext({ viewport: { width: 932, height: 430 } });
  const page = await context.newPage(), errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.addInitScript(({ key, seed, save, dawn }) => {
    if (!localStorage.getItem(key)) {
      localStorage.setItem(key, save);
      localStorage.setItem('mythwrought-v002-selected-seed', String(seed));
    }
    const clock = 'mythwrought-sky-s1-clock-' + seed;
    localStorage.setItem(clock, JSON.stringify({ version: 1, seed, anchorPhaseMs: dawn, wallAnchorMs: Date.now() }));

    let sky, terrain, fallback, reject;
    const gl = WebGL2RenderingContext.prototype;
    const location = gl.getUniformLocation, shaderSource = gl.shaderSource;
    gl.getUniformLocation = function (program, name) {
      if (this.canvas.id === 'scene') {
        if (name === 'uStarVisibility') sky = program;
        if (name === 'uSkyLight') terrain = program;
      }
      return location.call(this, program, name);
    };
    gl.shaderSource = function (shader, source) {
      if (this.canvas.id === 'scene' && reject && source.includes('uniform float uStarVisibility,uTwinkleAngle,uTwinkleAmplitude;')) {
        fallback = true;
        source = source.replace('out vec4 outColor;', 'invalid Twilight fragment;');
      }
      return shaderSource.call(this, shader, source);
    };
    window.rejectTwilight = () => { reject = true; };
    window.sampleSkyDraw = () => {
      const canvas = document.querySelector('#scene');
      const context = canvas?.getContext('webgl2');
      if (!context || !sky || !terrain || !context.isProgram(sky) || !context.isProgram(terrain)) return null;
      const read = (program, name) => {
        const uniform = location.call(context, program, name);
        if (uniform === null) return null;
        const value = context.getUniform(program, uniform);
        return ArrayBuffer.isView(value) ? Array.from(value) : value;
      };
      return {
        horizon: read(sky, 'uHorizon'), zenith: read(sky, 'uZenith'), fog: read(sky, 'uSkyFog'),
        starVisibility: read(sky, 'uStarVisibility'), twinkleAngle: read(sky, 'uTwinkleAngle'),
        twinkleAmplitude: read(sky, 'uTwinkleAmplitude'), cloud: read(sky, 'uCloud'),
        moons: Array.from({ length: 3 }, (_, index) => read(sky, 'uLunarPhase[' + index + ']')),
        light: read(terrain, 'uSkyLight'), terrainFog: read(terrain, 'uFog'),
        lunar: canvas.dataset.polishLunar, fallback: Boolean(fallback), error: context.getError(),
      };
    };
  }, { key, seed, save, dawn: SKY_DAY_MS / 4 });

  const ready = stage => page.waitForFunction(() => {
    const canvas = document.querySelector('#scene');
    return Number(canvas?.dataset.loadedChunks) >= 20 && canvas.dataset.skyDrawn === 'true';
  }, null, { timeout: 120000 }).catch(async error => {
    const diagnostics = await page.evaluate(() => ({ notice: document.querySelector('#notice')?.textContent,
      sky: window.sampleSkyDraw(), scene: { ...document.querySelector('#scene')?.dataset } }));
    throw Error(stage + ' did not render: ' + JSON.stringify(diagnostics), { cause: error });
  });
  await page.goto(app, { waitUntil: 'domcontentloaded' });
  await ready('Initial boot');
  await page.evaluate(() => navigator.serviceWorker.register('./sw-m5.js', { scope: './', updateViaCache: 'none' }));
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller), null, { timeout: 120000 });
  await context.setOffline(true);
  assert.ok((await page.reload({ waitUntil: 'domcontentloaded' })).fromServiceWorker());
  await ready('Offline boot');

  const sky = await page.evaluate(() => window.sampleSkyDraw());
  const phase = sky.twinkleAngle * SKY_DAY_MS / (6 * Math.PI);
  const atmosphere = sampleSkyAtmosphere(phase);
  const stars = sampleS4Sky(phase, atmosphere.daylight);
  const { appearance } = composeTwilightStars({ atmosphere, stars }, { enabled: true });
  assert.ok(atmosphere.twilight > .95);
  near(sky.horizon, appearance.horizon);
  near(sky.zenith, appearance.zenith);
  assert.ok(Math.abs(sky.horizon[1] - atmosphere.horizon[1]) > .01);
  near(sky.starVisibility, appearance.starVisibility);
  near(sky.twinkleAmplitude, appearance.twinkleAmplitude);
  near(sky.fog, atmosphere.fog);
  near(sky.terrainFog, atmosphere.fog);
  near(sky.cloud, atmosphere.cloud);
  assert.ok(sky.light.every((value, index) => value >= atmosphere.light[index] - .00001));
  assert.ok(sky.moons.every(moon => Array.isArray(moon) && moon.every(Number.isFinite)));
  assert.equal(sky.lunar, 'refined');
  assert.equal(sky.error, 0);
  console.error('Installed offline sky rendered the retained dawn uniforms');

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.waitForFunction(() => {
    const sky = window.sampleSkyDraw();
    return sky?.twinkleAmplitude === 0 && sky.starVisibility > 0;
  });
  const still = await page.evaluate(() => window.sampleSkyDraw());
  assert.equal(still.twinkleAngle, 0);

  await page.evaluate(async () => {
    window.rejectTwilight();
    const canvas = document.querySelector('#scene');
    const extension = canvas.getContext('webgl2').getExtension('WEBGL_lose_context');
    const lost = new Promise(resolve => canvas.addEventListener('webglcontextlost', resolve, { once: true }));
    extension.loseContext();
    await lost;
    const restored = new Promise(resolve => canvas.addEventListener('webglcontextrestored', resolve, { once: true }));
    setTimeout(() => extension.restoreContext(), 120);
    await Promise.race([restored, new Promise((_, reject) =>
      setTimeout(() => reject(Error('Twilight context was not restored')), 15000))]);
  });
  await ready('Restored context');
  await page.waitForFunction(() => {
    const sky = window.sampleSkyDraw();
    return sky?.fallback && !sky.twinkleAmplitude && sky.moons.every(moon => moon?.some(value => value !== 0));
  }).catch(async error => {
    const observed = await page.evaluate(() => window.sampleSkyDraw());
    throw Error('Lunar-only fallback uniforms did not render: ' + JSON.stringify(observed), { cause: error });
  });
  const fallback = await page.evaluate(() => window.sampleSkyDraw());
  assert.equal(fallback.fallback, true);
  assert.equal(fallback.twinkleAmplitude, null);
  assert.equal(fallback.lunar, 'refined');
  assert.ok(fallback.moons.every(moon => Array.isArray(moon) && moon.every(Number.isFinite)));
  assert.equal(fallback.error, 0);
  assert.deepEqual(errors, []);
  assert.equal(await page.evaluate(key => localStorage.getItem(key), key), save);
  console.log(JSON.stringify({
    browser: browser.version(), exactHistoricalSave: true, offlineWorkerReload: true,
    horizon: sky.horizon, zenith: sky.zenith, starVisibility: sky.starVisibility, amplitude: sky.twinkleAmplitude,
    originalFogAndCloud: true, originalMoonCount: sky.moons.length, reducedMotionStillStars: true,
    contextRestoredWithLunarFallback: true, webglErrors: 0,
  }, null, 2));
} finally {
  await browser.close();
}
