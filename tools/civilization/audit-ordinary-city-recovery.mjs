import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { extname, resolve, sep } from 'node:path';
import { desertCityWorkdayMovement } from '../../src/civilization/desert-city-resident.mjs';
import { openVillagePlacementStage, villagePlacementStageScope } from '../../src/civilization/placement-stage.mjs';
import { saffroncupCommute } from '../../src/civilization/saffroncup-city-commute.mjs';
import { WORLD_ASCENSION_GENERATED_ROOT_MAZE_GENERATOR, WORLD_ASCENSION_GLEAMSTEP_ECOLOGY_GENERATOR } from '../../src/environment-ground.mjs';
import { readReviewedSnowFixtureOverlays } from './native-hearth-overlay.mjs';
import { storageForVillageImage } from './village-plot-replay.mjs';

const [stagePath, mode, workdayPath] = process.argv.slice(2);
assert.ok(stagePath && [undefined, '--combined', '--cohort-transaction', '--paving-transaction', '--paired-transaction', '--stock-paired', '--stock-paired-torn', '--stock-reviewed-region', '--stock-commerce', '--stock-live-commerce', '--stock-handcraft', '--stock-production-payout', '--stock-counter-return', '--stock-counter-return-economy', '--stock-counter-leave', '--publican-return-entry', '--publican-route-edit', '--publican-route-block', '--publican-route-save-blocked', '--economy-scale', '--stock', '--publican', '--publican-retirement', '--population', '--cinnabar', '--roles', '--worker-court', '--patrol-edit', '--stock-recovery'].includes(mode) && process.argv.length <= 5 &&
  (mode === '--worker-court' ? Boolean(workdayPath) : workdayPath === undefined),
  'Pass CITY_STAGE and a mode. --worker-court also requires the native worker report.');
const retirement = mode === '--publican-retirement';
const population = mode === '--population';
const stockPayout = mode === '--stock-production-payout';
const stockLiveCommerce = mode === '--stock-live-commerce';
const stockHandcraft = stockPayout || stockLiveCommerce || mode === '--stock-handcraft';
const stockCounterLeave = mode === '--stock-counter-leave';
const stockCounterEconomy = mode === '--stock-counter-return-economy';
const stockCounterReturn = stockCounterLeave || stockCounterEconomy || mode === '--stock-counter-return';
const publicanReturnEntry = mode === '--publican-return-entry';
const economyScale = mode === '--economy-scale';
const stockCommerce = stockHandcraft || stockCounterReturn || publicanReturnEntry || economyScale || mode === '--stock-commerce';
const publicanRouteEdit = mode === '--publican-route-edit';
const publicanRouteSaveBlocked = mode === '--publican-route-save-blocked';
const publicanRouteBlock = publicanRouteSaveBlocked || mode === '--publican-route-block';
const publican = population || retirement || stockCommerce || publicanRouteEdit || publicanRouteBlock || mode === '--publican';
const cinnabar = mode === '--cinnabar';
const roles = mode === '--roles';
const workerCourt = mode === '--worker-court';
const patrolEdit = mode === '--patrol-edit';
// One authored cobble: the street guard's patrol, or the Saffroncup publican's commute.
const editedCobbles = mode === '--publican-route-edit' ? [-2018, 5, -286] :
  mode === '--publican-route-block' ? [-2017, 11, -268] : [-2005, 9, -287];
const stockReviewedRegion = mode === '--stock-reviewed-region';
const stockPairedTorn = mode === '--stock-paired-torn';
const stockPaired = stockReviewedRegion || stockPairedTorn || mode === '--stock-paired';
const stockRecovery = mode === '--stock-recovery' || stockPaired;
const stock = stockRecovery || patrolEdit || workerCourt || roles || cinnabar || publican || mode === '--stock';
const verifyAbsentReceipt = mode === '--stock' || mode === '--publican';
const pairedTransaction = mode === '--paired-transaction' || stockPaired;
const pavingTransaction = pairedTransaction || mode === '--paving-transaction';
const cohortTransaction = pavingTransaction || mode === '--cohort-transaction';
const combined = stock || cohortTransaction || mode === '--combined';
async function buyStockDryTwig(page) {
  await page.getByRole('button', { name: 'Trade', exact: true }).click();
  const panel = page.getByRole('region', { name: 'Commerce' });
  await panel.locator('article').filter({ hasText: 'Buy Dry Twig' })
    .getByRole('button', { name: 'Review offer', exact: true }).click();
  await panel.getByText('120 coins — confirm to trade.').waitFor();
  await panel.getByRole('button', { name: 'Confirm trade', exact: true }).click();
  await panel.getByText('Trade confirmed.').waitFor();
  await panel.getByRole('button', { name: 'Close', exact: true }).click();
  await panel.waitFor({ state: 'hidden' });
}
const readTransitions = async page => {
  // Streaming transitions (route-edge, left-behind) happen beyond the 32-block creature draw distance.
  const transitions = await page.evaluate(() => window.__mythwroughtTest.stockDesertCityTransitions());
  for (const { kind, horizontal } of transitions)
    if (['route-edge', 'left-behind'].includes(kind)) assert.ok(horizontal >= 31, kind + ' transition at ' + horizontal);
  // A citizen leaving at the window edge must not re-enter and leave again at the same place.
  const exits = transitions.filter(({ kind }) => kind === 'route-edge');
  assert.ok(exits.every((exit, index) => index === 0 || Math.hypot(...[0, 2].map(axis =>
    exit.point[axis] - exits[index - 1].point[axis])) > 2), 'Window-edge transitions repeated: ' + JSON.stringify(transitions));
  return transitions;
};
const { placement, paved } = JSON.parse(await readFile(stagePath, 'utf8'));
const scope = villagePlacementStageScope(placement);
const detourApproach = scope.site === 'civ:surface-v1:27193:-8:-5' &&
  [WORLD_ASCENSION_GENERATED_ROOT_MAZE_GENERATOR, WORLD_ASCENSION_GLEAMSTEP_ECOLOGY_GENERATOR].includes(scope.generator);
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
assert.ok(!stockReviewedRegion || process.env.MYTHWROUGHT_BUILDER_CHECKOUT && process.env.MYTHWROUGHT_REVIEWED_FIXTURE_DIR,
  'Set the pinned Builder checkout and the disposable reviewed catalog package for --stock-reviewed-region');
const builderRoot = stockReviewedRegion && resolve(process.env.MYTHWROUGHT_BUILDER_CHECKOUT, 'src');
const packageRoot = stockReviewedRegion && resolve(process.env.MYTHWROUGHT_REVIEWED_FIXTURE_DIR);
let reviewPins, fixtureOverlays;
if (stockReviewedRegion) {
  const [index, approval] = await Promise.all(['catalog.json', 'approvals.json'].map(name => readFile(resolve(packageRoot, name))));
  const sha = bytes => createHash('sha256').update(bytes).digest('hex');
  const reviewed = JSON.parse(approval);
  assert.deepEqual(reviewed.scope, scope);
  assert.equal(reviewed.placementSha256, sha(placement));
  assert.equal(reviewed.pavedStageSha256, sha(paved));
  reviewPins = { expectedBuilderHead: reviewed.builderHead, expectedIndexSha256: sha(index), expectedIndexBytes: index.length,
    expectedApprovalSha256: sha(approval), expectedApprovalBytes: approval.length, expectedScope: scope };
  if (scope.site === 'civ:surface-v1:180:-3:0' || scope.site === 'civ:surface-v1:27070:1:-2' || detourApproach) {
    fixtureOverlays = await readReviewedSnowFixtureOverlays(process.env.MYTHWROUGHT_BUILDER_CHECKOUT, packageRoot, initial.plots);
  }
}
const mime = { '.html': 'text/html', '.css': 'text/css', '.mjs': 'text/javascript', '.js': 'text/javascript',
  '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/manifest+json' };
const server = createServer(async (request, response) => {
  try {
    const path = new URL(request.url, 'http://localhost').pathname;
    if (path === '/rehearse') return response.writeHead(200, { 'Content-Type': 'text/html' }).end('<title>Save rehearsal</title>');
    if (stockReviewedRegion && path.startsWith('/builder/src/')) {
      const file = resolve(builderRoot, decodeURIComponent(path.slice('/builder/src/'.length)));
      if (!file.startsWith(builderRoot + sep) || extname(file) !== '.mjs') return response.writeHead(404).end();
      return response.writeHead(200, { 'Content-Type': mime['.mjs'] }).end(await readFile(file));
    }
    if (stockReviewedRegion && /^\/geometry\/(?:[a-f0-9]{64}|catalog|approvals)\.json$/.test(path))
      return response.writeHead(200, { 'Content-Type': mime['.json'] }).end(await readFile(resolve(packageRoot, path.slice(10))));
    const file = resolve(root, '.' + (path === '/' && stock ? '/index.html' : path));
    const contentType = mime[extname(file)];
    if (!file.startsWith(root + sep) || !contentType) return response.writeHead(404).end();
    const source = await readFile(file);
    return response.writeHead(200, { 'Content-Type': contentType }).end(source);
  } catch {
    return response.writeHead(404).end();
  }
});
await new Promise(ready => server.listen(0, '127.0.0.1', ready));
let browser;
try {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_EXECUTABLE_PATH || undefined,
    args: stock ? ['--enable-webgl', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : [] });
  const url = 'http://127.0.0.1:' + server.address().port;
  const rehearsal = async (page, phase, predecessor) => page.evaluate(async ({ phase, predecessor, scope, entries, placement, paved, combined, stock, cohortTransaction, pavingTransaction, pairedTransaction, stockPaired, stockPairedTorn, stockReviewedRegion, stockCommerce, stockLiveCommerce, stockHandcraft, stockPayout, stockCounterReturn, stockCounterEconomy, publicanReturnEntry, publicanRouteBlock, economyScale, reviewPins, fixtureOverlays, detourApproach, verifyAbsentReceipt, patrolEdit, editedCobbles }) => {
    const [placementOwner, placementStage, service, saveRepair, transaction, runtime, seeds, roster, inventory, terrain, mountain] = await Promise.all([
      import('/src/civilization/placement-owner.mjs'), import('/src/civilization/placement-stage.mjs'),
      import('/src/civilization/service-placement.mjs'), import('/src/civilization/placement-save-repair.mjs'),
      import('/src/age-of-integration/gameplay-transactions.mjs'), import('/src/manual-biomes/m2-runtime-bridge.mjs'),
      import('/src/seeds.mjs'), import('/src/age-of-integration/private-roster-adoption.mjs'),
      import('/src/age-of-integration/private-inventory-ports.mjs'), import('/src/terrain-save-runs.mjs'),
      import('/src/manual-biomes/mountain-v8-isolated-storage.mjs'),
    ]);
    const { seed, generator } = scope;
    const require = (condition, message) => { if (!condition) throw Error(message); };
    const same = (left, right) => JSON.stringify(left) === JSON.stringify(right);
    const unusedWorld = seeds.worldSlotKey(180);
    const witnessKey = placementOwner.villagePlacementWitnessKey(seed);
    const transactionScope = stock || cohortTransaction ? service.combinedVillagePlacementScope(scope) :
      { worldId: 'world:' + seed, profileId: generator, generation: 'civ-ordinary-rehearsal' };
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
    const worldStorage = combined ? mountain.mountainV8Storage(localStorage) : localStorage;
    const database = combined ? mountain.mountainV8DatabaseFactory(indexedDB) : indexedDB;
    const options = { storage: combined || phase === 'raw-quota' ? localStorage : compact, isolated: combined, scope,
      verifyWriteAuthority: () => current && (!combined || localStorage.getItem(mountain.V8_ACTIVE_KEY) === '1') };
    const stage = record => placementStage.openVillagePlacementStage(record, scope).stage;
    const match = (record, saves) => {
      const { staged } = stage(record);
      return same(saveRepair.readVillagePlacementSave(saves, seed, { includePack3: Object.hasOwn(staged, 'pack3') }), staged);
    };
    async function recover(reference, request) {
      if (request.evidence !== reference) return null;
      const reader = await transaction.openGameplayTransactions({ indexedDB: database, scope: transactionScope, existingOnly: true,
        readContext: () => ({ ...transactionScope, actorId: inventory.privateCivilizationActor, mode: 'survival', active: current, writable: current }),
        canInitialize: () => false, initialState: '{}', validateState: raw => roster.validPrivateCivilizationState(raw) && JSON.parse(raw).settlement === scope.site,
        plan: () => null,
      });
      try { return await reader?.recover(request); } finally { reader?.close(); }
    }
    function reopen(record, request, readCommittedReceipt = reference => recover(reference, request)) {
      return placementOwner.withReconciledVillageWorld({ ...options, seed, generator, repairWithReceipt: combined,
        readCommittedReceipt }, (result, saves) => {
        const opened = runtime.openM2World(saves, runtime.planM2WorldChoice(String(seed)));
        require(saves.isCurrent() && match(record, saves), 'The ordinary save differs from the exact staged image');
        require(opened.source === 'primary' && opened.base.generationProfile?.generator === generator,
          'The original world owner must reopen the exact primary');
        return result;
      });
    }
    async function prepareRegion(catalog) {
      const { prepareCombinedSettlementRegion } = await import('/src/civilization/combined-settlement-region.mjs');
      const { world } = runtime.openM2World(worldStorage, runtime.planM2WorldChoice(String(seed)));
      const [, , , regionX, regionZ] = scope.site.split(':').map(Number);
      return prepareCombinedSettlementRegion({ ...options, indexedDB, getWorld: () => world, regionX, regionZ, catalog,
        isGeographicallyEligible: () => true });
    }
    const interrupt = () => worldStorage.setItem(seeds.worldSlotKey(seed), stage(paved).before.base[0]);
    const provePending = () => {
      const { base } = saveRepair.readVillagePlacementSave(worldStorage, seed);
      require(base[0] === stage(paved).before.base[0] && base[1] === stage(paved).staged.base[1] &&
        worldStorage.getItem(witnessKey) !== null, 'Expected older primary, exact newer journal and pending witness');
    };
    async function commitRoad(placementReceipt) {
      const result = await service.commitStagedVillageRoad({ ...options, indexedDB: database, transactionScope, record: paved,
        predecessors: [placementReceipt.request] });
      require(result.ok && result.receipt.revision === 2 && worldStorage.getItem(witnessKey) !== null, JSON.stringify(result));
      if (combined) interrupt();
      return result.receipt;
    }
    function writeStage(record, writer, leavePriorPrimary = false) {
      const { staged } = stage(record);
      const keyGroups = saveRepair.villagePlacementSaveKeys(seed, { includePack3: Object.hasOwn(staged, 'pack3') });
      for (const [name, keys] of Object.entries(keyGroups)) for (const [index, key] of keys.entries()) {
        const value = staged[name][index];
        if (leavePriorPrimary && name === 'base' && index === 0 || writer.getItem(key) === value) continue;
        if (value === null) writer.removeItem(key);
        else writer.setItem(key, value);
      }
    }
    function apply(record, host = options, writeNative = writer => writeStage(record, writer), settleStaged, checkBeforeWrite, pavingRecord) {
      return placementOwner.withVillagePlacementOwner(host, async owner => {
        if (checkBeforeWrite) {
        const refusal = await checkBeforeWrite(owner);
        if (refusal) return refusal;
      }
      require((await owner.prepare(record, { pavingRecord })).state === 'prior', 'The ordinary save differs from the recorded predecessor');
        const written = await owner.apply(writeNative);
        require(written.state === 'staged', 'The original placement writer did not reach the signed stage');
        return settleStaged?.(owner);
      });
    }
    const archivedCohort = { ok: true, place: ({ record, writeNative, settleStaged, checkBeforeWrite, pavingRecord, ...host }) =>
      apply(record, host, writeNative, settleStaged, checkBeforeWrite, pavingRecord) };
    async function writePaving(placementReceipt) {
      const host = { ...options, indexedDB, record: paved };
      const pending = worldStorage.getItem(witnessKey);
      const badPredecessor = { request: { ...placementReceipt.request, evidence: placementReceipt.request.evidence + ' ' } };
      const refused = await service.placeCombinedVillagePaving({ ...host, placementReceipt: badPredecessor });
      require(!refused.ok && refused.state === 'missing-predecessor' && match(placement, worldStorage) &&
        worldStorage.getItem(witnessKey) === pending, 'A foreign preceding receipt changed the native road slot');
      let roadLock;
      const checks = [];
      const indexed = { open(...args) {
        checks.push(navigator.locks.query().then(({ held }) =>
          held.some(lock => lock.name === roadLock && lock.mode === 'exclusive')));
        return indexedDB.open(...args);
      } };
      const locks = { request(name, policy, run) {
        require(roadLock === undefined, 'The paving transaction acquired the slot lock again');
        roadLock = name;
        return navigator.locks.request(name, policy, run);
      } };
      const road = await service.placeCombinedVillagePaving({ ...host, indexedDB: indexed, locks, placementReceipt: placementReceipt });
      require(road.ok && road.state === 'finalized' && road.receipt.revision === 2 && match(paved, worldStorage) &&
        worldStorage.getItem(witnessKey) === null && checks.length === 3 && (await Promise.all(checks)).every(Boolean),
        'Paving and its receipt did not finalize under one exclusive save lock: ' + JSON.stringify(road));
      return { placement: placementReceipt, road: road.receipt, revokedAuthorityRefused: true };
    }
    if (['paired-paving', 'paired-tamper', 'paired-blocked'].includes(phase)) {
      require(match(placement, worldStorage) && worldStorage.getItem(witnessKey)?.startsWith('mythwrought-civ-witness-pair-v1:'),
        'Cold origin lost the saved placement or pending paving stage');
      try {
        const lease = await placementOwner.openCombinedVillagePlayLease({ storage: localStorage, seed });
        lease.close();
        throw Error('An ordinary reader started between paired writes');
      } catch (error) {
        require(error.message.includes('recovery is pending'), String(error));
      }
      if (phase === 'paired-paving') return writePaving(predecessor.placement);
      if (phase === 'paired-blocked') return predecessor;
      if (stockPairedTorn) {
        const interrupted = await placementOwner.withVillagePlacementOwner(options, owner =>
          owner.apply(writer => writeStage(paved, writer, true)));
        require(interrupted.state === 'journal-recoverable', 'Expected an interruption before the paving primary write');
        provePending();
      }
      const pending = worldStorage.getItem(witnessKey);
      const prefix = 'mythwrought-civ-witness-pair-v1:';
      const altered = JSON.parse(pending.slice(prefix.length));
      const zipped = new Blob([placement + '\n']).stream().pipeThrough(new CompressionStream('gzip'));
      const bytes = new Uint8Array(await new Response(zipped).arrayBuffer());
      const encoded = [];
      for (let offset = 0; offset < bytes.length; offset += 8192) {
        encoded.push(String.fromCharCode(...bytes.subarray(offset, offset + 8192)));
      }
      altered.placement = 'mythwrought-civ-witness-gzip-v1:' + btoa(encoded.join(''));
      const tampered = prefix + JSON.stringify(altered);
      worldStorage.setItem(witnessKey, tampered);
      return { ...predecessor, pending, tampered };
    }
    if (phase === 'paired-restore') {
      if (stockPairedTorn) provePending();
      else require(match(placement, worldStorage), 'Stock changed the placement without its exact preceding receipt');
      require(worldStorage.getItem(witnessKey) === predecessor.tampered, 'Stock retired the invalid continuation');
      worldStorage.setItem(witnessKey, predecessor.pending);
      return { placement: predecessor.placement };
    }
    if (phase === 'read-stock-paving') {
      require(match(paved, worldStorage) && worldStorage.getItem(witnessKey) === null,
        'Stock startup failed to finish the exact paired paving');
      const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(paved));
      const digest = [...new Uint8Array(bytes)].map(byte => byte.toString(16).padStart(2, '0')).join('');
      const reference = placementStage.villagePlacementReceiptReference(scope, digest, 'road');
      const road = await service.readCombinedVillagePlacementReceipt({ indexedDB, reference, isCurrent: () => true });
      require(road?.ok && road.replayed && road.receipt.revision === 2, 'Stock startup missed the exact paving receipt');
      return { ...predecessor, road: road.receipt, revokedAuthorityRefused: true };
    }
    if (phase === 'stock-commit') {
      provePending();
      const repaired = await placementOwner.withVillagePlacementOwner(options, owner => owner.repair());
      require(repaired.ok && repaired.repaired, JSON.stringify(repaired));
      const roadReceipt = await commitRoad(predecessor.placement);
      if (stockCounterEconomy || stockLiveCommerce) {
        const { RENDER_PREF } = await import('/src/render-budget.mjs');
        worldStorage.setItem(RENDER_PREF, 'economy');
      }
      if (stockLiveCommerce) {
        const { readPrivateCreatureRoster } = await import('/src/age-of-integration/private-roster-adoption.mjs');
        const initial = await readPrivateCreatureRoster({ indexedDB: database, scope: transactionScope, seed,
          isCurrent: options.verifyWriteAuthority });
        require(initial.ok && !initial.merchantOffer, 'A fresh stocked counter must open without fixture terms');
      } else if (stockCommerce) {
        const { adoptSharedMerchantOffer } = await import('/src/age-of-integration/private-roster-adoption.mjs');
        const original = stage(placement).plots.find(plot => plot.canonicalId === 'r1:tavern:desert:medium:001');
        const terms = { merchantId: original.canonicalId, placementVersion: original.sourceVersion,
          itemId: 'artifice:material:dry-twig', currencyRef: 'fixture:currency', currencyLabel: 'coins',
          catalogRevision: 'fixture:catalog:1', valuationRevision: 'fixture:price:1', stockPolicyRevision: 'fixture:stock:1',
          stockCapacity: 10, stock: 8, items: 0, playerFunds: 1000, merchantFunds: 1000,
          baseUnits: 100, regionBps: 10000, rarityBps: 10000, conditionBps: 10000,
          ...(stockHandcraft ? { productionFunding: { treasury: 50, units: 50, revision: 'fixture:production:1',
            recipeId: 'artifice:recipe:splitwood-slat', fundRef: 'fixture:treasury' } } : {}),
          // Measurement-only fixture: deep stock and funds so a long ledger can be built. Not production terms.
          ...(economyScale ? { stockCapacity: 999, stock: 999, playerFunds: 1000000, merchantFunds: 1000000,
            productionFunding: { treasury: 5000, units: 50, revision: 'fixture:production:scale',
              recipeId: 'artifice:recipe:splitwood-slat', fundRef: 'fixture:treasury' } } : {}) };
        const offer = await adoptSharedMerchantOffer({ indexedDB: database, scope: transactionScope, seed, terms,
          placementReference: predecessor.placement.request.evidence, isCurrent: options.verifyWriteAuthority,
          readCounter: () => ({ canonicalId: terms.merchantId, sourceVersion: terms.placementVersion, sourceRevision: 1 }) });
        require(offer.ok && offer.receipt.revision === 3, 'Scoped stock merchant fixture offer is unavailable');
      }
      return { ...predecessor, road: roadReceipt };
    }
    if (phase === 'stage' || phase === 'raw-quota') {
      for (const [key, value] of entries) worldStorage.setItem(key, value);
      if (combined) mountain.setMountainV8Active(localStorage, true);
      localStorage.setItem(unusedWorld, 'untouched ordinary world');
      current = false;
      const refused = await placementOwner.withVillagePlacementOwner(options, owner => owner.prepare(placement));
      require(refused.state === 'write-authority' && worldStorage.getItem(witnessKey) === null &&
        entries.every(([key, value]) => worldStorage.getItem(key) === value), 'A revoked ordinary writer created a witness');
      current = true;
      if (phase === 'raw-quota') {
        try { await apply(placement); }
        catch (error) {
          require(error.name === 'QuotaExceededError', String(error));
          require(worldStorage.getItem(witnessKey) !== null && localStorage.getItem(unusedWorld) === 'untouched ordinary world',
            'The raw quota interruption lost recovery evidence or an unrelated world');
          return { rawTerrainExceededQuota: true, rawQuotaKeptWitness: true };
        }
        throw Error('The raw schema-1 city unexpectedly fit within Chromium localStorage');
      }
      if (stockReviewedRegion) {
        const [source, builder, doors, regional, construction] = await Promise.all([
          import('/src/civilization/bounded-building-source.mjs'),
          import('/builder/src/building-pool/unified/catalog.mjs'),
          import('/builder/src/building-pool/builder-b-hearths/session08-door-successors.mjs'),
          import('/src/civilization/combined-settlement-region.mjs'),
          import('/src/civilization/settlement-materializer.mjs'),
        ]);
        const reviewed = await source.openReviewedBoundedSettlementCatalog(location.origin + '/geometry',
          { ...reviewPins, createBuildingCatalog: builder.createBuildingCatalog });
        const { world } = runtime.openM2World(worldStorage, runtime.planM2WorldChoice(String(seed)));
        construction.mountSettlementConstruction(world, worldStorage, { includePack3: Object.hasOwn(stage(placement).before, 'pack3') });
        const [, , , regionX, regionZ] = scope.site.split(':').map(Number);
        const plots = stage(placement).plots;
        const poses = new Map(plots.map(plan => [plan.canonicalId, plan]));
        const snow = fixtureOverlays ? await import('/src/civilization/reviewed-hearth-overlay.mjs') : null;
        const ochreshade = poses.has('r1:stable:desert:medium:001') ? (await import(
          '/builder/src/building-pool/unified/regional-service-furnishing-repairs.mjs')).buildOchreshadeFurnishingRepairOverlay() : null;
        let index = 0;
        const prepared = await regional.prepareReviewedCombinedSettlementRegion({ ...options, indexedDB, getWorld: () => world,
          regionX, regionZ, reviewed, isGeographicallyEligible: entry => poses.has(entry.canonicalId),
          candidatesPerPlot: plots.length,
          buildHearthsDoorSuccessor(blueprint) {
            if (snow) return snow.buildReviewedHearthOverlay(blueprint, poses.get(blueprint.id)?.sourceVersion,
              { fixtureOverlays }, doors.buildHearthsDoorSuccessor);
            if (blueprint.id === ochreshade?.original.id) {
              require(same(blueprint, ochreshade.original), 'Ochreshade furnishing source differs from the reviewed repair');
              return ochreshade;
            }
            return blueprint.placements.some(cell => cell.role === 'door') ? doors.buildHearthsDoorSuccessor(blueprint) :
              { original: blueprint, staticPlacements: blueprint.placements, doors: [] };
          },
          plotOptions(entry) {
            if (entry.canonicalId !== plots[index]?.canonicalId) return { centers: [] };
            const { origin: [x, y, z], turns } = poses.get(entry.canonicalId);
            const [width, , depth] = entry.placement.dimensions;
            const hearth = entry.canonicalId.startsWith('r1:');
            return { centers: [[x + Math.floor((turns % 2 ? depth : width) / 2), y,
              z + Math.floor((turns % 2 ? width : depth) / 2)]], radius: 2, stride: 2,
              supportApproach: hearth, tradeApproach: !hearth, detourApproach };
          },
          verifyPlot(entry, { plan }) {
            const expected = poses.get(entry.canonicalId);
            if (expected.turns !== plan.turns || !same(expected.origin, plan.origin)) return false;
            index++;
            return true;
          },
        });
        require(prepared.ok && prepared.state === 'ready' && prepared.record === placement && prepared.roadRecord === paved &&
          index === plots.length && prepared.survey.links.length === plots.length - 1,
          'Browser preparation did not reproduce the reviewed native stages: ' + prepared.state);
        const committed = await prepared.place();
        require(committed.ok && committed.state === 'paving-pending' && committed.receipt.revision === 1 &&
          match(placement, worldStorage), 'The regional native placement did not commit its original receipt');
        return { placement: committed.receipt, revokedAuthorityRefused: true };
      }
      let first;
      if (cohortTransaction) {
        let slotLock;
        const databaseChecks = [];
        const checkingDatabase = { open(...args) {
          databaseChecks.push(navigator.locks.query().then(({ held }) =>
            held.some(lock => lock.name === slotLock && lock.mode === 'exclusive')));
          return indexedDB.open(...args);
        } };
        const locks = { request(name, policy, run) {
          require(slotLock === undefined, 'The transaction acquired the save lock again');
          slotLock = name;
          return navigator.locks.request(name, policy, run);
        } };
        const original = saveRepair.readVillagePlacementSave(worldStorage, seed);
        let catalogQueries = 0;
        const unsigned = await prepareRegion({ query() { catalogQueries++; return []; },
          get() { throw Error('The unsigned catalog has no eligible source'); },
          planPlacement() { throw Error('Unsigned geometry reached placement'); } });
        require(!unsigned.ok && unsigned.state === 'insufficient-eligible-buildings' && catalogQueries === 1 &&
          same(saveRepair.readVillagePlacementSave(worldStorage, seed), original) && worldStorage.getItem(witnessKey) === null,
          'The ordinary regional survey changed the save without eligible catalog sources');
        const opened = await service.inspectCombinedVillagePlacement({ indexedDB, identity: scope, isCurrent: () => current });
        require(opened.ok && opened.state === 'empty', 'The clean combined slot was not eligible for planning');
        if (pairedTransaction) {
          const invalid = await placementOwner.withVillagePlacementOwner(options, owner =>
            owner.prepare(placement, { pavingRecord: placement }));
          require(invalid.state === 'unmatched-paving-stage' && worldStorage.getItem(witnessKey) === null,
            'A different continuation reached the durable witness');
        }
        first = await service.placeCombinedVillageCohort({ ...options, locks, indexedDB: checkingDatabase, record: placement,
          cohort: archivedCohort, ...(pairedTransaction ? { pavingRecord: paved } : {}),
          async writeNative(writer) {
            const busy = await placementOwner.withVillagePlacementOwner(options, () => { throw Error('Competing writer entered'); });
            require(busy.state === 'busy', 'A second writer acquired the native slot');
            writeStage(placement, writer);
          } });
        const witness = worldStorage.getItem(witnessKey);
        require(first.ok && first.state === (pairedTransaction ? 'paving-pending' : 'finalized') &&
          first.receipt.revision === 1 && match(placement, worldStorage) &&
          (pairedTransaction ? witness?.startsWith('mythwrought-civ-witness-pair-v1:') : witness === null), JSON.stringify(first));
        require(databaseChecks.length === 3 && (await Promise.all(databaseChecks)).every(Boolean),
          'The canonical receipt commit or readback escaped the native save lock');
        const repeat = pairedTransaction ? await service.readCombinedVillagePlacementReceipt({ indexedDB,
          reference: first.receipt.request.evidence, isCurrent: () => true }) :
          await service.commitStagedVillageCohort({ ...options, indexedDB: database, transactionScope,
            record: placement, includePlacementIdentities: true });
        require(repeat.ok && repeat.replayed && same(repeat.receipt, first.receipt),
          'The single-lock placement did not preserve exact receipt replay');
      } else {
        await apply(placement);
        first = await service.commitStagedVillageCohort({ ...options, indexedDB: database, transactionScope, record: placement,
          includePlacementIdentities: true });
        require(first.ok && first.receipt.revision === 1, JSON.stringify(first));
        require((await reopen(placement, first.receipt.request)).state === 'finalized', 'Placement did not finalize in the ordinary slot');
      }
      if (pairedTransaction) return { placement: first.receipt };
      if (pavingTransaction) return writePaving(first.receipt);
      await apply(paved);
      const prepared = { placement: first.receipt, revokedAuthorityRefused: true };
      if (stock) {
        interrupt();
        return prepared;
      }
      return { ...prepared, road: await commitRoad(first.receipt) };
    }
    const coldEdit = patrolEdit ? saveRepair.readVillagePlacementSave(worldStorage, seed) : null;
    let coldVoxels = null;
    if (coldEdit) {
      const original = stage(paved).staged;
      const expected = JSON.parse(original.pack2[0]);
      const cells = expected.cells.filter(record => !editedCobbles.every((value, axis) => record[axis] === value));
      require(cells.length === expected.cells.length - 1, 'The original paving did not contain the required test cell');
      require(same(JSON.parse(coldEdit.pack2[0]), { ...expected, cells }), 'The stock Pack 2 edit changed additional paving');
      require(Object.entries(original).every(([name, bytes]) => name === 'pack2' || same(bytes, coldEdit[name])),
        'The stock paving edit changed another native save');
    } else if (publicanRouteBlock) {
      // The stock Place and Mine of one stone leave the same voxels; the edit journal may store them in a new order.
      const { staged } = stage(paved);
      const saved = saveRepair.readVillagePlacementSave(worldStorage, seed, { includePack3: Object.hasOwn(staged, 'pack3') });
      const changed = Object.keys(staged).filter(name => !same(staged[name], saved[name]));
      const open = storage => runtime.openM2World(storage, runtime.planM2WorldChoice(String(seed))).world;
      const savedWorld = open(worldStorage), stagedWorld = open(saveRepair.draftVillagePlacementStorage(seed, staged));
      // Compare every cell either save records: the decoded world must read the same block at each one.
      // A stone saved while placed is baked into the base journal, so its later removal is a recorded AIR edit.
      const recorded = world => [world.edits, world.base?.edits].flatMap(edits => edits ? [...edits.entries()] : []);
      const entries = world => new Map(recorded(world).map(([key, id]) => [key, id]));
      const savedEntries = entries(savedWorld), stagedEntries = entries(stagedWorld);
      const differing = [...new Set([...savedEntries.keys(), ...stagedEntries.keys()])]
        .filter(key => savedEntries.get(key) !== stagedEntries.get(key));
      const mismatched = differing.filter(key => savedWorld.get(...key.split(',').map(Number)) !==
        stagedWorld.get(...key.split(',').map(Number)));
      // The edited cell and its neighbors must also read the same through this save reader. The stock game
      // itself checked the cell is empty after the cold reopen.
      const around = [];
      for (let dx = -2; dx <= 2; dx++) for (let dy = -2; dy <= 2; dy++) for (let dz = -2; dz <= 2; dz++)
        around.push([editedCobbles[0] + dx, editedCobbles[1] + dy, editedCobbles[2] + dz]);
      const aroundMismatched = around.filter(cell => savedWorld.get(...cell) !== stagedWorld.get(...cell));
      require(changed.every(name => name === 'base') && mismatched.length === 0 && aroundMismatched.length === 0,
        'The placed and mined stone changed the city: ' + JSON.stringify({ changed, differing, mismatched,
          saved: savedWorld.get(...editedCobbles), staged: stagedWorld.get(...editedCobbles),
          aroundMismatched }));
      coldVoxels = { changedSaveOwners: changed, differingRecordedCells: differing, sameBlocksAtEveryRecordedCell: true,
        sameBlocksAroundEditedCell: around.length };
    } else if (stock || pavingTransaction) {
      require(match(paved, worldStorage), 'Cold startup failed to retain the exact ordinary city');
    } else {
      require(worldStorage.getItem(witnessKey) !== null, 'The cold page must find the interrupted paving witness');
      if (combined) {
        provePending();
        const pending = worldStorage.getItem(witnessKey);
        const snapshot = () => saveRepair.readVillagePlacementSave(worldStorage, seed);
        const torn = snapshot();
        for (const untrusted of [null, { ok: true, replayed: true, receipt: predecessor.placement }]) {
          const blocked = await reopen(paved, predecessor.road.request, () => untrusted);
          require(!blocked.ok && blocked.state === 'receipt-unverified' && same(snapshot(), torn) &&
            worldStorage.getItem(witnessKey) === pending, 'An absent or foreign receipt promoted physical bytes');
        }
      }
      const reopened = await reopen(paved, predecessor.road.request);
      require(reopened.ok && reopened.state === 'finalized' && reopened.revision === 2, JSON.stringify(reopened));
    }
    const retry = pavingTransaction ? await service.placeCombinedVillagePaving({ ...options, indexedDB, record: paved,
      placementReceipt: predecessor.placement }) :
      await service.commitStagedVillageRoad({ ...options, indexedDB: database, transactionScope, record: paved });
    require(retry.ok && retry.replayed && same(retry.receipt, predecessor.road), 'A repeated road request changed its durable receipt');
    if (coldEdit) require(same(saveRepair.readVillagePlacementSave(worldStorage, seed), coldEdit),
      'Replaying the original road receipt changed the edited city');
    require(worldStorage.getItem(witnessKey) === null && localStorage.getItem(unusedWorld) === 'untouched ordinary world',
      'Ordinary recovery affected the unrelated world or left a witness');
    const savedBase = [...baseKeys].map(key => localStorage.getItem((combined ? mountain.V8_STORAGE_PREFIX : '') + key));
    require(savedBase.every(raw => raw !== null && terrain.packTerrainStorage(terrain.expandTerrainStorage(raw)) === raw),
      'The saved base differs from its canonical storage encoding');
    let production, returnTrade, merchantRestock;
    if (stockCommerce) {
      const economy = await import('/src/age-of-integration/private-roster-adoption.mjs');
      const shared = { indexedDB: database, scope: transactionScope, seed, isCurrent: () => true };
      const merchant = await economy.readPrivateCreatureRoster(shared);
      if (stockLiveCommerce) {
        const terms = merchant.merchantOffer?.terms;
        require(terms?.currencyRef === 'adventure:coin' && terms.valuationRevision === 'adventure:ad5:saffroncup-v1' &&
          terms.stockPolicyRevision === 'adventure:ad6:saffroncup-v1' &&
          terms.productionFunding?.revision === 'adventure:ad7:saffroncup-v1',
          'The reopened stock offer did not use the authored Adventure terms');
      }
      const slat = 'artifice:material:splitwood-slat';
      // v381: the ordinary city pays each covered craft once from the finite fixture treasury.
      const expected = stockPayout || economyScale ? null : publicanReturnEntry ? { revision: 6, wallet: 880, funds: 1120, stock: 7,
        inventoryRevision: 1, items: { 'artifice:material:dry-twig': 1 } } : stockCounterReturn ? { revision: 9, wallet: 760, funds: 1240, stock: 6,
        inventoryRevision: 2, items: { 'artifice:material:dry-twig': 2 } } : stockHandcraft ? { revision: 11, wallet: 810, funds: 1240, stock: 6, inventoryRevision: 3,
        items: { [slat]: 1 }, treasury: 0 } :
        { revision: 9, wallet: 960, funds: 1040, stock: 8, inventoryRevision: 2, items: {} };
      if (expected) {
        require(merchant.ok && merchant.merchantOfferAggregateRevision === expected.revision &&
          merchant.merchantAccount.wallet === expected.wallet && merchant.merchantAccount.funds === expected.funds &&
          merchant.merchantAccount.stock === expected.stock && merchant.inventory.revision === expected.inventoryRevision &&
          same(merchant.inventory.stock, expected.items) && merchant.merchantPending === null &&
          merchant.merchantAccount.treasury === expected.treasury,
          'Stock native commerce failed to recover exact purse, stock and inventory state: ' + JSON.stringify({ expected,
            revision: merchant.merchantOfferAggregateRevision, account: merchant.merchantAccount, inventory: merchant.inventory,
            pending: merchant.merchantPending }));
        if (publicanReturnEntry) returnTrade = expected;
        if (stockLiveCommerce) {
          const { terms } = merchant.merchantOffer;
          const supplied = { canonicalId: terms.merchantId, sourceVersion: terms.placementVersion, sourceRevision: 1 };
          // Exercise the cold shared writer with a controlled completed workday
          // observation. The live workday path has its own continuous replay.
          let counter = { ...supplied, sourceVersion: '0'.repeat(64) };
          const host = await economy.openSharedMerchantCommerce({ ...shared, readCounter: () => counter, readSupplyCycle: () => 1 });
          require(host && !await host.refresh(), 'A foreign counter granted stock');
          const beforeSupply = await economy.readPrivateCreatureRoster(shared);
          require(same(beforeSupply.merchantAccount, merchant.merchantAccount) &&
            beforeSupply.merchantOfferAggregateRevision === merchant.merchantOfferAggregateRevision,
            'A foreign counter changed the shared stock ledger');
          counter = supplied;
          require(await host.refresh(), 'The exact counter could not refresh after one completed workday');
          const delivered = await economy.readPrivateCreatureRoster(shared);
          require(same(delivered.merchantAccount, { ...merchant.merchantAccount, stock: 8, revision: 3, lastSupplyCycle: 1 }) &&
            same(delivered.inventory, merchant.inventory) &&
            delivered.merchantOfferAggregateRevision === merchant.merchantOfferAggregateRevision + 1,
            'The shared ledger did not record exactly two supplied items without a currency or inventory change');
          require(await host.refresh(), 'The exact counter could not reopen the same workday');
          const repeated = await economy.readPrivateCreatureRoster(shared);
          require(same(repeated.merchantAccount, delivered.merchantAccount) &&
            repeated.merchantOfferAggregateRevision === delivered.merchantOfferAggregateRevision,
            'Reopening the same completed workday changed the supply receipt');
          merchantRestock = { verifiedCycle: 1, addedStock: 2, foreignCounterRefused: true,
            sameCycleReplayedWithoutWrites: true, exactColdAccount: delivered.merchantAccount };
        }
      } else if (economyScale) {
        const { openGameplayTransactions } = await import('/src/age-of-integration/gameplay-transactions.mjs');
        const { openPrivateStarterCombat } = await import('/src/age-of-integration/private-starter-combat.mjs');
        const { terms } = merchant.merchantOffer;
        const readCounter = () => ({ canonicalId: terms.merchantId, sourceVersion: terms.placementVersion, sourceRevision: 1 });
        const aggregateSnapshot = async () => {
          const reader = await openGameplayTransactions({ ...shared, existingOnly: true,
            readContext: () => ({ ...transactionScope, actorId: 'civ-builder', mode: 'survival', active: true, writable: true }),
            canInitialize: () => false, initialState: '{}', validateState: economy.validPrivateCivilizationState, plan: () => null });
          try {
            const snapshot = await reader.snapshot();
            require(snapshot.ok, 'Scale ledger snapshot was unavailable');
            return snapshot.raw;
          } finally { reader.close(); }
        };
        let refused = null;
        const trade = async (side, quantity) => {
          const quote = await economy.quoteSharedMerchantOffer({ ...shared, readCounter, side, quantity });
          require(quote.ok, 'Scale quote refused: ' + JSON.stringify(quote));
          const settled = await economy.settleSharedMerchantOffer({ ...shared, readCounter, quote });
          if (!settled.ok) {
            // The existing commerce guard keeps 1,000,000 bytes of headroom below the 2 MiB aggregate.
            refused = { reason: settled.reason ?? settled.state, receipts: quote.aggregateRevision,
              aggregateBytes: (await aggregateSnapshot()).length };
            return null;
          }
          return settled.receipt.revision + 1;
        };
        const craft = async () => {
          const owner = await openPrivateStarterCombat({ scope: transactionScope, locks: navigator.locks, indexedDB: database,
            world: { revision: () => 1 }, verifyLease: () => true, handcraftOnly: true,
            observeCraft: () => ({ grounded: true, point: [-2018, 11, -262] }) });
          try { const crafted = await owner.craft('artifice:recipe:splitwood-slat'); require(crafted.ok, 'Scale craft refused'); }
          finally { await owner.close(); }
        };
        let revision = merchant.merchantOfferAggregateRevision;
        const samples = [];
        // Each sample leaves five covered crafts unpaid, then times one full read and one startup reconcile.
        for (const target of [200, 400, 600, 800, 1000, 1200]) {
          while (!refused && revision < target - 20) { if (await trade('buy', 1)) revision = await trade('sell', 1) ?? revision; }
          for (let index = 0; !refused && index < 5; index++) { if (await trade('buy', 2)) await craft(); }
          if (refused) break;
          let started = performance.now();
          const read = await economy.readPrivateCreatureRoster(shared);
          const readMs = performance.now() - started;
          require(read.ok && read.unpaidProduction?.length === 5, 'Scale ledger did not replay');
          started = performance.now();
          const reconciled = await economy.reconcileSharedMerchantProduction(shared);
          const reconcileMs = performance.now() - started;
          require(reconciled.ok && reconciled.funded.length === 5 && reconciled.unpaid === 0, JSON.stringify(reconciled));
          revision = read.merchantOfferAggregateRevision + 5;
          samples.push({ receipts: read.merchantOfferAggregateRevision, aggregateBytes: (await aggregateSnapshot()).length,
            readMs: Math.round(readMs * 10) / 10, reconcileFiveMs: Math.round(reconcileMs * 10) / 10 });
        }
        const { receipts } = JSON.parse(await aggregateSnapshot());
        const commerceRows = ['reserve', 'action', 'clear'].map(kind => receipts.filter(row => row.request.source === 'civ:commerce:' + kind));
        require(commerceRows.every(rows => rows.length === commerceRows[0].length), 'Scale ledger retained an incomplete trade');
        const tradeRowCharacters = Object.fromEntries(commerceRows.map(rows => {
          const row = rows.at(-1);
          return [row.request.source, { receipt: JSON.stringify(row).length,
            evidence: JSON.stringify(row.request.evidence).length, outcome: JSON.stringify(row.outcome).length }];
        }));
        production = { measurementFixture: true, samples, completedTrades: commerceRows[0].length, tradeRowCharacters,
          ...(refused ? { tradeRefusedAt: refused } : {}) };
      } else {
        const { openGameplayTransactions } = await import('/src/age-of-integration/gameplay-transactions.mjs');
        const readReceipts = async () => {
          const reader = await openGameplayTransactions({ ...shared, existingOnly: true,
            readContext: () => ({ ...transactionScope, actorId: 'civ-builder', mode: 'survival', active: true, writable: true }),
            canInitialize: () => false, initialState: '{}', validateState: economy.validPrivateCivilizationState, plan: () => null });
          try { return JSON.parse((await reader.snapshot()).raw).receipts; }
          finally { reader.close(); }
        };
        const receipts = await readReceipts();
        const recipe = 'artifice:recipe:splitwood-slat';
        const crafts = receipts.filter(row => row.request.source === recipe);
        const funded = receipts.filter(row => row.request.source === 'civ:commerce:fund');
        const trades = receipts.filter(row => row.request.source === 'civ:commerce:action').map(row => JSON.parse(row.outcome));
        const spent = trades.reduce((total, trade) => total + trade.totalUnits, 0);
        require(crafts.length === 1 && funded.length === 1 && trades.length === 2 && trades.every(trade => trade.side === 'buy') &&
          funded[0].claim === 'earn:' + crafts[0].claim && funded[0].revision === crafts[0].revision + 1 &&
          receipts.length === funded[0].revision &&
          same(JSON.parse(funded[0].outcome), { kind: 'adventure-production-funding', sourceReceipt: crafts[0].claim,
            sourceReceiptRevision: crafts[0].revision, currencyRef: 'fixture:currency', units: 50 }),
        'The interrupted payout was not recovered once in its exact place: ' + JSON.stringify(receipts.map(row => [row.revision, row.claim])));
        require(merchant.ok && merchant.merchantOfferAggregateRevision === receipts.length && merchant.merchantPending === null &&
          merchant.merchantAccount.wallet === 1000 - spent + 50 && merchant.merchantAccount.funds === 1000 + spent &&
          merchant.merchantAccount.treasury === 0 && merchant.merchantAccount.stock === 6 &&
          merchant.inventory.revision === 3 && same(merchant.inventory.stock, { [slat]: 1 }) && !merchant.unpaidProduction,
        'Stock production failed to recover the exact purse, treasury and crafted item: ' + JSON.stringify(merchant));
        const repeated = await economy.fundSharedMerchantProduction({ ...shared, request: crafts[0].request });
        require(repeated.ok && repeated.replayed && same(repeated.receipt, funded[0]) && same(await readReceipts(), receipts),
          'A repeated payout changed the canonical ledger');
        // Native-owner rehearsal with the scoped fixture counter: a second covered craft finds the finite treasury empty.
        const { terms } = merchant.merchantOffer;
        const readCounter = () => ({ canonicalId: terms.merchantId, sourceVersion: terms.placementVersion, sourceRevision: 1 });
        const quote = await economy.quoteSharedMerchantOffer({ ...shared, readCounter, side: 'buy', quantity: 2 });
        require(quote.ok && (await economy.settleSharedMerchantOffer({ ...shared, readCounter, quote })).ok,
          'The fixture counter could not supply the second craft');
        const { openPrivateStarterCombat } = await import('/src/age-of-integration/private-starter-combat.mjs');
        const crafting = await openPrivateStarterCombat({ scope: transactionScope, locks: navigator.locks, indexedDB: database,
          world: { revision: () => 1 }, verifyLease: () => true, handcraftOnly: true,
          observeCraft: () => ({ grounded: true, point: [-2018, 11, -262] }) });
        let second;
        try { second = await crafting.craft(recipe); }
        finally { await crafting.close(); }
        require(second.ok, 'The original handcraft owner refused the second craft: ' + JSON.stringify(second));
        const beforeRefusal = await readReceipts();
        const exhausted = await economy.fundSharedMerchantProduction({ ...shared, request: second.receipt.request });
        const reconciled = await economy.reconcileSharedMerchantProduction(shared);
        const final = await economy.readPrivateCreatureRoster(shared);
        require(exhausted.state === 'treasury-exhausted' &&
          same(reconciled, { ok: true, funded: [], unpaid: 1, refused: 'treasury-exhausted' }) &&
          same(await readReceipts(), beforeRefusal) && final.ok && final.merchantAccount.treasury === 0 &&
          final.merchantAccount.wallet === merchant.merchantAccount.wallet - quote.totalUnits &&
          same(final.inventory.stock, { [slat]: 2 }) && same(final.unpaidProduction?.map(row => row.claim), [second.receipt.claim]),
        'An exhausted treasury changed the ledger or the crafted item: ' + JSON.stringify({ exhausted, reconciled, final }));
        production = { tradeUnitsSpent: spent, craftRevision: crafts[0].revision, fundingRevision: funded[0].revision,
          paidUnits: 50, wallet: merchant.merchantAccount.wallet, merchantFunds: merchant.merchantAccount.funds, treasury: 0,
          repeatedPayoutReplayed: true, fixtureCounterSecondCraft: second.receipt.revision, exhaustedTreasuryRefused: true,
          exhaustedCraftKept: final.inventory.stock[slat] === 2, coldReconcileRefusedWithoutWrites: true };
      }
    }
    if (cohortTransaction && !stockReviewedRegion) {
      const { world } = runtime.openM2World(worldStorage, runtime.planM2WorldChoice(String(seed)));
      const { BLOCK } = await import('/src/voxel.mjs');
      const at = [0, 40, 0];
      require(world.get(...at) === BLOCK.AIR && world.set(...at, BLOCK.STONE) && runtime.saveM2World(worldStorage, world).ok,
        'The ordinary gameplay edit could not be saved');
      const edited = saveRepair.readVillagePlacementSave(worldStorage, seed);
      const placed = await prepareRegion({ query() { throw Error('A finalized city reopened its catalog'); } });
      require(placed.ok && placed.state === 'placed' && same(placed.receipt, predecessor.placement),
        'An existing city should be skipped before planning');
      const alreadyPlaced = await service.placeCombinedVillageCohort({ ...options, indexedDB, record: placement,
        cohort: archivedCohort, writeNative() { throw Error('A finalized city was regenerated'); } });
      require(alreadyPlaced.ok && alreadyPlaced.state === 'placed' && same(alreadyPlaced.receipt, placed.receipt) &&
        worldStorage.getItem(witnessKey) === null && same(saveRepair.readVillagePlacementSave(worldStorage, seed), edited),
        'A repeated generation request changed the player edit or its receipt');
    }
    return { ...(coldEdit ? { exactColdPavingEdit: editedCobbles } : coldVoxels ? {} : { exactColdOrdinarySave: true }),
      roadRetryReplayed: true, unrelatedOrdinarySavePreserved: true,
      ...(cohortTransaction && !stockReviewedRegion ? { committedCitySkippedAfterPlayerEdit: true, unsignedRegionPreservedSave: true } : {}),
      ...(stock ? { ...(!stockPaired ? { stockStartupRecoveredCommittedJournal: true } : {}), ...(verifyAbsentReceipt ? { absentReceiptPreservedTornSave: true } : {}) } :
        combined && !pavingTransaction ? { absentReceiptPreservedTornSave: true, foreignReceiptPreservedTornSave: true, committedReceiptPromotedJournal: true } : {}),
      ...(production ? { production } : {}),
      ...(merchantRestock ? { merchantRestock } : {}),
      ...(returnTrade ? { exactColdReturnTrade: returnTrade } : {}),
      ...(coldVoxels ? { coldVoxels } : {}),
      nativeBaseCharacters: stage(paved).staged.base.reduce((total, raw) => total + raw.length, 0),
      compactBaseRecords: savedBase.filter(raw => raw.startsWith('mythwrought-terrain-runs-v1:')).length,
      storedBaseCharacters: savedBase.reduce((total, raw) => total + raw.length, 0) };
  }, { phase, predecessor, scope, entries, placement, paved, combined, stock, cohortTransaction, pavingTransaction, pairedTransaction, stockPaired, stockPairedTorn, stockReviewedRegion, stockCommerce, stockLiveCommerce, stockHandcraft, stockPayout, stockCounterReturn, stockCounterEconomy, publicanReturnEntry, publicanRouteBlock, economyScale, reviewPins, fixtureOverlays, detourApproach, verifyAbsentReceipt, patrolEdit: patrolEdit || publicanRouteEdit, editedCobbles });
  let quota = {};
  if (!combined) {
    const rawContext = await browser.newContext();
    const rawPage = await rawContext.newPage();
    await rawPage.goto(url + '/rehearse');
    quota = await rehearsal(rawPage, 'raw-quota');
    await rawContext.close();
  }
  const context = await browser.newContext({ viewport: publicanReturnEntry || stockCounterEconomy ? { width: 640, height: 300 } :
    { width: 844, height: 390 }, serviceWorkers: 'block' });
  const first = await context.newPage();
  await first.goto(url + '/rehearse');
  let prepared = await rehearsal(first, 'stage');
  if (pairedTransaction && !stockPaired) {
    await first.close();
    const followup = await context.newPage();
    await followup.goto(url + '/rehearse');
    prepared = await rehearsal(followup, 'paired-paving', prepared);
  }
  let institution, workday, adventure, cityRoles, workerArrival, patrolChange;
  if (stock) {
    const appUrl = url + '/?production-ui=1';
    if (verifyAbsentReceipt) {
      const game = await context.newPage();
      await game.goto(appUrl, { waitUntil: 'domcontentloaded' });
      await game.waitForFunction(() => document.querySelector('#notice').textContent.includes('needs its exact saved receipt'),
        undefined, { timeout: 90000 });
      assert.equal(await game.evaluate(() => typeof window.__mythwroughtTest), 'undefined');
      await game.close();
    }
    if (stockReviewedRegion) {
      prepared = await rehearsal(first, 'paired-blocked', prepared);
      await first.close();
    } else if (stockPaired) {
      prepared = await rehearsal(first, 'paired-tamper', prepared);
      const blockedStock = await context.newPage();
      await blockedStock.goto(appUrl, { waitUntil: 'domcontentloaded' });
      await blockedStock.waitForFunction(() => document.querySelector('#notice').textContent.includes('needs its exact saved receipt'),
        undefined, { timeout: 90000 });
      await blockedStock.close();
      prepared = await rehearsal(first, 'paired-restore', prepared);
      await first.close();
    } else {
      prepared = await rehearsal(first, 'stock-commit', prepared);
    }
    let returnWorkday;
    if (publicanReturnEntry) {
      // Begin just outside the game's resident surface window, on the same committed route.
      returnWorkday = await first.evaluate(async ({ scope, placementReceipt, roadReceipt }) => {
        const { mountainV8Storage } = await import('/src/manual-biomes/mountain-v8-isolated-storage.mjs');
        const { RENDER_PREF } = await import('/src/render-budget.mjs');
        const { saveFingerprint } = await import('/src/persistence.mjs');
        const { desertCityWorkdayMovement, readDesertCityWorkdays, saffroncupLedgerWorkdaySuffix } =
          await import('/src/civilization/desert-city-resident.mjs');
        const { routePosition } = await import('/src/civilization/workplace-citizen.mjs');
        const residence = readDesertCityWorkdays(placementReceipt, roadReceipt).find(row => row.commute);
        if (!residence) throw Error('Original publican assignment not verified');
        const { assignment: { id, home }, placement: { digest }, commute } = residence;
        const { shifts } = desertCityWorkdayMovement(residence);
        const routeIndex = 138, position = commute.route[routeIndex];
        const movement = { shift: 0, waypoint: routeIndex - 1, wait: 0, position, completedCycles: 0 };
        if (!routePosition(movement, home, shifts)) throw Error('Starting pose does not belong to the reviewed commute');
        const storage = mountainV8Storage(localStorage);
        const key = 'mythwrought-civ-' + id + saffroncupLedgerWorkdaySuffix + '-workday-v1:' + scope.seed;
        if (storage.getItem(key) !== null) throw Error('Unexpected prior publican workday');
        const payload = JSON.stringify({ version: 1, id, placement: digest, movement });
        storage.setItem(key, JSON.stringify({ payload, checksum: saveFingerprint(payload) }));
        storage.setItem(RENDER_PREF, 'economy');
        return { id, routeIndex, position, stance: commute.publicCounter.point };
      }, { scope, placementReceipt: prepared.placement, roadReceipt: prepared.road });
    }
    const nativeWorker = workerCourt ? JSON.parse(await readFile(workdayPath, 'utf8')) : null;
    if (nativeWorker) {
      assert.deepEqual(nativeWorker.scope, scope);
      assert.equal(nativeWorker.placementSha256, createHash('sha256').update(placement).digest('hex'));
      assert.equal(nativeWorker.pavedStageSha256, createHash('sha256').update(paved).digest('hex'));
      await first.evaluate(async ({ scope, citizenId, workplace, placementSha256, beforeCourt }) => {
        const { mountainV8Storage } = await import('/src/manual-biomes/mountain-v8-isolated-storage.mjs');
        const { saveFingerprint } = await import('/src/persistence.mjs');
        const storage = mountainV8Storage(localStorage);
        const key = 'mythwrought-civ-' + workplace + '-workday-v1:' + scope.seed;
        if (storage.getItem(key) !== null) throw Error('Unexpected prior market workday');
        const payload = JSON.stringify({ version: 1, id: citizenId, placement: placementSha256, movement: beforeCourt });
        storage.setItem(key, JSON.stringify({ payload, checksum: saveFingerprint(payload) }));
      }, nativeWorker);
    }
    const continued = await context.newPage();
    await continued.goto(appUrl, { waitUntil: 'domcontentloaded' });
    await continued.waitForFunction(({ seed, generator }) => {
      const profile = window.__mythwroughtTest?.fourBiomeProfile();
      return profile?.seed === seed && profile.generator === generator;
    }, scope, { timeout: 120000 });
    if (stockPaired) prepared = await rehearsal(continued, 'read-stock-paving', prepared);
    if (patrolEdit) {
      await continued.bringToFront();
      await continued.evaluate(() => window.__mythwroughtTest.teleportCave(-2005, 10, -286));
      const patrol = await continued.waitForFunction(() => {
        const guard = window.__mythwroughtTest.stockDesertCityRoles().guard;
        return guard?.actor?.grounded && guard.actor.position[0] > -2004.5 ? guard : null;
      }, undefined, { timeout: 60000 }).then(handle => handle.jsonValue());
      assert.equal(patrol.placementRevision, 2);
      await continued.evaluate(([x, y, z]) => {
        const game = window.__mythwroughtTest;
        if (game.block(x, y, z) !== 71) throw Error('Original cobbles missing');
        game.aimAtStagedPoint(x + .5, y + .86, z + .5);
      }, editedCobbles);
      await continued.waitForFunction(key => document.querySelector('#scene').dataset.targetBlock === key,
        editedCobbles.join(','), { timeout: 15000 });
      await continued.locator('#dig').click();
      await continued.waitForFunction(cell => window.__mythwroughtTest.block(...cell) !== 71 &&
        window.__mythwroughtTest.stockDesertCityRoles().guard === null, editedCobbles, { timeout: 25000 });
      await continued.locator('#menu').click();
      await continued.locator('#advancedMenu summary').click();
      await continued.locator('#save').click();
      assert.equal(await continued.locator('#status').textContent(), 'World edits verified and saved');
      await continued.reload({ waitUntil: 'domcontentloaded' });
      await continued.waitForFunction(() => window.__mythwroughtTest?.stockDesertCityResidents().length === 32,
        undefined, { timeout: 90000 });
      const cold = await continued.evaluate(cell => ({ changed: window.__mythwroughtTest.block(...cell) !== 71,
        guard: window.__mythwroughtTest.stockDesertCityRoles().guard }), editedCobbles);
      assert.deepEqual(cold, { changed: true, guard: null });
      patrolChange = { removed: editedCobbles, stockMine: true, stockSave: true, retiredGuard: true, coldGuardStayedClosed: true };
    } else if (workerCourt) {
      await continued.bringToFront();
      const court = nativeWorker.authoredCourse.at(-1);
      await continued.evaluate(point => window.__mythwroughtTest.teleportCave(...point), court.map(Math.floor));
      workerArrival = await continued.waitForFunction(([x, y, z]) => {
        const { marketWorker, awake } = window.__mythwroughtTest.stockDesertCityRoles();
        const actor = marketWorker?.actor;
        return marketWorker?.restored && marketWorker.intent === 'staff-market-court' && actor?.grounded &&
          Math.hypot(actor.position[0] - x, actor.position[2] - z) < .2 && Math.abs(actor.position[1] - y) < .025 ?
          { marketWorker, awake } : null;
      }, court, { timeout: 45000 }).then(handle => handle.jsonValue()).catch(async error => {
        const result = await continued.evaluate(() => ({ roles: window.__mythwroughtTest.stockDesertCityRoles(),
          pose: window.__mythwroughtTest.m5ObservedPose(), elapsed: window.__mythwroughtTest.mobStatus()?.elapsed }));
        throw Error('Market worker did not reach the authored court: ' + JSON.stringify(result), { cause: error });
      });
      assert.equal(workerArrival.marketWorker.id, nativeWorker.citizenId);
      assert.equal(workerArrival.marketWorker.registrationRevision, 1);
      assert.equal(workerArrival.marketWorker.placementRevision, 1);
      assert.ok(workerArrival.awake >= 1 && workerArrival.awake <= 8);
    } else if (roles) {
      await continued.bringToFront();
      const { readCinnabarMarket, readCinnabarWorkday } = await import('../../src/civilization/cinnabar-citizen.mjs');
      const market = readCinnabarMarket(readCinnabarWorkday(prepared.placement));
      await continued.evaluate(point => window.__mythwroughtTest.teleportCave(...point), market.point);
      const home = readCinnabarWorkday(prepared.placement).course[0];
      const worker = await continued.waitForFunction(([x, , z]) => {
        const { marketWorker, awake } = window.__mythwroughtTest.stockDesertCityRoles();
        return marketWorker?.actor?.grounded && ['walk-to-market-court', 'staff-market-court'].includes(marketWorker.intent) &&
          Math.hypot(marketWorker.actor.position[0] - x, marketWorker.actor.position[2] - z) > .8 ? { marketWorker, awake } : null;
      }, home, { timeout: 45000 }).then(handle => handle.jsonValue()).catch(async error => {
        const result = await continued.evaluate(() => ({ roles: window.__mythwroughtTest.stockDesertCityRoles(),
          writer: document.querySelector('#scene').dataset.mobWriter, pose: window.__mythwroughtTest.m5ObservedPose() }));
        throw Error('Market worker did not begin its original route: ' + JSON.stringify(result), { cause: error });
      });
      assert.equal(worker.marketWorker.registrationRevision, 1);
      assert.equal(worker.marketWorker.placementRevision, 1);
      assert.ok(worker.awake >= 1 && worker.awake <= 8);
      await continued.evaluate(() => window.__mythwroughtTest.teleportCave(-2005, 10, -286));
      const patrol = await continued.waitForFunction(() => {
        const { guard, awake } = window.__mythwroughtTest.stockDesertCityRoles();
        return guard?.actor?.grounded && guard.actor.position[0] > -2005.5 && guard.intent.startsWith('patrol-') ? { guard, awake } : null;
      }, undefined, { timeout: 60000 }).then(handle => handle.jsonValue()).catch(async error => {
        const result = await continued.evaluate(() => window.__mythwroughtTest.stockDesertCityRoles());
        throw Error('Guard did not advance along the original road: ' + JSON.stringify(result), { cause: error });
      });
      assert.equal(patrol.guard.registrationRevision, 1);
      assert.equal(patrol.guard.placementRevision, 2);
      assert.ok(patrol.awake >= 1 && patrol.awake <= 8);
      const residents = await continued.evaluate(() => window.__mythwroughtTest.stockDesertCityResidents().length);
      assert.equal(residents, 32);
      cityRoles = { worker, patrol, residents, awakeLimit: 8 };
    } else if (cinnabar) {
      const { readCinnabarMarket, readCinnabarWorkday } = await import('../../src/civilization/cinnabar-citizen.mjs');
      const { readCinnabarQuestStart } = await import('../../src/age-of-integration/private-cinnabar-quest.mjs');
      const authored = readCinnabarWorkday(prepared.placement);
      const { landmark: arrival, id: questId, name } = readCinnabarQuestStart(authored);
      const market = readCinnabarMarket(authored);
      const journal = continued.getByRole('region', { name: 'Adventure journal' });
      const openJournal = () => continued.getByRole('button', { name: 'Adventure Journal', exact: true }).click();
      const readQuest = () => first.evaluate(async ({ seed, generator, arrivalId }) => {
        const { mountainV8DatabaseFactory } = await import('/src/manual-biomes/mountain-v8-isolated-storage.mjs');
        const { GAMEPLAY_DB, GAMEPLAY_STORE } = await import('/src/age-of-integration/gameplay-transactions.mjs');
        const key = JSON.stringify(['world:' + seed, generator, 'civ-adventure:' + arrivalId]);
        return new Promise((resolve, reject) => {
          const open = mountainV8DatabaseFactory(indexedDB).open(GAMEPLAY_DB);
          open.onerror = () => reject(open.error);
          open.onsuccess = () => {
            const db = open.result, transaction = db.transaction(GAMEPLAY_STORE);
            const request = transaction.objectStore(GAMEPLAY_STORE).get(key);
            transaction.oncomplete = () => { db.close(); resolve(request.result); };
            transaction.onabort = () => { db.close(); reject(transaction.error); };
          };
        });
      }, { ...scope, arrivalId: arrival.id });
      const track = async id => {
        await journal.getByRole('button', { name: 'Track quest', exact: true }).click();
        assert.equal(await continued.locator('#navLandmarkList').inputValue(), id);
        await continued.locator('#closeExploration').click();
      };
      const step = async ({ point: [x, y, z] }, start, waitForArrival) => {
        await continued.evaluate(({ start, aim }) => {
          const game = window.__mythwroughtTest;
          game.teleportCave(...start);
          game.aimAtStagedPoint(...aim);
        }, { start: start.map(Math.floor), aim: [x + .5, y + 1.55, z + .5] });
        await continued.keyboard.down('w');
        try { await waitForArrival(); } finally { await continued.keyboard.up('w'); }
      };
      await continued.bringToFront();
      const begin = continued.getByRole('button', { name, exact: true });
      assert.equal(await begin.isVisible(), false);
      await step(arrival, authored.course[1], () => begin.waitFor({ timeout: 45000 }));
      await begin.click();
      await openJournal();
      await track(arrival.id);
      await step(market, authored.course.at(-2), () => continued.waitForFunction(() =>
        document.querySelector('#status').textContent === 'Cinnabar market recorded in the Adventure Journal',
      undefined, { timeout: 45000 }));
      await openJournal();
      await track(market.id);
      await openJournal();
      await continued.getByRole('button', { name: 'Complete ' + name, exact: true }).click();
      await journal.getByRole('button', { name: 'Completed', exact: true }).click();
      await journal.getByRole('heading', { name, exact: true }).waitFor();
      const raw = await readQuest();
      const recorded = JSON.parse(raw);
      assert.equal(recorded.revision, 3);
      assert.deepEqual(recorded.receipts.map(receipt => receipt.claim), [questId, market.id, questId + ':complete']);
      assert.deepEqual(JSON.parse(recorded.receipts[0].request.evidence).point, arrival.point);
      assert.deepEqual(JSON.parse(recorded.receipts[1].outcome).point, market.point);
      await continued.reload({ waitUntil: 'domcontentloaded' });
      await openJournal();
      await journal.getByRole('button', { name: 'Completed', exact: true }).click();
      await journal.getByRole('heading', { name, exact: true }).waitFor();
      assert.equal(await readQuest(), raw);
      adventure = { receipts: recorded.receipts, trackedArrival: arrival.id, trackedMarket: market.id, exactColdJournal: true };
    } else if (returnWorkday) {
      await continued.bringToFront();
      const remote = await continued.waitForFunction(() => {
        const game = window.__mythwroughtTest, citizen = game.stockDesertCityPublican()?.citizen;
        return citizen?.restored && citizen.distant && !citizen.actor && { citizen, elapsed: game.mobStatus().elapsed };
      }, undefined, { timeout: 60000, polling: 200 }).then(handle => handle.jsonValue());
      assert.equal(remote.citizen.id, returnWorkday.id);
      assert.equal(remote.citizen.intent, 'walk-to-tavern-counter');
      await continued.evaluate(stance => window.__mythwroughtTest.teleportCave(...stance), returnWorkday.stance);
      const serving = await continued.waitForFunction(() => {
        const game = window.__mythwroughtTest, state = game.stockDesertCityPublican();
        return state?.access && state.citizen?.actor?.grounded && { ...state, elapsed: game.mobStatus().elapsed };
      }, undefined, { timeout: 240000, polling: 200 }).then(handle => handle.jsonValue()).catch(async error => {
        const diagnostic = await continued.evaluate(() => {
          const game = window.__mythwroughtTest;
          return { elapsed: game.mobStatus().elapsed, pose: game.m5ObservedPose(), citizen: game.stockDesertCityPublican(),
            transitions: game.stockDesertCityTransitions(), route: game.stockDesertCityRoute() };
        });
        throw Error('Restored publican did not staff the counter: ' + JSON.stringify(diagnostic), { cause: error });
      });
      assert.equal(serving.citizen.id, returnWorkday.id);
      assert.equal(serving.citizen.intent, 'serve-in-taproom');
      assert.deepEqual(serving.access.point, returnWorkday.stance);
      await buyStockDryTwig(continued);
      const transitions = await readTransitions(continued);
      const returns = transitions.filter(row => row.kind === 'return');
      assert.equal(returns.length, 1);
      assert.ok(returns[0].horizontal >= 31, 'The publican entered inside creature draw distance');
      workday = { restoredApproach: returnWorkday, remote, serving, simulatedReturnSeconds: serving.elapsed - remote.elapsed,
        transitions, stockTradeAfterReturn: true, renderPreset: 'economy' };
    } else if (publican) {
      const stance = [-2018, 11, -262];
      await continued.bringToFront();
      await continued.evaluate(stance => window.__mythwroughtTest.teleportCave(...stance), stance);
      const serving = await continued.waitForFunction(() => {
        const current = window.__mythwroughtTest.stockDesertCityPublican();
        return current?.access && current.citizen?.actor?.grounded ? current : null;
      }, undefined, { timeout: 90000 }).then(handle => handle.jsonValue());
      assert.equal(serving.citizen.registrationRevision, 1);
      assert.equal(serving.citizen.placementRevision, 1);
      assert.equal(serving.citizen.intent, 'serve-in-taproom');
      assert.deepEqual(serving.access.point, stance);
      assert.equal(serving.access.sourceVersion, '7759cee2c1d425e665f34aec72e27c5d4c3bc83a7d6bdab732d96e848b81d2d9');
      const secondWriterRefused = await first.evaluate(async seed => {
        const { openLeasedLiveMobSession } = await import('/src/mobs/leased-live-game.mjs');
        return await openLeasedLiveMobSession({ locks: navigator.locks, storage: localStorage,
          isolated: true, seed, worldKind: 'normal' }) === null;
      }, scope.seed);
      assert.equal(secondWriterRefused, true);
      if (economyScale) {
        workday = { ...serving, secondWriterRefused, fixtureTerms: true };
      } else if (stockCounterReturn) {
        const chunkDistance = (a, b) => Math.max(Math.abs(Math.floor(a[0] / 16) - Math.floor(b[0] / 16)),
          Math.abs(Math.floor(a[2] / 16) - Math.floor(b[2] / 16)));
        await buyStockDryTwig(continued);
        // A slow renderer can advance only a fraction of the wall time in simulation.
        const { workplaceSeconds } = desertCityWorkdayMovement({ commute: saffroncupCommute });
        const started = await continued.evaluate(() => window.__mythwroughtTest.mobStatus().elapsed);
        await continued.waitForFunction(({ started, workplaceSeconds }) =>
          window.__mythwroughtTest.mobStatus().elapsed - started > workplaceSeconds,
        { started, workplaceSeconds }, { timeout: 360000 });
        const heldWhileServing = await continued.evaluate(() => {
          const current = window.__mythwroughtTest.stockDesertCityPublican();
          return Boolean(current?.access) && current.citizen?.intent === 'serve-in-taproom';
        });
        assert.equal(heldWhileServing, true, 'The publican left a customer at the counter');
        // Step off the counter, as a player who has finished trading would, so her shift can end.
        const steppedOff = await continued.evaluate(stance => {
          const game = window.__mythwroughtTest;
          for (const [dx, dz] of [[-1, 0], [1, 0], [0, 1], [-1, 1], [1, 1]]) {
            try { game.teleportCave(stance[0] + dx, stance[1], stance[2] + dz); return [stance[0] + dx, stance[1], stance[2] + dz]; }
            catch { /* Try the next customer-side cell. */ }
          }
          throw Error('No clear customer-side cell beside the counter');
        }, stance);
        await continued.waitForFunction(() => window.__mythwroughtTest.m5ObservedPose().onGround);
        const approach = page => page.waitForFunction(stance => {
          const status = window.__mythwroughtTest.stockDesertCityPublican()?.citizen;
          const point = status?.distant?.position;
          return point && status.intent === 'walk-to-tavern-counter' &&
            Math.max(Math.abs(Math.floor(point[0] / 16) - Math.floor(stance[0] / 16)),
              Math.abs(Math.floor(point[2] / 16) - Math.floor(stance[2] / 16))) <= 4 ? status : null;
        }, stance, { timeout: 420000 }).then(handle => handle.jsonValue());
        const serveAgain = async page => {
          await page.evaluate(stance => window.__mythwroughtTest.teleportCave(...stance), stance);
          await page.waitForFunction(([x, y, z]) => {
            const pose = window.__mythwroughtTest.m5ObservedPose();
            return pose.onGround && Math.floor(pose.x) === x && Math.floor(pose.z) === z && Math.abs(pose.feet - y) < .025;
          }, stance, { timeout: 60000 });
          return page.waitForFunction(() => {
            const current = window.__mythwroughtTest.stockDesertCityPublican();
            return current?.access && current.citizen?.actor?.grounded ? current : null;
          }, undefined, { timeout: 180000 }).then(handle => handle.jsonValue());
        };
        if (stockCounterLeave) {
          // The player walks off while the publican is physically on her way home, then comes back later.
          const walking = await continued.waitForFunction(() => {
            const status = window.__mythwroughtTest.stockDesertCityPublican()?.citizen;
            return status?.actor?.grounded && status.intent === 'return-to-bedside' ? status : null;
          }, undefined, { timeout: 60000 }).then(handle => handle.jsonValue());
          await continued.evaluate(() => window.__mythwroughtTest.teleportCave(-2192, 13, -655));
          const leftBehind = await continued.waitForFunction(() => {
            const status = window.__mythwroughtTest.stockDesertCityPublican()?.citizen;
            return status?.distant && !status.actor ? status : null;
          }, undefined, { timeout: 60000 }).then(handle => handle.jsonValue());
          const away = Date.now();
          const approaching = await approach(continued);
          const returned = await serveAgain(continued);
          const returnSeconds = Math.round((Date.now() - away) / 1000);
          assert.equal(returned.citizen.id, serving.citizen.id);
          assert.equal(returned.citizen.intent, 'serve-in-taproom');
          assert.deepEqual(returned.access.point, stance);
          await buyStockDryTwig(continued);
          const transitions = await readTransitions(continued);
          await continued.close();
          workday = { ...serving, secondWriterRefused, fixtureTerms: true, firstVisitBought: true, transitions, heldWhileServing, steppedOff,
            leftWhileWalking: walking.actor.position, offWorldAfterPlayerLeft: leftBehind.distant.position,
            approachedOffWorld: approaching.distant.position, returnSeconds, returnedToCounter: returned.access.point,
            sameSessionCounterBought: true };
        } else {
          // The player stays beside the counter while the publican's shift takes her out of loaded terrain.
          const departed = Date.now();
          const away = await continued.waitForFunction(stance => {
            const status = window.__mythwroughtTest.stockDesertCityPublican()?.citizen;
            const point = status?.distant?.position;
            // Wait until the off-world schedule is beyond the streaming window, as a later visit would find it.
            return point && !status.actor && Math.max(Math.abs(Math.floor(point[0] / 16) - Math.floor(stance[0] / 16)),
              Math.abs(Math.floor(point[2] / 16) - Math.floor(stance[2] / 16))) > 2 ? status : null;
          }, stance, { timeout: 240000 }).then(handle => handle.jsonValue());
          const leftAfterSeconds = Math.round((Date.now() - departed) / 1000);
          const firstTransitions = await readTransitions(continued);
          await continued.close();
          const readWorkday = () => first.evaluate(async ({ id, seed }) => {
            const { mountainV8Storage } = await import('/src/manual-biomes/mountain-v8-isolated-storage.mjs');
            const { saffroncupLedgerWorkdaySuffix } = await import('/src/civilization/desert-city-resident.mjs');
            const { saveFingerprint } = await import('/src/persistence.mjs');
            const raw = mountainV8Storage(localStorage).getItem('mythwrought-civ-' + id + saffroncupLedgerWorkdaySuffix + '-workday-v1:' + seed);
            const { payload, checksum } = JSON.parse(raw);
            if (checksum !== saveFingerprint(payload)) throw Error('Invalid stock workday checksum');
            return JSON.parse(payload).movement;
          }, { id: serving.citizen.id, seed: scope.seed });
          const savedAway = await readWorkday();
          assert.ok(chunkDistance(savedAway.position, stance) > 2,
            'The departure save did not keep the distant route position: ' + JSON.stringify({ savedAway, away }));
          const reopened = await context.newPage();
          await reopened.goto(appUrl, { waitUntil: 'domcontentloaded' });
          await reopened.bringToFront();
          // The reopened city restores the publican's saved off-world schedule before the player walks back in.
          const resumedAway = await reopened.waitForFunction(() => {
            const status = window.__mythwroughtTest?.stockDesertCityPublican?.()?.citizen;
            return status?.distant ? status : null;
          }, undefined, { timeout: 120000 }).then(handle => handle.jsonValue());
          // The off-world schedule continues while the player is elsewhere. Walk back in as she approaches,
          // so a long idle wait at the counter cannot be ended by an unrelated creature encounter.
          const opened = Date.now();
          const approaching = await reopened.waitForFunction(stance => {
            const status = window.__mythwroughtTest.stockDesertCityPublican()?.citizen;
            const point = status?.distant?.position;
            return point && status.intent === 'walk-to-tavern-counter' &&
              Math.max(Math.abs(Math.floor(point[0] / 16) - Math.floor(stance[0] / 16)),
                Math.abs(Math.floor(point[2] / 16) - Math.floor(stance[2] / 16))) <= 4 ? status : null;
          }, stance, { timeout: 420000 }).then(handle => handle.jsonValue());
          await reopened.evaluate(stance => window.__mythwroughtTest.teleportCave(...stance), stance);
          await reopened.waitForFunction(([x, y, z]) => {
            const pose = window.__mythwroughtTest.m5ObservedPose();
            return pose.onGround && Math.floor(pose.x) === x && Math.floor(pose.z) === z && Math.abs(pose.feet - y) < .025;
          }, stance, { timeout: 60000 });
          const returned = await reopened.waitForFunction(() => {
            const current = window.__mythwroughtTest.stockDesertCityPublican();
            return current?.access && current.citizen?.actor?.grounded ? current : null;
          }, undefined, stockCounterEconomy ? { timeout: 360000, polling: 200 } : { timeout: 180000 })
            .then(handle => handle.jsonValue()).catch(async error => {
            const state = await reopened.evaluate(() => ({ publican: window.__mythwroughtTest.stockDesertCityPublican(),
              mobs: window.__mythwroughtTest.mobStatus(), pose: window.__mythwroughtTest.m5ObservedPose(),
              status: document.querySelector('#status').textContent }));
            throw Error('The publican did not return to the counter: ' + JSON.stringify(state), { cause: error });
          });
          const returnSeconds = Math.round((Date.now() - opened) / 1000);
          assert.equal(returned.citizen.id, serving.citizen.id);
          assert.equal(returned.citizen.intent, 'serve-in-taproom');
          assert.deepEqual(returned.access.point, stance);
          await buyStockDryTwig(reopened);
          const transitions = [...firstTransitions, ...await readTransitions(reopened)];
          await reopened.close();
          workday = { ...serving, secondWriterRefused, fixtureTerms: true, firstVisitBought: true, heldWhileServing, steppedOff, leftAfterSeconds,
            ...(stockCounterEconomy ? { renderPreset: 'economy' } : {}),
            leftLoadedTerrain: { intent: away.intent, position: away.distant.position }, savedDistantPosition: savedAway.position,
            savedShift: savedAway.shift, reopenedOffWorld: Boolean(resumedAway.distant),
            approachedOffWorld: approaching.distant.position, returnSeconds,
            returnedToCounter: returned.access.point, reopenedCounterBought: true, transitions };
        }
      } else if (stockCommerce) {
        await continued.getByRole('button', { name: 'Trade', exact: true }).click();
        const panel = continued.getByRole('region', { name: 'Commerce' });
        await panel.getByRole('heading', { name: 'Buy Dry Twig' }).waitFor();
        await panel.getByRole('button', { name: 'Review offer', exact: true }).first().click();
        await panel.getByText('120 coins — confirm to trade.').waitFor();
        await panel.getByRole('button', { name: 'Confirm trade', exact: true }).click();
        await panel.getByText('Trade confirmed.').waitFor();
        const offer = stockHandcraft ? 'Buy Dry Twig' : 'Sell Dry Twig';
        await panel.locator('article').filter({ hasText: offer }).getByRole('button', { name: 'Review offer', exact: true }).click();
        await panel.getByText((stockHandcraft ? '120' : '80') + ' coins — confirm to trade.').waitFor();
        await panel.getByRole('button', { name: 'Confirm trade', exact: true }).click();
        await panel.getByText('Trade confirmed.').waitFor();
        await panel.getByRole('button', { name: 'Close', exact: true }).click();
        await panel.waitFor({ state: 'hidden' });
        const openInventory = async page => {
          await page.locator('#menu').click();
          await page.locator('#advancedMenu summary').click();
          return page.locator('#civInventory');
        };
        let payout;
        if (stockHandcraft) {
          const inventory = await openInventory(continued);
          await inventory.getByText('2 × Dry Twig', { exact: true }).waitFor();
          // v386: the canonical purse after two 120-coin purchases.
          await inventory.getByText('Purse: 760 coins', { exact: true }).waitFor();
          if (stockPayout) {
            // Abort only the payout write after the craft receipt commits, as a lost session would.
            await continued.evaluate(() => {
              const put = IDBObjectStore.prototype.put;
              IDBObjectStore.prototype.put = function (value, key) {
                if (typeof value === 'string' && value.includes('"civ:commerce:fund"')) {
                  IDBObjectStore.prototype.put = put;
                  throw Error('Injected payout interruption');
                }
                return put.call(this, value, key);
              };
            });
          }
          await inventory.getByRole('button', { name: 'Craft Splitwood Slat', exact: true }).click();
          await inventory.getByText('Crafted Splitwood Slat. ' + (stockPayout ? 'Payment pending.' : 'Paid 50 coins.'),
            { exact: true }).waitFor({ timeout: 90000 }).catch(async error => {
            const observed = await continued.evaluate(async scope => {
              const [{ readPrivateCreatureRoster }, { combinedVillagePlacementScope }, { mountainV8DatabaseFactory }] =
                await Promise.all([
                  import('/src/age-of-integration/private-roster-adoption.mjs'),
                  import('/src/civilization/service-placement.mjs'),
                  import('/src/manual-biomes/mountain-v8-isolated-storage.mjs'),
                ]);
              const stock = await readPrivateCreatureRoster({ indexedDB: mountainV8DatabaseFactory(indexedDB),
                scope: combinedVillagePlacementScope(scope), seed: scope.seed, isCurrent: () => true });
              return { text: document.getElementById('civInventory')?.innerText,
                pose: window.__mythwroughtTest.m5ObservedPose(), writer: document.querySelector('#scene').dataset.mobWriter,
                state: stock.state, account: stock.merchantAccount, inventory: stock.inventory?.stock,
                unpaid: stock.unpaidProduction?.map(row => row.claim) };
            }, scope);
            throw Error('Stock craft or payout did not reach the expected state in time: ' + JSON.stringify(observed), { cause: error });
          });
          await inventory.getByText('1 × Splitwood Slat', { exact: true }).waitFor();
          await inventory.getByText('Purse: ' + (stockPayout ? 760 : 810) + ' coins', { exact: true }).waitFor();
          if (stockPayout) {
            await continued.close();
            const reopen = async () => {
              const page = await context.newPage();
              await page.goto(appUrl, { waitUntil: 'domcontentloaded' });
              await page.waitForFunction(() => typeof window.__mythwroughtTest?.stockDesertCityPublican === 'function');
              await page.bringToFront();
              await page.evaluate(stance => window.__mythwroughtTest.teleportCave(...stance), stance);
              const production = await page.waitForFunction(() => window.__mythwroughtTest.stockDesertCityProduction(),
                undefined, { timeout: 90000 }).then(handle => handle.jsonValue());
              await page.waitForFunction(() => window.__mythwroughtTest.m5ObservedPose().onGround, undefined, { timeout: 45000 });
              return { page, production };
            };
            const resumed = await reopen();
            assert.equal(resumed.production.ok, true);
            assert.equal(resumed.production.funded.length, 1);
            assert.equal(resumed.production.unpaid, 0);
            const resumedInventory = await openInventory(resumed.page);
            await resumedInventory.getByText('1 × Splitwood Slat', { exact: true }).waitFor();
            await resumedInventory.getByText('Purse: 810 coins', { exact: true }).waitFor();
            await resumed.page.close();
            // A further normal startup finds nothing left to pay and writes nothing.
            const settled = await reopen();
            assert.deepEqual(settled.production, { ok: true, funded: [], unpaid: 0, refused: null });
            await settled.page.close();
            payout = { interruptedPayoutPending: true, coldStartupPaidInterruptedCraft: resumed.production.funded[0],
              laterStartupFoundNothingToPay: true };
          }
        } else {
          const inventory = await openInventory(continued);
          await inventory.getByText('Purse: 960 coins', { exact: true }).waitFor();
          assert.equal(await inventory.getByRole('button', { name: /^Craft / }).count(), 0);
        }
        workday = { ...serving, secondWriterRefused,
          ...(stockLiveCommerce ? { authoredTermsOpenedThroughStockTrade: true, renderPreset: 'economy' } : { fixtureTerms: true }),
          ...(stockHandcraft ? { purchasedIngredientsCraftedInStockInventory: true, stockCraftPaid: !stockPayout,
            stockPurseShown: stockPayout ? { afterPurchases: 760, afterInterruptedCraft: 760, afterStartupPayout: 810 } :
              { afterPurchases: 760, afterPaidCraft: 810 }, ...(payout ?? {}) } :
            { stockCommerceBoughtAndSold: true }) };
      } else if (publicanRouteEdit) {
        const pristine = await continued.evaluate(() => window.__mythwroughtTest.stockDesertCityRoute());
        assert.deepEqual(pristine, { blocked: [], publicanCurrent: true });
        // Mine one authored cobble under the publican's street commute with the normal controls.
        const cell = editedCobbles;
        await continued.evaluate(() => window.__mythwroughtTest.teleportCave(-2019, 6, -287));
        await continued.waitForFunction(() => window.__mythwroughtTest.m5ObservedPose().onGround);
        await continued.evaluate(([x, y, z]) => {
          const game = window.__mythwroughtTest;
          if (game.block(x, y, z) !== 71) throw Error('Original commute cobble missing: ' + game.block(x, y, z));
          game.aimAtStagedPoint(x + .5, y + .86, z + .5);
        }, cell);
        await continued.waitForFunction(key => document.querySelector('#scene').dataset.targetBlock === key,
          cell.join(','), { timeout: 15000 });
        await continued.locator('#dig').click();
        await continued.waitForFunction(cell => window.__mythwroughtTest.block(...cell) !== 71 &&
          window.__mythwroughtTest.stockDesertCityPublican()?.citizen === null, cell, { timeout: 25000 });
        const edited = await continued.evaluate(() => window.__mythwroughtTest.stockDesertCityRoute());
        assert.equal(edited.publicanCurrent, false);
        assert.ok(edited.blocked.length >= 1 && edited.blocked.includes(163), JSON.stringify(edited));
        await continued.locator('#menu').click();
        await continued.locator('#advancedMenu summary').click();
        await continued.locator('#save').click();
        assert.equal(await continued.locator('#status').textContent(), 'World edits verified and saved');
        await continued.reload({ waitUntil: 'domcontentloaded' });
        const cold = await continued.waitForFunction(() => {
          const game = window.__mythwroughtTest;
          const route = game?.stockDesertCityRoute?.();
          return route ? { route, residents: game.stockDesertCityResidents().length, publican: game.stockDesertCityPublican() } : null;
        }, undefined, { timeout: 90000 }).then(handle => handle.jsonValue());
        assert.deepEqual(cold.route, edited);
        assert.equal(cold.residents, 31);
        // Since v387 the publican stays registered while stood down, so a cleared route can restore her schedule.
        assert.deepEqual(cold.publican, { citizen: null, access: null });
        assert.notEqual(await continued.evaluate(cell => window.__mythwroughtTest.block(...cell), cell), 71);
        workday = { ...serving, secondWriterRefused, pristineRoute: pristine, minedCommuteCobble: cell, stockMine: true,
          publicanStoodDown: true, blockedRoutePoints: edited.blocked, stockSave: true,
          coldResidents: cold.residents, coldPublicanStayedClosed: true };
      } else if (publicanRouteBlock) {
        const game = () => continued.evaluate(() => {
          const test = window.__mythwroughtTest;
          return { route: test.stockDesertCityRoute(), publican: test.stockDesertCityPublican()?.citizen ?? null };
        });
        const pristine = await game();
        assert.deepEqual(pristine.route, { blocked: [], publicanCurrent: true });
        // Place one stone on the tavern floor where route point 190 stands, then mine it again.
        const cell = [-2017, 11, -268], floor = [-2017, 10, -268];
        await continued.evaluate(() => window.__mythwroughtTest.teleportCave(-2016, 11, -268));
        await continued.waitForFunction(() => window.__mythwroughtTest.m5ObservedPose().onGround);
        assert.equal(await continued.evaluate(cell => window.__mythwroughtTest.block(...cell), cell), 0);
        await continued.evaluate(([x, y, z]) => window.__mythwroughtTest.aimAtStagedPoint(x + .5, y + 1.001, z + .5), floor);
        await continued.waitForFunction(key => document.querySelector('#scene').dataset.targetBlock === key,
          floor.join(','), { timeout: 15000 });
        const beforeBlock = await game();
        await continued.locator('#place').click();
        const stoodDown = await continued.waitForFunction(cell => {
          const test = window.__mythwroughtTest;
          return test.block(...cell) === 3 && test.stockDesertCityPublican()?.citizen === null ?
            test.stockDesertCityRoute() : null;
        }, cell, { timeout: 25000 }).then(handle => handle.jsonValue());
        assert.equal(stoodDown.publicanCurrent, false);
        assert.ok(stoodDown.blocked.includes(190), JSON.stringify(stoodDown));
        const blockedStatus = await continued.locator('#status').textContent();
        let page = continued, savedBlocked = null;
        if (publicanRouteSaveBlocked) {
          const readWorkday = () => first.evaluate(async ({ id, seed }) => {
            const { mountainV8Storage } = await import('/src/manual-biomes/mountain-v8-isolated-storage.mjs');
            const { saffroncupLedgerWorkdaySuffix } = await import('/src/civilization/desert-city-resident.mjs');
            return mountainV8Storage(localStorage).getItem('mythwrought-civ-' + id + saffroncupLedgerWorkdaySuffix + '-workday-v1:' + seed);
          }, { id: serving.citizen.id, seed: scope.seed });
          // Save with the route still blocked, then cold-reopen with the obstruction in place.
          await continued.locator('#menu').click();
          await continued.locator('#advancedMenu summary').click();
          await continued.locator('#save').click();
          assert.equal(await continued.locator('#status').textContent(), 'World edits verified and saved');
          const blockedWorkday = await readWorkday();
          const blockedMovement = JSON.parse(JSON.parse(blockedWorkday).payload).movement;
          await continued.close();
          page = await context.newPage();
          await page.goto(appUrl, { waitUntil: 'domcontentloaded' });
          const coldBlocked = await page.waitForFunction(() => {
            const test = window.__mythwroughtTest;
            const route = test?.stockDesertCityRoute?.();
            return route ? { route, publican: test.stockDesertCityPublican() } : null;
          }, undefined, { timeout: 90000 }).then(handle => handle.jsonValue());
          assert.deepEqual(coldBlocked.route, stoodDown);
          assert.deepEqual(coldBlocked.publican, { citizen: null, access: null });
          assert.equal(await page.evaluate(cell => window.__mythwroughtTest.block(...cell), cell), 3);
          assert.equal(await readWorkday(), blockedWorkday, 'A stood-down cold start changed the saved schedule');
          await page.bringToFront();
          await page.evaluate(() => window.__mythwroughtTest.teleportCave(-2016, 11, -268));
          await page.waitForFunction(() => window.__mythwroughtTest.m5ObservedPose().onGround);
          savedBlocked = { movement: blockedMovement, coldRoute: coldBlocked.route, coldPublicanStoodDown: true,
            coldSavedScheduleUnchanged: true };
        }
        await page.evaluate(([x, y, z]) => window.__mythwroughtTest.aimAtStagedPoint(x + .5, y + .5, z + .5), cell);
        await page.waitForFunction(key => document.querySelector('#scene').dataset.targetBlock === key,
          cell.join(','), { timeout: 15000 });
        await page.locator('#dig').click();
        const readmitted = await page.waitForFunction(cell => {
          const test = window.__mythwroughtTest;
          const route = test.stockDesertCityRoute(), citizen = test.stockDesertCityPublican()?.citizen;
          return test.block(...cell) === 0 && route?.publicanCurrent && route.blocked.length === 0 &&
            (citizen?.actor || citizen?.distant) ? { route, citizen } : null;
        }, cell, { timeout: 25000 }).then(handle => handle.jsonValue());
        // A cold start while blocked restores the saved schedule place; otherwise she keeps her live route place.
        const before = savedBlocked?.movement.position ??
          beforeBlock.publican?.actor?.position ?? beforeBlock.publican?.distant?.position;
        const after = readmitted.citizen.actor?.position ?? readmitted.citizen.distant?.position;
        assert.ok(before && after && Math.hypot(...[0, 1, 2].map(axis => before[axis] - after[axis])) < (savedBlocked ? .05 : 1),
          'The re-admitted publican did not resume where she stood down: ' + JSON.stringify({ before, after }));
        assert.equal(readmitted.citizen.intent, beforeBlock.publican.intent);
        // Leave her to her schedule and walk back in as she approaches the counter.
        await page.evaluate(() => window.__mythwroughtTest.teleportCave(-2192, 13, -655));
        const away = Date.now();
        const approaching = await page.waitForFunction(stance => {
          const status = window.__mythwroughtTest.stockDesertCityPublican()?.citizen;
          const point = status?.distant?.position;
          return point && status.intent === 'walk-to-tavern-counter' &&
            Math.max(Math.abs(Math.floor(point[0] / 16) - Math.floor(stance[0] / 16)),
              Math.abs(Math.floor(point[2] / 16) - Math.floor(stance[2] / 16))) <= 4 ? status : null;
        }, stance, { timeout: 420000 }).then(handle => handle.jsonValue());
        await page.evaluate(stance => window.__mythwroughtTest.teleportCave(...stance), stance);
        const staffed = await page.waitForFunction(() => {
          const current = window.__mythwroughtTest.stockDesertCityPublican();
          return current?.access && current.citizen?.actor?.grounded ? current : null;
        }, undefined, { timeout: 180000 }).then(handle => handle.jsonValue());
        const staffedSeconds = Math.round((Date.now() - away) / 1000);
        assert.deepEqual(staffed.access.point, stance);
        const liveTransitions = await readTransitions(page);
        // Read-only timing of the full 196-point route check on this city, plus the live check's run count.
        const routeCheckCost = await page.evaluate(() => window.__mythwroughtTest.stockDesertCityRouteCost(20));
        assert.deepEqual(routeCheckCost.measured.blocked, []);
        await page.locator('#menu').click();
        await page.locator('#advancedMenu summary').click();
        await page.locator('#save').click();
        assert.match(await page.locator('#status').textContent(), /World edits verified and saved/);
        await page.reload({ waitUntil: 'domcontentloaded' });
        const cold = await page.waitForFunction(() => {
          const test = window.__mythwroughtTest;
          const route = test?.stockDesertCityRoute?.();
          return route ? { route, residents: test.stockDesertCityResidents().length } : null;
        }, undefined, { timeout: 90000 }).then(handle => handle.jsonValue());
        assert.deepEqual(cold.route, { blocked: [], publicanCurrent: true });
        assert.equal(cold.residents, 32);
        assert.equal(await page.evaluate(cell => window.__mythwroughtTest.block(...cell), cell), 0);
        workday = { ...serving, secondWriterRefused, pristineRoute: pristine.route, placedStone: cell, stockPlace: true,
          stoodDown: stoodDown.blocked, blockedStatus, stockMine: true, readmittedRoute: readmitted.route,
          readmittedAt: after, stoodDownAt: before, resumedIntent: readmitted.citizen.intent,
          approachedOffWorld: approaching.distant.position, staffedSeconds, staffedCounter: staffed.access.point,
          stockSave: true, coldResidents: cold.residents, coldRoute: cold.route,
          ...(savedBlocked ? { savedWhileBlocked: savedBlocked, restoredSavedSchedule: readmitted.citizen.restored } : {}),
          transitions: liveTransitions, routeCheckCost };
        if (savedBlocked) assert.equal(readmitted.citizen.restored, true);
        if (page !== continued) await page.close();
      } else if (population) {
        const city = await continued.evaluate(() => {
          const game = window.__mythwroughtTest;
          return { residents: game.stockDesertCityResidents().map(({ id, registrationRevision, placementRevision }) =>
            ({ id, registrationRevision, placementRevision })), awake: game.mobStatus().counts.awake };
        });
        assert.equal(city.residents.length, 32);
        assert.equal(new Set(city.residents.map(resident => resident.id)).size, 32);
        assert.ok(city.residents.every(resident => resident.registrationRevision === 1 && resident.placementRevision === 1));
        assert.ok(city.awake >= 1 && city.awake <= 8);
        const remoteId = 'citizen:desert-city:-88:-3:-1:large-001-west-bedroom';
        await continued.evaluate(() => {
          const game = window.__mythwroughtTest;
          game.teleportCave(-2192, 13, -655);
          game.aimAtStagedPoint(-2196.5, 14, -654.5);
        });
        const distant = await continued.waitForFunction(({ remoteId, publicanId }) => {
          const game = window.__mythwroughtTest;
          const residents = game.stockDesertCityResidents();
          const neighbor = residents.find(resident => resident.id === remoteId);
          const publican = residents.find(resident => resident.id === publicanId);
          // Since v384 the publican left behind keeps her schedule off-world instead of going dormant.
          if (!neighbor?.actor?.grounded || !['active', 'idle'].includes(neighbor.actor.state) ||
              !publican?.distant || publican.actor) return null;
          return { neighbor, publicanState: 'off-world', awake: game.mobStatus().counts.awake };
        }, { remoteId, publicanId: serving.citizen.id }, { timeout: 60000 }).then(handle => handle.jsonValue());
        assert.ok(distant.awake >= 1 && distant.awake <= 8);
        workday = { ...serving, secondWriterRefused, cityPopulation: city, distant, awakeLimit: 8 };
      } else if (retirement) {
        const readWorkday = () => first.evaluate(async ({ id, seed }) => {
          const { mountainV8Storage } = await import('/src/manual-biomes/mountain-v8-isolated-storage.mjs');
          const { saffroncupLedgerWorkdaySuffix } = await import('/src/civilization/desert-city-resident.mjs');
          const { saveFingerprint } = await import('/src/persistence.mjs');
          const key = 'mythwrought-civ-' + id + saffroncupLedgerWorkdaySuffix + '-workday-v1:' + seed;
          const raw = mountainV8Storage(localStorage).getItem(key);
          if (raw === null) return null;
          const { payload, checksum } = JSON.parse(raw);
          if (checksum !== saveFingerprint(payload)) throw Error('Invalid stock workday checksum');
          return { raw, payload: JSON.parse(payload) };
        }, { id: serving.citizen.id, seed: scope.seed });
        assert.equal(await readWorkday(), null);
        await continued.goto(url + '/rehearse', { waitUntil: 'domcontentloaded' });
        const saved = await readWorkday();
        assert.equal(saved?.payload.id, serving.citizen.id);
        assert.deepEqual(saved.payload.movement.position, serving.citizen.actor.position);
        await continued.goto(appUrl, { waitUntil: 'domcontentloaded' });
        await continued.waitForFunction(() => typeof window.__mythwroughtTest?.stockDesertCityPublican === 'function');
        await continued.evaluate(stance => window.__mythwroughtTest.teleportCave(...stance), stance);
        const restored = await continued.waitForFunction(() => {
          const current = window.__mythwroughtTest.stockDesertCityPublican();
          return current?.access && current.citizen?.restored ? current : null;
        }, undefined, { timeout: 90000 }).then(handle => handle.jsonValue());
        assert.deepEqual(restored.citizen.actor.position, serving.citizen.actor.position);
        assert.equal((await readWorkday()).raw, saved.raw);
        workday = { ...serving, secondWriterRefused, savedOnPageDeparture: true, exactColdWorkdayRestored: true,
          workdaySha256: createHash('sha256').update(saved.raw).digest('hex') };
      } else {
        await continued.locator('#menu').click();
        await continued.locator('#advancedMenu summary').click();
        await continued.locator('#save').click();
        assert.match(await continued.locator('#saveHealth').textContent(), /^Verified biome-generation profile/);
        workday = { ...serving, secondWriterRefused, stockSave: true };
      }
    } else if (!stockRecovery) {
      const id = 'qasr-sun-arcade-baths';
      const marker = { id, label: 'Qasr Sun-Arcade Baths', kind: 'institution', x: -1945.5, y: 11, z: -288.5 };
      await continued.evaluate(async seed => {
        const { mountainV8Storage } = await import('/src/manual-biomes/mountain-v8-isolated-storage.mjs');
        const { NAVIGATION_LANDMARK_STORAGE_PREFIX } = await import('/src/navigation00/navigation-observation-catalog.mjs');
        const storage = mountainV8Storage(localStorage);
        window.findStockInstitution = id => [NAVIGATION_LANDMARK_STORAGE_PREFIX, 'mythwrought-navigation00-observations-v1-']
          .flatMap(prefix => JSON.parse(storage.getItem(prefix + seed) ?? '{"marks":[]}').marks).find(mark => mark.id === id);
      }, scope.seed);
      assert.equal(await continued.evaluate(id => window.findStockInstitution(id), id), undefined);
      await continued.bringToFront();
      await continued.evaluate(() => {
        const game = window.__mythwroughtTest;
        game.teleportCave(-1946, 10, -296);
        game.aimAtStagedPoint(-1945.5, 12.55, -288.5);
      });
      await continued.waitForFunction(() => window.__mythwroughtTest.m5ObservedPose().onGround);
      await continued.keyboard.down('w');
      try {
        await continued.waitForFunction(() => {
          const pose = window.__mythwroughtTest.m5ObservedPose();
          return pose.onGround && Math.floor(pose.x) === -1946 && Math.floor(pose.z) === -289 && Math.abs(pose.feet - 11) < .025;
        }, undefined, { timeout: 45000 });
      } finally { await continued.keyboard.up('w'); }
      const found = await continued.waitForFunction(id => window.findStockInstitution(id), id, { timeout: 15000 });
      assert.deepEqual(await found.jsonValue(), marker);
      await continued.locator('#miniMapButton').click();
      const option = continued.locator('#navLandmarkList').locator('option[value="' + id + '"]');
      assert.equal(await option.textContent(), marker.label);
      institution = { enteredThroughOriginalDoor: true, marker };
    }
    if (!continued.isClosed()) await continued.close();
  }
  await first.close();
  const second = await context.newPage();
  await second.goto(url + '/rehearse');
  const recovered = await rehearsal(second, 'reopen', prepared);
  const sha = value => createHash('sha256').update(value).digest('hex');
  console.log(JSON.stringify({ scope, namespace: combined ? 'combined' : 'ordinary-unprefixed', chromium: browser.version(), placementSha256: sha(placement), pavedStageSha256: sha(paved),
    authoredBuildings: initial.plots.length, ...(cohortTransaction ? { singleExclusiveCohortTransaction: true } : {}),
    ...(pavingTransaction && !stockPaired ? { singleExclusivePavingTransaction: true, foreignPredecessorRefused: true } : {}),
    ...(stockPaired ? { stockResumedPairedPaving: true, ...(stockReviewedRegion ? {} : { tamperedPlacementReceiptRefused: true }) } : {}),
    ...(stockReviewedRegion ? { disposableApprovalFixture: true, browserPreparedExactRegion: true, browserAppliedNativeCohort: true } : {}),
    ...(stockPairedTorn ? { pairedPavingJournalRepairedBeforeItsReceipt: true } : {}),
    ...(pairedTransaction ? { pairedPavingColdResumed: true, ordinaryReaderRefusedBetweenStages: true } : {}),
    receiptRevisions: [prepared.placement.revision, prepared.road.revision], revokedAuthorityRefused: prepared.revokedAuthorityRefused,
    ...quota, ...recovered, ...(institution ? { institution } : {}), ...(workday ? { workday } : {}), ...(adventure ? { adventure } : {}), ...(cityRoles ? { cityRoles } : {}), ...(workerArrival ? { workerArrival } : {}), ...(patrolChange ? { patrolChange } : {}) }, null, 2));
} finally {
  await browser?.close();
  server.close();
}
