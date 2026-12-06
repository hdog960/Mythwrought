import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { resolve, sep } from 'node:path';

const { chromium } = createRequire(import.meta.url)('playwright');
const source = resolve(import.meta.dirname, '..', 'src');
const server = createServer(async (request, response) => {
  try {
    const { pathname } = new URL(request.url, 'http://localhost');
    if (pathname === '/') return response.writeHead(200, { 'Content-Type': 'text/html' }).end('<title>Merchant recovery</title>');
    const file = resolve(source, decodeURIComponent(pathname.slice(1)));
    if (!file.startsWith(source + sep) || !file.endsWith('.mjs')) return response.writeHead(404).end();
    const bytes = await readFile(file);
    return response.writeHead(200, { 'Content-Type': 'text/javascript' }).end(bytes);
  } catch {
    return response.writeHead(404).end();
  }
});
await new Promise(ready => server.listen(0, '127.0.0.1', ready));

let browser;
try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE_PATH });
  const context = await browser.newContext();
  const url = 'http://127.0.0.1:' + server.address().port;
  async function rehearse(phase) {
    const page = await context.newPage();
    await page.goto(url);
    try {
      return await page.evaluate(async phase => {
        const require = (condition, message) => { if (!condition) throw Error(message); };
        const { openPrivateMerchantTransactions } = await import('/age-of-integration/private-merchant-transactions.mjs');
        const { GAMEPLAY_DB, GAMEPLAY_STORE } = await import('/age-of-integration/gameplay-transactions.mjs');
        const scope = { worldId: 'world:42', profileId: 'merchant:browser', generation: 'recovery:1' };
        const terms = { merchantId: 'market:merchant', placementVersion: 'version:1', itemId: 'artifice:material:dry-twig',
          currencyRef: 'market:currency', catalogRevision: 'catalog:1', valuationRevision: 'valuation:1',
          stockPolicyRevision: 'stock:1', stockCapacity: 10, stock: 8, playerFunds: 1000, merchantFunds: 1000,
          items: 1, baseUnits: 100, regionBps: 10000, rarityBps: 10000, conditionBps: 10000,
          productionFunding: { treasury: 100, units: 50, revision: 'craft:1', recipeId: 'craft:slat', fundRef: 'market:treasury' } };
        const sourceReceipt = { claim: 'craft:receipt', revision: 1, request: { sourceRevision: '1' } };
        const expected = { wallet: 890, funds: 1160, stock: 9, revision: 3, treasury: 50, lastSupplyCycle: 1 };
        const equal = (a, b) => JSON.stringify(a) === JSON.stringify(b);
        const open = () => openPrivateMerchantTransactions({ indexedDB, scope, terms, verifyLease: () => true,
          readCounter: () => phase === 'write' ? {
            canonicalId: terms.merchantId, sourceVersion: terms.placementVersion, sourceRevision: 1,
          } : null, readProductionReceipt: async () => sourceReceipt, readSupplyCycle: () => 1 });
        async function state() {
          const owner = await open();
          try {
            const result = await owner.read();
            require(result.ok, 'Merchant state unavailable');
            return JSON.parse(result.state);
          } finally { owner.close(); }
        }
        if (phase === 'write') {
          const owner = await open();
          try {
            require((await owner.fund({})).ok, 'Funding failed');
            require((await owner.fund({})).replayed, 'Repeated funding changed the balance');
            for (const side of ['buy', 'sell']) {
              if (side === 'sell') require((await owner.restock()).ok, 'Restock failed');
              const quote = await owner.quote(side, side === 'buy' ? 2 : 1);
              require(quote.ok && (await owner.submit(quote.quoteId)).status === 'committed', 'Trade failed');
            }
            const result = JSON.parse((await owner.read()).state);
            require(equal(result.economy, expected), 'Native transactions did not produce the expected finite balances');
            return result;
          } finally { owner.close(); }
        }
        const cold = await state();
        require(equal(cold.economy, expected) && cold.inventory.stock[terms.itemId] === 2, 'Cold economy changed');
        const db = await new Promise((resolve, reject) => {
          const request = indexedDB.open(GAMEPLAY_DB);
          request.onsuccess = () => resolve(request.result);
          request.onerror = () => reject(request.error);
        });
        const key = JSON.stringify([scope.worldId, scope.profileId, scope.generation]);
        const read = () => new Promise((resolve, reject) => {
          const request = db.transaction(GAMEPLAY_STORE).objectStore(GAMEPLAY_STORE).get(key);
          request.onsuccess = () => resolve(request.result);
          request.onerror = () => reject(request.error);
        });
        const write = bytes => new Promise((resolve, reject) => {
          const transaction = db.transaction(GAMEPLAY_STORE, 'readwrite', { durability: 'strict' });
          transaction.objectStore(GAMEPLAY_STORE).put(bytes, key);
          transaction.oncomplete = resolve;
          transaction.onerror = () => reject(transaction.error);
        });
        try {
          const original = await read();
          const rejectedChanges = ['wallet', 'funds', 'stock', 'treasury'];
          for (const field of rejectedChanges) {
            const profile = JSON.parse(original), altered = JSON.parse(profile.state);
            altered.economy[field]++;
            profile.state = JSON.stringify(altered);
            const bytes = JSON.stringify(profile);
            await write(bytes);
            const rejection = await state().then(() => false, error => error.message.includes('receipts do not match'));
            require(rejection && await read() === bytes, 'Replay accepted or replaced an altered ' + field);
          }
          const foreign = JSON.parse(original);
          const reservation = foreign.receipts.find(row => row.request.source === 'civ:commerce:reserve');
          const reserveOutcome = JSON.parse(reservation.outcome);
          reserveOutcome.pending.scope.worldId = 'world:-42';
          reservation.outcome = JSON.stringify(reserveOutcome);
          const foreignBytes = JSON.stringify(foreign);
          await write(foreignBytes);
          const denied = await state().then(() => false, error => error.message.includes('receipts do not match'));
          require(denied && await read() === foreignBytes, 'A different world reservation authorized a trade');

          // Reopen at the first stored reservation, before its item or currency effect.
          const interrupted = JSON.parse(original);
          const reserved = interrupted.receipts.find(row => row.request.source === 'civ:commerce:reserve');
          const pending = JSON.parse(reserved.outcome).pending;
          const preTrade = JSON.parse(interrupted.state);
          preTrade.adventure = { pendingTrade: pending };
          preTrade.economy = { wallet: 1050, funds: 1000, stock: 8, revision: 0, treasury: 50 };
          preTrade.inventory = { ...preTrade.inventory, revision: 1, stock: { [terms.itemId]: 1 } };
          interrupted.revision = reserved.revision;
          interrupted.receipts = interrupted.receipts.slice(0, reserved.revision);
          interrupted.state = JSON.stringify(preTrade);
          await write(JSON.stringify(interrupted));
          const actor = await open();
          try { require((await actor.recover()).status === 'denied', 'The interruption was not cancelled'); }
          finally { actor.close(); }
          const cancelled = await state();
          require(cancelled.adventure.pendingTrade === null && equal(cancelled.economy, preTrade.economy) &&
            equal(cancelled.inventory, preTrade.inventory), 'A cancelled reservation moved money, stock or inventory');

          await write(original);
          require(equal(await state(), cold), 'The exact original merchant account did not reopen');
          return { state: cold, rejectedChanges, foreignReservationRefused: true, coldCancellationPreservedBalances: true };
        } finally { db.close(); }
      }, phase);
    } finally { await page.close(); }
  }

  const initial = await rehearse('write');
  const cold = await rehearse('cold');
  assert.deepEqual(cold.state, initial);
  console.log(JSON.stringify({ chromium: browser.version(), exactColdState: true, changedBalancesRefused: cold.rejectedChanges,
    foreignReservationRefused: cold.foreignReservationRefused, coldCancellationPreservedBalances: cold.coldCancellationPreservedBalances,
    wallet: cold.state.economy.wallet, merchantFunds: cold.state.economy.funds, stock: cold.state.economy.stock,
    treasury: cold.state.economy.treasury, inventoryItems: cold.state.inventory.stock['artifice:material:dry-twig'] }, null, 2));
} finally {
  await browser?.close();
  server.close();
}
