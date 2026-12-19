import assert from 'node:assert/strict';
import test from 'node:test';
import { assessDetachedStockRoofPhase } from '../tools/civilization/advisory-stock-roof-phase.mjs';
import { UPPER_SECTION_BYTES } from '../src/world-height-budget.mjs';

const builder = process.env.MYTHWROUGHT_FROZEN_BUILDER;
const mirage = 'r1:house:desert:small:005';
const negative = 'r1:house:temperate:small:005';
const generator = 'mythwrought-world-ascension-v120';

test('advisory refuses generators without stock instancing before accessing any Builder source', async () => {
  const result = await assessDetachedStockRoofPhase({ builder: 'no-builder', canonicalId: mirage, generator: 'legacy' });
  assert.equal(result.state, 'stock-instancing-ineligible');
  assert.deepEqual(result.attempts, []);
  assert.equal(result.ordinarySiteVerified, false);
  await assert.rejects(() => assessDetachedStockRoofPhase({ builder: 'no-builder', canonicalId: mirage,
    generator, preferredPhase: [16,4,6] }), /bounded original roof phase/);
});

test('exact Mirage phase is found by bounded stock ranking and remains a detached advisory', { skip: !builder }, async () => {
  const result = await assessDetachedStockRoofPhase({ builder, canonicalId: mirage, generator });
  assert.equal(result.state, 'detached-phase-candidate');
  assert.equal(result.sourceVersion, 'c241a56b13f9a995423d39df3f484fc41c778fd68a9d87aeb46fb43dcd5807cb');
  assert.deepEqual(result.phase, [7,4,6]);
  assert.equal(result.attempts.length, 1);
  assert.equal(result.receivingAttempts, 1);
  assert.equal(result.composedRoof.length, 2);
  assert.ok(result.composedRoof.every(row => row.bytes <= UPPER_SECTION_BYTES && row.instances === 528));
  assert.deepEqual([result.ordinarySiteVerified,result.transferableSiteApproval], [false,false]);
  assert.equal(result.nextGate, 'exact-ordinary-site-fit-and-installed-service-proof');
});

test('real over-budget Temperate Small 005 at its held phase still refuses in the stock roof owner', { skip: !builder }, async () => {
  const result = await assessDetachedStockRoofPhase({ builder, canonicalId: negative, generator, preferredPhase: [5,13,5], onlyPreferred: true });
  assert.equal(result.sourceVersion, '04be9e4f292fab09ec1fedb79daa203f920583c62a84f24f273d4e0d8d6003c3');
  assert.equal(result.state, 'no-proven-detached-phase-in-bound');
  assert.equal(result.attempts.length, 1);
  assert.equal(result.attempts[0].state, 'stock-owner-refusal');
  assert.match(result.attempts[0].reason, /Pack 3 physical chunk GPU budget exceeded/);
  assert.equal(result.receivingAttempts, 0);
});
