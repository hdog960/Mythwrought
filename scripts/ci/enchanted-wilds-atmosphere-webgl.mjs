// Green-blue regional fog on supported cameras in the original WebGL renderer.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { WildsFamilyResearchWorld, wildsRegionAt } from '../../src/manual-biomes/enchanted-wilds-family-source.mjs';
import { collides, raycast } from '../../src/voxel.mjs';
import { physicalRegionAt } from '../../src/world-height.mjs';
import { sampleWildsTerrainFog } from '../../src/manual-biomes/enchanted-wilds-atmosphere.mjs';

const seed = 179, root = process.cwd(), source = new WildsFamilyResearchWorld(seed);
const night = process.argv.includes('--night');
const scenery = process.argv.includes('--with-scenery');
const canopies = process.argv.includes('--rare-canopies');
assert.ok(!canopies || !scenery, 'Use separate runs for canopy geometry and scenery');
assert.ok(!scenery || night, 'Use --night with --with-scenery');
const out = resolve(process.env.RUNNER_TEMP ?? 'artifacts', 'wilds-atmosphere' + (night ? '-night' : '') + (scenery ? '-scenery' : '') + (canopies ? '-canopies' : ''));
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const cameras = canopies ? rareCanopies() : [
  ['ancientwood', -104, 9, -424], ['moonveil-groves', 88, 8, -760], ['sporewilds', 184, 5, -744],
  ['starlight-glades', -24, 11, -760], ['whispering-ruinwood', -136, 10, -728]
].map(([name, x, y, z], index) => {
  assert.equal(wildsRegionAt(x, z, seed), index);
  assert.equal(collides(source, x + .5, y + .01, z + .5), false);
  assert.equal(collides(source, x + .5, y - .02, z + .5), true);
  return { name, position: [x, y, z] };
});
let y = 1;
while (y <= 19 && (collides(source, .5, y + .01, .5) || !collides(source, .5, y - .02, .5))) y++;
assert.ok(y <= 19);
cameras.push({ name: 'plains-control', position: [0, y, 0] });

const game = await readFile(resolve(root, 'src/main.mjs'), 'utf8');
let injected = game;
function hook(before, after) {
  assert.equal(injected.split(before).length, 2, before);
  injected = injected.replace(before, after);
}
const load = '  function loadWorld(seed){';
hook(load, "  const wildsFog=developerWorldFixtures&&new URLSearchParams(location.search).get('wilds-fog');\n" +
  load + `\n    if(wildsFog){storageReadOnly=true;return new Pack2LiveWorld(new WildsFamilyResearchWorld(${seed}));}`);
if (!night) hook('const atmosphere=sampleSkyAtmosphere(sampleSkyClock(skyClock,now));',
  'const atmosphere=sampleSkyAtmosphere(wildsFog?SKY_DAY_MS/2:sampleSkyClock(skyClock,now));');
hook('const s6Mood=sampleS6BiomeSky(atmosphere,s6Biome);',
  'const baseMood=sampleS6BiomeSky(atmosphere,s6Biome);\n' +
  "      const s6Mood=wildsFog==='candidate'?sampleWildsTerrainFog(baseMood,player.x,player.z,world.seed):baseMood;");
if (scenery) {
  hook('  function stagedScene(){\n    if(storageReadOnly)return null;',
    '  function stagedScene(){\n    if(storageReadOnly&&!wildsFog)return null;');
  const originalLayout = 'const layout=streamed?planEnvironmentalScenery(world.base,cx,cz,{occupied:placed,caveSection}):nonblockStage.layout;';
  hook(originalLayout, 'const layout=wildsFog?planWildsScenery(world.base,cx,cz,wildsRegionAt):\n        ' + originalLayout.slice('const layout='.length));
  hook('          storage:localStorage,\n          residentAt:', '          storage:wildsFog?{getItem:()=>null}:localStorage,\n          residentAt:');
  injected = "import { planWildsScenery } from './manual-biomes/enchanted-wilds-scenery.mjs';\n" + injected;
}
injected = "import { WildsFamilyResearchWorld, wildsRegionAt } from './manual-biomes/enchanted-wilds-family-source.mjs';\n" +
  "import { sampleWildsTerrainFog } from './manual-biomes/enchanted-wilds-atmosphere.mjs';\n" + injected;
const mime = { '.html': 'text/html', '.mjs': 'text/javascript', '.js': 'text/javascript', '.css': 'text/css',
  '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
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
let browser;
try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE_PATH || undefined,
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const rows = [], errors = [], diagnostics = new Set();
  for (const mode of ['baseline', 'candidate']) {
    const context = await browser.newContext({ viewport: { width: 640, height: 300 }, serviceWorkers: 'block' });
    await context.addInitScript(() => {
      const gl = WebGL2RenderingContext.prototype, names = new WeakMap();
      const locate = gl.getUniformLocation, set = gl.uniform3fv;
      window.__wildsUniforms = {};
      gl.getUniformLocation = function (program, name) {
        const location = locate.call(this, program, name);
        if (location && (name === 'uFog' || name === 'uSkyLight')) names.set(location, name);
        return location;
      };
      gl.uniform3fv = function (location, values, ...rest) {
        const name = names.get(location);
        if (name) window.__wildsUniforms[name] = Array.from(values);
        return set.call(this, location, values, ...rest);
      };
    });
    const page = await context.newPage();
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', message => {
      if (['warning', 'error'].includes(message.type())) diagnostics.add(message.text());
    });
    await page.goto('http://127.0.0.1:' + server.address().port + '/?wilds-fog=' + mode);
    await page.waitForFunction(() => window.__mythwroughtTest?.snapshot()?.graphics?.shaderReady, null, { timeout: 30000 });
    if (await page.locator('#closeHelp').isVisible()) await page.locator('#closeHelp').click();
    for (const { name, position, angles, canopy } of cameras) {
      const fence = await page.evaluate(({ position, angles }) => {
        const frame = Number(document.querySelector('#scene').dataset.renderedFrames);
        window.__mythwroughtTest.teleportCave(...position);
        window.__mythwroughtTest.setOrientation(...(angles ?? [0, -.02]));
        return frame;
      }, { position, angles });
      const ready = await page.waitForFunction(({ position: [x, , z], fence, canopy }) => {
        const d = document.querySelector('#scene').dataset;
        return d.chunkCenter?.startsWith(Math.floor(x / 16) + ',' + Math.floor(z / 16)) &&
          Number(d.loadedChunks) === 25 && Number(d.pendingChunks) === 0 && Number(d.renderedFrames) > fence + 12 &&
          (!canopy || window.__mythwroughtTest.snapshot().chunks.includes(canopy.owner));
      }, { position, fence, canopy }, { timeout: canopies ? 90000 : 35000 });
      await ready.dispose();
      if (night) {
        await page.locator('#menu').click();
        await page.locator('#skySetNight').click();
        await page.locator('#closeHelp').click();
        const midnight = await page.waitForFunction(() => {
          const d = document.querySelector('#scene').dataset;
          return d.skyDaylight === '0.0000' && Number(d.skyClockPhaseMs) < 4000 && Number(d.skyClockPhaseMs) > 0;
        }, null, { timeout: 8000 });
        await midnight.dispose();
      }
      const state = await page.evaluate(canopy => {
        const canvas = document.querySelector('#scene'), d = canvas.dataset;
        return { ...window.__wildsUniforms, daylight: Number(d.skyDaylight), moons: Number(d.skyMoonCount),
          owners: Number(d.loadedChunks), upperOwners: Number(d.upperGpuOwners), upperBytes: Number(d.upperGpuBytes),
          celestial: { clockPhase: Number(d.skyClockPhaseMs), cycle: Number(d.skyClockCycleMs),
            sunAltitude: Number(d.skySunAltitude), moonPhases: JSON.parse(d.skyMoonPhases),
            moonIlluminations: JSON.parse(d.skyMoonIlluminations), starVisibility: Number(d.skyS4StarVisibility) },
          scenery: { instances: Number(d.nonblockInstances || 0), effects: Number(d.nonblockEffects || 0),
            effectVertices: Number(d.nonblockEffectVertices || 0) },
          grounded: window.__mythwroughtTest.m5ObservedPose().onGround,
          ...(canopy ? { canopyBlock: window.__mythwroughtTest.block(...canopy.hit), upperVertices: Number(d.upperMeshVertices) } : {}),
          error: canvas.getContext('webgl2').getError(), worldKeys: Object.keys(localStorage).filter(key => key.includes('-world-')) };
      }, canopy);
      assert.equal(state.error, 0);
      assert.equal(state.daylight, night ? 0 : 1);
      assert.equal(state.moons, 3);
      assert.equal(state.celestial.cycle, 1440000);
      assert.ok(state.grounded && state.celestial.moonPhases.length === 3);
      if (night) assert.ok(state.celestial.sunAltitude < 0 && state.celestial.starVisibility > 0 && state.celestial.clockPhase < 4000);
      if (scenery) {
        assert.ok(state.scenery.instances <= 27 && state.scenery.effects <= 16);
        if (name === 'plains-control') assert.deepEqual(state.scenery, { instances: 0, effects: 0, effectVertices: 0 });
        else assert.ok(state.scenery.instances > 0 && state.scenery.effects > 0 && state.scenery.effectVertices > 0, name);
      }
      assert.ok(state.upperOwners <= 8 && state.upperBytes <= 7077888);
      if (canopy) assert.ok(state.canopyBlock === canopy.id && state.upperVertices > 0);
      assert.deepEqual(state.worldKeys, []);
      const file = mode + '-' + name + '.png';
      const shot = await page.screenshot({ path: resolve(out, file) });
      rows.push({ mode, name, position, ...(canopy ? { canopy } : {}), file, sha256: digest(shot), ...state });
    }
    await context.close();
  }
  const palettes = new Set();
  for (const [index, camera] of cameras.entries()) {
    const baseline = rows[index], candidate = rows[index + cameras.length];
    if (night) {
      // Each scene uses the living clock after Night is selected, so render
      // samples can be on nearby ticks within the same midnight interval.
      const near = (a, b, tolerance) => a.every((value, i) => Math.abs(value - b[i]) <= tolerance);
      assert.ok(near(candidate.uSkyLight, baseline.uSkyLight, .004));
      assert.ok(near(candidate.celestial.moonPhases, baseline.celestial.moonPhases, .004));
      assert.ok(near(candidate.celestial.moonIlluminations, baseline.celestial.moonIlluminations, .004));
    } else assert.deepEqual(candidate.uSkyLight, baseline.uSkyLight);
    assert.equal(candidate.moons, baseline.moons);
    if (camera.name === 'plains-control') assert.deepEqual(candidate.uFog, baseline.uFog);
    else {
      if (canopies) {
        const [x, , z] = camera.position;
        const expected = sampleWildsTerrainFog({ fog: baseline.uFog, daylight: baseline.daylight }, x + .5, z + .5, seed);
        assert.deepEqual(candidate.uFog, expected.fog);
      } else assert.notDeepEqual(candidate.uFog, baseline.uFog);
      palettes.add(candidate.uFog.join(','));
    }
  }
  assert.equal(palettes.size, canopies ? cameras.length - 1 : 5);
  assert.deepEqual(errors, []);
  const report = { seed, lighting: night ? 'midnight' : 'noon', scenery, chromium: browser.version(), mainSha256: digest(game), injectedSha256: digest(injected),
    diagnostics: [...diagnostics], palettes: palettes.size, rows };
  await writeFile(resolve(out, 'report.json'), JSON.stringify(report, null, 2) + '\n');
} finally {
  await browser?.close();
  await new Promise(resolve => server.close(resolve));
}


function rareCanopies() {
  return [
    ['titanveil', 'Titanveil', [245, 7, -567], [259, 10, -567], [245, 36, -567]],
    ['ancient-heartwood', 'Ancient Heartwood', [18, 8, -374], [32, 9, -374], [18, 38, -374]],
  ].map(([name, family, origin, position, target]) => {
    const [x, , z] = origin, [a, feet, b] = position;
    const plan = source.wildsSource.plans(Math.floor(x / 16), Math.floor(z / 16))
      .find(plan => plan.origin.join() === origin.join() && plan.family === family);
    assert.ok(plan);
    assert.ok(!collides(source, a + .5, feet + .01, b + .5) && collides(source, a + .5, feet - .02, b + .5));
    const eye = [a + .5, feet + 1.55, b + .5];
    const direction = target.map((value, i) => value + .5 - eye[i]);
    const [dx, dy, dz] = direction, hit = raycast(source, eye, direction, 48)?.hit;
    assert.ok(hit?.[1] > 19 && plan.cells.some(cell => cell.slice(0, 3).join() === hit.join()));
    return { name, position, angles: [Math.atan2(dx, dz), Math.atan2(dy, Math.hypot(dx, dz))],
      canopy: { origin, hit, id: source.get(...hit), owner: physicalRegionAt(...hit).key } };
  });
}
