import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { gunzipSync } from 'node:zlib';
import { privateCivilizationActor } from '../src/age-of-integration/private-inventory-ports.mjs';
import {
  consecutiveVillageRoadStages, villageCohortPlacementOutcome, villagePlacementReceiptReference,
  villagePlacementReceiptRoute, villagePlacementStageScope,
} from '../src/civilization/placement-stage.mjs';
import { readSunshaleCourt, readSunshaleWorkday } from '../src/civilization/sunshale-citizen.mjs';
import { traverseRetainedDescent } from '../src/living-underworld/retained-switchback-descent-route.mjs';
import { BLOCK } from '../src/voxel.mjs';
import { inspectSavedVillageStage } from '../tools/civilization/village-plot-replay.mjs';

const evidence = new URL('../docs/developer-checkpoints/evidence/', import.meta.url);
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const read = async path => JSON.parse(gunzipSync(await readFile(new URL(path, evidence))));
const copperfold = '2026-12-13/v938-business-civ-ordinary-desert-second-stage.json.gz';
const secondVillage = '2026-12-13/v938-business-civ-ordinary-desert-first-stage.json.gz';
const { placement, paving } = await read(copperfold);

function recordedReceipt(reference, revision, outcome) {
  const { claim, source } = villagePlacementReceiptRoute(reference);
  return { revision, claim, outcome, request: { source, actorId: privateCivilizationActor, expectedRevision: revision - 1,
    sourceRevision: '0', attemptId: claim, evidence: reference } };
}

function signedPair(rawPlacement, rawPaving) {
  const scope = villagePlacementStageScope(rawPlacement);
  assert.ok(consecutiveVillageRoadStages(rawPlacement, rawPaving, scope));
  const placementSha256 = sha(rawPlacement), pavedStageSha256 = sha(rawPaving);
  const placementReference = villagePlacementReceiptReference(scope, placementSha256);
  const pavedReference = villagePlacementReceiptReference(scope, pavedStageSha256, 'road');
  return { scope, placementSha256, pavedStageSha256,
    placement: recordedReceipt(placementReference, 1, villageCohortPlacementOutcome(placementReference, rawPlacement)),
    paving: recordedReceipt(pavedReference, 2, pavedReference) };
}

const copperfoldReceipts = signedPair(placement, paving);

test('Copperfold binds the signed v120 court to the original grounded timber route', () =>
  inspectSavedVillageStage(paving, (world, image) => {
    const context = { receipts: copperfoldReceipts, world, isCurrent: () => true };
    const workday = readSunshaleWorkday(copperfoldReceipts.placement, context);
    assert.equal(workday.citizenId, 'citizen:sunshale:1467945716:-1:-1:attendant');
    assert.equal(workday.course.length, 20);
    assert.deepEqual(readSunshaleCourt(copperfoldReceipts.placement, context), {
      id: 'sunshale-court-1467945716--1--1', label: 'Sunshale Court of the Five Lamps', point: [-397, 14, -401],
    });
    const path = workday.course.map(([x, feet, z]) => ({ x: Math.floor(x), feet, z: Math.floor(z) }));
    for (const route of [path, path.toReversed()]) {
      const result = traverseRetainedDescent(world, route);
      assert.ok(result.ok);
      assert.equal(result.reached, path.length);
    }
    assert.equal(sha(JSON.stringify(image)), '7b0b53d40c4220934297805e68af93b63a7d01fbb7b0991829bd92e6cb0aafd9');
  }));

test('Copperfold refuses stale authority, missing paving and substituted scope, receipts or original pose', () =>
  inspectSavedVillageStage(paving, world => {
    const context = { receipts: copperfoldReceipts, world, isCurrent: () => true };
    assert.equal(readSunshaleWorkday(copperfoldReceipts.placement), null);
    assert.equal(readSunshaleWorkday(copperfoldReceipts.placement, { ...context, isCurrent: () => false }), null);
    const changed = [
      pair => { delete pair.paving; },
      pair => { pair.pavedStageSha256 = pair.placementSha256; },
      pair => { pair.paving.request.evidence = pair.placement.request.evidence; },
      pair => { pair.paving.outcome = pair.placement.outcome; },
      pair => { pair.paving.revision = 1; },
      pair => { pair.placement.request.sourceRevision = '1'; },
      pair => { pair.scope.site = 'civ:surface-v1:1467945716:-1:-2'; },
      pair => { pair.scope.generator = 'mythwrought-world-ascension-v119'; },
    ];
    for (const field of ['sourceVersion', 'turns', 'origin']) changed.push(pair => {
      const value = JSON.parse(pair.placement.outcome);
      const plot = value.placements.find(plot => plot.canonicalId === 'r2:temple:desert:small:03');
      plot[field] = { sourceVersion: 'f'.repeat(64), turns: 0, origin: [-414, 12, -417] }[field];
      pair.placement.outcome = JSON.stringify(value);
    });
    for (const change of changed) {
      const receipts = structuredClone(copperfoldReceipts);
      change(receipts);
      assert.equal(readSunshaleCourt(receipts.placement, { ...context, receipts }), null, change.toString());
    }
    const ungrounded = { seed: world.seed, base: world.base, get: () => BLOCK.AIR };
    assert.equal(readSunshaleWorkday(copperfoldReceipts.placement, { ...context, world: ungrounded }), null);
  }));

test('the held-out v120 village cannot use the Copperfold approval', async () => {
  const { placement, paving } = await read(secondVillage);
  const receipts = signedPair(placement, paving);
  assert.equal(receipts.scope.site, 'civ:surface-v1:1417612859:-3:2');
  assert.equal(readSunshaleWorkday(receipts.placement, { receipts, isCurrent: () => true }), null);
});

test('the historical v48 court keeps its original site, workday and map marker', async () => {
  const fixture = await read('2026-12-11/v468-v48-desert-village-stage.json.gz');
  const raw = fixture.placement;
  const scope = villagePlacementStageScope(raw);
  const reference = villagePlacementReceiptReference(scope, sha(raw));
  const receipt = recordedReceipt(reference, 1, villageCohortPlacementOutcome(reference, raw));
  assert.equal(scope.seed, 27070);
  const workday = readSunshaleWorkday(receipt);
  assert.deepEqual(workday.placement.scope, scope);
  assert.equal(workday.citizenId, 'citizen:sunshale:' + scope.site.slice('civ:surface-v1:'.length) + ':attendant');
  assert.deepEqual(readSunshaleCourt(receipt).point, workday.course.at(-1).map(Math.floor));
});
