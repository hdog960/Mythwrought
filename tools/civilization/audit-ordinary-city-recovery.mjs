import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { resolve, sep } from 'node:path';
import { openVillagePlacementStage, villagePlacementStageScope } from '../../src/civilization/placement-stage.mjs';
import { storageForVillageImage } from './village-plot-replay.mjs';

const [stagePath] = process.argv.slice(2);
assert.ok(stagePath && process.argv.length === 3, 'Pass the signed city stage for a disposable ordinary save rehearsal.');
const { placement, paved } = JSON.parse(await readFile(stagePath, 'utf8'));
const scope = villagePlacementStageScope(placement);
const initial = openVillagePlacementStage(placement, scope).stage;
const road = openVillagePlacementStage(paved, scope).stage;
assert.ok(initial && road?.road);
assert.deepEqual(initial.staged, road.before);
const storage = storageForVillageImage(scope.seed, initial.before);
const entries = Array.from({ length: storage.length }, (_, index) => {
  const key = storage.key(index);
  return [key, storage.getItem(key)];
});
const { chromium } = createRequire(import.meta.url)('playwright');
const root = resolve(import.meta.dirname, '../..');
const server = createServer(async (request, response) => {
  try {
    const path = new URL(request.url, 'http://localhost').pathname;
    if (path === '/') return response.writeHead(200, { 'Content-Type': 'text/html' }).end('<title>Ordinary save rehearsal</title>');
    const file = resolve(root, '.' + path);
    if (!file.startsWith(resolve(root, 'src') + sep)) return response.writeHead(404).end();
    const source = await readFile(file);
    return response.writeHead(200, { 'Content-Type': 'text/javascript' }).end(source);
  } catch {
    return response.writeHead(404).end();
  }
});
await new Promise(ready => server.listen(0, '127.0.0.1', ready));
let browser;
try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE_PATH || undefined });
  const url = 'http://127.0.0.1:' + server.address().port;
  const rehearsal = async (page, phase, predecessor) => page.evaluate(async ({ phase, predecessor, scope, entries, placement, paved }) => {
    const [placementOwner, placementStage, service, saveRepair, transaction, runtime, seeds, roster, inventory, terrain] = await Promise.all([
      import('/src/civilization/placement-owner.mjs'), import('/src/civilization/placement-stage.mjs'),
      import('/src/civilization/service-placement.mjs'), import('/src/civilization/placement-save-repair.mjs'),
      import('/src/age-of-integration/gameplay-transactions.mjs'), import('/src/manual-biomes/m2-runtime-bridge.mjs'),
      import('/src/seeds.mjs'), import('/src/age-of-integration/private-roster-adoption.mjs'),
      import('/src/age-of-integration/private-inventory-ports.mjs'), import('/src/terrain-save-runs.mjs'),
    ]);
    const { seed, generator } = scope;
    const require = (condition, message) => { if (!condition) throw Error(message); };
    const same = (left, right) => JSON.stringify(left) === JSON.stringify(right);
    const unusedWorld = seeds.worldSlotKey(180);
    const witnessKey = placementOwner.villagePlacementWitnessKey(seed);
    const transactionScope = { worldId: 'world:' + seed, profileId: generator, generation: 'civ-ordinary-rehearsal' };
    let current = true;
    const baseKeys = new Set(saveRepair.villagePlacementSaveKeys(seed).base);
    // Rehearse the codec on just this slot's original key names. This bridge
    // is local to the disposable browser and is never registered with the game.
    const compact = {
      getItem(key) {
        const raw = localStorage.getItem(key);
        return baseKeys.has(key) ? terrain.expandTerrainStorage(raw) : raw;
      },
      setItem(key, raw) { localStorage.setItem(key, baseKeys.has(key) ? terrain.packTerrainStorage(raw) : raw); },
      removeItem(key) { localStorage.removeItem(key); },
    };
    const options = { storage: phase === 'raw-quota' ? localStorage : compact, isolated: false, scope,
      verifyWriteAuthority: () => current };
    const stage = record => placementStage.openVillagePlacementStage(record, scope).stage;
    const match = (record, saves) => {
      const { staged } = stage(record);
      return same(saveRepair.readVillagePlacementSave(saves, seed, { includePack3: Object.hasOwn(staged, 'pack3') }), staged);
    };
    async function recover(reference, request) {
      if (request.evidence !== reference) return null;
      const reader = await transaction.openGameplayTransactions({ indexedDB, scope: transactionScope,
        readContext: () => ({ ...transactionScope, actorId: inventory.privateCivilizationActor, mode: 'survival', active: current, writable: current }),
        canInitialize: () => false, initialState: '{}', validateState: raw => roster.validPrivateCivilizationState(raw) && JSON.parse(raw).settlement === scope.site,
        plan: () => null,
      });
      try { return await reader.recover(request); } finally { reader.close(); }
    }
    function reopen(record, request) {
      return placementOwner.withReconciledVillageWorld({ ...options, seed, generator,
        readCommittedReceipt: reference => recover(reference, request) }, (result, saves) => {
        const opened = runtime.openM2World(saves, runtime.planM2WorldChoice(String(seed)));
        require(saves.isCurrent() && match(record, saves), 'The ordinary save differs from the exact staged image');
        require(opened.source === 'primary' && opened.base.generationProfile?.generator === generator,
          'The original world owner must reopen the unprefixed primary');
        return result;
      });
    }
    if (phase !== 'reopen') {
      for (const [key, value] of entries) localStorage.setItem(key, value);
      localStorage.setItem(unusedWorld, 'untouched ordinary world');
      current = false;
      const refused = await placementOwner.withVillagePlacementOwner(options, owner => owner.prepare(placement));
      require(refused.state === 'write-authority' && localStorage.getItem(witnessKey) === null &&
        entries.every(([key, value]) => localStorage.getItem(key) === value), 'A revoked ordinary writer created a witness');
      current = true;
      function apply(record) {
        const { staged } = stage(record);
        const keyGroups = saveRepair.villagePlacementSaveKeys(seed, { includePack3: Object.hasOwn(staged, 'pack3') });
        return placementOwner.withVillagePlacementOwner(options, async owner => {
          require((await owner.prepare(record)).state === 'prior', 'The ordinary save differs from the recorded predecessor');
          const written = await owner.apply(writer => {
            for (const [name, keys] of Object.entries(keyGroups)) for (const [index, key] of keys.entries()) {
              const value = staged[name][index];
              if (writer.getItem(key) === value) continue;
              if (value === null) writer.removeItem(key);
              else writer.setItem(key, value);
            }
          });
          require(written.state === 'staged', 'The original placement writer did not reach the signed stage');
        });
      }
      if (phase === 'raw-quota') {
        try { await apply(placement); }
        catch (error) {
          require(error.name === 'QuotaExceededError', String(error));
          require(localStorage.getItem(witnessKey) !== null && localStorage.getItem(unusedWorld) === 'untouched ordinary world',
            'The raw quota interruption lost recovery evidence or an unrelated world');
          return { rawTerrainExceededQuota: true, rawQuotaKeptWitness: true };
        }
        throw Error('The raw schema-1 city unexpectedly fit within Chromium localStorage');
      }
      await apply(placement);
      const first = await service.commitStagedVillageCohort({ ...options, indexedDB, transactionScope, record: placement,
        includePlacementIdentities: true });
      require(first.ok && first.receipt.revision === 1, JSON.stringify(first));
      require((await reopen(placement, first.receipt.request)).state === 'finalized', 'Placement did not finalize in the ordinary slot');
      await apply(paved);
      const road = await service.commitStagedVillageRoad({ ...options, indexedDB, transactionScope, record: paved,
        predecessors: [first.receipt.request] });
      require(road.ok && road.receipt.revision === 2 && localStorage.getItem(witnessKey) !== null, JSON.stringify(road));
      return { placement: first.receipt, road: road.receipt, revokedAuthorityRefused: true };
    }
    require(localStorage.getItem(witnessKey) !== null, 'The cold page must find the interrupted paving witness');
    const reopened = await reopen(paved, predecessor.road.request);
    require(reopened.ok && reopened.state === 'finalized' && reopened.revision === 2, JSON.stringify(reopened));
    const retry = await service.commitStagedVillageRoad({ ...options, indexedDB, transactionScope, record: paved });
    require(retry.ok && retry.replayed && same(retry.receipt, predecessor.road), 'A repeated road request changed its durable receipt');
    require(localStorage.getItem(witnessKey) === null && localStorage.getItem(unusedWorld) === 'untouched ordinary world',
      'Ordinary recovery affected the unrelated world or left a witness');
    const savedBase = [...baseKeys].map(key => localStorage.getItem(key));
    require(savedBase.every(raw => raw.startsWith('mythwrought-terrain-runs-v1:')), 'The saved base does not use terrain runs');
    return { exactColdOrdinarySave: true, roadRetryReplayed: true, unrelatedOrdinarySavePreserved: true,
      nativeBaseCharacters: stage(paved).staged.base.reduce((total, raw) => total + raw.length, 0),
      storedBaseCharacters: savedBase.reduce((total, raw) => total + raw.length, 0) };
  }, { phase, predecessor, scope, entries, placement, paved });
  const rawContext = await browser.newContext();
  const rawPage = await rawContext.newPage();
  await rawPage.goto(url);
  const quota = await rehearsal(rawPage, 'raw-quota');
  await rawContext.close();
  const context = await browser.newContext();
  const first = await context.newPage();
  await first.goto(url);
  const prepared = await rehearsal(first, 'stage');
  await first.close();
  const second = await context.newPage();
  await second.goto(url);
  const recovered = await rehearsal(second, 'reopen', prepared);
  const sha = value => createHash('sha256').update(value).digest('hex');
  console.log(JSON.stringify({ scope, chromium: browser.version(), placementSha256: sha(placement), pavedStageSha256: sha(paved),
    receiptRevisions: [prepared.placement.revision, prepared.road.revision], revokedAuthorityRefused: prepared.revokedAuthorityRefused,
    ...quota, ...recovered }, null, 2));
} finally {
  await browser?.close();
  server.close();
}
