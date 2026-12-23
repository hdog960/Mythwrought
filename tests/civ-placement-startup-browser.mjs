import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { resolve, sep } from 'node:path';
import { villagePlacementWitnessKey } from '../src/civilization/placement-owner.mjs';
import { villagePlacementStageScope, villagePlacementReceiptReference } from '../src/civilization/placement-stage.mjs';
import { mountainV8Storage } from '../src/manual-biomes/mountain-v8-isolated-storage.mjs';

const root = resolve(import.meta.dirname, '..');
const [uniPath] = process.argv.slice(2);
assert.ok(uniPath && process.execArgv.some(arg => arg.startsWith('--localstorage-file=')),
  'Use the disposable Web Storage file produced by the --durable audit and the pinned UNI checkout');
const uni = resolve(uniPath);
const git = (...args) => execFileSync('git', args, { cwd: uni, encoding: 'utf8' }).trim();
assert.equal(git('rev-parse', 'HEAD'), '57a119b6dd37ebb531ec53d6c6faa1bfce64d11d');
assert.equal(git('status', '--porcelain'), '');
const witness = mountainV8Storage(localStorage).getItem(villagePlacementWitnessKey(180));
const scope = villagePlacementStageScope(witness);
assert.ok(scope && scope.seed === 180);
const recordSha256 = createHash('sha256').update(witness).digest('hex');
assert.equal(recordSha256, '908309b5819f61b7d0aaaab855972b45b5850728de2471131a75e95cbe633ba1');
const reference = villagePlacementReceiptReference(scope, recordSha256);

const server = createServer(async (request, response) => {
  try {
    const path = new URL(request.url, 'http://localhost').pathname;
    if (path === '/') return response.writeHead(200, { 'Content-Type': 'text/html' }).end('<!doctype html><title>CIV recovery fixture</title>');
    const base = path.startsWith('/uni/src/') ? uni : root;
    const relative = base === uni ? path.slice('/uni/'.length) : path.slice(1);
    const file = resolve(base, relative);
    if (!relative.startsWith('src/') || !file.startsWith(base + sep + 'src' + sep) || !file.endsWith('.mjs'))
      return response.writeHead(404).end();
    const bytes = await readFile(file);
    return response.writeHead(200, { 'Content-Type': 'text/javascript' }).end(bytes);
  } catch {
    return response.writeHead(404).end();
  }
});
await new Promise(ready => server.listen(0, '127.0.0.1', ready));
const { chromium } = createRequire(import.meta.url)('playwright');
let browser;
try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE_PATH || undefined });
  const context = await browser.newContext();
  const openTab = async () => {
    const page = await context.newPage();
    await page.goto('http://127.0.0.1:' + server.address().port);
    await page.evaluate(async ({ record, scope, reference }) => {
      const { withVillagePlacementOwner, withReconciledVillageWorld, villagePlacementWitnessKey } =
        await import('/src/civilization/placement-owner.mjs');
      const { readVillagePlacementSave, villagePlacementSaveKeys } = await import('/src/civilization/placement-save-repair.mjs');
      const { inspectVillagePlacementStage } = await import('/src/civilization/placement-stage.mjs');
      const { civFixtureStorage } = await import('/src/civilization/game-host-fixture.mjs');
      const { openM2World, planM2WorldChoice, saveM2World } = await import('/src/manual-biomes/m2-runtime-bridge.mjs');
      const { createManual14SavedBridge } = await import('/src/builder-assets/manual14-layer.mjs');
      const { createPack5LiveAdapter } = await import('/src/pack5-integration/live-adapter.mjs');
      const { WATER_CANDIDATE_ID, waterCell } = await import('/src/block-packs/pack-2/water.mjs');
      const { savePack2LiveWorld } = await import('/src/pack2-world.mjs');
      const { saveWorldSafe } = await import('/src/persistence.mjs');
      const { SELECTED_SEED_KEY, worldSlotKey } = await import('/src/seeds.mjs');
      const { createLiveMobSession, mobSaveKey } = await import('/src/mobs/live-game.mjs');
      const { createMobSourceRevision } = await import('/src/mobs/source-edit-epoch.mjs');
      const { findSafeSpawn } = await import('/src/physics.mjs');
      const { adoptPrivateCreatureRoster, validPrivateCivilizationState } =
        await import('/src/age-of-integration/private-roster-adoption.mjs');
      const { openGameplayTransactions } = await import('/uni/src/age-of-integration/gameplay-transactions.mjs');
      const { before, staged } = JSON.parse(JSON.parse(record).raw);
      const { rawStorage, worldStorage: storage, databaseFactory } = civFixtureStorage(localStorage, indexedDB);
      const { seed, generator, site } = scope;
      const keys = villagePlacementSaveKeys(seed);
      const primary = worldSlotKey(seed);
      const witnessKey = villagePlacementWitnessKey(seed);
      const options = { storage: rawStorage, isolated: true, scope, verifyWriteAuthority: identity => identity.seed === seed && identity.isolated };
      const check = (condition, label) => { if (!condition) throw Error(label); };
      const actorId = 'civ-builder';
      const uniScope = { worldId: 'world:' + seed, profileId: generator, generation: 'civ-browser-audit' };
      const request = { actorId, source: 'civ:placement', sourceRevision: '0', attemptId: site, expectedRevision: 0, evidence: reference };
      const finalState = JSON.stringify({ settlement: site });
      const tx = () => openGameplayTransactions({ indexedDB: databaseFactory, scope: uniScope,
        readContext: () => ({ ...uniScope, actorId, mode: 'survival', active: true, writable: true }),
        canInitialize: () => true, initialState: '{}', validateState: value => value === '{}' || validPrivateCivilizationState(value),
        plan: q => q.evidence === reference && inspectVillagePlacementStage(storage, record, scope).state === 'staged'
          ? { claim: site, state: finalState, outcome: reference } : null,
      });
      let starts = 0;
      const boot = db => withReconciledVillageWorld({ ...options, seed, generator,
        readCommittedReceipt: value => { check(value === reference, 'receipt reference'); return db.recover(request); },
      }, result => { starts++; return result; });
      window.civ = {
        hold() {
          localStorage.setItem(primary, 'ordinary slot sentinel');
          storage.setItem(SELECTED_SEED_KEY, String(seed));
          for (const [owner, names] of Object.entries(keys)) names.forEach((key, i) => {
            if (before[owner][i] !== null) storage.setItem(key, before[owner][i]);
          });
          withVillagePlacementOwner(options, async owner => {
            check((await owner.prepare(record)).state === 'prior', 'witness preparation');
            const result = await owner.apply(writes => {
              // Seed the already-verified construction sidecars of the exact
              // fixture, then reproduce an interruption in the real save code.
              for (const owner of ['manual14', 'pack5']) keys[owner].forEach((key, i) => {
                if (staged[owner][i] !== null) writes.setItem(key, staged[owner][i]);
              });
              const image = new Map(Object.entries(keys).flatMap(([owner, names]) =>
                names.map((key, i) => [key, staged[owner][i]])));
              const { world } = openM2World({ getItem: key => image.get(key) ?? null }, planM2WorldChoice(String(seed)));
              check(savePack2LiveWorld(writes, world).ok, 'Pack 2 save');
              const result = saveWorldSafe({ ...writes, setItem(key, value) {
                if (key === primary) throw Error('Injected primary interruption');
                writes.setItem(key, value);
              } }, world.base, { select: false });
              check(!result.ok && result.detail.includes('Injected primary interruption'), 'base interruption');
            });
            window.writerState = result.state;
            await new Promise(() => {});
          }).catch(error => { window.writerState = error.message; });
        },
        async busy() {
          const result = await withReconciledVillageWorld({ ...options, seed, generator,
            readCommittedReceipt: () => { throw Error('Busy tab read a receipt'); } },
          () => { throw Error('Busy tab mounted a world'); });
          return result;
        },
        async recover() {
          let db = await tx();
          check((await db.initialize()).ok, 'strict IndexedDB initialization');
          const missing = await boot(db);
          check(starts === 0 && storage.getItem(witnessKey) === record, 'premature startup');
          check(JSON.stringify(readVillagePlacementSave(storage, seed)) === JSON.stringify(staged), 'native journal recovery');
          const committed = await withVillagePlacementOwner(options, () => db.commit(request));
          check(committed.ok, 'strict IndexedDB receipt commit');
          db.close();
          db = await tx();
          const started = await boot(db);
          const persisted = await db.read();
          db.close();
          return { missing, started, starts, persisted, witnessCleared: storage.getItem(witnessKey) === null,
            exactPhysicalBytes: JSON.stringify(readVillagePlacementSave(storage, seed)) === JSON.stringify(staged),
            ordinarySlotPreserved: localStorage.getItem(primary) === 'ordinary slot sentinel' };
        },
        play() {
          let savePort;
          const target = [430, 256, 431], water = [431, 256, 431];
          withReconciledVillageWorld({ ...options, seed, generator,
            readCommittedReceipt: () => { throw Error('Clean slot read a receipt'); },
          }, async (result, saves) => {
            check(result.state === 'empty', 'clean slot startup');
            savePort = saves;
            const { world } = openM2World(saves, planM2WorldChoice(String(seed)));
            check(world.set(...target, 3), 'live base edit');
            check(world.placePack2(...water, WATER_CANDIDATE_ID, waterCell()), 'live Pack 2 edit');
            check(saveM2World(saves, world).ok, 'native base and Pack 2 autosave');
            const manual = createManual14SavedBridge(world, saves);
            check(manual.remove(manual.snapshot().entries[0].at).ok, 'native manual save');
            const pack5 = createPack5LiveAdapter(world, { storage: saves });
            check(pack5.layer.remove(pack5.layer.list()[0].anchor), 'live Pack 5 edit');
            pack5.save();
            const final = readVillagePlacementSave(saves, seed);
            check(['base', 'pack2', 'manual14', 'pack5'].every(owner => final[owner][0] !== staged[owner][0]),
              'each participating native owner saved under the live lease');
            for (const [key, value] of [[SELECTED_SEED_KEY, '2026'], [worldSlotKey(2026), 'foreign bytes'], [witnessKey, record]]) {
              let refused = false;
              try { saves.setItem(key, value); } catch { refused = true; }
              check(refused, 'out-of-scope save: ' + key);
            }
            window.liveState = 'playing';
            await new Promise(resolve => { window.releaseLiveWorld = resolve; });
            return { ok: true, state: 'played' };
          }).then(result => {
            check(result.state === 'played', 'live callback completion');
            let refused = false;
            try { savePort.setItem(primary, 'retired write'); } catch { refused = true; }
            check(refused, 'retired live writer remained active');
            check(storage.getItem(worldSlotKey(2026)) === null && storage.getItem(SELECTED_SEED_KEY) === String(seed), 'foreign slot changed');
            window.liveState = 'released';
          }).catch(error => { window.liveState = error.message; });
        },
        async adopt() {
          const key = mobSaveKey(seed);
          return withReconciledVillageWorld({ ...options, seed, generator,
            readCommittedReceipt: () => { throw Error('Clean slot read a receipt'); },
          }, async (result, saves) => {
            check(result.state === 'empty', 'verified private startup');
            const { world } = openM2World(saves, planM2WorldChoice(String(seed)));
            const { x, feet, z } = findSafeSpawn(world);
            const point = [x, feet, z];
            const session = createLiveMobSession({ world, seed, storage, resident: () => true,
              biomeAt: () => 'plains', caveAt: () => ({ underground: false }), skyAt: () => ({ light: .8, dayPhase: 'day' }),
              playerAt: () => point, sourceRevision: createMobSourceRevision(world), allowWrites: saves.isCurrent });
            try {
              check(session.save(), 'prior legacy bytes');
              const prior = storage.getItem(key);
              const id = session.engine.spawn('glownewt', point);
              check(typeof id === 'string', 'native actor spawn');
              const options = { indexedDB: databaseFactory, scope: uniScope, seed, session, storage };
              const denied = await adoptPrivateCreatureRoster({ ...options, isCurrent: () => false });
              check(denied.state === 'write-authority' && session.status().enabled && storage.getItem(key) === prior,
                'revoked author changed native data');
              const adopted = await adoptPrivateCreatureRoster({ ...options, isCurrent: saves.isCurrent });
              check(adopted.ok && adopted.revision === 2, 'canonical adoption: ' + JSON.stringify(adopted));
              const bytes = storage.getItem(key), backup = storage.getItem(key + '.backup');
              check(backup === prior && session.save() === false && session.engine.spawn('goblin', point) === null,
                'retired native writer remained usable');
              check((await adoptPrivateCreatureRoster({ ...options, isCurrent: saves.isCurrent })).state === 'already-adopted',
                'repeat adoption accepted');
              const reopened = await tx();
              try {
                const aggregate = await reopened.read();
                const settlement = await reopened.recover(request);
                const roster = await reopened.recover(adopted.receipt.request);
                const payload = JSON.parse(aggregate.state);
                check(aggregate.ok && aggregate.revision === 2 && payload.settlement === site && payload.roster === bytes,
                  'cold aggregate differs');
                check(settlement.ok && settlement.replayed && settlement.receipt.revision === 1 &&
                  roster.ok && roster.replayed && roster.receipt.revision === 2, 'canonical receipts were not preserved');
                check(JSON.parse(JSON.parse(payload.roster).payload).engine.entities[0].id === id, 'roster actor identity changed');
                return { revision: aggregate.revision, actor: id, settlement: site, legacyPrimaryAndBackupPreserved: true,
                  revokedAuthorityAndRepeatRefused: true, originalWriterRetired: true, exactReceiptsReopened: true };
              } finally { reopened.close(); }
            } finally { session.dispose(); }
          });
        },
      };
    }, { record: witness, scope, reference });
    return page;
  };
  const first = await openTab(), second = await openTab();
  await first.evaluate(() => window.civ.hold());
  await first.waitForFunction(() => window.writerState !== undefined, { }, { timeout: 20000 });
  assert.equal(await first.evaluate(() => window.writerState), 'journal-recoverable');
  assert.deepEqual(await second.evaluate(() => window.civ.busy()), { ok: false, state: 'busy' });
  await first.close();
  const result = await second.evaluate(() => window.civ.recover());
  assert.deepEqual(result.missing, { ok: false, state: 'receipt-unverified' });
  assert.deepEqual(result.started, { ok: true, state: 'finalized', revision: 1 });
  assert.deepEqual(result.persisted, { ok: true, revision: 1, state: JSON.stringify({ settlement: scope.site }) });
  assert.equal(result.starts, 1);
  assert.ok(result.witnessCleared && result.exactPhysicalBytes && result.ordinarySlotPreserved);
  const competing = await openTab();
  await second.evaluate(() => window.civ.play());
  await second.waitForFunction(() => window.liveState !== undefined, {}, { timeout: 20000 });
  assert.equal(await second.evaluate(() => window.liveState), 'playing');
  assert.deepEqual(await competing.evaluate(() => window.civ.busy()), { ok: false, state: 'busy' });
  await second.evaluate(() => window.releaseLiveWorld());
  await second.waitForFunction(() => window.liveState !== 'playing');
  assert.equal(await second.evaluate(() => window.liveState), 'released');
  const canonical = await second.evaluate(() => window.civ.adopt());
  assert.equal(canonical.revision, 2);
  assert.equal(canonical.settlement, scope.site);
  console.log(JSON.stringify({ chromium: browser.version(), node: process.version, scope, recordSha256,
    competingTabRefused: true, parentTabClosedBeforeRecovery: true, strictIndexedDbReceiptReopened: true,
    nativeOwnersSavedUnderLiveLease: true, liveCompetingTabRefused: true, foreignAndRetiredWritesRefused: true,
    ...result, canonical }, null, 2));
} finally {
  await browser?.close();
  await new Promise(closed => server.close(closed));
}
