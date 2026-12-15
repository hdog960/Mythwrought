import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { gunzipSync } from 'node:zlib';
import { GAMEPLAY_DB, GAMEPLAY_STORE } from '../src/age-of-integration/gameplay-transactions.mjs';
import { inspectVillageWorkplaces } from '../src/civilization/desert-village-workplaces.mjs';
import { originalStallMerchantId } from '../src/civilization/market-stall-identity.mjs';
import { openOrdinarySettlement } from '../src/civilization/ordinary-desert-village.mjs';
import { switchbackMarketWorkdays } from '../src/civilization/original-mountain-market-workday.mjs';
import { withVillagePlacementOwner } from '../src/civilization/placement-owner.mjs';
import { consecutiveVillageRoadStages, openVillagePlacementStage, villagePlacementSiteWorldId, villagePlacementStageScope }
  from '../src/civilization/placement-stage.mjs';
import { inspectCombinedVillagePlacement, recoverReviewedVillagePlacement } from '../src/civilization/service-placement.mjs';
import { mountSettlementConstruction } from '../src/civilization/settlement-materializer.mjs';
import { openM2World, planM2WorldChoice } from '../src/manual-biomes/m2-runtime-bridge.mjs';
import { V8_STORAGE_PREFIX, mountainV8Storage } from '../src/manual-biomes/mountain-v8-isolated-storage.mjs';
import { createM7MobCollisionReader } from '../src/mobs/ecosystem-world-geometry.mjs';
import { MobEngine } from '../src/mobs/engine.mjs';
import { createWorldQuery } from '../src/mobs/world-query.mjs';
import { waterImmersion } from '../src/physics.mjs';
import { runtimeSectionForY } from '../src/world-height.mjs';
import { storageForVillageImage } from '../tools/civilization/village-plot-replay.mjs';
import { nativeJournalDatabases } from './helpers/duplicative-rpg-native-journal-db.mjs';

const [output, paidOwnerPath, option, ...extra] = process.argv.slice(2);
assert.ok(output && paidOwnerPath && (!option || option === '--paid-only') && !extra.length,
  'Supply a new report, the exact v1286 paid Switchback closed owner JSON, and optionally --paid-only');
const started = performance.now();
const sha = value => createHash('sha256').update(value).digest('hex');
const pairBytes = await readFile(new URL(
  '../docs/developer-checkpoints/evidence/2026-12-14/original-switchback-market-v120-cliff-ore-stage-pair.json.gz', import.meta.url));
const paid = JSON.parse(await readFile(paidOwnerPath, 'utf8'));
assert.equal(sha(pairBytes), '9b73b4bebe53671be47a05c22b48e6b9f37a75e068dc34f09ae8d9d5102aeb43');
assert.equal(sha(paid.journal.json), 'a23158e1ae9617cc7200b0c5038a521561a8b3d5376e039207ada2cd441cbef8');
assert.equal(sha(paid.registry.json), '65c52b1205bd3064d1677d264cb5c45c09aa131f642a7c3ea5f99e38d4e24b1e');
assert.equal(sha(paid.workday.json), paid.workday.jsonSha256);
const { placement, paving } = JSON.parse(gunzipSync(pairBytes));
const scope = villagePlacementStageScope(placement), { site, seed, generator } = scope;
assert.deepEqual(scope, { site: paid.site, seed: paid.seed, generator: paid.generator });
assert.ok(consecutiveVillageRoadStages(placement, paving, scope));
const { stage } = openVillagePlacementStage(placement, scope);
const [plot] = stage.plots;
const { stage: paved } = openVillagePlacementStage(paving, scope);
const choice = planM2WorldChoice(String(seed));
const ids = switchbackMarketWorkdays.map(({ key, occupation }) => site + ':' + key + ':' + occupation);
const merchants = switchbackMarketWorkdays.map(({ canonicalId, sourceVersion, stall }) =>
  originalStallMerchantId(canonicalId, sourceVersion, stall));
const itemIds = switchbackMarketWorkdays.map(({ stall }) => 'artifice:material:' + stall);
const journalScope = JSON.stringify([villagePlacementSiteWorldId(scope), generator, 'combined-civ-placement-v1']);
const workdayKey = 'mythwrought-civ-' + site + ':' + switchbackMarketWorkdays[0].key + '-workday-v1:' + seed;
const locks = { request(name, { mode }, run) { return run({ name, mode }); } };
Object.defineProperty(navigator, 'locks', { value: locks });

function reopen() {
  const storage = storageForVillageImage(seed, paved.staged);
  const { world, source } = openM2World(storage, choice);
  assert.equal(source, 'primary');
  mountSettlementConstruction(world, storage, { includePack3: true, allowCompactPack1: true });
  return world;
}

const report = { scope, plot, stagePair: sha(pairBytes), placement: sha(placement), paving: sha(paving),
  originalPaidJournal: sha(paid.journal.json), worldsMounted: 0, runs: [], installed: false,
  ordinaryTownQualified: false, geometryArchiveReads: 0 };
try {
  let world = reopen();
  report.worldsMounted++;
  const offices = inspectVillageWorkplaces(world, [plot], switchbackMarketWorkdays);
  assert.deepEqual(offices.map(({ contract }) => contract), switchbackMarketWorkdays);
  assert.deepEqual(inspectVillageWorkplaces(world, [{ ...plot, sourceVersion: '0'.repeat(64) }], switchbackMarketWorkdays), []);
  assert.deepEqual(inspectVillageWorkplaces(world, [{ ...plot, turns: 1 }], switchbackMarketWorkdays), []);
  const readbacks = new Map();

  function spawn(citizen, frameWorld = world) {
    const walk = citizen.createWorkday();
    const query = createWorldQuery(createM7MobCollisionReader(frameWorld), {
      resident: () => true, sectionAt: runtimeSectionForY,
      observe: ([x, feet, z]) => ({ hazard: waterImmersion(frameWorld, { x, feet, z }) > 0 }),
    });
    const engine = new MobEngine(query, seed, { resolveSpecies: () => citizen.species });
    const actorId = engine.spawn(citizen.species.id, walk.start);
    function read() {
      const actor = engine.get(actorId);
      assert.ok(actor?.grounded);
      readbacks.set(citizen.id, { id: citizen.id, actor, intent: walk.intent,
        registrationRevision: citizen.registrationRevision, placementRevision: citizen.placementRevision });
      return actor;
    }
    read();
    return { walk, engine, actorId, read };
  }

  const paidScenario = { legacy: true, order: [2, 1] };
  const scenarios = option === '--paid-only' ? [paidScenario] : [{ legacy: false, order: [1, 2, 0] }, paidScenario];
  for (const scenario of scenarios) {
    readbacks.clear();
    const values = new Map();
    const rawStorage = {
      get length() { return values.size; }, key: i => [...values.keys()][i] ?? null,
      getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, String(value)),
      removeItem: key => values.delete(key),
    };
    const storage = storageForVillageImage(seed, stage.before, mountainV8Storage(rawStorage));
    const { indexedDB, databases } = nativeJournalDatabases();
    const verifyWriteAuthority = candidate => candidate.seed === seed && candidate.generator === generator && candidate.isolated === true;
    const host = { storage: rawStorage, indexedDB, verifyWriteAuthority };
    const pending = await withVillagePlacementOwner({ ...host, scope, isolated: true }, owner =>
      owner.prepare(placement, { pavingRecord: paving }));
    assert.equal(pending.state, 'prior');
    const recovered = await recoverReviewedVillagePlacement({ ...host, seed, generator, verifyReview: entry =>
      entry.record === placement && entry.scope.site === site });
    assert.ok(recovered.ok);
    const receipts = await inspectCombinedVillagePlacement({ indexedDB, identity: scope, includePaving: true, isCurrent: () => true });
    assert.deepEqual([receipts.placementSha256, receipts.pavedStageSha256], [sha(placement), sha(paving)]);

    const table = databases.get(V8_STORAGE_PREFIX + GAMEPLAY_DB).get(GAMEPLAY_STORE);
    const journal = () => table.get(JSON.stringify(journalScope));
    if (scenario.legacy) {
      assert.equal(paid.journal.parsed.scope, journalScope);
      table.set(JSON.stringify(journalScope), paid.journal.json);
      table.set(JSON.stringify(paid.registry.parsed.scope), paid.registry.json);
      storage.setItem(workdayKey, paid.workday.json);
    }
    const oldValues = new Map(values);
    const initialJournal = journal();
    let player;
    const ports = { indexedDB, storage, getWorld: () => world, isCurrent: () => true, canTrade: () => true,
      readPlayer: () => player, readCitizen: id => readbacks.get(id) };
    const town = await openOrdinarySettlement(ports, scope);
    assert.deepEqual(town.citizens.map(({ id }) => id), ids);
    assert.equal(town.isTradeAvailable(), false);
    assert.equal(await town.openCommerce(), null);
    assert.equal(journal(), initialJournal);
    if (scenario.legacy) {
      assert.ok(town.citizens[0].createWorkday().restored);
      const savedWorkday = JSON.parse(JSON.parse(paid.workday.json).payload);
      assert.equal(town.citizens[0].readCompletedCycles(), savedWorkday.movement.completedCycles);
      assert.equal(table.get(JSON.stringify(paid.registry.parsed.scope)), paid.registry.json);
    }

    const entry = { ...scenario, initialJournal: sha(initialJournal), positions: [], sales: [] };
    report.runs.push(entry);
    const beforePurchases = scenario.legacy ? JSON.parse(paid.journal.json).receipts : [];
    for (const index of scenario.order) {
      const { contract, publicCell: [x, feet, z] } = offices[index];
      const citizen = town.citizens[index];
      player = { x: x + .5, feet, z: z + .5, onGround: true };
      const { walk, engine, actorId, read } = spawn(citizen);
      let counter, frame = 0;
      for (; frame < 1800 && !counter; frame++) {
        engine.advance(1 / 60, actor => walk.command(actor, 1 / 60, () => true), actorId);
        read();
        if (walk.completedCycles === 1) counter = town.observe();
      }
      assert.equal(counter?.stall, contract.stall);
      assert.equal(counter.merchantId, merchants[index]);
      assert.equal(town.isTradeAvailable(), false, 'An unpersisted delivery cannot authorize trade');
      assert.ok(citizen.saveWorkday(walk.snapshot(read().position)));
      assert.equal(citizen.readCompletedCycles(), 1);
      player.onGround = false;
      assert.equal(town.observe(), null);
      assert.equal(await town.openCommerce(), null);
      player.onGround = true;
      const actor = readbacks.get(citizen.id);
      readbacks.set(citizen.id, { ...actor, intent: contract.intents.rest[1] });
      assert.equal(town.observe(), null);
      assert.equal(await town.openCommerce(), null);
      readbacks.set(citizen.id, actor);

      const commerce = await town.openCommerce();
      assert.ok(commerce?.isAvailable());
      const quote = await commerce.requestQuote('buy');
      assert.ok(quote.ok);
      assert.deepEqual([quote.totalUnits, quote.currencyLabel], [120, 'coins']);
      const action = { quoteId: quote.quoteId, offerId: 'buy' };
      assert.equal((await commerce.submitTrade(action)).committed, true);
      assert.notEqual((await commerce.submitTrade(action)).committed, true);
      entry.positions.push({ stall: contract.stall, position: counter.point, groundedFrames: frame });
    }

    const currentRaw = journal();
    const current = JSON.parse(currentRaw);
    const first = scenario.legacy ? 0 : scenario.order[0];
    assert.equal(JSON.parse(current.state).merchantOffer.terms.merchantId, merchants[first]);
    if (scenario.legacy) assert.deepEqual(current.receipts.slice(0, beforePurchases.length), beforePurchases);
    const sales = current.receipts.filter(row => row.request.source === 'civ:commerce:action');
    const restocks = current.receipts.filter(row => row.request.source === 'civ:commerce:restock');
    const expected = scenario.legacy ? [0, ...scenario.order] : scenario.order;
    assert.deepEqual(restocks.map(({ claim, outcome }) => [claim, JSON.parse(outcome).merchantId]), expected.map(index =>
      [index === first ? 'supply:1:restock' : 'supply:' + merchants[index] + ':1:restock', merchants[index]]));
    entry.sales = sales.map(({ revision, outcome }) => ({ revision, ...JSON.parse(outcome) }));
    assert.deepEqual(entry.sales.map(({ merchantId, itemId, quantity, totalUnits }) => [merchantId, itemId, quantity, totalUnits]),
      expected.map(index => [merchants[index], itemIds[index], 1, 120]));
    const aggregate = JSON.parse(current.state);
    assert.deepEqual(itemIds.map(id => aggregate.inventory.stock[id]), [1, 1, 1]);
    assert.equal(aggregate.merchantAccount.wallet, 640);
    assert.deepEqual(aggregate.additionalMerchants.map(row => row.binding.terms.merchantId), expected.slice(1).map(index => merchants[index]));
    for (const [key, value] of oldValues) assert.equal(values.get(key), value);
    entry.wallet = aggregate.merchantAccount.wallet;
    entry.journal = sha(currentRaw);
    entry.originalSavedOwnerBytesPreserved = true;

    if (scenario.legacy) {
      const beforeCold = new Map(table);
      world = reopen();
      report.worldsMounted++;
      readbacks.clear();
      assert.equal(town.observe(), null);
      const cold = await openOrdinarySettlement(ports, scope);
      assert.deepEqual(cold.citizens.map(({ id }) => id), ids);
      for (const index of scenario.order) {
        const [x, feet, z] = offices[index].publicCell;
        const { walk } = spawn(cold.citizens[index]);
        assert.ok(walk.restored);
        player = { x: x + .5, feet, z: z + .5, onGround: true };
        assert.equal(cold.observe().merchantId, merchants[index]);
      }
      assert.equal(journal(), currentRaw);
      assert.deepEqual(table, beforeCold);
      entry.independentNativeWorldCold = true;
    }
  }
} catch (error) {
  report.error = error.stack;
  throw error;
} finally {
  report.nativeMilliseconds = Math.round(performance.now() - started);
  await writeFile(output, JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
}
