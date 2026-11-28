// Original-game rendering of detached upper-section terrain from supported cameras.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { ShatteredPeaksStrataWorld } from '../../src/manual-biomes/shattered-peaks-strata.mjs';
import { surveySkywaterPool } from '../../src/manual-biomes/shattered-peaks-skywater.mjs';
import { surveySkyshard } from '../../src/manual-biomes/shattered-peaks-skyshard.mjs';
import { surveyTitansArch } from '../../src/manual-biomes/shattered-peaks-titans-arch.mjs';
import { surveyKingsCairn } from '../../src/manual-biomes/shattered-peaks-kings-cairn.mjs';
import { runtimeMeshKey, runtimeSectionForY } from '../../src/world-height.mjs';

const root = process.cwd(), seed = 179, x = -361, z = 34;
const crystal = process.argv.includes('--skyshard'), arch = process.argv.includes('--titans-arch');
const cairn = process.argv.includes('--kings-cairn');
assert.ok([crystal, arch, cairn].filter(Boolean).length <= 1, 'Choose one Peaks fixture');
const solid = crystal || arch || cairn;
const archSite = { x: -656, z: 128, axis: 'x' };
const cairnSite = { x: -661, z: 109, axis: 'z' };
const out = resolve(process.env.RUNNER_TEMP ?? 'artifacts', crystal ? 'shattered-peaks-skyshard' :
  arch ? 'shattered-peaks-titans-arch' : cairn ? 'shattered-peaks-kings-cairn' : 'shattered-peaks-skywater');
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const terrain = new ShatteredPeaksStrataWorld(seed);
const study = crystal ? surveySkyshard(terrain, -46, -1) : arch ? surveyTitansArch(terrain, archSite) :
  cairn ? surveyKingsCairn(terrain, cairnSite) : surveySkywaterPool(terrain, x, z);
assert.equal(study.cells.length, crystal ? 76 : arch ? 210 : cairn ? 48 : 9);
const [sx, sz] = crystal ? [-376, -6] : arch ? [-662, 141] : cairn ? [study.route[5][0], study.route[5][2]] : study.shores[0];
const camera = [sx, terrain.terraceColumn(sx, sz).topY + 1, sz];
const target = crystal ? [-366, 49, -6] : arch ? [-656, 49, 128] : cairn ? study.crown : study.origin;
const aim = arch ? [-656, 43, 128] : target;
const expectedId = solid ? study.cells.find(row => target.every((value, i) => row[i] === value))[3] : 76;
const expectedOwners = solid ? [...new Set(study.cells.map(([a, y, b]) =>
  runtimeMeshKey(Math.floor(a / 16), Math.floor(b / 16), runtimeSectionForY(y))))].sort() : [];
const game = await readFile(resolve(root, 'src/main.mjs'), 'utf8'), marker = '  function loadWorld(seed){';
assert.equal(game.split(marker).length, 2);
const injected = "import { ShatteredPeaksStrataWorld } from './manual-biomes/shattered-peaks-strata.mjs';\n" +
  "import { surveySkywaterPool, openSkywaterPoolWitness } from './manual-biomes/shattered-peaks-skywater.mjs';\n" +
  "import { openSkyshardWitness, surveySkyshard } from './manual-biomes/shattered-peaks-skyshard.mjs';\n" +
  "import { openTitansArchWitness, surveyTitansArch } from './manual-biomes/shattered-peaks-titans-arch.mjs';\n" +
  "import { openKingsCairnWitness, surveyKingsCairn } from './manual-biomes/shattered-peaks-kings-cairn.mjs';\n" +
  game.replace(marker, marker + `\n    const mode=developerWorldFixtures&&new URLSearchParams(location.search).get('peaks-proof');
    if(mode){
      const terrain=new ShatteredPeaksStrataWorld(${seed});
      storageReadOnly=true;
      if(mode==='formed')return new Pack2LiveWorld(${arch ?
        `openTitansArchWitness(terrain,surveyTitansArch(terrain,${JSON.stringify(archSite)}))` :
        cairn ? `openKingsCairnWitness(terrain,surveyKingsCairn(terrain,${JSON.stringify(cairnSite)}))` :
          'openSkyshardWitness(terrain,surveySkyshard(terrain,-46,-1))'});
      return mode==='wet'?openSkywaterPoolWitness(terrain,surveySkywaterPool(terrain,${x},${z})):new Pack2LiveWorld(terrain);
    }`);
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
let browser;
try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE_PATH || undefined,
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const rows = [], errors = [], diagnostics = new Set();
  for (const mode of solid ? ['bare', 'formed'] : ['dry', 'wet']) {
    const viewport = solid ? { width: 824, height: 392 } : { width: 956, height: 440 };
    const context = await browser.newContext({ viewport, serviceWorkers: 'block' });
    const page = await context.newPage();
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', message => {
      if (['warning', 'error'].includes(message.type())) diagnostics.add(message.text());
    });
    await page.goto('http://127.0.0.1:' + server.address().port + '/?peaks-proof=' + mode);
    await page.waitForFunction(() => window.__mythwroughtTest?.snapshot()?.graphics?.shaderReady, null, { timeout: 30000 });
    if (await page.locator('#closeHelp').isVisible()) await page.locator('#closeHelp').click();
    const fence = await page.evaluate(({ camera, origin }) => {
      const api = window.__mythwroughtTest, d = document.querySelector('#scene').dataset;
      const frame = Number(d.renderedFrames ?? 0);
      api.teleportCave(...camera);
      api.aimAt(...origin);
      return frame;
    }, { camera, origin: aim });
    const settled = await page.waitForFunction(({ camera: [x, , z], fence, wet }) => {
      const d = document.querySelector('#scene').dataset, center = Math.floor(x / 16) + ',' + Math.floor(z / 16);
      return d.chunkCenter?.startsWith(center + '|') && Number(d.renderedFrames) > fence + 4 &&
        Number(d.pendingChunks) === 0 && Number(d.loadedChunks) === 25 && Number(d.waterSections) === Number(wet);
    }, { camera, fence, wet: mode === 'wet' }, { timeout: 30000 });
    await settled.dispose();
    const state = await page.evaluate(({ origin, expectedOwners }) => {
      const canvas = document.querySelector('#scene'), d = canvas.dataset, api = window.__mythwroughtTest;
      return { id: api.block(...origin), pose: api.m5ObservedPose(), owners: Number(d.loadedChunks),
        waterOwners: Number(d.waterSections), upperOwners: Number(d.upperGpuOwners), upperBytes: Number(d.upperGpuBytes),
        targetText: document.querySelector('#targetInfo').textContent,
        witnessOwners: api.snapshot().chunks.filter(key => expectedOwners.includes(key)).sort(),
        error: canvas.getContext('webgl2').getError(), worldKeys: Object.keys(localStorage).filter(key => key.includes('-world-')) };
    }, { origin: target, expectedOwners });
    assert.equal(state.pose.seed, seed);
    assert.equal(state.id, mode === 'wet' || mode === 'formed' ? expectedId : terrain.get(...target));
    assert.ok(state.pose.onGround && Math.abs(state.pose.feet - camera[1]) < .12);
    assert.equal(state.error, 0);
    assert.ok(state.upperOwners <= 8 && state.upperBytes <= 7077888);
    if (mode === 'formed') assert.deepEqual(state.witnessOwners, expectedOwners);
    assert.deepEqual(state.worldKeys, []);
    const file = mode + '.png', screenshot = await page.screenshot({ path: resolve(out, file) });
    rows.push({ mode, file, sha256: digest(screenshot), ...state });
    await context.close();
  }
  assert.deepEqual(errors, []);
  assert.notEqual(rows[0].sha256, rows[1].sha256);
  const report = { seed, chromium: browser.version(), origin: study.origin, target, camera,
    originalSha256: digest(game), injectedSha256: digest(injected), diagnostics: [...diagnostics], rows };
  await writeFile(resolve(out, 'report.json'), JSON.stringify(report, null, 2) + '\n');
} finally {
  await browser?.close();
  await new Promise(resolve => server.close(resolve));
}
