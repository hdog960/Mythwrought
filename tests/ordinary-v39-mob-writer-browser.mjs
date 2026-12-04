import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { extname, resolve, sep } from 'node:path';

const { chromium } = createRequire(import.meta.url)('playwright');
const root = resolve(import.meta.dirname, '..'), scope = '/Mythwrought/';
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript',
  '.json': 'application/json', '.css': 'text/css', '.svg': 'image/svg+xml' };
const server = createServer(async (request, response) => {
  try {
    const path = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
    if (path === '/setup') return response.writeHead(200, { 'Content-Type': 'text/html' }).end('<!doctype html>');
    if (!path.startsWith(scope)) return response.writeHead(404).end();
    const file = resolve(root, path.slice(scope.length) || 'index.html');
    if (!file.startsWith(root + sep)) return response.writeHead(404).end();
    response.writeHead(200, { 'Content-Type': types[extname(file)] ?? 'application/octet-stream' }).end(await readFile(file));
  } catch {
    if (!response.headersSent) response.writeHead(404);
    response.end();
  }
});
await new Promise(ready => server.listen(0, '127.0.0.1', ready));
const base = 'http://127.0.0.1:' + server.address().port;
const app = base + scope + '?production-ui=1';
let browser;
try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE_PATH || undefined,
    args: ['--enable-webgl', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const context = await browser.newContext({ viewport: { width: 640, height: 340 } });
  const setup = await context.newPage();
  await setup.goto(base + '/setup');
  await setup.evaluate(async scope => {
    const load = path => import(scope + 'src/' + path);
    const { createMountainV8IsolatedWorld } = await load('manual-biomes/mountain-v8-new-world-admission.mjs');
    const { mountainV8Storage, setMountainV8Active } = await load('manual-biomes/mountain-v8-isolated-storage.mjs');
    const { saveM2World } = await load('manual-biomes/m2-runtime-bridge.mjs');
    const { SELECTED_SEED_KEY } = await load('seeds.mjs');
    const { mobSaveKey } = await load('mobs/live-game.mjs');
    const { WORLD_ASCENSION_MIDDLE_STAIR_GENERATOR: generator } = await load('environment-ground.mjs');
    const storage = mountainV8Storage(localStorage);
    for (const seed of [180, -743]) {
      const opened = await createMountainV8IsolatedWorld(String(seed), {
        confirmed: true, generator, storage: localStorage,
      });
      if (!saveM2World(storage, opened.world).ok) throw Error('Cannot provision a v39 save');
    }
    const select = seed => storage.setItem(SELECTED_SEED_KEY, String(seed));
    select(180);
    setMountainV8Active(localStorage, true);
    window.fixture = { select, roster: seed => [storage.getItem(mobSaveKey(seed)), storage.getItem(mobSaveKey(seed) + '.backup')] };
  }, scope);

  const errors = [];
  const open = async () => {
    const page = await context.newPage();
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(app, { waitUntil: 'domcontentloaded' });
    return page;
  };
  const waitWriter = (page, seed, status) => page.waitForFunction(({ seed, status }) =>
    window.__mythwroughtTest?.fourBiomeProfile()?.seed === seed &&
    document.querySelector('#scene').dataset.mobWriter === status, { seed, status }, { timeout: 60000 });
  const roster = seed => setup.evaluate(seed => window.fixture.roster(seed), seed);
  const openAdvanced = async page => {
    await page.locator('#menu').click();
    await page.locator('#advancedMenu > summary').click();
  };

  const first = await open();
  await waitWriter(first, 180, 'active');
  await first.waitForFunction(() => window.__mythwroughtTest?.snapshot().chunks.length >= 9);
  const actor = await first.evaluate(() => window.__mythwroughtTest.mobAcceptanceFixture('glownewt'));
  await openAdvanced(first);
  await first.locator('#mobInteract').click();
  const initial = await roster(180);
  assert.ok(JSON.parse(JSON.parse(initial[0]).payload).engine.entities.some(row => row.id === actor.entityId));
  const second = await open();
  await waitWriter(second, 180, 'busy');
  assert.equal(await second.evaluate(() => window.__mythwroughtTest.mobStatus()), null);
  await openAdvanced(second);
  await second.locator('#mobInteract').click();
  assert.equal(await second.locator('#mobInfo').textContent(), 'Another tab is using this creature roster');
  assert.deepEqual(await roster(180), initial);

  await first.locator('#seedInput').fill('-743');
  await first.locator('#switchWorld').click();
  await waitWriter(first, -743, 'active');
  assert.deepEqual(await roster(180), initial);
  await setup.evaluate(() => window.fixture.select(180));
  await second.reload({ waitUntil: 'domcontentloaded' });
  await waitWriter(second, 180, 'active');
  assert.equal(await first.locator('#scene').getAttribute('data-mob-writer'), 'active');
  assert.ok(await second.evaluate(id => window.__mythwroughtTest.mobPersistedRoster().some(row => row.id === id), actor.entityId));
  assert.deepEqual(await roster(180), initial);
  assert.deepEqual(errors, []);
  console.log(JSON.stringify({ release: await second.locator('meta[name="mythwrought-release"]').getAttribute('content'),
    chromium: browser.version(), generator: await second.evaluate(() => window.__mythwroughtTest.fourBiomeProfile().generator),
    firstSeed: 180, secondSeed: -743, originalActor: actor.entityId,
    sameSlotSecondWriterRefused: true, inPlaceWorldSwitchReleasedFirstSlot: true,
    differentSlotsWritableAtOnce: true, coldRosterAndBackupPreserved: true,
    rosterSha256: createHash('sha256').update(initial[0]).digest('hex') }, null, 2));
} finally {
  await browser?.close();
  await new Promise(closed => server.close(closed));
}
