import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { gunzipSync } from 'node:zlib';
import { deliveryStockForPolicy, desertBlacksmithStockPolicy } from '../src/age-of-discovery/commerce-settlement.mjs';
import { openOrdinarySettlement } from '../src/civilization/ordinary-desert-village.mjs';
import { openReviewedCoppermarketSmallForge } from '../src/civilization/original-blacksmith-workplace.mjs';
import { withVillagePlacementOwner } from '../src/civilization/placement-owner.mjs';
import { readVillagePlacementSave } from '../src/civilization/placement-save-repair.mjs';
import { openVillagePlacementStage, villagePlacementReceiptReference } from '../src/civilization/placement-stage.mjs';
import { inspectCombinedVillagePlacement, placeCombinedReviewedExtension, recoverReviewedVillagePlacement }
  from '../src/civilization/service-placement.mjs';
import { mountSettlementConstruction } from '../src/civilization/settlement-materializer.mjs';
import { openM2World, planM2WorldChoice } from '../src/manual-biomes/m2-runtime-bridge.mjs';
import { mountainV8Storage } from '../src/manual-biomes/mountain-v8-isolated-storage.mjs';
import { createLiveMobSession } from '../src/mobs/live-game.mjs';
import { nativeJournalDatabases } from './helpers/duplicative-rpg-native-journal-db.mjs';
import { storageForVillageImage } from '../tools/civilization/village-plot-replay.mjs';

const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const fixture = name => readFile(new URL('../docs/developer-checkpoints/evidence/' + name, import.meta.url))
  .then(bytes => JSON.parse(gunzipSync(bytes)));

test('Coppermarket registers the Small forge only from the exact signed extension', async t => {
  const [{ placement, paving }, { record, report }] = await Promise.all([
    fixture('2026-12-14/ordinary-desert-town-v1080-native-stages.json.gz'),
    fixture('2026-12-16/business-1349-coppermarket-small-forge-portable.json.gz'),
  ]);
  const { scope } = report, { seed, generator } = scope;
  const { stage: placed } = openVillagePlacementStage(placement, scope);
  const { stage: extended } = openVillagePlacementStage(record, scope);
  const [plot] = extended.plots.slice(-1);
  assert.deepEqual([hash(placement), hash(paving), hash(record)],
    [report.predecessor.placement, report.predecessor.paving, report.digest]);
  assert.deepEqual(extended.plots.slice(0, -1), placed.plots);
  const locks = Object.getOwnPropertyDescriptor(navigator, 'locks');
  Object.defineProperty(navigator, 'locks', { configurable: true, value: {
    request(name, options, run) { return run({ name, mode: options.mode }); },
  } });
  t.after(() => {
    if (locks) Object.defineProperty(navigator, 'locks', locks);
    else delete navigator.locks;
  });
  const values = new Map();
  const rawStorage = {
    get length() { return values.size; },
    key: index => [...values.keys()][index] ?? null, getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, String(value)), removeItem: key => values.delete(key),
  };
  const storage = storageForVillageImage(seed, placed.before, mountainV8Storage(rawStorage));
  const { indexedDB } = nativeJournalDatabases();
  const host = { storage: rawStorage, indexedDB, verifyWriteAuthority: proposed =>
    proposed.seed === seed && proposed.generator === generator && proposed.isolated === true };
  const baseline = await withVillagePlacementOwner({ ...host, scope, isolated: true },
    owner => owner.prepare(placement, { pavingRecord: paving }));
  assert.equal(baseline.state, 'prior');
  const recovered = await recoverReviewedVillagePlacement({ ...host, seed, generator,
    verifyReview: draft => draft.record === placement && draft.scope.site === scope.site });
  assert.ok(recovered.ok, recovered.state);
  assert.deepEqual(readVillagePlacementSave(storage, seed), extended.before);
  const readPlacement = async () => ({ ...await inspectCombinedVillagePlacement({
    indexedDB, identity: scope, includePaving: true, isCurrent: () => true,
  }), scope });
  const openWorld = () => {
    const { world } = openM2World(storage, planM2WorldChoice(String(seed)));
    mountSettlementConstruction(world, storage, { allowCompactPack1: true });
    return world;
  };
  let world = openWorld(), reads = 0, mobs, pose;
  const ports = { getWorld: () => world, storage, indexedDB, isCurrent: () => true, readPlayer: () => pose,
    readCitizen: id => mobs?.citizenStatus(id), canTrade: () => true };
  const blueprint = await fixture('2026-12-16/business-1349-coppermarket-small-forge-source.json.gz');
  assert.equal(hash(JSON.stringify(blueprint)), plot.sourceVersion);
  const catalog = async () => {
    reads++;
    return { inspectBlueprint: (id, version) => id === plot.canonicalId && version === plot.sourceVersion ? blueprint : null,
      get: () => ({ name: 'Desert Blacksmith' }) };
  };
  assert.equal(await openReviewedCoppermarketSmallForge(ports, await readPlacement(), catalog), null);
  assert.equal(reads, 0);
  const receipt = villagePlacementReceiptReference(scope, report.digest, 'extension', report.extension);
  const signed = await placeCombinedReviewedExtension({ ...host, record, scope, extensionReference: receipt,
    placementReference: villagePlacementReceiptReference(scope, report.predecessor.placement),
    pavingReference: villagePlacementReceiptReference(scope, report.predecessor.paving, 'road') });
  assert.ok(signed.ok, signed.state);
  assert.equal(signed.receipt.revision, 3);
  assert.deepEqual(readVillagePlacementSave(storage, seed), extended.staged);

  world = openWorld();
  const ownership = await readPlacement();
  assert.equal(await openReviewedCoppermarketSmallForge(ports, { ...ownership, pavedStageSha256: '0'.repeat(64) }, catalog), null);
  assert.equal(reads, 0);
  const live = await openReviewedCoppermarketSmallForge(ports, ownership, catalog);
  assert.ok(live?.citizen.isCurrent() && live.citizen.isRegistered());
  assert.equal(live.citizen.id, scope.site + ':blacksmith');
  assert.deepEqual([live.citizen.registrationRevision, live.citizen.placementRevision], [1, 3]);
  assert.equal(live.commerce.isTradeAvailable(), false);
  const stock = deliveryStockForPolicy(desertBlacksmithStockPolicy(plot.canonicalId));
  assert.deepEqual([stock.canonicalId, stock.itemId, stock.foundingLots, stock.capacity],
    [plot.canonicalId, 'artifice:material:flint-flake', 4, 8]);
  assert.deepEqual(stock.crafting.ingredients, [{ itemId: 'artifice:material:flint-shard', quantity: 1 }]);
  const next = live.citizen.createWorkday();
  const progress = { shift: 0, waypoint: 1, wait: 0, position: next.goal, completedCycles: 0 };
  assert.equal(live.citizen.saveWorkday(progress), true);

  world = openWorld();
  const cold = await openReviewedCoppermarketSmallForge(ports, ownership, catalog);
  const workday = cold.citizen.createWorkday();
  assert.ok(workday.restored);
  assert.deepEqual(workday.snapshot(workday.start), progress);
  assert.equal(reads, 2);
  const [x, feet, z] = report.workday.publicCell;
  pose = { x: x + .5, feet, z: z + .5, onGround: true };
  mobs = createLiveMobSession({ world, seed, storage, physicalSections: true, resident: () => true,
    biomeAt: () => 'desert', skyAt: () => ({ light: 1, dayPhase: 'day' }), caveAt: () => ({ underground: false }),
    playerAt: () => [pose.x, pose.feet, pose.z], playerGrounded: () => pose.onGround, protectedCitizens: [cold.citizen] });
  t.after(() => mobs.dispose());
  assert.equal(cold.commerce.isTradeAvailable(), false);
  for (let tick = 0; tick < 3600 && !cold.commerce.isTradeAvailable(); tick++) mobs.advance(.05);
  const citizen = mobs.citizenStatus(cold.citizen.id);
  assert.ok(citizen.actor.grounded && citizen.intent === 'work-at-anvil' && citizen.completedCycles === 1);
  const merchant = await cold.commerce.openCommerce();
  const quote = await merchant.requestQuote('buy');
  assert.deepEqual([quote.ok, quote.totalUnits], [true, 120]);
  assert.equal((await merchant.submitTrade({ quoteId: quote.quoteId, offerId: 'buy' })).committed, true);
  assert.deepEqual([merchant.readWallet(), merchant.readInventory().stock[stock.itemId]], [880, 1]);
  const ordinary = await openOrdinarySettlement(ports, scope, { readCatalog: catalog });
  assert.ok(ordinary?.citizens.some(citizen => citizen.id === cold.citizen.id && citizen.placementRevision === 3));
  assert.equal(reads, 3);
  const [homeX, homeY, homeZ] = report.workday.route[0];
  pose = { x: homeX, feet: homeY, z: homeZ, onGround: true };
  assert.equal(merchant.isAvailable(), false);
});
