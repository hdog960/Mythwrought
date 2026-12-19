import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { resolve, sep } from 'node:path';

const startup = process.argv[2] === '--startup';
const fixture = startup ? null : JSON.parse(await readFile(process.argv[2], 'utf8'));
const { chromium } = createRequire(import.meta.url)('playwright');
const source = resolve(import.meta.dirname, '../../src');
const assets = resolve(import.meta.dirname, '../../assets/civilization/negative88-authored');
const server = createServer(async (request, response) => {
  try {
    const { pathname } = new URL(request.url, 'http://localhost');
    if (pathname === '/') return response.writeHead(200, { 'Content-Type': 'text/html' }).end('<title>Reviewed settlement receipts</title>');
    if (/^\/assets\/civilization\/negative88-authored\/((desert|temperate)\.stage|terrain-runs)\.json\.gz$/.test(pathname)) {
      const archive = await readFile(resolve(assets, pathname.split('/').at(-1)));
      return response.writeHead(200, { 'Content-Type': 'application/gzip' }).end(archive);
    }
    const file = resolve(source, decodeURIComponent(pathname.slice(1)));
    if (!file.startsWith(source + sep) || !file.endsWith('.mjs')) return response.writeHead(404).end();
    const bytes = await readFile(file);
    response.writeHead(200, { 'Content-Type': 'text/javascript' }).end(bytes);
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
  if (startup) await auditStartup(context, url, browser.version());
  else await auditReceipts(context, url, browser.version());
} finally {
  await browser?.close();
  await new Promise(done => server.close(done));
}

async function auditReceipts(context, url, version) {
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
  process.stdout.write(JSON.stringify({ engine: 'Chromium', version, scope: fixture.scope, sites,
    concurrentStorage: 'native Web Locks and strict IndexedDB', alteredSaveRefusedBeforeReceipts: true,
    interruptedSiteHadNoReceipts: true, retryReplayedCompletedSite: true, coldReadRecoveredEachExactReceipt: true,
    canonicalPhysicalSaveUnchanged: true, runtimeMounted: false }, null, 2) + '\n');
}

async function auditStartup(context, url, version) {
  async function step(phase) {
    const page = await context.newPage();
    try {
      if (phase === 'archive') await page.route('**/desert.stage.json.gz', route => route.fulfill({
        status: 200, contentType: 'application/gzip', body: Buffer.alloc(271659),
      }));
      await page.goto(url);
      return await page.evaluate(async phase => {
        const { WORLD_ASCENSION_CONNECTED_GALLERIES_GENERATOR: generator } = await import('/environment-ground.mjs');
        const { openCombinedVillagePlayLease, reviewedSettlementReservationKey } = await import('/civilization/placement-owner.mjs');
        const { reviewedAuthoredReservationValue } = await import('/civilization/reviewed-authored-source.mjs');
        const { finishReviewedAuthoredStartup, openReadyReviewedAuthoredSlot } = await import('/civilization/reviewed-authored-startup.mjs');
        const { mountainV8Storage } = await import('/manual-biomes/mountain-v8-isolated-storage.mjs');
        const { createMountainV8IsolatedWorld } = await import('/manual-biomes/mountain-v8-new-world-admission.mjs');
        const { openM2World, planM2WorldChoice, saveM2World } = await import('/manual-biomes/m2-runtime-bridge.mjs');
        const { mountSettlementConstruction } = await import('/civilization/settlement-materializer.mjs');
        const { pack2StorageKey } = await import('/pack2-world.mjs');
        const { authoredTerrainSlotKey } = await import('/persistence.mjs');
        const { worldSlotKey } = await import('/seeds.mjs');
        const { BLOCK } = await import('/voxel.mjs');
        const seed = -88, scope = { seed, generator }, start = worldSlotKey(151), sentinel = 'Historical world record';
        const native = mountainV8Storage(localStorage), marker = reviewedSettlementReservationKey(seed);
        const reservation = reviewedAuthoredReservationValue(seed, generator);
        const finish = storage => finishReviewedAuthoredStartup({ storage, indexedDB, ...scope, reservation, verifyCurrent: () => true });
        const nativePlay = () => openCombinedVillagePlayLease({ storage: localStorage, seed });
        const pending = async () => {
          try { (await nativePlay()).close(); return false; } catch (error) { return error.message.includes('preparation is pending'); }
        };
        if (phase === 'archive') {
          const { world } = await createMountainV8IsolatedWorld(String(seed), { confirmed: true, generator });
          if (!saveM2World(native, world, { select: false }).ok) throw Error('Initial world did not save');
          localStorage.setItem(start, sentinel);
          const protectedSlot = await finish(localStorage);
          native.setItem(marker, reservation);
          let message;
          try { await finish(localStorage); } catch (error) { message = error.message; }
          return { protectedSlot, message, reserved: await pending(), bound: native.getItem(authoredTerrainSlotKey(seed)) !== null };
        }
        if (phase === 'interrupt') {
          const name = pack2StorageKey(seed);
          const interrupted = {
            get length() { return localStorage.length; }, key: index => localStorage.key(index),
            getItem: key => localStorage.getItem(key), removeItem: key => localStorage.removeItem(key),
            setItem(key, bytes) {
              if (key.endsWith(':' + name)) throw Error('Simulated interruption before Pack 2 primary');
              localStorage.setItem(key, bytes);
            },
          };
          let message;
          try { await finish(interrupted); } catch (error) { message = error.message; }
          return { message, reserved: await pending(), journal: Boolean(native.getItem(name + '-journal')),
            primary: native.getItem(name), bound: native.getItem(authoredTerrainSlotKey(seed)) !== null };
        }
        if (phase === 'retry') {
          const result = await finish(localStorage);
          return { ok: result.ok, state: result.state, reserved: native.getItem(marker) !== null };
        }
        const lease = await nativePlay();
        try {
          const ready = await openReadyReviewedAuthoredSlot({ storage: localStorage, indexedDB, ...scope, isCurrent: lease.isCurrent });
          if (!ready) throw Error('Cold reader had no verified terrain or receipt pairs');
          const { world } = openM2World(native, planM2WorldChoice(String(seed)), { authoredTerrain: ready.authoredTerrain });
          const layers = mountSettlementConstruction(world, native);
          const authoredCell = [2360, 13, 1014];
          if (world.get(...authoredCell) !== BLOCK.WOOD || !world.set(...authoredCell, BLOCK.AIR) ||
              !saveM2World(native, world, { select: false }).ok)
            throw Error('Native player edit did not save');
          const reopened = openM2World(native, planM2WorldChoice(String(seed)), { authoredTerrain: ready.authoredTerrain }).world;
          return { sites: ready.pairs.map(({ scope, placement, paving }) => ({ site: scope.site, revisions: [placement.revision, paving.revision] })),
            pack2: reopened.pack2Snapshot().cells.length, manual14: layers.manual14.snapshot().entries.length,
            pack5: layers.pack5.snapshot().entries.length, historicalExact: localStorage.getItem(start) === sentinel,
            playerEdit: reopened.get(...authoredCell) === BLOCK.AIR };
        } finally { lease.close(); }
      }, phase);
    } finally { await page.close(); }
  }
  const archive = await step('archive');
  assert.equal(archive.protectedSlot.state, 'startup-changed');
  assert.match(archive.message, /pinned hash/);
  assert.equal(archive.reserved, true);
  assert.equal(archive.bound, false);
  const interrupted = await step('interrupt');
  assert.match(interrupted.message, /before Pack 2 primary/, JSON.stringify(interrupted));
  assert.deepEqual({ ...interrupted, message: undefined }, { message: undefined, reserved: true, journal: true, primary: null, bound: true });
  assert.deepEqual(await step('retry'), { ok: true, state: 'complete', reserved: false });
  const cold = await step('cold');
  assert.deepEqual(cold.sites.map(site => site.revisions), [[1, 2], [1, 2]]);
  assert.deepEqual([cold.pack2, cold.manual14, cold.pack5], [5123, 1214, 97]);
  assert.equal(cold.historicalExact, true);
  assert.equal(cold.playerEdit, true);
  process.stdout.write(JSON.stringify({ engine: 'Chromium', version, cold, changedArchiveRefused: true,
    unreservedSlotProtected: true, playDeniedUntilStartupComplete: true, interruptedPack2JournalRecovered: true,
    normalGameMounted: false }, null, 2) + '\n');
}
