import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { gunzipSync } from 'node:zlib';
import { GAMEPLAY_DB, GAMEPLAY_STORE } from '../src/age-of-integration/gameplay-transactions.mjs';
import { openGardenCourtHealth, temperateHealthScope } from '../src/civilization/garden-court-health.mjs';
import { encodeVillagePlacementStage, openVillagePlacementStage, villagePlacementStageScope } from '../src/civilization/placement-stage.mjs';
import { openReviewedOchreshadeShelter } from '../src/civilization/reviewed-ochreshade-shelter.mjs';
import { readReviewedSettlementReceipts, reviewedSettlementReservationValue } from '../src/civilization/reviewed-settlement-startup.mjs';
import { readMiragePartitionBinding } from '../src/civilization/sunford-mirage-partitions.mjs';
import { V8_STORAGE_PREFIX } from '../src/manual-biomes/mountain-v8-isolated-storage.mjs';
import { markMobSourceMutation } from '../src/mobs/source-edit-epoch.mjs';
import { getSpecies } from '../src/mobs/species.mjs';
import { createWorldQuery } from '../src/mobs/world-query.mjs';
import { saveFingerprint } from '../src/persistence.mjs';
import { BLOCK } from '../src/voxel.mjs';
import { inspectSavedVillageStage } from '../tools/civilization/village-plot-replay.mjs';
import { nativeJournalDatabases } from './helpers/duplicative-rpg-native-journal-db.mjs';

const evidence = new URL('../docs/developer-checkpoints/evidence/2026-12-16/reviewed-v120-sites/', import.meta.url);
const read = async name => JSON.parse(gunzipSync(await readFile(new URL(name, evidence))));
const decisions = await read('decisions.json.gz');
const partitionRows = await read('mirage-partitions.json.gz');
const database = V8_STORAGE_PREFIX + GAMEPLAY_DB;

function archivedJournal(decision, change) {
  const { databases, indexedDB } = nativeJournalDatabases();
  const { key, value } = decision.exactSignedPlacementJournal;
  const rows = new Map([[JSON.stringify(key), change ? JSON.stringify(change(JSON.parse(value))) : value]]);
  databases.set(database, new Map([[GAMEPLAY_STORE, rows]]));
  let opens = 0;
  return { rows, opens: () => opens, indexedDB: { open(...args) {
    opens++;
    return indexedDB.open(...args);
  } } };
}

for (const [label, decision] of Object.entries({
  Duneflute: decisions.duneflute,
  'Garden-Court': decisions.gardenCourt,
  Willowcue: decisions.willowcue,
})) {
  test(label + ' reads only the signed v120 pair at its specific site', async () => {
    const { indexedDB, rows, opens } = archivedJournal(decision);
    const before = [...rows];
    const { site, seed, generator } = decision.scope;
    const scope = { indexedDB, site, seed, generator, verifyCurrent: () => true };
    const actual = await readReviewedSettlementReceipts(scope);
    assert.equal(opens(), 1);
    assert.deepEqual([actual.placementSha256, actual.pavedStageSha256], decision.stageDigests);
    assert.deepEqual([actual.placement, actual.paving], JSON.parse(decision.exactSignedPlacementJournal.value).receipts);
    assert.equal(reviewedSettlementReservationValue(seed, generator), null);
    assert.equal(await readReviewedSettlementReceipts({ ...scope, site: undefined }), null);
    assert.equal(await readReviewedSettlementReceipts({ ...scope, site: site + '0' }), null);
    assert.equal(await readReviewedSettlementReceipts({ ...scope, seed: seed + 1 }), null);
    assert.equal(await readReviewedSettlementReceipts({ ...scope, generator: 'mythwrought-world-ascension-v45' }), null);
    assert.equal(await readReviewedSettlementReceipts({ ...scope, verifyCurrent: () => false }), null);
    const altered = archivedJournal(decision, value => {
      value.receipts[1].request.expectedRevision = 0;
      return value;
    });
    assert.equal(await readReviewedSettlementReceipts({ ...scope, indexedDB: altered.indexedDB }), null);
    assert.deepEqual([...rows], before);
  });
}

test('a reviewed pair rejects paving from a different draft and receipts without placement state', async () => {
  const decision = decisions.willowcue;
  const scope = { ...decision.scope, verifyCurrent: () => true };
  const differentPaving = archivedJournal(decision, journal => {
    const paving = journal.receipts[1];
    const reference = JSON.parse(paving.request.evidence);
    reference.digest = 'f'.repeat(64);
    paving.outcome = paving.request.evidence = JSON.stringify(reference);
    return journal;
  });
  const emptyState = archivedJournal(decision, journal => ({ ...journal, state: '{}' }));
  for (const { indexedDB, rows, opens } of [differentPaving, emptyState]) {
    const before = [...rows];
    assert.equal(await readReviewedSettlementReceipts({ ...scope, indexedDB }), null);
    assert.equal(opens(), 1);
    assert.deepEqual([...rows], before);
  }
});

test('Garden-Court selects a distinct v120 health scope and keeps the archived v55 scope', async () => {
  const { scope } = decisions.gardenCourt;
  for (const generator of [scope.generator, temperateHealthScope.profileId]) {
    const expected = { ...temperateHealthScope, profileId: generator };
    let received;
    await assert.rejects(openGardenCourtHealth({
      indexedDB: {}, site: scope.site, generator, isCurrent: () => true, isPatientPresent: () => true,
      createTreatment({ scope: selected }) {
        received = selected;
        throw Error('stop after selecting the health scope');
      },
    }), /stop after selecting the health scope/);
    assert.deepEqual(received, expected);
  }
  assert.equal(await openGardenCourtHealth({ site: scope.site, generator: 'mythwrought-world-ascension-v52' }), null);
});

test('Ochreshade reads each intact authored stall on the signed v120 Town and refuses a damaged roof', async () => {
  const decision = decisions.ochreshade;
  const { scope, original, stageDigests, controls } = decision;
  const source = new URL('../docs/developer-checkpoints/evidence/2026-12-10/v396-seed19-town.stage.json.gz', import.meta.url);
  const bytes = await readFile(source);
  const sha = value => createHash('sha256').update(value).digest('hex');
  assert.equal(sha(bytes), controls.archivedStageSha256);
  const { placement, paved } = JSON.parse(gunzipSync(bytes));
  const legacy = villagePlacementStageScope(placement);
  const rebind = image => ({ ...image, profile: image.profile.map(slot => {
    const old = JSON.parse(JSON.parse(slot).raw);
    assert.equal(old.generator, legacy.generator);
    const raw = JSON.stringify({ ...old, generator: scope.generator });
    return JSON.stringify({ version: 1, checksum: saveFingerprint(raw), raw });
  }) });
  const pair = [placement, paved].map(record => {
    const { plots, before, staged, road } = openVillagePlacementStage(record, legacy).stage;
    return encodeVillagePlacementStage({ ...scope, plans: plots, before: rebind(before), staged: rebind(staged),
      ...(road ? { road } : {}) });
  });
  assert.deepEqual(pair.map(sha), stageDigests);
  const { stage } = openVillagePlacementStage(pair[1], scope);
  assert.equal(stage.road.length, 1006);
  assert.ok(stage.plots.some(plot => JSON.stringify(plot) === JSON.stringify(original)));
  await inspectSavedVillageStage(pair[1], world => {
    const receipts = { scope, placementSha256: stageDigests[0], pavedStageSha256: stageDigests[1] };
    let current = true;
    const open = (refs = receipts, plots = stage.plots) => openReviewedOchreshadeShelter(world, refs, plots, () => current);
    assert.equal(open({ ...receipts, scope: { ...scope, site: 'civ:surface-v1:19:3:5' } }), null);
    assert.equal(open({ ...receipts, placementSha256: stageDigests[1] }), null);
    assert.equal(open(receipts, [{ ...original, sourceVersion: '0'.repeat(64) }]), null);
    assert.equal(open(receipts, [{ ...original, turns: 0 }]), null);
    const read = open();
    assert.ok(read);
    const query = createWorldQuery(world, { resident: () => true });
    const species = getSpecies('cow');
    for (const { position } of controls.stalls) {
      assert.deepEqual(read({ species, position }, query), {
        id: original.canonicalId, label: 'Ochreshade Split-Yard Stable',
      });
    }
    assert.ok(query.grounded(controls.yard, species.body));
    assert.equal(read({ species, position: controls.yard }, query), null);
    const [x, y, z] = original.origin;
    const roof = [x + 15, y + 6, z + 2];
    const cow = { species, position: controls.stalls[0].position };
    assert.equal(world.get(...roof), BLOCK.WOOD);
    assert.equal(world.set(...roof, BLOCK.AIR), true);
    assert.equal(read(cow, query), null);
    assert.equal(world.set(...roof, BLOCK.WOOD), true);
    assert.equal(read(cow, query)?.id, original.canonicalId);
    current = false;
    assert.equal(read(cow, query), null);
  }, { allowCompactPack1: true });
});

test('Sunford indexes only intact authored partition rows while the exact signed extension is current', async () => {
  const decision = decisions.mirage;
  const { indexedDB, rows } = archivedJournal(decision);
  const before = [...rows];
  const { seed, generator } = decision.scope;
  let current = true;
  const options = { indexedDB, seed, generator, isCurrent: () => current, verifySelection: () => true };
  const binding = await readMiragePartitionBinding(options);
  assert.ok(binding);
  assert.equal(await readMiragePartitionBinding({ ...options, seed: seed + 1 }), null);
  const absent = archivedJournal(decision, value => { value.receipts.pop(); return value; });
  assert.equal(await readMiragePartitionBinding({ ...options, indexedDB: absent.indexedDB }), null);
  const records = new Map(partitionRows.map(([x, y, z, symbolicId, variant, rotation]) => {
    const anchor = [x, y, z];
    return [anchor.join(','), { anchor, symbolicId, variant, rotation }];
  }));
  const layer = { cell: anchor => records.get(anchor.join(',')) };
  const world = { seed, base: { generationProfile: { generator } }, pack5Layer: layer, get: () => 0 };
  const select = binding(world, layer);
  assert.ok(select);
  const eye = [5118.5, 14.55, 1857.5];
  assert.equal([...records.values()].filter(row => select(row, eye)).length, 57);
  assert.equal([...records.values()].filter(row => select(row, [5149.5, 9.55, 1886.35])).length, 0);
  markMobSourceMutation(world);
  assert.equal([...records.values()].filter(row => select(row, eye)).length, 57);
  const [key, original] = records.entries().next().value;
  records.set(key, { ...original, rotation: 1 });
  markMobSourceMutation(world);
  assert.equal([...records.values()].filter(row => select(row, eye)).length, 0);
  records.set(key, original);
  markMobSourceMutation(world);
  assert.equal([...records.values()].filter(row => select(row, eye)).length, 57);
  current = false;
  assert.equal(select(original, eye), false);
  assert.deepEqual([...rows], before);
});
