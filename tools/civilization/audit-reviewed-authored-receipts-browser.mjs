import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { resolve, sep } from 'node:path';

const fixture = JSON.parse(await readFile(process.argv[2], 'utf8'));
const { chromium } = createRequire(import.meta.url)('playwright');
const source = resolve(import.meta.dirname, '../../src');
const server = createServer(async (request, response) => {
  try {
    const { pathname } = new URL(request.url, 'http://localhost');
    if (pathname === '/') return response.writeHead(200, { 'Content-Type': 'text/html' }).end('<title>Reviewed settlement receipts</title>');
    const file = resolve(source, decodeURIComponent(pathname.slice(1)));
    if (!file.startsWith(source + sep) || !file.endsWith('.mjs')) return response.writeHead(404).end();
    response.writeHead(200, { 'Content-Type': 'text/javascript' }).end(await readFile(file));
  } catch {
    response.writeHead(404).end();
  }
});
await new Promise(ready => server.listen(0, '127.0.0.1', ready));

let browser;
try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE_PATH });
  const context = await browser.newContext();
  const url = `http://127.0.0.1:${server.address().port}`;
  async function rehearse(phase) {
    const page = await context.newPage();
    try {
      await page.goto(url);
      return await page.evaluate(async ({ fixture, phase }) => {
        const { openReviewedAuthoredTerrain } = await import('/civilization/reviewed-authored-terrain.mjs');
        const { commitReviewedAuthoredReceipts } = await import('/civilization/reviewed-authored-receipts.mjs');
        const { readCombinedVillagePlacementReceipt } = await import('/civilization/service-placement.mjs');
        const { mountainV8Storage } = await import('/manual-biomes/mountain-v8-isolated-storage.mjs');
        const { pack5SidecarKey } = await import('/pack5-integration/sidecar-storage.mjs');
        const { storage, scope, sources, references } = fixture;
        const verifyWriteAuthority = ({ site, seed, generator, isolated }) => isolated && seed === scope.seed &&
          generator === scope.generator && (site === undefined || sources.some(source => source.site === site));
        const receiptPairs = () => Promise.all(references.map(pair => Promise.all(pair.map(reference =>
          readCombinedVillagePlacementReceipt({ indexedDB, reference,
            isCurrent: identity => verifyWriteAuthority({ ...identity, isolated: true }),
          })))));
        const pristine = () => localStorage.length === storage.length && storage.every(([key, value]) => localStorage.getItem(key) === value);
        if (phase === 'cold') return { receipts: await receiptPairs(), pristine: pristine() };
        const authoredTerrain = await openReviewedAuthoredTerrain({ ...scope, sources });
        const ports = { storage: localStorage, indexedDB, locks: navigator.locks, authoredTerrain, sources, verifyWriteAuthority };
        if (phase === 'retry') {
          const result = await commitReviewedAuthoredReceipts(ports);
          return { result, pristine: pristine() };
        }
        for (const [key, value] of storage) localStorage.setItem(key, value);
        const native = mountainV8Storage(localStorage);
        const sidecar = pack5SidecarKey(scope.seed);
        const original = native.getItem(sidecar);
        const changed = JSON.parse(original);
        changed.entries.pop();
        native.setItem(sidecar, JSON.stringify(changed));
        const refused = await commitReviewedAuthoredReceipts(ports);
        const absent = await receiptPairs();
        native.setItem(sidecar, original);
        const site = JSON.parse(references[1][0]).site;
        const interrupted = await commitReviewedAuthoredReceipts({ ...ports,
          verifyWriteAuthority: identity => verifyWriteAuthority(identity) && identity.site !== site,
        });
        return { refused, absent, interrupted, receipts: await receiptPairs(), pristine: pristine() };
      }, { fixture, phase });
    } finally { await page.close(); }
  }

  const first = await rehearse('write');
  assert.deepEqual(first.refused, { ok: false, state: 'unverified-authored-save' });
  assert.deepEqual(first.absent, [[null, null], [null, null]]);
  assert.equal(first.interrupted.state, 'site-authority', JSON.stringify(first.interrupted));
  assert.equal(first.interrupted.sites.length, 1);
  assert.equal(first.interrupted.sites[0].replayed, false);
  assert.deepEqual(first.receipts[0].map(entry => entry.receipt), first.interrupted.sites[0].receipts);
  assert.deepEqual(first.receipts[1], [null, null]);
  assert.equal(first.pristine, true);
  const retry = await rehearse('retry');
  assert.equal(retry.result.ok, true, JSON.stringify(retry.result));
  assert.deepEqual(retry.result.sites.map(site => site.replayed), [true, false]);
  assert.deepEqual(retry.result.sites[0].receipts, first.interrupted.sites[0].receipts);
  assert.equal(retry.pristine, true);
  const cold = await rehearse('cold');
  assert.equal(cold.pristine, true);
  assert.deepEqual(cold.receipts.map(pair => pair.map(entry => entry.receipt)), retry.result.sites.map(site => site.receipts));
  assert.ok(cold.receipts.every(pair => pair.every(entry => entry.ok && entry.replayed)));
  const sites = retry.result.sites.map(({ site, receipts }) => ({ site, receipts: receipts.map(({ revision, request }) => ({
    revision, source: request.source, digest: JSON.parse(request.evidence).digest,
  })) }));
  process.stdout.write(JSON.stringify({ engine: 'Chromium', version: browser.version(), scope: fixture.scope, sites,
    concurrentStorage: 'native Web Locks and strict IndexedDB', alteredSaveRefusedBeforeReceipts: true,
    interruptedSiteHadNoReceipts: true, retryReplayedCompletedSite: true, coldReadRecoveredEachExactReceipt: true,
    canonicalPhysicalSaveUnchanged: true, runtimeMounted: false }, null, 2) + '\n');
} finally {
  await browser?.close();
  await new Promise(done => server.close(done));
}
