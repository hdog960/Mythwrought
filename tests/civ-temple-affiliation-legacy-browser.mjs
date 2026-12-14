import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { resolve, sep } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const courtRecovery = process.argv.includes('--court-recovery');
const old = execFileSync('git', ['show', 'c8676653c96ddc6738a082e6351ba51b46e86f19:src/age-of-integration/private-temple-discovery.mjs'], { cwd: root });
const prefix = '/src/age-of-integration/';
const server = createServer(async (req, res) => {
  try {
    const path = new URL(req.url, 'http://localhost').pathname;
    if (path === '/') return res.end('<!doctype html><title>Private affiliation legacy save check</title>');
    const source = resolve(root, '.' + path);
    const inSource = ['src', 'mob-preview'].some(directory => source.startsWith(resolve(root, directory) + sep));
    if (!inSource || !path.endsWith('.mjs')) return res.writeHead(404).end();
    res.setHeader('Content-Type', 'text/javascript');
    res.end(path === prefix + 'private-temple-discovery-v93.mjs' ? old : await readFile(source));
  } catch { res.writeHead(404).end(); }
});
await new Promise(done => server.listen(0, '127.0.0.1', done));
const { chromium } = createRequire(import.meta.url)('playwright');
let browser;
try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE_PATH || undefined });
  const context = await browser.newContext();
  const url = 'http://127.0.0.1:' + server.address().port;
  let page = await context.newPage();
  await page.goto(url);
  async function open(page, suffix = '', atAltar = true) {
    await page.evaluate(async ({ prefix, suffix, atAltar }) => {
      const { openPrivateTempleDiscovery } = await import(prefix + 'private-temple-discovery' + suffix + '.mjs');
      const { privateWillowchoirPlacement: placement, privateWillowchoirCourt: court } = await import('/src/civilization/willowchoir-altar.mjs');
      const { digest, canonicalId, sourceVersion, point, scope: { seed, generator } } = placement;
      const facts = { canonicalId, sourceVersion, placementDigest: digest, sourceRevision: 7 };
      window.atCourt = false;
      window.owner = await openPrivateTempleDiscovery({ indexedDB, scope: {
        worldId: 'world:' + seed, profileId: generator, generation: 'civ-host-fixture-temple-divinity',
      }, readVisit: () => atAltar && !window.atCourt ? { ...facts, point } : null,
      readCourtVisit: () => window.atCourt ? { ...facts, landmark: court.id, point: court.point } : null,
      verifyLease: () => true });
    }, { prefix, suffix, atAltar });
  }
  await open(page, '-v93');
  const oldDiscovery = await page.evaluate(async () => {
    const issued = await window.owner.discover(), saved = await window.owner.read();
    window.owner.close();
    return { issued, saved };
  });
  assert.equal(oldDiscovery.issued.receipt.revision, 1);
  assert.equal(Object.hasOwn(JSON.parse(oldDiscovery.saved.state), 'divinityPending'), false);
  await open(page);
  assert.deepEqual(await page.evaluate(() => window.owner.read()), oldDiscovery.saved);
  const interrupted = await page.evaluate(async () => {
    const write = IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = function (value, ...rest) {
      if (this.name === 'profiles' && typeof value === 'string' &&
          JSON.parse(value).receipts.at(-1)?.request.source === 'divinity-clear') {
        IDBObjectStore.prototype.put = write;
        throw new DOMException('Interrupted clear after active affiliation write', 'AbortError');
      }
      return write.call(this, value, ...rest);
    };
    const result = await window.owner.changeAffiliation('join'), saved = await window.owner.read();
    window.owner.close();
    return { result, saved };
  });
  assert.equal(interrupted.result.unknown, true, JSON.stringify(interrupted));
  assert.equal(interrupted.saved.revision, 4);
  assert.equal(JSON.parse(interrupted.saved.state).divinityPending.action, 'join');
  await page.close();
  page = await context.newPage();
  await page.goto(url);
  await open(page, '', false);
  const after = await page.evaluate(() => window.owner.read());
  assert.equal(after.revision, 5);
  const saved = JSON.parse(after.state);
  assert.equal(saved.divinityPending, null);
  assert.equal(saved.divinity.core.active, 'divinity:covenant:wandering-light');
  assert.equal(saved.divinity.core.records[0].devotion, 0);
  const original = await page.evaluate(request => window.owner.recover(request), oldDiscovery.issued.receipt.request);
  assert.deepEqual(original, { ok: true, replayed: true, receipt: oldDiscovery.issued.receipt });
  let court;
  if (courtRecovery) {
    const fresh = await browser.newContext();
    let visitor = await fresh.newPage();
    await visitor.goto(url);
    await open(visitor);
    const separated = await visitor.evaluate(async () => {
      if (!(await window.owner.discover()).ok || !(await window.owner.changeAffiliation('join')).ok)
        throw Error('Expected fixture membership');
      window.atCourt = true;
      const write = IDBObjectStore.prototype.put;
      IDBObjectStore.prototype.put = function (value, ...rest) {
        if (this.name === 'profiles' && typeof value === 'string' &&
            JSON.parse(value).receipts.at(-1)?.request.source === 'divinity:landmark-activity') {
          IDBObjectStore.prototype.put = write;
          throw new DOMException('Interrupted devotion after the first visit committed', 'AbortError');
        }
        return write.call(this, value, ...rest);
      };
      try { await window.owner.discoverCourt(); throw Error('Expected strict activity abort'); }
      catch (error) { if (error.name !== 'AbortError') throw error; }
      return window.owner.read();
    });
    assert.equal(separated.revision, 5);
    assert.equal(JSON.parse(separated.state).divinity.core.records[0].devotion, 0);
    await visitor.close();
    visitor = await fresh.newPage();
    await visitor.goto(url);
    await open(visitor, '', false);
    const resumed = await visitor.evaluate(() => window.owner.read());
    assert.equal(resumed.revision, 6);
    assert.equal(JSON.parse(resumed.state).divinity.core.records[0].devotion, 4);
    await fresh.close();

    const unaffiliated = await browser.newContext();
    const seeker = await unaffiliated.newPage();
    await seeker.goto(url);
    await open(seeker);
    const later = await seeker.evaluate(async () => {
      window.atCourt = true;
      const before = await window.owner.discoverCourt();
      window.atCourt = false;
      if (!(await window.owner.discover()).ok || !(await window.owner.changeAffiliation('join')).ok)
        throw Error('Expected subsequent affiliation');
      window.atCourt = true;
      return { before, repeated: await window.owner.discoverCourt(), saved: await window.owner.read() };
    });
    assert.equal(later.before.credited, 0);
    assert.deepEqual(later.repeated, later.before);
    assert.equal(later.saved.revision, 5);
    assert.equal(JSON.parse(later.saved.state).divinity.core.records[0].devotion, 0);
    await unaffiliated.close();
    court = { durableVisitBeforeAbort: separated.revision, recoveredActivity: resumed.revision, exactDevotion: 4,
      lateAffiliationCannotCreditPriorVisit: true };
  }
  console.log(JSON.stringify({ priorHead: 'c8676653c96ddc6738a082e6351ba51b46e86f19', chromium: browser.version(),
    visitFixture: 'pinned Willowchoir receipt geometry', oldDiscoveryRevision: 1, oldDiscoveryBytesReadExactly: true,
    capturedPendingRevision: 4, coldClearRevision: after.revision, recoveredAwayFromAltar: true, active: saved.divinity.core.active,
    originalDiscoveryReceiptPreserved: true, ...(court ? { court } : {}) }, null, 2));
} finally {
  await browser?.close();
  await new Promise(done => server.close(done));
}
