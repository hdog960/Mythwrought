import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { validPrivateInventory } from '../src/age-of-integration/private-inventory-ports.mjs';
import { planPrivateOasisCatch, privateFishingCatchSource, validPrivateOasisCatch } from '../src/age-of-integration/private-oasis-catch.mjs';

const evidence = JSON.parse(await readFile(new URL('../docs/developer-checkpoints/evidence/2026-12-04/uni-oasis-action-browser.json',
  import.meta.url), 'utf8'));
const { review } = evidence.handcraft.fishing;
const before = evidence.combat.inventory;
const request = {
  actorId: review.actor, source: privateFishingCatchSource, attemptId: review.attempt,
  expectedRevision: evidence.combat.revision, sourceRevision: String(review.expectedRevision), evidence: JSON.stringify(review),
};

test('the original catch request consumes one lure and records one perch and rod wear', () => {
  const plan = planPrivateOasisCatch(request, before);
  assert.equal(plan.claim, review.source);
  assert.deepEqual(plan.fishingCatch, { source: review.source, rodWear: 1 });
  assert.ok(validPrivateOasisCatch(plan.fishingCatch));
  assert.ok(validPrivateInventory(plan.inventory));
  assert.equal(plan.inventory.revision, before.revision + 1);
  const stock = { ...before.stock, 'artifice:material:oasis-perch': 1 };
  delete stock['artifice:consumable:fiber-lure'];
  assert.deepEqual(plan.inventory.stock, stock);
  assert.equal(planPrivateOasisCatch(request, before, plan.fishingCatch), null);
  assert.equal(planPrivateOasisCatch(request, plan.inventory), null);
});

test('a foreign cell, source revision or profile fails the catch plan', () => {
  for (const changed of [
    { ...request, sourceRevision: String(review.expectedRevision + 1) },
    { ...request, evidence: JSON.stringify({ ...review, cell: [2599, 6, 509] }) },
    { ...request, evidence: JSON.stringify({ ...review, profile: 'mythwrought-world-ascension-v45' }) },
    { ...request, evidence: '{' },
  ]) assert.equal(planPrivateOasisCatch(changed, before), null);
});
