// Read-only loopback fixture using the original renderer and fixed sky phases.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { FrostboundSixRegionsCandidate, blackfrostWeight, silverwoodWeight } from '../../src/frostbound/s4-silverwood-barrens.mjs';
import { frostwoodWeight } from '../../src/frostbound/s4-frostwood.mjs';
import { whiteExpanseWeight } from '../../src/frostbound/s4-white-expanse.mjs';
import { glacierlandsWeight } from '../../src/frostbound/s4-glacierlands.mjs';
import { mirrorfrostWeight } from '../../src/frostbound/s4-mirrorfrost-basin.mjs';
import { collides } from '../../src/voxel.mjs';

const root = process.cwd();
const aurora = process.argv.includes('--aurora');
const measure = process.argv.includes('--performance');
assert.ok(!aurora || !measure, 'Choose one Frostbound test mode');
const out = resolve(process.env.RUNNER_TEMP ?? 'artifacts', measure ? 'frostbound-s12-performance' :
  aurora ? 'frostbound-s10-aurora' : 'frostbound-s4-atmosphere');
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const source = new FrostboundSixRegionsCandidate(42);
const glacier = ['glacierlands', -160, 352, glacierlandsWeight], control = ['plains-control', 0, 0];
const dense = [['dense-frostwood', 37, 565, frostwoodWeight], ['north-frostwood', 37, 549, frostwoodWeight]];
const cameras = (measure ? [...dense, glacier, control] : aurora ? [glacier, control] : [
  ['frostwood', 0, 512, frostwoodWeight], ['white-expanse', -84, 659, whiteExpanseWeight], glacier,
  ['mirrorfrost', 135, 379, mirrorfrostWeight], ['silverwood', 166, 557, silverwoodWeight],
  ['blackfrost', -184, 628, blackfrostWeight], control
]).map(([name, x, z, weight]) => {
  if (weight) assert.ok(weight(x, z, 42) > .9, 'Camera is outside the ' + name + ' core');
  for (let y = 1; y <= 20; y++) {
    if (!collides(source, x + .5, y + .01, z + .5) && collides(source, x + .5, y - .02, z + .5)) {
      const cx = Math.floor(x / 16), cz = Math.floor(z / 16);
      let trees = 0, treeCells = 0;
      if (measure) for (let a = cx - 2; a <= cx + 2; a++) for (let b = cz - 2; b <= cz + 2; b++) {
        const tree = source.forestChunk(a, b);
        if (tree.site) trees++;
        treeCells += tree.cells.size;
      }
      if (measure && name.includes('frostwood')) assert.ok(trees >= 20 && treeCells >= 1800);
      return { name, position: [x, y, z], ...(measure ? { trees, treeCells } : {}) };
    }
  }
  throw Error('No supported camera for ' + name);
});
const original = await readFile(resolve(root, 'src/main.mjs'), 'utf8');
let injected = original;
function inject(before, after) {
  assert.equal(injected.split(before).length, 2, before);
  injected = injected.replace(before, after);
}
const boot = '  function loadWorld(seed){';
inject(boot, "  const frostboundFixture=developerWorldFixtures&&new URLSearchParams(location.search).get('frostbound-atmosphere');\n" +
  boot + `\n    if(frostboundFixture){
      const terrain=new FrostboundSixRegionsCandidate(42);
      if(${measure})window.__frostForestCache=()=>terrain._forest.size;
      storageReadOnly=true;return new Pack2LiveWorld(terrain);
    }`);
inject('const atmosphere=sampleSkyAtmosphere(sampleSkyClock(skyClock,now));',
  `const atmosphere=sampleSkyAtmosphere(frostboundFixture?SKY_DAY_MS*${aurora ? .125 : .5}:sampleSkyClock(skyClock,now));`);
if (aurora) {
  inject('sampleLunarAge(lunarClock,now),atmosphere.daylight);',
    '(frostboundFixture?SKY_DAY_MS*18:sampleLunarAge(lunarClock,now)),atmosphere.daylight);');
  inject('const skyEvent=sampleS5Events(atmosphere.phaseMs,lunar,atmosphere.daylight);',
    'const baseEvent=sampleS5Events(atmosphere.phaseMs,lunar,atmosphere.daylight);\n' +
    "      const skyEvent=frostboundFixture==='candidate'?sampleFrostboundAurora(baseEvent,player.x,player.feet,player.z,world.seed):baseEvent;");
} else {
  inject('const s6Mood=sampleS6BiomeSky(atmosphere,s6Biome);',
    "const baseMood=sampleS6BiomeSky(atmosphere,s6Biome);\n" +
    "      const s6Mood=frostboundFixture==='candidate'?sampleFrostboundAtmosphere(baseMood,player.x,player.z,world.seed):baseMood;");
}
injected = "import { FrostboundSixRegionsCandidate } from './frostbound/s4-silverwood-barrens.mjs';\n" +
  (aurora ? "import { sampleFrostboundAurora } from './frostbound/s10-aurora.mjs';\n" :
    "import { sampleFrostboundAtmosphere } from './frostbound/s4-atmosphere.mjs';\n") + injected;
const mime = { '.html': 'text/html', '.mjs': 'text/javascript', '.js': 'text/javascript',
  '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml',
  '.webmanifest': 'application/manifest+json' };
const server = createServer(async (req, res) => {
  try {
    const path = decodeURIComponent(new URL(req.url, 'http://127.0.0.1').pathname);
    const file = resolve(root, '.' + (path === '/' ? '/index.html' : path));
    if (!file.startsWith(root + sep)) throw Error('Outside fixture checkout');
    const bytes = path === '/src/main.mjs' ? injected : await readFile(file);
    res.writeHead(200, { 'Content-Type': mime[extname(file)] ?? 'application/octet-stream', 'Cache-Control': 'no-store' });
    res.end(bytes);
  } catch {
    res.writeHead(404);
    res.end();
  }
});
await mkdir(out, { recursive: true });
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const { chromium } = createRequire(import.meta.url)('playwright');
const rows = [], errors = [], diagnostics = new Set();
let browser;
try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE_PATH || undefined,
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  for (const mode of measure ? ['candidate'] : ['baseline', 'candidate']) {
    const context = await browser.newContext({ viewport: { width: 640, height: 300 }, serviceWorkers: 'block' });
    await context.addInitScript(() => {
      const gl = WebGL2RenderingContext.prototype;
      const nativeLocation = gl.getUniformLocation, nativeUniform = gl.uniform3fv, names = new WeakMap();
      window.__fogSamples = {};
      gl.getUniformLocation = function (program, name) {
        const location = nativeLocation.call(this, program, name);
        if (location) names.set(location, name);
        return location;
      };
      gl.uniform3fv = function (location, values, ...rest) {
        const name = names.get(location);
        if (name === 'uFog' || name === 'uSkyLight' || name === 'uS5EventColor') window.__fogSamples[name] = Array.from(values);
        return nativeUniform.call(this, location, values, ...rest);
      };
    });
    const page = await context.newPage();
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', message => {
      if (['warning', 'error'].includes(message.type())) diagnostics.add(message.text());
    });
    await page.goto('http://127.0.0.1:' + server.address().port + '/?frostbound-atmosphere=' + mode,
      { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.__mythwroughtTest?.snapshot()?.graphics?.shaderReady, null, { timeout: 30000 });
    if (await page.locator('#closeHelp').isVisible()) await page.locator('#closeHelp').click();
    for (const { name, position, trees, treeCells } of cameras) {
      const started = performance.now();
      const fence = await page.evaluate(({ at, aurora }) => {
        const frame = Number(document.querySelector('#scene').dataset.renderedFrames);
        window.__mythwroughtTest.teleportCave(...at);
        window.__mythwroughtTest.setOrientation(aurora ? Math.atan2(-.18, -.659) : 0, aurora ? .42 : 0);
        return frame;
      }, { at: position, aurora });
      const settled = await page.waitForFunction(({ position: [x, , z], fence }) => {
        const data = document.querySelector('#scene').dataset;
        const center = Math.floor(x / 16) + ',' + Math.floor(z / 16);
        return (data.chunkCenter === center || data.chunkCenter?.startsWith(center + '|')) &&
          Number(data.renderedFrames) > fence + 13 && Number(data.pendingChunks) === 0 &&
          Number(data.loadedChunks) === 25;
      }, { position, fence }, { timeout: 30000 });
      await settled.dispose();
      const settleMs = Math.round(performance.now() - started);
      const state = await page.evaluate(() => {
        const canvas = document.querySelector('#scene'), gl = canvas.getContext('webgl2');
        const d = canvas.dataset;
        return { ...window.__fogSamples, fog: JSON.parse(d.skyFog), moons: Number(d.skyMoonCount),
          event: Number(d.skyS5EventType), strength: Number(d.skyS5EventStrength),
          eventCenter: JSON.parse(d.skyS5EventCenter),
          daylight: Number(canvas.dataset.skyDaylight), owners: Number(canvas.dataset.loadedChunks),
          error: gl.getError(), worldKeys: Object.keys(localStorage).filter(key => key.includes('-world-')) };
      });
      assert.equal(state.error, 0);
      assert.equal(state.daylight, aurora ? 0 : 1);
      if (aurora) {
        assert.equal(state.event, 2);
        assert.equal(state.moons, 3);
        assert.ok(state.eventCenter.every(value => value > 0 && value < 1));
      }
      assert.deepEqual(state.worldKeys, []);
      assert.ok(state.uFog.every((value, i) => Math.abs(value - state.fog[i]) <= .00005));
      let performanceSample;
      if (measure) {
        const sample = await page.evaluate(async () => {
          const { FrameHistory } = await import('/src/preflight.mjs');
          const history = new FrameHistory(60), d = document.querySelector('#scene').dataset;
          const first = Number(d.renderedFrames);
          for (let i = 0; i <= 60; i++) {
            const now = await new Promise(resolve => requestAnimationFrame(resolve));
            history.frame(now, !document.hidden && document.querySelector('#help').hidden);
          }
          return { ...history.stats(), frameDelta: Number(d.renderedFrames) - first, vertices: Number(d.renderedMeshVertices),
            upperOwners: Number(d.upperGpuOwners), upperBytes: Number(d.upperGpuBytes), cacheEntries: window.__frostForestCache(),
            meshCadence: window.__mythwroughtTest.snapshot().meshCadence };
        });
        assert.ok(sample.frames >= 50 && sample.frameDelta >= 50 && sample.vertices > 0);
        assert.ok(sample.cacheEntries <= 64 && sample.upperOwners <= 8 && sample.upperBytes <= 7077888);
        performanceSample = { ...sample, settleMs, trees, treeCells };
      }
      const file = mode + '-' + name + '.png';
      const image = await page.screenshot({ path: resolve(out, file) });
      rows.push({ mode, name, position, file, sha256: digest(image), ...state, performance: performanceSample });
    }
    await context.close();
  }
  const palettes = new Set();
  for (const [index, camera] of (measure ? [] : cameras).entries()) {
    const baseline = rows[index], candidate = rows[index + cameras.length];
    assert.deepEqual(candidate.uSkyLight, baseline.uSkyLight);
    const field = aurora ? 'uS5EventColor' : 'uFog';
    if (aurora) {
      assert.deepEqual(candidate.eventCenter, baseline.eventCenter);
      assert.deepEqual(candidate.uFog, baseline.uFog);
    }
    if (camera.name === 'plains-control') assert.deepEqual(candidate[field], baseline[field]);
    else {
      assert.notDeepEqual(candidate[field], baseline[field]);
      if (aurora) assert.ok(candidate.strength > baseline.strength && candidate.strength <= .9);
      palettes.add(candidate[field].join(','));
    }
  }
  if (!measure) assert.equal(palettes.size, aurora ? 1 : 6);
  assert.deepEqual(errors, []);
  const report = { chromium: browser.version(), mainSha256: digest(original), injectedSha256: digest(injected),
    seed: 42, readOnly: true, phase: aurora ? .125 : .5, diagnostics: [...diagnostics], rows };
  await writeFile(resolve(out, 'report.json'), JSON.stringify(report, null, 2) + '\n');
} finally {
  await browser?.close();
  await new Promise(resolve => server.close(resolve));
}
