import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { gunzipSync } from 'node:zlib';
import { GAMEPLAY_STORE } from '../src/age-of-integration/gameplay-transactions.mjs';
import { privateCivilizationActor } from '../src/age-of-integration/private-inventory-ports.mjs';
import {
  consecutiveVillageRoadStages, villageCohortPlacementOutcome, villagePlacementReceiptReference,
  villagePlacementReceiptRoute, villagePlacementSiteWorldId, villagePlacementStageScope,
} from '../src/civilization/placement-stage.mjs';
import { openOrdinaryDesertProduction } from '../src/civilization/ordinary-desert-production.mjs';
import { isReviewedOrdinarySunshaleScope, openSunshaleAttendant, readCatalogSunshale, readSunshaleCourt, readSunshaleWorkday }
  from '../src/civilization/sunshale-citizen.mjs';
import { openReviewedTownServices } from '../src/civilization/town-citizens.mjs';
import { markMobSourceMutation } from '../src/mobs/source-edit-epoch.mjs';
import { BLOCK } from '../src/voxel.mjs';
import { inspectSavedVillageStage } from '../tools/civilization/village-plot-replay.mjs';
import { nativeJournalDatabases } from './helpers/duplicative-rpg-native-journal-db.mjs';

const evidence = new URL('../docs/developer-checkpoints/evidence/', import.meta.url);
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const open = async path => {
  const bytes = await readFile(new URL(path, evidence));
  return { bytes, stages: JSON.parse(gunzipSync(bytes)) };
};
const id = 'r2:temple:desert:small:03';
const version = 'd5e3680e2e4f388ac9e639deddfb076de5eea070258547847331330bea515ff0';
const location = '1417612859:-3:2';
const citizenId = 'citizen:sunshale:' + location + ':attendant';
const newPair = await open('2026-12-13/v938-business-civ-ordinary-desert-first-stage.json.gz');
const copperfold = await open('2026-12-13/v938-business-civ-ordinary-desert-second-stage.json.gz');

// Project only the exact archived stage bytes into the production reader's receipt shape.
// This fixture does not run placement/paving owners or sign/reissue any placement receipt.
function recordedReceipt(reference, revision, outcome) {
  const { source, claim } = villagePlacementReceiptRoute(reference);
  return { revision, claim, outcome, request: { source, actorId: privateCivilizationActor,
    expectedRevision: revision - 1, sourceRevision: '0', attemptId: claim, evidence: reference } };
}
function stagedReceipt(placement) {
  const scope = villagePlacementStageScope(placement);
  const placementSha256 = sha(placement);
  const reference = villagePlacementReceiptReference(scope, placementSha256);
  const outcome = villageCohortPlacementOutcome(reference, placement);
  assert.ok(outcome);
  return { scope, placementSha256, placement: recordedReceipt(reference, 1, outcome) };
}
function archivedReceipts({ placement, paving }) {
  const receipts = stagedReceipt(placement);
  assert.ok(consecutiveVillageRoadStages(placement, paving, receipts.scope));
  const pavedStageSha256 = sha(paving);
  const reference = villagePlacementReceiptReference(receipts.scope, pavedStageSha256, 'road');
  return { ...receipts, pavedStageSha256, paving: recordedReceipt(reference, 2, reference) };
}
const receipts = archivedReceipts(newPair.stages);
const copperReceipts = archivedReceipts(copperfold.stages);
const desktopIdentity = receipt => ({
  worldId: 'world:' + receipt.scope.seed, profileId: receipt.scope.generator,
});

test('Sunshale second Village registers only its own staff with the stock reviewed service owner', () =>
  inspectSavedVillageStage(newPair.stages.paving, async world => {
    assert.deepEqual([sha(newPair.bytes), receipts.placementSha256, receipts.pavedStageSha256], [
      '50e6c98195968714de45ed4d2820626e103e5c56560db516d26d497efbad67ff',
      '363a1d1c4b21cdc4f341905ee0f804139f05bf4351fdfaa30f21e2965f483b3a',
      '51dc065e37cdc00ce1d291800b3ede4d63c3b1d7fc87af520e27e351725441d2',
    ]);
    assert.equal(receipts.scope.site, 'civ:surface-v1:' + location);
    assert.deepEqual(JSON.parse(receipts.placement.outcome).placements.find(plot => plot.canonicalId === id),
      { canonicalId: id, sourceVersion: version, origin: [-2058, 10, 1853], turns: 1 });
    let blocked = false, current = true, blockedCell;
    const visibleWorld = { seed: world.seed, base: world.base, get: (x, y, z) =>
      blocked && [x, y, z].every((value, axis) => value === blockedCell[axis]) ? BLOCK.AIR : world.get(x, y, z) };
    const isCurrent = () => current;
    const authority = { receipts, world: visibleWorld, isCurrent };
    const workday = readSunshaleWorkday(receipts.placement, authority);
    assert.ok(workday);
    assert.equal(workday.citizenId, citizenId);
    assert.equal(workday.course.length, 20);
    assert.deepEqual(workday.course[0], [-2046.5, 12, 1881.5]);
    assert.deepEqual(readSunshaleCourt(receipts.placement, authority), {
      id: 'sunshale-court-1417612859--3-2', label: 'Sunshale Court of the Five Lamps', point: [-2040, 12, 1869],
    });
    const [x, y, z] = workday.course.at(-1);
    blockedCell = [Math.floor(x), y - 1, Math.floor(z)];
    const { databases, indexedDB } = nativeJournalDatabases();
    const storage = { getItem: () => null };
    const ports = { indexedDB, storage, getWorld: () => visibleWorld, readPlayer: () => null, readCitizen: () => null,
      isCurrent };
    assert.equal(readSunshaleWorkday(receipts.placement), null);
    const directPorts = { ...ports, ordinarySunshale: authority, placementReceipt: receipts.placement,
      scope: desktopIdentity(receipts) };
    assert.equal(openSunshaleAttendant(directPorts), null, 'strict v120 service cannot register into a seed-wide registry');
    assert.equal(openSunshaleAttendant({ ...directPorts, scopeToSite: false }), null);
    assert.equal(databases.size, 0);
    const unscoped = await openReviewedTownServices(ports, receipts);
    assert.deepEqual(unscoped.citizens.map(citizen => citizen.id), ['citizen:redwash:' + location + ':merchant']);
    const service = await openReviewedTownServices({ ...ports, scopeToSite: true }, receipts);
    assert.deepEqual(service.citizens.map(citizen => citizen.id), [...unscoped.citizens.map(citizen => citizen.id), citizenId]);
    const attendant = service.citizens.find(citizen => citizen.id === citizenId);
    assert.deepEqual([attendant.placementRevision, attendant.registrationRevision], [1, 1]);
    const attendantRows = [...databases.values()].flatMap(stores => [...(stores.get(GAMEPLAY_STORE)?.values() ?? [])])
      .map(raw => JSON.parse(raw)).filter(row => row.receipts.some(receipt => receipt.claim === citizenId));
    assert.equal(attendantRows.length, 1);
    assert.deepEqual(JSON.parse(attendantRows[0].scope), [villagePlacementSiteWorldId(receipts.scope),
      receipts.scope.generator, 'civ-stock-sunshale-attendant']);
    assert.equal(JSON.parse(attendantRows[0].state).placement, receipts.placementSha256);
    assert.deepEqual(attendant.createWorkday().start, workday.course[0]);
    assert.equal(service.observe(), null, 'no fabricated staffed observation without a real grounded actor/player');
    assert.equal(attendant.isCurrent(), true);
    blocked = true;
    markMobSourceMutation(visibleWorld);
    assert.equal(attendant.isCurrent(), false, 'active service must stand down if authored timber support changes');
    assert.equal(attendant.isRegistered(), true);
    blocked = false;
    markMobSourceMutation(visibleWorld);
    assert.equal(attendant.isCurrent(), true);
    current = false;
    assert.equal(attendant.isCurrent(), false);
    assert.equal(openSunshaleAttendant({ ...directPorts, scopeToSite: true }), null);
  }, { allowCompactPack1: true }));

test('Sunshale exact service rejects mixed, missing, altered and unrelated authority', async () =>
  inspectSavedVillageStage(newPair.stages.paving, async world => {
    const authority = { receipts, world, isCurrent: () => true };
    assert.equal(readSunshaleWorkday(receipts.placement, { ...authority, isCurrent: () => false }), null);
    assert.equal(readSunshaleWorkday(structuredClone(receipts.placement), authority), null);
    assert.equal(readSunshaleWorkday(copperReceipts.placement, authority), null);
    assert.equal(readSunshaleWorkday(receipts.placement, { ...authority, world: undefined }), null);
    const changes = [
      pair => { delete pair.paving; },
      pair => { pair.paving = copperReceipts.paving; },
      pair => { pair.pavedStageSha256 = copperReceipts.pavedStageSha256; },
      pair => { pair.paving.request.evidence = pair.placement.request.evidence; },
      pair => { pair.placement.request.sourceRevision = '1'; },
      pair => { pair.placementSha256 = copperReceipts.placementSha256; },
      pair => { pair.paving.outcome = pair.placement.outcome; },
      pair => { pair.scope.seed += 1; },
    ];
    for (const [field, value] of Object.entries({ sourceVersion: 'f'.repeat(64), turns: 0, origin: [-2057, 10, 1853] })) {
      changes.push(pair => {
        const recorded = JSON.parse(pair.placement.outcome);
        Object.assign(recorded.placements.find(plot => plot.canonicalId === id), { [field]: value });
        pair.placement.outcome = JSON.stringify(recorded);
      });
    }
    for (const change of changes) {
      const changed = structuredClone(receipts);
      change(changed);
      assert.equal(readSunshaleWorkday(changed.placement, { ...authority, receipts: changed }), null, change.toString());
    }
    const alternate = archivedReceipts((await open('2026-12-13/v939-business-civ-ordinary-desert-population-first-stage.json.gz')).stages);
    assert.deepEqual(alternate.scope, receipts.scope);
    assert.notEqual(alternate.placementSha256, receipts.placementSha256);
    assert.equal(readSunshaleWorkday(alternate.placement, { ...authority, receipts: alternate }), null);
    const third = await open('2026-12-16/business-v1311-desert-village-1417612859-4-minus1-stage-pair.json.gz');
    assert.equal(sha(third.bytes), '6b2592eb0e1ff0a7c7e6f5fb0ff7518fbdba4c427ab1fd23b75b7f508f7eb69a');
    const thirdReceipts = archivedReceipts(third.stages);
    assert.equal(thirdReceipts.scope.site, 'civ:surface-v1:1417612859:4:-1');
    assert.equal(isReviewedOrdinarySunshaleScope(thirdReceipts.scope), false);
    assert.equal(readSunshaleWorkday(thirdReceipts.placement, { ...authority, receipts: thirdReceipts }), null);
    assert.equal(readSunshaleWorkday(receipts.placement, { ...authority,
      receipts: { ...receipts, scope: thirdReceipts.scope } }), null);
  }, { allowCompactPack1: true }));

test('Sunshale Copperfold and historical v48 retain original service identities without replaying walks', async () => {
  await inspectSavedVillageStage(copperfold.stages.paving, world => {
    const workday = readSunshaleWorkday(copperReceipts.placement, { receipts: copperReceipts, world, isCurrent: () => true });
    assert.equal(workday.citizenId, 'citizen:sunshale:1467945716:-1:-1:attendant');
    assert.deepEqual(workday.course.at(-1).map(Math.floor), [-397, 14, -401]);
  }, { allowCompactPack1: true });
  const historical = stagedReceipt((await open('2026-12-11/v468-v48-desert-village-stage.json.gz')).stages.placement);
  const workday = readSunshaleWorkday(historical.placement);
  assert.equal(historical.scope.seed, 27070);
  assert.deepEqual(workday.placement.scope, historical.scope);
  assert.equal(workday.citizenId, 'citizen:sunshale:' + historical.scope.site.slice('civ:surface-v1:'.length) + ':attendant');
  assert.deepEqual(readSunshaleCourt(historical.placement).point, workday.course.at(-1).map(Math.floor));
});


test('general Sunshale admits only the exact Desert Village version and keeps its signed owner gates', async () => {
  const { catalog } = await openOrdinaryDesertProduction({
    assets: new URL('http://catalog.invalid/'),
    async fetcher(url) {
      return new Response(await readFile(new URL('../assets/civilization' + new URL(url).pathname, import.meta.url)));
    },
  });
  const entry = readCatalogSunshale(receipts.scope, catalog);
  assert.equal(entry, catalog.get(id));
  assert.deepEqual([entry.sourceVersion, entry.settlements, entry.placement.orientations], [version, ['village'], [1]]);
  assert.deepEqual(['village', 'town', 'city'].filter(settlement =>
    catalog.query({ biome: 'desert', category: 'temple', settlement }).includes(entry)), ['village']);
  assert.equal(readCatalogSunshale({ ...receipts.scope, generator: 'mythwrought-world-ascension-v55' }, catalog), null);
  const source = await catalog.inspectPlacementSource(id, version);
  assert.ok(source);
  assert.equal(await catalog.loadBlueprint(id, { settlement: 'town', version }), null);

  await inspectSavedVillageStage(newPair.stages.paving, async world => {
    const authority = { receipts, world, isCurrent: () => true, catalogEntry: entry };
    assert.equal(readSunshaleWorkday(receipts.placement, authority)?.citizenId, citizenId);
    assert.equal(readSunshaleWorkday(receipts.placement, { ...authority, isCurrent: () => false }), null);
    assert.equal(readSunshaleWorkday(receipts.placement, { ...authority, catalogEntry: { ...entry, sourceVersion: 'f'.repeat(64) } }), null);
    const wrongPose = structuredClone(receipts);
    const recorded = JSON.parse(wrongPose.placement.outcome);
    recorded.placements.find(plot => plot.canonicalId === id).origin[0]++;
    wrongPose.placement.outcome = JSON.stringify(recorded);
    assert.equal(readSunshaleWorkday(wrongPose.placement, { ...authority, receipts: wrongPose }), null);
    const mixedPaving = { ...receipts, paving: copperReceipts.paving };
    assert.equal(readSunshaleWorkday(receipts.placement, { ...authority, receipts: mixedPaving }), null);
    const alternate = archivedReceipts((await open('2026-12-13/v939-business-civ-ordinary-desert-population-first-stage.json.gz')).stages);
    assert.equal(readSunshaleWorkday(alternate.placement, { ...authority, receipts: alternate }), null);
  }, { allowCompactPack1: true });
});
