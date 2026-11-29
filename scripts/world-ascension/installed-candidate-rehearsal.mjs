// Reuse the original worker's verified install and fetch paths on loopback.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { rehearseCandidateGameplay } from './candidate-gameplay-replay.mjs';

export async function rehearseInstalledCandidate({ browser, url, release, requested, switchShell, cutOrigin,
  rehearsal, targets, V, seed, errors, buildFingerprint }) {
  assert.equal(new URL(url).hostname, '127.0.0.1');
  const [index, originalWorker] = await Promise.all(['index.html', 'sw-m5.js'].map(file => readFile(resolve(release, file), 'utf8')));
  const tag = index.match(/data-mw-release="([^"]+)"/)?.[1];
  const manifest = originalWorker.match(/const SOURCE_ASSETS=(\[[\s\S]*?\]);/)?.[1];
  assert.ok(tag && manifest);
  const original = JSON.parse(manifest), extras = [...new Set(requested)].sort().map(path => '.' + path);
  assert.ok(extras.length > 6 && extras.length < 1500 && extras.every(path =>
    /^\.\/(?:regions\/[a-z-]+\/src\/|__wa\/)[\w/.-]+\.(?:mjs|json)$/.test(path) && !original.includes(path)));
  assert.ok(extras.includes('./__wa/cuts.json') && extras.includes('./__wa/candidate-gameplay-source.mjs'));
  const pathDigest = createHash('sha256').update(JSON.stringify(extras)).digest('hex');
  const recipe = createHash('sha256').update(pathDigest).update(buildFingerprint).digest('hex');
  const proofTag = tag + '-wa-loopback-' + recipe.slice(0, 10);
  const paths = [...original, ...extras];
  const replacement = new Map([
    ['/index.html', index.replaceAll(tag, proofTag)],
    ['/sw-m5.js', originalWorker.replaceAll(tag, proofTag).replace(manifest, JSON.stringify(paths, null, 2))]
  ]);
  const context = await browser.newContext({ viewport: { width: 640, height: 300 }, serviceWorkers: 'allow' });
  try {
    await rehearsal.prepare(context);
    const page = await context.newPage();
    page.on('pageerror', error => errors.push(error.message));
    switchShell('released');
    await page.goto(url + '?production-ui=1');
    const registered = await page.evaluate(async () => {
      const { ensureM5OfflineCache } = await import('/src/manual-biomes/m5-offline-registration.mjs');
      return (await ensureM5OfflineCache()).supported;
    });
    assert.equal(registered, true);
    async function inventory(revision, expected, requireShell) {
      const checked = await page.waitForFunction(async ({ revision, count, requireShell }) => {
        if (!navigator.serviceWorker.controller?.scriptURL.endsWith('/sw-m5.js')) return false;
        if (requireShell && document.querySelector('meta[name="mythwrought-release"]')?.content !== revision) return false;
        const bank = 'mythwrought-m5-shell-' + revision;
        if (!(await caches.keys()).includes(bank)) return false;
        return (await (await caches.open(bank)).keys()).length === count;
      }, { revision, count: expected.length, requireShell }, { timeout: 120000 });
      await checked.dispose();
      const paths = await page.evaluate(async revision => {
        const cache = await caches.open('mythwrought-m5-shell-' + revision);
        return (await cache.keys()).map(request => new URL(request.url).pathname).sort();
      }, revision);
      assert.deepEqual(paths, expected.map(path => new URL(path, url).pathname).sort());
      return { revision, assets: paths.length };
    }
    const prior = await inventory(tag, original, true);
    await page.evaluate(() => {
      navigator.serviceWorker.addEventListener('controllerchange', () => { window.__waWorkerUpdated = true; }, { once: true });
    });
    switchShell('candidate', replacement);
    await page.evaluate(async () => {
      const registration = await navigator.serviceWorker.getRegistration();
      if (!registration) throw Error('Original installation scope disappeared');
      await registration.update();
    });
    const updated = await page.waitForFunction(() => window.__waWorkerUpdated === true, null, { timeout: 120000 });
    await updated.dispose();
    const storage = await rehearsal.start(page, url), candidate = await inventory(proofTag, paths, true);
    await inventory(tag, original, false);
    const manifest = await page.evaluate(async () => {
      const registration = await navigator.serviceWorker.getRegistration();
      const manifest = await (await fetch('/manifest.webmanifest')).json();
      return { display: manifest.display, scope: manifest.scope, workerScope: new URL(registration.scope).pathname };
    });
    assert.deepEqual(manifest, { display: 'standalone', scope: './', workerScope: '/' });
    cutOrigin();
    await context.setOffline(true);
    await page.reload();
    assert.equal(await page.evaluate(() => navigator.onLine), false);
    const ready = await page.waitForFunction(seed => window.__mythwroughtTest?.m5ObservedPose()?.seed === seed &&
      window.__mythwroughtTest.snapshot().graphics.shaderReady, seed, { timeout: 30000 });
    await ready.dispose();
    if (await page.locator('#closeHelp').isVisible()) await page.locator('#closeHelp').click();
    const gameplay = await rehearseCandidateGameplay(page, rehearsal, targets, V, seed);
    const admission = await rehearsal.verify(page, storage);
    return { prior, candidate, addedAssets: extras.length, addedPathsSha256: pathDigest, manifest,
      priorCacheRetained: true, originSevered: true, gameplay, admission };
  } finally {
    await context.close();
  }
}
