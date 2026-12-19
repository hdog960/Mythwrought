import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { extname, resolve, sep } from 'node:path';
import { arena } from './mobs/fixture.mjs';
import { saveWorldSafe } from '../src/persistence.mjs';
import { mobSaveKey } from '../src/mobs/live-game.mjs';

const root = resolve(import.meta.dirname, '..');
const { chromium } = createRequire(import.meta.url)('playwright');
const seed = 381;
const entries = new Map();
const world = arena({ seed, floor: 9 });
assert.ok(saveWorldSafe({ getItem: key => entries.get(key) ?? null, setItem: (key, value) => entries.set(key, value) }, world).ok);
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css',
  '.json': 'application/json', '.svg': 'image/svg+xml' };
const server = createServer(async (request, response) => {
  const { pathname } = new URL(request.url, 'http://localhost');
  const file = resolve(root, '.' + (pathname === '/' ? '/index.html' : pathname));
  if (!file.startsWith(root + sep)) return response.writeHead(404).end();
  try {
    const bytes = await readFile(file);
    response.writeHead(200, { 'Content-Type': types[extname(file)] ?? 'application/octet-stream' }).end(bytes);
  } catch { response.writeHead(404).end(); }
});
await new Promise(ready => server.listen(0, '127.0.0.1', ready));
let browser;
try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE_PATH });
  const page = await browser.newPage({ viewport: { width: 850, height: 460 }, serviceWorkers: 'block' });
  await page.addInitScript(entries => {
    for (const [key, value] of entries) if (localStorage.getItem(key) === null) localStorage.setItem(key, value);
  }, [...entries]);
  await page.goto(`http://127.0.0.1:${server.address().port}/?production-ui=1`, { waitUntil: 'domcontentloaded' });
  const ready = () => page.waitForFunction(() => window.__mythwroughtTest &&
    document.querySelector('#scene').dataset.loadedChunks >= 18, null, { timeout: 60000, polling: 200 });
  await ready();
  const actor = await page.evaluate(() => {
    const game = window.__mythwroughtTest;
    game.teleportCave(0, 10, 0);
    const horse = game.mobAcceptanceFixture('horse');
    const [x, y, z] = horse.position;
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      try {
        game.teleportCave(Math.floor(x) + dx, Math.round(y), Math.floor(z) + dz);
        return horse;
      } catch { /* Try the next adjacent supported stance. */ }
    }
    throw Error('No supported stance within reach of the horse');
  });
  await page.locator('#menu').click();
  await page.locator('#advancedMenu summary').click();
  await page.locator('#mobInteract').click();
  assert.match(await page.locator('#mobInfo').textContent(), /Horse tamed/);
  await page.locator('#mobStay').click();
  assert.equal(await page.locator('#mobInfo').textContent(), 'Horse ordered to stay');
  const roster = () => page.evaluate(key => {
    const stored = localStorage.getItem(key);
    return stored && JSON.parse(JSON.parse(stored).payload);
  }, mobSaveKey(seed));
  const tamed = await roster();
  assert.ok(tamed.tamed.some(([id]) => id === actor.entityId));
  assert.deepEqual(tamed.stayingTames, [actor.entityId]);
  async function release(approve) {
    const confirmation = page.waitForEvent('dialog').then(async dialog => {
      const message = dialog.message();
      await (approve ? dialog.accept() : dialog.dismiss());
      return message;
    });
    await page.locator('#mobRelease').click();
    assert.equal(await confirmation, 'Release the nearby Horse into the wild?');
  }
  await release(false);
  assert.deepEqual(await roster(), tamed);
  await release(true);
  assert.equal(await page.locator('#mobInfo').textContent(), 'Horse released into the wild');
  await page.reload({ waitUntil: 'domcontentloaded' });
  await ready();
  const wild = await roster();
  assert.equal(wild.tamed.some(([id]) => id === actor.entityId), false);
  assert.equal(Object.hasOwn(wild, 'stayingTames'), false);
  assert.ok(wild.engine.entities.some(({ id, health }) => id === actor.entityId && health > 0));
  process.stdout.write(JSON.stringify({ engine: 'Chromium', version: browser.version(), seed, actorId: actor.entityId,
    normalConfirmation: true, cancellationPreservedRoster: true, ownershipRemovedAfterConsent: true,
    sameActorAliveAfterReopen: true }, null, 2) + '\n');
} finally {
  await browser?.close();
  await new Promise(done => server.close(done));
}
