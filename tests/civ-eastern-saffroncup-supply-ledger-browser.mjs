import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { readFile, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, resolve, sep } from 'node:path';

const [checkout, nativeReport, reportPath, ...extra] = process.argv.slice(2);
assert.ok(checkout && nativeReport && reportPath && !extra.length, 'Pass the v598 checkout, authenticated native cycle report and output path.');
const { chromium } = createRequire(import.meta.url)('playwright');
const root = resolve(checkout);
const head = '149febff4446fb3ffc06a7dd45447764cde40628';
const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim();
assert.equal(git('rev-parse', 'HEAD'), head);
assert.equal(git('diff', '--name-only', 'HEAD', '--', 'src/age-of-integration', 'src/age-of-discovery',
  'src/civilization/stock-settlement-commerce.mjs', 'src/civilization/saffroncup-stock-terms.mjs'), '');
const archived = JSON.parse(git('show', head + ':docs/developer-checkpoints/evidence/2026-12-12/v598-eastern-saffroncup-commerce-browser.json'));
const workday = JSON.parse(await readFile(nativeReport, 'utf8'));
assert.ok(archived.pass && archived.commerce.exactColdRecovery && workday.proof.exactNativeTown);
assert.deepEqual(archived.scope, workday.scope);
assert.equal(archived.placementSha256, workday.placementSha256);
assert.equal(archived.pavedStageSha256, workday.pavedStageSha256);
assert.equal(archived.ledger.citizen.id, workday.residentId);
assert.equal(workday.proof.completed.status.completedCycles, 1);
assert.deepEqual(archived.commerce.account, { wallet: 840, funds: 1160, stock: 7, revision: 3 });

const server = createServer(async (request, response) => {
  try {
    const path = decodeURIComponent(new URL(request.url, 'http://127.0.0.1').pathname);
    if (path === '/') {
      response.writeHead(200, { 'Content-Type': 'text/html' }).end('<!doctype html><title>Saffroncup ledger verification</title>');
      return;
    }
    const file = resolve(root, '.' + path);
    assert.ok(file.startsWith(root + sep));
    const type = extname(file) === '.json' ? 'application/json' : 'text/javascript';
    const bytes = await readFile(file);
    response.writeHead(200, { 'Content-Type': type }).end(bytes);
  } catch {
    response.writeHead(404).end();
  }
});
await new Promise(ready => server.listen(0, '127.0.0.1', ready));
let browser;
try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE_PATH, args: ['--disable-gpu'] });
  const context = await browser.newContext();
  const page = await context.newPage();
  await page.goto('http://127.0.0.1:' + server.address().port + '/');
  await page.evaluate(async input => {
    const [{ openStockSettlementCommerce }, { combinedVillagePlacementScope }, { GAMEPLAY_DB, GAMEPLAY_STORE },
      { mountainV8DatabaseFactory, V8_STORAGE_PREFIX }] = await Promise.all([
      import('/src/civilization/stock-settlement-commerce.mjs'), import('/src/civilization/service-placement.mjs'),
      import('/src/age-of-integration/gameplay-transactions.mjs'), import('/src/manual-biomes/mountain-v8-isolated-storage.mjs'),
    ]);
    const scope = combinedVillagePlacementScope(input.scope);
    const key = JSON.stringify([scope.worldId, scope.profileId, scope.generation]);
    const original = JSON.parse(input.raw);
    if (original.scope !== key) throw Error('The historical ledger does not belong to the selected site');
    const { merchantOffer } = JSON.parse(original.state);
    const database = V8_STORAGE_PREFIX + GAMEPLAY_DB;
    const storage = (mode, transfer) => new Promise((done, fail) => {
      const open = indexedDB.open(database, 1);
      open.onerror = () => fail(open.error);
      open.onupgradeneeded = () => open.result.createObjectStore(GAMEPLAY_STORE);
      open.onsuccess = () => {
        const db = open.result, transaction = db.transaction(GAMEPLAY_STORE, mode);
        const result = transfer(transaction.objectStore(GAMEPLAY_STORE));
        transaction.oncomplete = () => { db.close(); done(result.result); };
        transaction.onabort = () => { db.close(); fail(transaction.error); };
      };
    });
    // Seed this isolated database with the exact historical installed ledger.
    await storage('readwrite', store => store.put(input.raw, key));
    const read = () => storage('readonly', store => store.get(key));
    let staffed = true, cycle = 0, current = true;
    const host = { indexedDB: mountainV8DatabaseFactory(indexedDB), scope, seed: input.scope.seed,
      isCurrent: () => current, readSupplyCycle: () => cycle,
      readCounter: () => staffed ? { ...input.counter, canonicalId: merchantOffer.terms.merchantId, citizenId: input.residentId } : null };
    const openCommerce = () => openStockSettlementCommerce(host, { label: 'Saffroncup', terms: merchantOffer.terms,
      placementReference: merchantOffer.placementReference });
    window.verifyLedger = async () => {
      let venue = await openCommerce();
      if (!venue?.commerce || !await venue.commerce.refresh() || await read() !== input.raw) throw Error('Cycle zero changed the ledger');
      staffed = false;
      cycle = input.completedCycle;
      if (await venue.commerce.refresh() || await read() !== input.raw) throw Error('An unstaffed counter changed the ledger');
      staffed = true;
      const refresh = await Promise.all([venue.commerce.refresh(), venue.commerce.refresh()]);
      if (!refresh.every(Boolean)) throw Error('The original staffed counter could not reopen');
      const supplied = await read();
      current = false;
      if (await venue.commerce.refresh() || await read() !== supplied) throw Error('A retired counter changed the ledger');
      current = true;
      venue = await openCommerce();
      await venue.commerce.refresh();
      return { supplied, exactOwnerReopen: await read() === supplied };
    };
  }, { raw: archived.commerce.raw, scope: archived.scope, counter: archived.ledger.access, residentId: workday.residentId,
    completedCycle: workday.proof.completed.status.completedCycles });

  await context.setOffline(true);
  const replay = await page.evaluate(() => window.verifyLedger());
  const before = JSON.parse(archived.commerce.raw), after = JSON.parse(replay.supplied);
  const original = JSON.parse(before.state), supplied = JSON.parse(after.state);
  assert.equal(after.revision, before.revision + 1);
  assert.deepEqual(after.receipts.slice(0, -1), before.receipts);
  const receipt = after.receipts.at(-1);
  assert.equal(receipt.request.source, 'civ:commerce:restock');
  assert.equal(receipt.claim, 'supply:1:restock');
  assert.deepEqual(JSON.parse(receipt.outcome), { kind: 'adventure-merchant-restock', merchantId: original.merchantOffer.terms.merchantId,
    itemId: original.merchantOffer.terms.itemId, cycle: 1, quantity: 1 });
  assert.deepEqual(supplied.merchantAccount, { ...original.merchantAccount, stock: 8, revision: 4, lastSupplyCycle: 1 });
  assert.deepEqual(supplied.inventory, original.inventory);
  assert.equal(replay.exactOwnerReopen, true);
  const report = { head, scope: archived.scope, chromium: browser.version(), fixture: 'archived v598 ledger and verified native cycle',
    originalStaffedCounter: archived.ledger.access.point, originalResident: workday.residentId, cycleZeroPreserved: true,
    unstaffedCounterRefused: true, retiredCounterRefused: true, before: original.merchantAccount,
    after: supplied.merchantAccount, preservedInventory: supplied.inventory.stock, retainedReceipts: before.receipts.length,
    receipt, simultaneousRefreshesSettledOnce: true, exactOfflineOwnerReopen: true };
  await writeFile(reportPath, JSON.stringify(report, null, 2) + '\n');
} finally {
  await browser?.close();
  server.close();
}
